**English** | [Tiếng Việt](README.vi.md)

# my-skills

A reusable library of production-tested **AI Agent Skills** designed for **Antigravity**, **Codex**, and **Claude Code**.

Each skill packages an end-to-end workflow (`SKILL.md`), battle-tested engineering references, automation CLI scripts, and deterministic starter modules so an AI agent can build repeatable media pipelines from scratch without hallucinating architecture or repeating production bugs.

## Repository Layout

```text
my-skills/
├── README.md                 # English documentation
├── README.vi.md              # Vietnamese documentation
├── LICENSE                   # MIT License
└── skills/
    ├── stick-figure-3d-film/
    │   ├── SKILL.md          # 6-stage 3D film workflow & activation guide
    │   ├── references/       # Geometry/rigging gotchas, free audio sources, Blind QA protocol
    │   ├── scripts/          # Threaded HTTP server, parallel render pipeline, lip-sync & free audio fetcher
    │   └── resources/        # Three.js rig (2-bone IK + cloth cape), scene utilities, procedural CanvasTextures
    └── comic-explainer-2d-film/
        ├── SKILL.md          # 5-stage Audio-First 2D explainer workflow & activation guide
        ├── references/       # Directing/style spec, dual-mode lightning VFX spec, audio/lip-sync gotchas
        ├── scripts/          # Audio-First TTS/local sync + embedded-server parallel render & patch pipeline
        └── resources/        # 3 original Host mascot variants + deterministic seeded VFX & lightning core
```

## Available Skills

| Skill | Output Spec | Core Pipeline Highlights | Entrypoint |
|---|---|---|---|
| `stick-figure-3d-film` | `1280×720` (HD), 30 fps, H.264 `yuv420p` Rec.709 (TV range), Stereo AAC 192 kbps | Three.js articulated 3D stick-figure rig (analytical 2-bone arm IK, foot grounding, cloth cape), 6-worker Playwright SwiftShader parallel rendering, 0.1s RMS dialogue lip-sync, 100% free CC0/CC-BY BGM & real SFX with 4-stem `sidechaincompress` mastering, and independent Blind QA review loop. | [`skills/stick-figure-3d-film/SKILL.md`](./skills/stick-figure-3d-film/SKILL.md) |
| `comic-explainer-2d-film` | `1920×1080` (Full HD), 30 fps, H.264 `yuv420p` Rec.709 (TV range), Stereo AAC 44.1 kHz | HTML5 Canvas 2D + vector ink rigs (`6px` `#0A0806`), Audio-First timeline lock (ElevenLabs `eleven_v4` Vietnamese TTS with MP3 caching or local MP3s) + 30 fps RMS lip-sync, 3 original non-cloned Host variants, dual-mode procedural lightning & 4-layer `smear_slash` VFX, embedded-server parallel `--render`/`--patch`, and 3-act BGM sidechain ducking. | [`skills/comic-explainer-2d-film/SKILL.md`](./skills/comic-explainer-2d-film/SKILL.md) |

---

### 1. `stick-figure-3d-film`

End-to-end pipeline for animated **3D stick-figure films** (history, biography, folklore, or knowledge storytelling) without paid SFX/BGM subscriptions or fragile AI-video morphing.

- **Mandatory Preview & Audit Gates**: Starts with a 10-second visual preview gate before full chapter production, followed by a pre-render `--audit` pass verifying `"console_errors": []`, `footGap_m ≈ 0.000` grounding telemetry, contact sheets, and native `1280×720` stills.
- **Verified Three.js Modules (`resources/`)**:
  - `rig.js`: Articulated stick-figure rig with analytical 2-bone arm IK (`solveArmIK`), world/local foot grounding (`snapFeetToY` / `snapFeetToLocalY`), vertex-animated gravity cloth cape, speaking mouth (`setSpeaking`), elder beard, sword sheath/draw rig, and modular costume presets.
  - `scene_utils.js`: Directional twilight sky dome, animated water shader, smooth lofted boat/warship hull builders, symmetrical concave Vietnamese imperial hipped roof builder, and curved palm geometry.
  - `textures.js`: Procedural `CanvasTexture` generators (wood, fabric, brocade robe, stone tiles, glazed roof tiles, antique map, plaques, banners, lanterns, soft smoke).
- **Parallel Headless Rendering (`scripts/`)**: `serve_threaded.py` + `render_pipeline.py` drive 6 parallel Playwright Chromium workers with SwiftShader (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`), deterministic `window.__setTime(t)` stepping with `gl.finish()`, resumable frame rendering, and TV-range `yuv420p` Rec.709 H.264 encoding.
- **Real Lip-Sync & 100% Free Audio**: `extract_lipsync.py` computes a 0.1s RMS speech envelope from dialogue audio; `fetch_free_audio.py` fetches CC-BY BGM (Incompetech) and CC0/Public Domain/CC-BY real SFX (Wikimedia Commons API + OpenGameArt). Broadcast 4-stem mastering remuxes with `-c:v copy`, voice-keyed `sidechaincompress` ducking, and `alimiter` (`limit=0.82`, `level=false`, `max_volume <= -1.0 dB`, zero clipping), plus `.srt` subtitles and `CREDITS_AUDIO.txt`.
- **Independent Blind QA**: Protocol for handing only the final MP4 to a fresh reviewer subagent using `watch`, `rea-video`, and `shot-director`, followed by `ffprobe` and `volumedetect` verification.

### 2. `comic-explainer-2d-film`

Deterministic **Audio-First** pipeline for **Full HD 1080p 2D flat-cel comic explainers and biographies** built on HTML5 Canvas 2D and vector rigs.

- **Original Character IP (`resources/host_variants.js`)**: Enforces an anti-cloning design rule and ships 3 distinct original Host mascot variants — `thusu` (Jade-Teal Topknot + Folding Fan), `beanie` (Burnt-Orange Cat-Corner Beanie + Navy Hoodie + Glasses), and `scarf` (Wavy Espresso Hair + Charcoal Sweater + Crimson Scarf) — each with live `mouthOpen` lip-sync and dark-scene sticker rims (`makeLimbStroker`).
- **Audio-First Timeline Lock (`scripts/audio_first_sync.py`)**: Generates or ingests voiceover **before** locking scene timestamps:
  - **Mode A**: ElevenLabs `eleven_v4` Vietnamese TTS (`POST /v1/text-to-dialogue`) loading `ELEVENLABS_API_KEY` at runtime from environment or local `.env` (never hardcoded or logged), with on-disk MP3 caching and before/after subscription usage checks.
  - **Mode B**: User-recorded or local MP3 files (zero API credits).
  - Measures clip lengths via `ffprobe`, produces a `-16 LUFS` stereo `voiceover_master.wav`, and exports `SCENE_BOUNDS`, proportional `SUBTITLES`, and a 30 fps smoothed RMS `LIP_SYNC` array to `src/timeline_sync.js`.
- **Deterministic VFX & Dual-Mode Lightning (`resources/vfx_core.js`)**: Seeded PRNG (`mulberry32`) guarantees byte-identical parallel worker boundaries and includes:
  - **Mode 1 — Comic VS Split Bolt**: Diagonal red-orange zigzag polygon (`#0A0806` `10px` stroke) with 4-frame top-down wipe, character recoil, and damped camera shake.
  - **Mode 2 — Exact 9-Frame Storm Strike**: 5-depth recursive midpoint displacement + 3 deterministic branches in `cyan`/`gold`/`crimson` with a 3-layer additive glow stack, controlled `<=0.26` ambient tint wash, **F3 Dark Dip**, and **F4 80% Re-strike**.
  - **Motion & Framing Utilities**: 4-layer ghost `smear_slash` dashes, additive martial/energy aura, 9-frame white flash transitions, 30px shake-overscan discipline, and auto-fit subtitle bar.
- **Embedded-Server Render, Audit & Patching (`scripts/render_2d_film.py`)**: Embeds a local `ThreadingHTTPServer` with explicit JS MIME handling, runs a mandatory 3-sheet `--audit` gate (`cast_showcase.jpg`, `audit_overview_16.jpg`, `audit_lightning_30fps.jpg`), renders across 4 parallel headless Chromium workers (`--render`), supports fast targeted frame-range re-renders (`--patch 740:760 2700:3120`), and mixes 3-act BGM with voice-keyed `sidechaincompress`, frame-synced SFX, `alimiter` (`limit=0.72`, `level=false`), and `-map_metadata -1` clean Rec.709 output.

---

## Prerequisites

Depending on which skill you run, the automation scripts expect standard local tooling on your `PATH`:

- **Python 3.10+** (standard library) + **Playwright** (`pip install playwright`, then `playwright install chromium`)
- **FFmpeg & `ffprobe`**
- *(Optional, for `comic-explainer-2d-film` Mode A TTS)* An ElevenLabs API key provided at runtime via `ELEVENLABS_API_KEY` in your shell environment or a gitignored `.env` file

## Installation & Usage

### Option 1: Copy into a Project (Project-Local — Recommended)

**Windows (PowerShell):**

```powershell
git clone https://github.com/phanlehieu1/my-skills.git
New-Item -ItemType Directory -Force -Path <new-project>\.agents\skills | Out-Null
Copy-Item -Recurse my-skills\skills\stick-figure-3d-film <new-project>\.agents\skills\
Copy-Item -Recurse my-skills\skills\comic-explainer-2d-film <new-project>\.agents\skills\
```

**macOS / Linux (Bash):**

```bash
git clone https://github.com/phanlehieu1/my-skills.git
mkdir -p <new-project>/.agents/skills
cp -r my-skills/skills/stick-figure-3d-film <new-project>/.agents/skills/
cp -r my-skills/skills/comic-explainer-2d-film <new-project>/.agents/skills/
```

### Option 2: Install via `skills` CLI

**Windows (PowerShell):**

```powershell
npx skills add https://github.com/phanlehieu1/my-skills --skill stick-figure-3d-film
npx skills add https://github.com/phanlehieu1/my-skills --skill comic-explainer-2d-film
```

**macOS / Linux (Bash):**

```bash
npx skills add https://github.com/phanlehieu1/my-skills --skill stick-figure-3d-film
npx skills add https://github.com/phanlehieu1/my-skills --skill comic-explainer-2d-film
```

### Invoking a Skill

Once installed under `.agents/skills/`, mention the skill name directly in your prompt in Antigravity, Codex, or Claude Code:

- *"Use the `stick-figure-3d-film` skill to produce a 2-minute 3D animated short about ..."*
- *"Use the `comic-explainer-2d-film` skill to create a 2-minute 1080p 2D explainer video about ..."*

The agent will automatically load the corresponding `SKILL.md`, follow the stage gates (including mandatory visual audits), and reuse the bundled scripts and starter resources.

## License

This repository is licensed under the [MIT License](./LICENSE).
