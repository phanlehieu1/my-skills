import argparse
import concurrent.futures
import json
import subprocess
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright


def launch_page(p, url, width, height):
    browser = p.chromium.launch(
        headless=True,
        args=[
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
            "--enable-webgl",
            "--ignore-gpu-blocklist",
            "--no-sandbox",
        ],
    )
    context = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=1)
    page = context.new_page()

    errors = []

    def on_console(msg):
        if msg.type == "error":
            print(f"[console.error] {msg.text}", flush=True)
            errors.append(f"[console.{msg.type}] {msg.text}")

    def on_pageerror(err):
        print(f"[pageerror] {err}", flush=True)
        errors.append(f"[pageerror] {err}")

    page.on("console", on_console)
    page.on("pageerror", on_pageerror)

    page.goto(url, wait_until="load", timeout=60000)
    page.wait_for_function("() => window.__ready === true", timeout=60000)
    page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
    return browser, page, errors


def present_time(page, t, wait_two=False):
    page.evaluate("(t) => window.__setTime(t)", t)
    if wait_two:
        page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
    else:
        page.evaluate("() => new Promise(r => requestAnimationFrame(r))")


def default_audit_times(duration, scenes=6):
    seg = duration / scenes
    times = []
    for i in range(scenes):
        base = i * seg
        times.append(round(0.0 if i == 0 else base + seg * 0.15, 2))
        times.append(round(base + seg * 0.55, 2))
        times.append(round(base + seg * 0.86, 2))
    return times


def run_audit(url, project_dir, duration, width, height, audit_times):
    audit_dir = project_dir / "output" / "film_audit"
    audit_dir.mkdir(parents=True, exist_ok=True)
    if not audit_times:
        audit_times = default_audit_times(duration)

    telemetry = []
    shot_files = []
    with sync_playwright() as p:
        browser, page, errors = launch_page(p, url, width, height)
        for idx, t in enumerate(audit_times):
            stats = page.evaluate("(t) => (window.__auditCurrent ? window.__auditCurrent(t) : (window.__setTime(t), {}))", t)
            if not isinstance(stats, dict):
                stats = {"result": stats}
            stats["global_t"] = t
            telemetry.append(stats)
            page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
            sp = audit_dir / f"shot_{idx:02d}_{t:05.1f}s.jpg"
            page.screenshot(path=str(sp), type="jpeg", quality=92)
            shot_files.append(sp)
        browser.close()

    (audit_dir / "film_telemetry.json").write_text(
        json.dumps({"errors": errors, "samples": telemetry}, indent=2), encoding="utf-8"
    )
    print("=== AUDIT TELEMETRY ===")
    print(json.dumps({"console_errors": errors, "samples": telemetry}, indent=2))

    # Build 3x3 contact sheets in batches of 9
    for grid_idx in range(0, len(shot_files), 9):
        batch = shot_files[grid_idx : grid_idx + 9]
        if len(batch) < 9:
            continue
        cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
        for bf in batch:
            cmd += ["-i", str(bf)]
        fc = (
            "".join(f"[{k}:v]scale=640:360[v{k}];" for k in range(9))
            + "[v0][v1][v2]hstack=3[r0];"
            + "[v3][v4][v5]hstack=3[r1];"
            + "[v6][v7][v8]hstack=3[r2];"
            + "[r0][r1][r2]vstack=3"
        )
        out_grid = audit_dir / f"audit_grid_{grid_idx // 9 + 1}.jpg"
        cmd += ["-filter_complex", fc, str(out_grid)]
        subprocess.run(cmd, check=True)
        print(f"Saved contact sheet: {out_grid}")

    if errors:
        print("ERRORS FOUND:", errors)
        sys.exit(1)


def render_worker(worker_id, start_frame, end_frame, url, frames_dir_str, fps, width, height):
    frames_dir = Path(frames_dir_str)
    missing = [
        f
        for f in range(start_frame, end_frame)
        if not ((frames_dir / f"frame_{f:04d}.jpg").exists() and (frames_dir / f"frame_{f:04d}.jpg").stat().st_size > 4000)
    ]
    if not missing:
        print(f"[Worker {worker_id}] All {end_frame - start_frame} frames already present (skipped).", flush=True)
        return worker_id, 0, 0.0

    time.sleep((worker_id - 1) * 0.8)
    t0 = time.time()
    total_missing = len(missing)
    with sync_playwright() as p:
        browser, page, errors = launch_page(p, url, width, height)
        present_time(page, missing[0] / float(fps), wait_two=True)
        for idx, frame_idx in enumerate(missing):
            t = frame_idx / float(fps)
            present_time(page, t, wait_two=(idx == 0))
            out_path = frames_dir / f"frame_{frame_idx:04d}.jpg"
            page.screenshot(path=str(out_path), type="jpeg", quality=95)
            if (idx + 1) % 150 == 0 or idx == total_missing - 1:
                print(f"[Worker {worker_id}] {idx + 1}/{total_missing} frames ({time.time() - t0:.1f}s)", flush=True)
        browser.close()
    if errors:
        raise RuntimeError(f"Worker {worker_id} browser errors: {errors}")
    return worker_id, total_missing, time.time() - t0


def run_render(url, project_dir, duration, fps, width, height, workers, clean, output_name):
    out_dir = project_dir / "output"
    frames_dir = out_dir / "film_frames"
    frames_dir.mkdir(parents=True, exist_ok=True)
    out_dir.mkdir(parents=True, exist_ok=True)

    if clean:
        removed = 0
        for old_f in frames_dir.glob("frame_*.jpg"):
            old_f.unlink()
            removed += 1
        print(f"Cleaned {removed} cached frames from {frames_dir}.", flush=True)

    total_frames = int(round(duration * fps))
    chunk = total_frames // workers
    ranges = []
    for w in range(workers):
        sf = w * chunk
        ef = total_frames if w == workers - 1 else (w + 1) * chunk
        ranges.append((w + 1, sf, ef))

    t0 = time.time()
    print(f"Launching {workers} parallel Playwright workers for {total_frames} frames ({duration}s @ {fps}fps)...", flush=True)
    with concurrent.futures.ProcessPoolExecutor(max_workers=workers) as ex:
        futs = [
            ex.submit(render_worker, wid, sf, ef, url, str(frames_dir), fps, width, height)
            for wid, sf, ef in ranges
        ]
        for f in concurrent.futures.as_completed(futs):
            wid, cnt, dur = f.result()
            print(f"  Worker {wid} finished {cnt} frames in {dur:.1f}s", flush=True)

    video_out = out_dir / output_name
    print(f"All {total_frames} frames captured in {time.time() - t0:.1f}s. Encoding HD Rec.709 MP4...", flush=True)

    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "warning",
            "-framerate", str(fps),
            "-i", str(frames_dir / "frame_%04d.jpg"),
            "-f", "lavfi", "-i", f"anullsrc=r=44100:cl=stereo:d={duration}",
            "-map", "0:v", "-map", "1:a",
            "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
            "-c:v", "libx264", "-preset", "medium", "-crf", "18",
            "-pix_fmt", "yuv420p",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
            "-movflags", "+faststart",
            "-c:a", "aac", "-ac", "2", "-b:a", "192k",
            "-shortest",
            str(video_out),
        ],
        check=True,
    )
    print(f"DONE! Video saved to: {video_out} ({video_out.stat().st_size / (1024 * 1024):.2f} MB)")


def main():
    parser = argparse.ArgumentParser(description="Audit and parallel-render a Three.js stick-figure 3D film.")
    parser.add_argument("--project-dir", required=True, help="Project folder containing film.html and output/")
    parser.add_argument("--url", default="http://127.0.0.1:8125/film.html?capture=1")
    parser.add_argument("--duration", type=float, default=120.0)
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--width", type=int, default=1280)
    parser.add_argument("--height", type=int, default=720)
    parser.add_argument("--workers", type=int, default=6)
    parser.add_argument("--output-name", default="film_hd.mp4")
    parser.add_argument("--audit-times", default="", help="Optional comma-separated seconds for audit screenshots")
    parser.add_argument("--audit", action="store_true")
    parser.add_argument("--render", action="store_true")
    parser.add_argument("--clean", action="store_true", help="Delete cached frames before full render")
    args = parser.parse_args()

    project_dir = Path(args.project_dir).resolve()
    audit_times = [float(x.strip()) for x in args.audit_times.split(",") if x.strip()] if args.audit_times else []

    if args.audit:
        run_audit(args.url, project_dir, args.duration, args.width, args.height, audit_times)
    if args.render:
        run_render(args.url, project_dir, args.duration, args.fps, args.width, args.height, args.workers, args.clean, args.output_name)
    if not args.audit and not args.render:
        parser.print_help()


if __name__ == "__main__":
    main()
