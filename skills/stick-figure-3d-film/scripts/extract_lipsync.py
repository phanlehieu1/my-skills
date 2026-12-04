import argparse
import math
import struct
import subprocess
from pathlib import Path


def extract_envelope(audio_path: Path, step_s: float = 0.1):
    sample_rate = 8000
    p = subprocess.run(
        [
            "ffmpeg", "-v", "error",
            "-i", str(audio_path),
            "-ac", "1", "-ar", str(sample_rate),
            "-f", "s16le", "-",
        ],
        capture_output=True,
        check=True,
    )
    samples = struct.unpack("<" + "h" * (len(p.stdout) // 2), p.stdout)
    duration = len(samples) / float(sample_rate)
    step = max(1, int(round(sample_rate * step_s)))
    rms = []
    for i in range(0, len(samples), step):
        seg = samples[i : i + step]
        if not seg:
            continue
        rms.append(math.sqrt(sum(s * s for s in seg) / len(seg)))
    peak = max(rms) or 1.0
    env = [round(r / peak, 2) for r in rms]
    return duration, env


def main():
    parser = argparse.ArgumentParser(description="Extract 0.1s RMS lip-sync envelope for Three.js setSpeaking(amt).")
    parser.add_argument("audio_file", help="Path to MP3/WAV/OGG dialogue clip")
    parser.add_argument("--step", type=float, default=0.1, help="Bin width in seconds (default: 0.1)")
    parser.add_argument("--start", type=float, default=0.0, help="Scene-local cue time in seconds")
    args = parser.parse_args()

    audio_path = Path(args.audio_file).resolve()
    dur, env = extract_envelope(audio_path, args.step)
    rate = round(1.0 / args.step, 2)

    print(f"// File: {audio_path.name} (duration = {dur:.3f}s)")
    print(f"const SPEECH_START = {args.start:.2f};")
    print(f"const SPEECH_DUR = {dur:.3f};")
    print(f"const SPEECH_ENV = {env};")
    print(
        f"""
function sampleSpeechEnv(localT) {{
  const dt = localT - SPEECH_START;
  if (dt < 0 || dt >= SPEECH_DUR) return 0;
  const fIdx = dt * {rate};
  const i0 = Math.floor(fIdx);
  const i1 = Math.min(SPEECH_ENV.length - 1, i0 + 1);
  const v = lerp(SPEECH_ENV[i0] || 0, SPEECH_ENV[i1] || 0, fIdx - i0);
  return v > 0.12 ? Math.min(1.0, v * 1.08) : 0.0;
}}"""
    )


if __name__ == "__main__":
    main()
