# Independent Blind QA Protocol

A fresh reviewer catches visual defects that the builder becomes blind to. Run this protocol on the rendered MP4 before declaring a film finished.

---

## 1. Blind Subagent Setup (Zero Hints!)

Invoke a `self` subagent with `Role: "Blind Video QA Reviewer"`:

- **Give ONLY**:
  - Absolute path to the rendered MP4 (and optional `.srt`).
  - Instruction to load and use project-local `watch`, `rea-video`, and `shot-director/references/review.md`.
- **NEVER mention** specific timestamps, user screenshots, or suspected bugs — let the reviewer discover every anomaly independently.

### Recommended Reviewer Prompt Template

```text
Perform a completely independent, critical frame-by-frame QA audit of `<path_to_mp4>`.
Read and use the project-local skills:
1. `.agents/skills/watch/SKILL.md` (`python .agents/skills/watch/scripts/watch.py`)
2. `.agents/skills/rea-video/SKILL.md` (`.\.venv\Scripts\rea-video.exe decompose` and `tiles`)
3. `.agents/skills/shot-director/references/review.md`

Inspect:
- Full video keyframes + uniform 3s overview + per-second contact tiles (`rea-video tiles`) + 0.25s high-frequency tiles around fast actions (draws, cuts, object moves).
- Extract native 1280×720 zoomed stills for EVERY suspicious detail and inspect them directly with `read_file`.
- Check: geometry/roof/architecture symmetry, mesh clipping/interpenetration, floating or detached hands/feet, cape/cloth artifacts, telekinetic props, sky/lighting continuity, framing tangents/decapitations/edge-sliced faces, HUD/title legibility, color space (`ffprobe`), and stereo audio loudness/clipping (`volumedetect`).

Return a structured report grouped by severity (Blockers / Major / Minor) with exact timestamps (`m:ss.s`), root-cause hypotheses, and concrete fix recommendations.
```

---

## 2. Final Technical Verification Gate (After Fixes & Re-Render)

Run these checks directly on the **final encoded MP4** (not just intermediate frames):

```powershell
$vid = '<project_dir>\output\<film_slug>_voiced.mp4'

# 1. Stream metadata: confirm h264, 1280x720, yuv420p, bt709, tv range, 30/1 fps, stereo AAC
ffprobe -v error -show_entries format=duration,size:stream=codec_type,codec_name,width,height,pix_fmt,color_space,color_range,r_frame_rate,nb_frames,channels,channel_layout,sample_rate -of json $vid

# 2. Full-film loudness & true-peak check (target: mean -20..-17 dB, max <= -1.0 dB, ZERO clipping!)
ffmpeg -hide_banner -i $vid -af volumedetect -f null NUL 2>&1 | Select-String 'mean_volume|max_volume'

# 3. Extract 6-frame verification grid directly from final MP4 and inspect visually with read_file!
ffmpeg -y -hide_banner -loglevel error `
  -ss 17.5 -i $vid -ss 36.2 -i $vid -ss 53.5 -i $vid `
  -ss 76.5 -i $vid -ss 84.0 -i $vid -ss 117.4 -i $vid `
  -filter_complex "[0:v]scale=640:360[v0];[1:v]scale=640:360[v1];[2:v]scale=640:360[v2];[3:v]scale=640:360[v3];[4:v]scale=640:360[v4];[5:v]scale=640:360[v5];[v0][v1][v2]hstack=3[r0];[v3][v4][v5]hstack=3[r1];[r0][r1]vstack=2" `
  -frames:v 1 '<project_dir>\output\film_audit\final_mp4_verify.jpg'
```

### Pass Criteria
- `pix_fmt == "yuv420p"` (NOT `yuvj420p`), `color_space == "bt709"`, `color_range == "tv"`.
- `channels == 2`, `channel_layout == "stereo"`.
- `max_volume <= -1.0 dB` across the entire file (no `0.0 dB` clipping).
- Zero visual defects visible in `final_mp4_verify.jpg` when read with `read_file`.
- Always report the Blind QA findings and fixes transparently to the user.
