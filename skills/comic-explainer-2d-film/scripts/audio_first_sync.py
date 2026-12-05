"""
Audio-First Voiceover Generator & 30fps Lip-Sync Timeline Builder for comic-explainer-2d-film.

Supports:
  1) --tts-elevenlabs: Generates 1 cached MP3 per scene via ElevenLabs v4 (/v1/text-to-dialogue),
     loading ELEVENLABS_API_KEY safely at runtime from environment or local .env (NEVER hardcoded/logged).
  2) --local-audio: Uses pre-existing scene audio clips in <project_dir>/output/voiceover/<id>.mp3 (0 credits).

Outputs:
  - <project_dir>/output/voiceover/voiceover_master.wav (44.1kHz stereo, -16 LUFS, exact target duration)
  - <project_dir>/output/voiceover/timings.json         (measured scene bounds & credit ledger)
  - <project_dir>/src/timeline_sync.js                  (SCENE_BOUNDS, SUBTITLES, 30fps RMS LIP_SYNC)

Script JSON schema (scenes_script.json):
[
  {"id": "s01", "text": "Spoken scene text...", "subtitles": ["Sub 1", "Sub 2"]}
]
"""

import argparse
import json
import math
import os
import struct
import subprocess
import urllib.error
import urllib.request
import wave
from pathlib import Path

DEFAULT_VOICE_ID = "nPczCjzI2devNBz1zQrb"  # Brian (Free-compatible preset verified on eleven_v4 vi)
DEFAULT_MODEL_ID = "eleven_v4"


def load_api_key(project_dir: Path) -> str:
    for k in ("ELEVENLABS_API_KEY", "ELEVEN_API_KEY"):
        if os.environ.get(k, "").strip():
            return os.environ[k].strip()
    candidates = [
        project_dir / ".env",
        project_dir.parent / ".env",
        project_dir.parent.parent / ".env",
    ]
    for path in candidates:
        if path.exists():
            for line in path.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                if k.strip() in ("ELEVENLABS_API_KEY", "ELEVEN_API_KEY"):
                    val = v.strip().strip('"').strip("'")
                    if val:
                        return val
    raise RuntimeError("Missing ELEVENLABS_API_KEY in environment or project .env")


def get_subscription(api_key: str) -> dict:
    req = urllib.request.Request(
        "https://api.elevenlabs.io/v1/user/subscription",
        headers={"xi-api-key": api_key},
    )
    with urllib.request.urlopen(req, timeout=20) as r:
        d = json.loads(r.read().decode("utf-8"))
        return {
            "tier": d.get("tier"),
            "used": d.get("character_count", 0),
            "limit": d.get("character_limit", 0),
            "remaining": d.get("character_limit", 0) - d.get("character_count", 0),
        }


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def generate_elevenlabs_v4(api_key: str, text: str, out_path: Path, voice_id: str, model_id: str, lang: str):
    url = "https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_128"
    payload = json.dumps({
        "model_id": model_id,
        "language_code": lang,
        "inputs": [{"text": text, "voice_id": voice_id}],
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        method="POST",
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            ctype = resp.headers.get("Content-Type", "")
            raw = resp.read()
            if resp.status != 200 or "audio" not in ctype.lower():
                raise RuntimeError(f"Unexpected HTTP {resp.status} ({ctype}): {raw[:300]!r}")
            out_path.write_bytes(raw)
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        try:
            detail = json.loads(body).get("detail", body[:300])
        except Exception:
            detail = body[:300]
        raise RuntimeError(f"ElevenLabs API HTTP {e.code}: {detail}") from None


def extract_lip_sync(wav_path: Path, total_frames: int, fps: int) -> list:
    with wave.open(str(wav_path), "rb") as wf:
        ch = wf.getnchannels()
        sr = wf.getframerate()
        n = wf.getnframes()
        raw = wf.readframes(n)
    samples = struct.unpack(f"<{n * ch}h", raw)
    mono = samples[::ch]
    spf = sr / float(fps)
    env = []
    for f in range(total_frames):
        i0 = int(f * spf)
        i1 = min(len(mono), int((f + 1) * spf))
        if i1 <= i0:
            env.append(0.0)
            continue
        seg = mono[i0:i1]
        rms = math.sqrt(sum(s * s for s in seg) / len(seg)) / 32768.0
        env.append(round(max(0.0, min(1.0, (rms - 0.018) / 0.14)), 2))
    smooth = []
    for i in range(len(env)):
        a = env[max(0, i - 1)]
        b = env[i]
        c = env[min(len(env) - 1, i + 1)]
        smooth.append(round(0.25 * a + 0.5 * b + 0.25 * c, 2))
    return smooth


def main():
    ap = argparse.ArgumentParser(description="Audio-First Narration & 30fps Lip-Sync Sync Builder")
    ap.add_argument("--project-dir", required=True)
    ap.add_argument("--script", required=True, help="Path to scenes_script.json")
    ap.add_argument("--duration", type=float, default=120.0)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--tts-elevenlabs", action="store_true")
    ap.add_argument("--local-audio", action="store_true")
    ap.add_argument("--voice-id", default=DEFAULT_VOICE_ID)
    ap.add_argument("--model-id", default=DEFAULT_MODEL_ID)
    ap.add_argument("--lang", default="vi")
    args = ap.parse_args()

    if not args.tts_elevenlabs and not args.local_audio:
        raise SystemExit("Specify either --tts-elevenlabs or --local-audio")

    project_dir = Path(args.project_dir).resolve()
    vo_dir = project_dir / "output" / "voiceover"
    src_dir = project_dir / "src"
    vo_dir.mkdir(parents=True, exist_ok=True)
    src_dir.mkdir(parents=True, exist_ok=True)

    script_items = json.loads(Path(args.script).read_text(encoding="utf-8"))
    total_frames = int(round(args.duration * args.fps))

    sub_before = None
    sub_after = None
    api_key = None
    if args.tts_elevenlabs:
        api_key = load_api_key(project_dir)
        sub_before = get_subscription(api_key)
        total_chars = sum(len(s["text"]) for s in script_items)
        print(f"Subscription BEFORE: {sub_before} | Script chars: {total_chars}", flush=True)
        if sub_before["remaining"] < total_chars:
            raise RuntimeError(f"Insufficient credits: need ~{total_chars}, remaining {sub_before['remaining']}")

    raw_items = []
    for item in script_items:
        sid = item["id"]
        mp3_path = vo_dir / f"{sid}_v4.mp3"
        if args.tts_elevenlabs:
            if mp3_path.exists() and mp3_path.stat().st_size > 8000:
                print(f"  [cached] {mp3_path.name}", flush=True)
            else:
                print(f"  [TTS {args.model_id}] {sid} ({len(item['text'])} chars)...", flush=True)
                generate_elevenlabs_v4(api_key, item["text"], mp3_path, args.voice_id, args.model_id, args.lang)
        else:
            if not mp3_path.exists():
                alt = vo_dir / f"{sid}.mp3"
                if alt.exists():
                    mp3_path = alt
                else:
                    raise FileNotFoundError(f"Missing local audio clip: {mp3_path} (or {alt})")
        dur = probe_duration(mp3_path)
        raw_items.append({"id": sid, "path": str(mp3_path), "raw_dur": dur, "subtitles": item.get("subtitles", [item["text"]])})
        print(f"    -> natural dur = {dur:.2f}s", flush=True)

    # Auto-lock exact scene boundaries to target duration at ~1.00x natural speed!
    pad_lead, pad_tail = 0.25, 0.35
    speech_budget = args.duration - len(raw_items) * (pad_lead + pad_tail)
    raw_sum = sum(x["raw_dur"] for x in raw_items)
    if raw_sum > speech_budget:
        global_tempo = raw_sum / speech_budget
        extra_tail = 0.0
    else:
        global_tempo = 1.0
        extra_tail = (speech_budget - raw_sum) / len(raw_items)
    print(f"Raw speech sum = {raw_sum:.2f}s | global_tempo = {global_tempo:.4f}x | extra_tail = {extra_tail:.2f}s", flush=True)

    cursor = 0.0
    scenes_meta = []
    subtitles = []
    for idx, item in enumerate(raw_items):
        eff_dur = item["raw_dur"] / global_tempo
        start_s = round(cursor, 3)
        end_s = args.duration if idx == len(raw_items) - 1 else round(cursor + pad_lead + eff_dur + pad_tail + extra_tail, 3)
        place_at = round(start_s + pad_lead, 3)
        scenes_meta.append({
            "id": item["id"], "path": item["path"], "start": start_s, "end": end_s,
            "place_at": place_at, "raw_dur": round(item["raw_dur"], 3),
            "eff_dur": round(eff_dur, 3), "tempo": round(global_tempo, 4),
        })
        chunks = item["subtitles"]
        total_w = max(1, sum(len(c) for c in chunks))
        sub_cur = start_s
        span = end_s - start_s
        for ci, ctext in enumerate(chunks):
            c_end = end_s if ci == len(chunks) - 1 else round(sub_cur + span * (len(ctext) / total_w), 3)
            subtitles.append([round(sub_cur, 3), round(c_end, 3), ctext])
            sub_cur = c_end
        cursor = end_s

    # Assemble mastered stereo voiceover WAV
    vo_master = vo_dir / "voiceover_master.wav"
    cmd_vo = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "warning"]
    for sm in scenes_meta:
        cmd_vo += ["-i", sm["path"]]
    fc_parts, labels = [], []
    for i, sm in enumerate(scenes_meta):
        chain = [f"[{i}:a]aresample=44100", "aformat=channel_layouts=stereo", "highpass=f=75"]
        if abs(sm["tempo"] - 1.0) > 0.004:
            chain.append(f"atempo={sm['tempo']:.4f}")
        ms = int(round(sm["place_at"] * 1000))
        chain.append(f"adelay={ms}|{ms}")
        fc_parts.append(",".join(chain) + f"[v{i}]")
        labels.append(f"[v{i}]")
    fc_parts.append(
        "".join(labels)
        + f"amix=inputs={len(scenes_meta)}:duration=longest:normalize=0,"
        + f"apad=whole_dur={args.duration + 0.2:.2f},atrim=0:{args.duration:.3f},asetpts=PTS-STARTPTS,"
        + "loudnorm=I=-16.0:TP=-2.0:LRA=8[vo_out]"
    )
    subprocess.run(
        cmd_vo + ["-filter_complex", ";".join(fc_parts), "-map", "[vo_out]", "-c:a", "pcm_s16le", str(vo_master)],
        check=True,
    )

    lip_env = extract_lip_sync(vo_master, total_frames, args.fps)
    js_out = (
        "// Auto-generated by comic-explainer-2d-film audio_first_sync.py\n"
        f"export const SCENE_BOUNDS = {json.dumps([{k: s[k] for k in ('id', 'start', 'end', 'place_at', 'eff_dur')} for s in scenes_meta], indent=2)};\n\n"
        f"export const SUBTITLES = {json.dumps(subtitles, indent=2, ensure_ascii=False)};\n\n"
        f"export const LIP_SYNC = {json.dumps(lip_env)};\n"
    )
    (src_dir / "timeline_sync.js").write_text(js_out, encoding="utf-8")

    if args.tts_elevenlabs and api_key:
        sub_after = get_subscription(api_key)
        print(f"Subscription AFTER:  {sub_after}", flush=True)
    (vo_dir / "timings.json").write_text(
        json.dumps({"duration": args.duration, "fps": args.fps, "before": sub_before, "after": sub_after, "scenes": scenes_meta}, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(f"DONE -> {vo_master} & {src_dir / 'timeline_sync.js'} ({total_frames} lip-sync frames)", flush=True)


if __name__ == "__main__":
    main()
