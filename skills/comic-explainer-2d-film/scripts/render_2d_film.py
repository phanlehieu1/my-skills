"""
Reusable Parallel 1080p 30fps 2D Film Renderer & Auditor for comic-explainer-2d-film.

Features:
  - Embedded ThreadingHTTPServer on ephemeral port (explicit .js ES module MIME fix on Windows!)
  - --audit: Captures cast_showcase.jpg (?showcase=1), 16-panel audit_overview_16.jpg, and exact
             9-frame 30fps audit_lightning_30fps.jpg.
  - --render: Parallel multi-worker Playwright screenshot pipeline + Rec.709 H.264 encode
              (bt709/bt709/bt709/tv, -map_metadata -1) + optional audio manifest mixing with
              sidechain BGM ducking & -2 dBTP brickwall limiter.
  - --patch s:e ...: Re-renders only targeted frame slices and re-encodes MP4 quickly.
"""

import argparse
import concurrent.futures
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import subprocess
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

WIDTH = 1920
HEIGHT = 1080


class QuietModuleHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".svg": "image/svg+xml",
    }

    def log_message(self, format, *args):
        pass


def start_local_server(root_dir: Path):
    handler = partial(QuietModuleHandler, directory=str(root_dir))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    return server, port


def launch_page(p, url: str):
    browser = p.chromium.launch(headless=True, args=["--no-sandbox"])
    ctx = browser.new_context(viewport={"width": WIDTH, "height": HEIGHT}, device_scale_factor=1)
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    resp = page.goto(url, wait_until="load", timeout=60000)
    if resp and resp.status >= 400:
        raise RuntimeError(f"HTTP {resp.status} loading {url}")
    try:
        page.wait_for_function("() => window.__ready === true", timeout=15000)
    except Exception:
        raise RuntimeError(f"Timed out waiting for __ready. Page errors: {errors}")
    page.evaluate("() => new Promise(r => requestAnimationFrame(r))")
    return browser, page, errors


def run_audit(project_dir: Path, port: int, page_name: str, duration: float, fps: int, lightning_time: float):
    audit_dir = project_dir / "output" / "audit"
    audit_dir.mkdir(parents=True, exist_ok=True)
    base_url = f"http://127.0.0.1:{port}/{page_name}"

    # Sample 16 evenly distributed macro timestamps across [0, duration)
    overview_times = [round((i / 15.0) * (duration - 0.5), 4) for i in range(16)]
    bolt_times = [lightning_time + f / float(fps) for f in range(9)] if lightning_time >= 0 else []

    with sync_playwright() as p:
        # Optional cast showcase (?showcase=1)
        browser, page, errors = launch_page(p, f"{base_url}?showcase=1")
        page.screenshot(path=str(audit_dir / "cast_showcase.jpg"), type="jpeg", quality=93)
        browser.close()
        if errors:
            raise RuntimeError(f"Showcase errors: {errors}")

        browser, page, errors = launch_page(p, f"{base_url}?capture=1")
        for i, t in enumerate(overview_times):
            page.evaluate("(t) => window.__setTime(t)", t)
            page.evaluate("() => new Promise(r => requestAnimationFrame(r))")
            page.screenshot(path=str(audit_dir / f"ov_{i:02d}.jpg"), type="jpeg", quality=91)
        for i, t in enumerate(bolt_times):
            page.evaluate("(t) => window.__setTime(t)", t)
            page.evaluate("() => new Promise(r => requestAnimationFrame(r))")
            page.screenshot(path=str(audit_dir / f"bolt_{i:02d}.jpg"), type="jpeg", quality=91)
        browser.close()
        if errors:
            raise RuntimeError(f"Audit errors: {errors}")

    cmd1 = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
    for i in range(16):
        cmd1 += ["-i", str(audit_dir / f"ov_{i:02d}.jpg")]
    fc1 = (
        "".join(f"[{k}:v]scale=480:270[v{k}];" for k in range(16))
        + "[v0][v1][v2][v3]hstack=4[r0];[v4][v5][v6][v7]hstack=4[r1];"
        + "[v8][v9][v10][v11]hstack=4[r2];[v12][v13][v14][v15]hstack=4[r3];[r0][r1][r2][r3]vstack=4"
    )
    subprocess.run(cmd1 + ["-filter_complex", fc1, str(audit_dir / "audit_overview_16.jpg")], check=True)

    if bolt_times:
        cmd2 = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
        for i in range(9):
            cmd2 += ["-i", str(audit_dir / f"bolt_{i:02d}.jpg")]
        fc2 = (
            "".join(f"[{k}:v]scale=640:360[v{k}];" for k in range(9))
            + "[v0][v1][v2]hstack=3[r0];[v3][v4][v5]hstack=3[r1];[v6][v7][v8]hstack=3[r2];[r0][r1][r2]vstack=3"
        )
        subprocess.run(cmd2 + ["-filter_complex", fc2, str(audit_dir / "audit_lightning_30fps.jpg")], check=True)
    print(f"Audit complete -> {audit_dir}", flush=True)


def render_worker(wid: int, sf: int, ef: int, url: str, frames_dir: str, fps: int):
    fdir = Path(frames_dir)
    with sync_playwright() as p:
        browser, page, errors = launch_page(p, url)
        for f in range(sf, ef):
            page.evaluate("(t) => window.__setTime(t)", f / float(fps))
            page.evaluate("() => new Promise(r => requestAnimationFrame(r))")
            page.screenshot(path=str(fdir / f"frame_{f:04d}.jpg"), type="jpeg", quality=93)
        browser.close()
    if errors:
        raise RuntimeError(f"Worker {wid} errors: {errors}")
    return wid, ef - sf


def encode_mp4(frames_dir: Path, out_mp4: Path, duration: float, fps: int, audio_manifest_path: Path | None):
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "warning", "-framerate", str(fps), "-i", str(frames_dir / "frame_%04d.jpg")]

    if audio_manifest_path and audio_manifest_path.exists():
        # Audio manifest JSON: {"voiceover": "path.wav" | null, "bgm": [{"path":..., "trim_start":0, "trim_end":45, "delay_ms":0, "fade_in":0.8, "fade_out_st":42, "fade_out_d":3, "lufs":-21}], "sfx": [{"path":..., "delay_ms":..., "volume":0.8, "filter":"..."}]}
        man = json.loads(audio_manifest_path.read_text(encoding="utf-8"))
        fc_parts = []
        in_idx = 1
        mix_labels = []
        has_vo = bool(man.get("voiceover"))

        if has_vo:
            cmd += ["-i", man["voiceover"]]
            fc_parts.append(f"[{in_idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume=1.18,asplit=2[vo_dry][vo_sc]")
            mix_labels.append("[vo_dry]")
            in_idx += 1

        bgm_labels = []
        for bi, b in enumerate(man.get("bgm", [])):
            cmd += ["-i", b["path"]]
            lbl = f"bgm{bi}"
            parts = [f"[{in_idx}:a]aresample=44100", "aformat=channel_layouts=stereo"]
            if "trim_start" in b and "trim_end" in b:
                parts += [f"atrim={b['trim_start']}:{b['trim_end']}", "asetpts=PTS-STARTPTS"]
            parts.append(f"loudnorm=I={b.get('lufs', -20.5)}:TP=-4:LRA=9")
            if b.get("fade_in"):
                parts.append(f"afade=t=in:st=0:d={b['fade_in']}")
            if b.get("fade_out_d"):
                parts.append(f"afade=t=out:st={b.get('fade_out_st', 0)}:d={b['fade_out_d']}")
            if b.get("delay_ms", 0) > 0:
                d = int(b["delay_ms"])
                parts.append(f"adelay={d}|{d}")
            fc_parts.append(",".join(parts) + f"[{lbl}]")
            bgm_labels.append(f"[{lbl}]")
            in_idx += 1

        if bgm_labels:
            if len(bgm_labels) > 1:
                fc_parts.append("".join(bgm_labels) + f"amix=inputs={len(bgm_labels)}:duration=longest:normalize=0,atrim=0:{duration},aformat=channel_layouts=stereo[bgm_bus]")
            else:
                fc_parts.append(f"{bgm_labels[0]}atrim=0:{duration},aformat=channel_layouts=stereo[bgm_bus]")
            if has_vo:
                fc_parts.append("[bgm_bus][vo_sc]sidechaincompress=threshold=0.04:ratio=3.6:attack=25:release=380:makeup=1.0[bgm_ducked]")
                mix_labels.append("[bgm_ducked]")
            else:
                mix_labels.append("[bgm_bus]")

        for si, s in enumerate(man.get("sfx", [])):
            cmd += ["-i", s["path"]]
            lbl = f"sfx{si}"
            parts = [f"[{in_idx}:a]aresample=44100", "aformat=channel_layouts=stereo"]
            if s.get("filter"):
                parts.append(s["filter"])
            parts.append(f"volume={s.get('volume', 0.8)}")
            d = int(s.get("delay_ms", 0))
            if d > 0:
                parts.append(f"adelay={d}|{d}")
            fc_parts.append(",".join(parts) + f"[{lbl}]")
            mix_labels.append(f"[{lbl}]")
            in_idx += 1

        fc_parts.append(
            "".join(mix_labels)
            + f"amix=inputs={len(mix_labels)}:duration=longest:normalize=0,apad=whole_dur={duration + 0.2:.2f},"
            + f"atrim=0:{duration:.3f},asetpts=PTS-STARTPTS,aformat=channel_layouts=stereo,"
            + "alimiter=limit=0.72:attack=3:release=50:level=false[aout]"
        )
        cmd += ["-filter_complex", ";".join(fc_parts), "-map", "0:v", "-map", "[aout]", "-c:a", "aac", "-ac", "2", "-ar", "44100", "-b:a", "192k"]
    else:
        cmd += ["-map", "0:v", "-an"]

    cmd += [
        "-map_metadata", "-1",
        "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
        "-movflags", "+faststart", "-shortest", str(out_mp4),
    ]
    subprocess.run(cmd, check=True)
    print(f"DONE -> {out_mp4} ({out_mp4.stat().st_size / (1024 * 1024):.2f} MB)", flush=True)


def main():
    ap = argparse.ArgumentParser(description="Parallel 2D Comic Film Auditor & Renderer")
    ap.add_argument("--project-dir", required=True)
    ap.add_argument("--page", default="index.html")
    ap.add_argument("--duration", type=float, default=120.0)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--audit", action="store_true")
    ap.add_argument("--lightning-time", type=float, default=-1.0, help="Exact trigger start time for 9-frame 30fps strip")
    ap.add_argument("--render", action="store_true")
    ap.add_argument("--patch", nargs="+", help="Targeted frame slices e.g. 740:760 2700:3120")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--audio-manifest", default="")
    ap.add_argument("--out", default="")
    args = ap.parse_args()

    project_dir = Path(args.project_dir).resolve()
    frames_dir = project_dir / "output" / "frames"
    out_mp4 = Path(args.out).resolve() if args.out else (project_dir / "output" / "film_1080p.mp4")
    audio_man = Path(args.audio_manifest).resolve() if args.audio_manifest else None
    total_frames = int(round(args.duration * args.fps))

    srv, port = start_local_server(project_dir)
    try:
        if args.audit:
            run_audit(project_dir, port, args.page, args.duration, args.fps, args.lightning_time)
        if args.render or args.patch:
            frames_dir.mkdir(parents=True, exist_ok=True)
            url = f"http://127.0.0.1:{port}/{args.page}?capture=1"
            t0 = time.time()
            if args.render:
                for old in frames_dir.glob("frame_*.jpg"):
                    old.unlink()
                chunk = total_frames // args.workers
                ranges = [(w + 1, w * chunk, total_frames if w == args.workers - 1 else (w + 1) * chunk) for w in range(args.workers)]
            else:
                ranges = [(i + 1, *map(int, s.split(":"))) for i, s in enumerate(args.patch)]
            with concurrent.futures.ProcessPoolExecutor(max_workers=args.workers) as ex:
                futs = [ex.submit(render_worker, wid, sf, ef, url, str(frames_dir), args.fps) for wid, sf, ef in ranges]
                for wid, cnt in [f.result() for f in futs]:
                    print(f"  Worker/Slice {wid} done ({cnt} frames)", flush=True)
            print(f"Frames ready in {time.time() - t0:.1f}s.", flush=True)
            encode_mp4(frames_dir, out_mp4, args.duration, args.fps, audio_man)
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()
