---
name: comic-explainer-2d-film
description: >-
  End-to-end production pipeline for viral 2D comic-stickman explainer and biography videos
  (1920x1080, 30 fps, yuv420p Rec.709, Stereo AAC) built on HTML5 Canvas 2D + SVG vector rigs,
  Audio-First ElevenLabs v4 Vietnamese narration with real 30fps RMS lip-sync, 3 original
  non-cloned Host mascot variants, dual-mode procedural lightning (7-vertex comic VS split +
  9-frame recursive midpoint storm strike with F3 Dark Dip & F4 Re-strike), 4-layer ghost
  smear slashes, parallel Playwright rendering with an embedded threaded HTTP server, and
  FFmpeg 3-act BGM sidechain ducking + frame-synced SFX. Use when the user asks to create a
  2D comic explainer video, wuxia/history/science biography short, Vui Vẻ-inspired 2D film
  with original characters, or reuse the Diệp Đỉnh Chi / Bách Lý Đông Quân 2D workflow.
---

# Comic Explainer 2D Film Pipeline (Audio-First + Dual Lightning)

A repeatable, deterministic workflow for producing broadcast-clean **Full HD 1080p (`1920×1080`, `30 fps`, `yuv420p` Rec.709, Stereo AAC)** 2D flat-cel comic storytelling videos (20 seconds to 3+ minutes) without AI-video morphing artifacts, copyright-infringing character clones, or audio/video desync.

Pairs seamlessly with `elevenlabs` (for `eleven_v4` Vietnamese voiceover), `shot-director`, `watch`, and `rea-video`.

---

## Core Design Principles (Non-Negotiable)

1. **Original Character IP Only (Anti-Cloning Rule)**:
   - NEVER copy an existing YouTube channel's mascot silhouette or color scheme (e.g., never pair a boxy head + spiky coral-pink hair + twin triangle bangs + yellow shirt + purple crossbody strap).
   - Start from one of the **3 original built-in Host variants** in [host_variants.js](./resources/host_variants.js) — `thusu` (Jade-Teal Topknot + Folding Fan), `beanie` (Burnt-Orange Cat-Corner Beanie + Navy Hoodie + Glasses), or `scarf` (Wavy Espresso Hair + Charcoal Sweater + Fluttering Crimson Scarf) — or design a fresh variant with distinct head geometry, hair, outfit, and prop.
2. **Audio-First Timeline Lock**:
   - Generate or collect voiceover **BEFORE** hardcoding scene timestamps!
   - Measure actual clip durations locally via `ffprobe`, compute exact `SCENE_BOUNDS` so total duration hits the target (`e.g. 120.00s`) at **~1.00x–1.05x natural pace**, and extract a **30fps RMS lip-sync envelope** (`LIP_SYNC`) into `src/timeline_sync.js`.
3. **2–4 Second Visual Micro-Beats**:
   - Never leave a frame static for more than 3–4 seconds. Alternate between instant **1-frame pose swaps**, 30fps `cubicOut` dossier cards, red stamp slams, corner peeks (`-34°` tilt), smooth 30fps camera push-ins, 4-layer ghost `smear_slash` dashes, and dual-mode lightning strikes.
4. **Mandatory Visual Audit Before Full Render**:
   - NEVER render 3,600 frames blindly. Always run `--audit` first and inspect the character showcase, 16-panel scene overview, and 9-frame 30fps lightning strip with `read_file`.

---

## Stage 0 — Research & Canon Lock

Before writing a single line of script for a biography, history, wuxia, or science topic:
1. Verify all canon names, places, relationships, martial arts/terms, and endings via web search (`search_web`). Never guess lore or conflate TV drama edits with novel canon without stating which version is used.
2. Break the story into **6–8 chapters** (typically 12–18 seconds per chapter for a 2-minute film).
3. Plan **character progression stages** (e.g., `youth` → `peak/immortal` → `tragic/lonely`) and supporting cast color-coding so every actor is readable at a glance in 0.2 seconds.

Read [style-and-directing.md](./references/style-and-directing.md) for the exact 6px vector ink lock, studio vs. pastel parchment vs. dark arena color hierarchy, and composition safety zones.

---

## Stage 1 — Audio-First Narration & 30fps Lip-Sync Extraction

Use [audio_first_sync.py](./scripts/audio_first_sync.py) with a scene script JSON (`scenes_script.json`):

```powershell
# Mode A: ElevenLabs eleven_v4 Vietnamese TTS (loads ELEVENLABS_API_KEY from env or .env at runtime)
python .agents\skills\comic-explainer-2d-film\scripts\audio_first_sync.py `
  --project-dir <project_dir> --script <project_dir>\scenes_script.json --duration 120 --tts-elevenlabs

# Mode B: Free / User-recorded local MP3 files (0 API credits!)
python .agents\skills\comic-explainer-2d-film\scripts\audio_first_sync.py `
  --project-dir <project_dir> --script <project_dir>\scenes_script.json --duration 120 --local-audio
```

Critical ElevenLabs v4 rules (also read the `elevenlabs` skill before calling API):
- Always call `POST https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_128` with `model_id: "eleven_v4"`, `language_code: "vi"`, and a Free-compatible preset voice (e.g., Brian `nPczCjzI2devNBz1zQrb`, George `JBFqnCBsd6RMkjVDRZzb`, Daniel `onwK4e9ZLuTAKqWW03F9`, Sarah `EXAVITQu4vr4xnSDxMaL`).
- Generate **1 clip per scene** (~210–280 Vietnamese chars per 13–16s scene -> ~1,900 chars total for 2 minutes). Cache MP3s on disk so re-runs spend **0 extra credits**.
- Never hardcode or print API keys; check `/v1/user/subscription` before & after and report actual settled usage.
- Outputs generated automatically:
  - `output/voiceover/voiceover_master.wav` (exact target duration, `-16 LUFS`, stereo 44.1 kHz)
  - `output/voiceover/timings.json` (exact `start`, `end`, `place_at`, `eff_dur`, `tempo`)
  - `src/timeline_sync.js` (`SCENE_BOUNDS`, proportional `SUBTITLES`, and 30fps RMS `LIP_SYNC` array)

---

## Stage 2 — Scaffold Project & Build 2D Vector Cast + 8-Scene Engine

Create `<workspace>/projects/<slug>-2d/` and copy starter modules from `resources/`:
- [vfx_core.js](./resources/vfx_core.js) → `src/vfx.js` (seeded PRNG, easing, damped shake, cached watercolor/storm/ink-wash/snowy backgrounds, **Mode 1 Comic Red VS Lightning**, **Mode 2 Exact 9-Frame Recursive Midpoint Lightning** in `cyan`/`gold`/`crimson`, additive martial/energy aura, rain/snow/petals/motes, 9-frame white flash transition, comic titles, red stamp, and **auto-fit subtitle bar**).
- [host_variants.js](./resources/host_variants.js) → `src/host_variants.js` (all 3 original Host variants `thusu`, `beanie`, `scarf` with live `mouthOpen` lip-sync and dark-background white/cyan sticker rim!).
- Create `src/cast.js` for story-specific characters (sharing the `6px` `#0A0806` ink lock + `makeLimbStroker(ctx, darkBg)` so thin stickman limbs NEVER vanish on dark storm/arena backgrounds!).
- Create `index.html` (`1920×1080` `#stage` canvas) and `src/film_main.js` reading `SCENE_BOUNDS`, `SUBTITLES`, and `LIP_SYNC` from `./timeline_sync.js`.

Read [vfx-and-lightning-spec.md](./references/vfx-and-lightning-spec.md) and [audio-lipsync-and-gotchas.md](./references/audio-lipsync-and-gotchas.md) BEFORE writing scenes — they prevent every real bug discovered in production (IEEE-754 off-by-one frame shift, camera-shake edge bands, zoomed title drift, long subtitle clipping, and dark-background floating shoes).

### Required Harness Hooks in `src/film_main.js`
- `window.__setTime = (t) => renderFrame(t);`
- `window.__duration = DURATION;`
- `window.__fps = 30;`
- `window.__ready = true;` (set AFTER initial `renderFrame(0)` completes)
- Support `?showcase=1` (draws character lineup + Host variants sheet) and `?capture=1` (disables internal `requestAnimationFrame` loop for deterministic frame stepping).

---

## Stage 3 — Mandatory Visual Audit Gate (`--audit`)

Run the embedded-server visual audit first (takes ~10–15 seconds, zero external server scripts needed!):

```powershell
python .agents\skills\comic-explainer-2d-film\scripts\render_2d_film.py `
  --project-dir <project_dir> --audit --lightning-time <scene_bolt_t0>
```

Visually inspect ALL THREE generated sheets using `read_file`:
1. `output/audit/cast_showcase.jpg` — Verify original Host silhouette, distinct cast silhouettes, zero weapon/label overlap.
2. `output/audit/audit_overview_16.jpg` — Inspect all 8 scenes across 16 panels: Frame 0 poster balance, dossier card padding, red stamp placement, palace/prop clearance, subtitle bar breathing room, dark-scene sticker rims, and zoom-safe title spacing.
3. `output/audit/audit_lightning_30fps.jpg` — Verify the exact 9-frame lightning anatomy (`F0` pre-glow → `F1–F2` 3-layer glow + controlled `<=0.26` tint flash → `F3` Dark Dip → `F4` Re-strike → `F5–F8` afterglow decay, with grand titles appearing at `F7+` so text never crosses the bolt trunk).

Fix ANY spotted defect and re-run `--audit` until 100% clean.

---

## Stage 4 — Parallel Full HD Render & Broadcast Audio Mixing (`--render` / `--patch`)

Render all frames across 4 parallel headless Chromium workers and encode Rec.709 H.264 + sidechain-ducked Stereo AAC:

```powershell
python .agents\skills\comic-explainer-2d-film\scripts\render_2d_film.py `
  --project-dir <project_dir> --render --workers 4 `
  --audio-manifest <project_dir>\audio_mix.json --out <project_dir>\output\<slug>_1080p.mp4
```

- Typical speed on Windows (4 workers): ~20 seconds for 600 frames (20s), ~2.3 minutes for 3,600 frames (2 min).
- Need to fix a specific visual slice after full render? Use `--patch 740:760 2700:3120` to re-render ONLY those frame ranges and re-mux in ~30 seconds without redoing all 3,600 frames!

---

## Stage 5 — Final Technical Verification & Honest Delivery

Always run `ffprobe` + `ffmpeg -af volumedetect` on the final MP4 and spot-check 2 climax frames from `output/frames/` via `read_file`:

1. **Video spec**: `h264`, `1920×1080`, `yuv420p`, `color_range=tv`, `color_space=bt709`, `color_transfer=bt709`, `color_primaries=bt709`, `30/1 fps`, exact `nb_frames = duration * 30`, exact `duration`, zero stray `bin_data` streams (`-map_metadata -1`).
2. **Audio spec**: `aac`, `44100 Hz`, `2 channels (stereo)`, `mean_volume ≈ -16 to -18.5 dB`, `max_volume <= -0.9 dB` (achieved via `alimiter=limit=0.72:attack=3:release=50:level=false` + `apad=whole_dur=<D+0.2>,atrim=0:<D>`).
3. **Honest reporting**: Report settled ElevenLabs credits before/after (if used), and clearly distinguish technical verification (decoding, duration, loudness, visual frame audits) from human listening review of Vietnamese pronunciation/emotion.
