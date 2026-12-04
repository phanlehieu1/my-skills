---
name: stick-figure-3d-film
description: >-
  End-to-end production pipeline for animated 3D stick-figure films (Vietnamese history,
  biography, folklore, or knowledge storytelling) built with Three.js, headless Playwright
  parallel rendering, FFmpeg HD Rec.709 encoding, voiceover & real-envelope lip-sync,
  100% free CC0/CC-BY BGM & real SFX mixing with sidechain ducking, and an independent
  Blind QA review loop (watch + rea-video + shot-director). Use when the user asks to
  create a 3D stick-figure video, historical animated short, multi-scene Three.js film,
  or reuse the Nguyễn Ánh 3D film workflow for a new topic.
---

# Stick-Figure 3D Film Pipeline

A repeatable, project-local production workflow for turning any story or historical topic into a polished, voiced, sound-designed 3D stick-figure film (`1280×720`, 30 fps, `yuv420p` Rec.709, Stereo AAC) without paid SFX/BGM subscriptions or fragile AI-video morphing.

Pairs naturally with the project-local `shot-director`, `threejs-*`, `watch`, and `rea-video` skills.

---

## Stage 0 — Brief & Mandatory 10-Second Preview Gate

Before building a full multi-scene film:

1. **Pin down the brief**: topic/era, target duration (e.g., 60s, 120s, 180s), chapter breakdown (~15–20s per scene, 2–3 shots per scene), language/accent for narration + any character dialogue lines, and desired mood.
2. **Build and render a 10-second preview first** (1 iconic scene, 2 shots) to confirm:
   - Character rig proportions, costume palette, and facial expressiveness.
   - Lighting mood, sky/water shaders, and HUD typography.
   - Camera pacing and framing (using `shot-director`).
3. Wait for user approval on the 10s visual style before investing in all remaining chapters.

---

## Stage 1 — Scaffold Project from Verified Resources

Create a clean project directory (e.g., `<workspace>/<project-slug>-3d/`) and copy the battle-tested starter modules from this skill:

- [rig.js](./resources/rig.js) → `src/rig.js` — Articulated 3D stick-figure rig with analytical 2-bone arm IK, exact foot grounding (`snapFeetToY` / `snapFeetToLocalY`), gravity-draped vertex-animated cloth cape, speaking mouth (`setSpeaking`), elder beard, sword sheath/draw rig, and modular costume presets.
- [scene_utils.js](./resources/scene_utils.js) → `src/scene_utils.js` — Directional twilight sky dome (`horizonOpposite`), animated water shader, single-sided smooth lofted boat/warship hull builders, symmetrical concave Vietnamese imperial hipped roof (`buildImperialHippedRoofGeometry`), and curved coconut palm builder.
- [textures.js](./resources/textures.js) → `src/textures.js` — Procedural `CanvasTexture` generators (wood, fabric, imperial brocade robe, stone tiles, glazed yellow roof tiles, antique map, plaques, banners, lanterns, soft smoke).
- [serve_threaded.py](./scripts/serve_threaded.py) → multi-threaded static server (mandatory for parallel Playwright rendering — single-threaded `http.server` times out under 6 workers).

### Required Harness Hooks in `film.html` & `src/film_main.js`

- **Typography**: For Vietnamese double-diacritics (`Ế`, `Ễ`, `Ổ`, `Ặ`), NEVER use `Georgia` (broken diacritic kerning on Windows). Use `"Times New Roman", Cambria, "Segoe UI", serif` for titles and `"Segoe UI", system-ui, sans-serif` for subtitles/eyebrows.
- **HUD contrast**: Put a soft feathered dark radial gradient scrim behind `#title-card` (bottom-left) and `#closing-card` (upper-center dusky sky, never overlapping crowns or bright sun glare).
- **Deterministic frame stepping**: Expose on `window`:
  - `window.__DURATION` (total seconds)
  - `window.__setTime(t)` → updates active chapter, HUD fades, calls `renderer.render(scene, camera)` **and** `renderer.getContext().finish()` (prevents blank/white initial frames in SwiftShader!).
  - `window.__auditCurrent(t)` → renders `t` and returns JSON grounding/IK clearance telemetry.
  - `window.__ready = true` once all chapters are constructed.
- **Frame 0 Poster Rule**: Never fade up from black on `t = 0.0` (keep Frame 0 open and well-composed for thumbnails); use smooth `0.38s` dip-to-dark between chapters and a `1.1s` fade-out at the final second.

---

## Stage 2 — Build Multi-Scene 3D Choreography

Read [architecture-and-gotchas.md](./references/architecture-and-gotchas.md) BEFORE writing scenes — it documents every real geometry, normal-winding, IK-reach, roof-shear, and rigging pitfall eliminated during production.

Key non-negotiables per scene:
- **Camera choreography**: Follow `shot-director` (max 1 main move per shot, clear start→end holds, scale rulers in wides, consistent screen direction).
- **Grounding**: Call `snapFeetToY(SURFACE_Y)` (or `snapFeetToLocalY` when parented to a pitching boat/vehicle) every frame after posing legs.
- **Prop grip IK**: Attach an empty `THREE.Object3D` grip marker directly to the prop (oar, spear, sword hilt, war piece), call `updateMatrixWorld(true)`, and pass `marker.getWorldPosition(tmpV)` into `solveArmIK` for `0.000 m` alignment.
- **Dialogue lip-sync**: When a character speaks a real audio clip, run [extract_lipsync.py](./scripts/extract_lipsync.py) on the audio file to extract its 0.1s RMS envelope and feed the interpolated value to `char.setSpeaking(amt)` plus subtle head emphasis nods.

---

## Stage 3 — Mandatory Visual Audit Gate (Before Full Render)

NEVER launch a 3,600-frame render blindly. Run a fast audit first:

```powershell
$srv = Start-Process python -ArgumentList '.agents\skills\stick-figure-3d-film\scripts\serve_threaded.py','8125','<project_dir>' -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 1
try {
  python .agents\skills\stick-figure-3d-film\scripts\render_pipeline.py --audit --project-dir <project_dir> --duration 120 --url http://127.0.0.1:8125/film.html?capture=1
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
```

Verify BOTH telemetry AND pixels:
1. Telemetry JSON shows `"console_errors": []` and `footGap_m ≈ 0.000` on every character.
2. Visually inspect BOTH contact sheets (`audit_grid_1.jpg`, `audit_grid_2.jpg`) AND full-res `1280×720` shots of any complex interaction (boats, props, roofs, speaking close-ups, closing card) using `read_file`. Fix every defect before proceeding.

---

## Stage 4 — Parallel HD Render (`yuv420p` Rec.709)

Run 6 parallel Playwright workers (`--clean` deletes stale cached frames before re-rendering; omit `--clean` to resume an interrupted run):

```powershell
$srv = Start-Process python -ArgumentList '.agents\skills\stick-figure-3d-film\scripts\serve_threaded.py','8125','<project_dir>' -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 1
try {
  python .agents\skills\stick-figure-3d-film\scripts\render_pipeline.py --render --clean --workers 6 --project-dir <project_dir> --duration 120 --output-name <film_slug>.mp4 --url http://127.0.0.1:8125/film.html?capture=1
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
```

The script automatically launches Chromium with SwiftShader flags (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`) and encodes standard HD TV-range **`yuv420p` Rec.709** (`-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv`).

---

## Stage 5 — Voiceover, Lip-Sync & Free BGM/SFX Soundscape

Read [free-audio-sources.md](./references/free-audio-sources.md) for the exact free CC0/CC-BY asset strategy and broadcast mixing parameters.

1. **Voiceover & Character Dialogue**:
   - Write chapter narration timed cleanly to fit inside each chapter slot (`voice_cue_s = chapter_start + 1.2s`, leaving `2–4s` breathing room at chapter ends or for character dialogue).
   - If the user has an ElevenLabs free API key: note that Free API keys only support premade voices (`402 paid_plan_required` on Voice Library); regional voices (e.g., Southern Vietnamese `Tâm` / `Hao`) can be generated via ElevenLabs Web UI or supplied directly by the user as MP3s.
   - **Never spend ElevenLabs credits on BGM or SFX.**
2. **Real Lip-Sync Extraction**:
   ```powershell
   python .agents\skills\stick-figure-3d-film\scripts\extract_lipsync.py <dialogue.mp3>
   ```
   Embed the printed `SPEECH_ENV` array in the scene file before rendering (or re-render only that chapter's frames!).
3. **100% Free BGM & Real SFX**:
   - Download royalty-free CC-BY BGM (Incompetech) + CC0/Public Domain/CC-BY real SFX (Wikimedia Commons official API + OpenGameArt CC0 packs) via [fetch_free_audio.py](./scripts/fetch_free_audio.py).
   - Always inspect SFX envelopes before trimming (e.g., trim salute cannon clips strictly to the blast window `0.0–2.3s` before any trailing bugle/noise).
4. **4-Stem Broadcast Mastering (`-c:v copy` — takes ~20s, zero re-render!)**:
   - Stem 1: Combined Stereo Voiceover (`loudnorm I=-16 / -15 dB` for dialogue, `highpass=75`).
   - Stem 2: Multi-Act BGM Score (`loudnorm I=-18.5 / -18.0`, smooth crossfades at act transitions).
   - Stem 3: Scene-by-Scene Real SFX (crossfaded `1.2s` across scene cuts + frame-synced spot SFX).
   - Master Bus: Voice-keyed `sidechaincompress` on BGM (`threshold=0.022:ratio=3.5:attack=65:release=600`) and gentle ducking on SFX (`threshold=0.020:ratio=2.4`), finished with **`alimiter=limit=0.82:attack=3:release=50:level=false`** → Stereo AAC 192 kbps (`max_volume <= -1.5 dB`, zero clipping!).
   - Generate synchronized `.srt` subtitles + `CREDITS_AUDIO.txt` with CC-BY/CC0 attributions.

---

## Stage 6 — Independent Blind QA Review & Final Verification

Read [blind-qa-checklist.md](./references/blind-qa-checklist.md) for the full Blind QA subagent prompt and verification commands.

1. Spawn a fresh `self` subagent (`Blind Video QA Reviewer`) given **ONLY the final MP4 path** (zero hints about known or suspected flaws) instructed to run `watch.py`, `rea-video` (`decompose` + `tiles`), and `shot-director/references/review.md`, and extract native `1280×720` zooms of every anomaly.
2. Report the reviewer's raw findings transparently to the user.
3. Fix every blocker and major issue across code/scenes, re-run Stage 3 visual audit, re-render changed frames (or `--clean`), remux audio (`-c:v copy`), and run final verification:
   - `ffprobe`: confirm `h264`, `yuv420p`, `bt709`, `tv`, `30/1 fps`, exact frame count, `aac` `channels=2` (`stereo`).
   - `ffmpeg -af volumedetect`: confirm `mean_volume` around `-20` to `-18 dB` and `max_volume <= -1.0 dB` (zero clipping).
   - Extract a 6-frame verification strip directly from the final MP4 and inspect visually with `read_file`.
