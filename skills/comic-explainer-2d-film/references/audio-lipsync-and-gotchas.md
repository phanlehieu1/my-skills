# Audio-First Pipeline, Lip-Sync & Hard-Won Production Gotchas

Every single bug below happened during real builds and was permanently solved. Follow these rules verbatim to avoid wasting render time or API credits.

---

## 1. Audio-First Workflow & ElevenLabs `eleven_v4` Best Practices

1. **Generate Speech BEFORE Locking Scene Timestamps**:
   - Write 1 cohesive narration paragraph per scene (~210–280 Vietnamese chars per ~14–16s scene -> ~1,900–2,000 chars total for a 2-minute film).
   - Call `POST https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_128` with:
     - Header: `xi-api-key: <loaded at runtime from env or .env>` (NEVER Bearer, NEVER hardcoded/logged)
     - JSON body: `{"model_id": "eleven_v4", "language_code": "vi", "inputs": [{"text": "...", "voice_id": "nPczCjzI2devNBz1zQrb"}]}`
   - **Free-Key Compatible Preset Voices** (Library voices return `402 payment_required` on Free tier):
     - `nPczCjzI2devNBz1zQrb` (**Brian** — resonant male storyteller, proven crisp on Vietnamese wuxia & explainers)
     - `JBFqnCBsd6RMkjVDRZzb` (**George**) · `onwK4e9ZLuTAKqWW03F9` (**Daniel**) · `EXAVITQu4vr4xnSDxMaL` (**Sarah**) · `XrExE9yKIg1WjnnlVkGX` (**Matilda**)
   - **Never send `speed` in `eleven_v4`** and **never re-call TTS to tweak speed**. Instead, measure raw clip duration locally with `ffprobe` and compute a single gentle uniform `global_tempo` (`1.00x–1.05x` when total speech is ~115s for a 120s film).
   - **Check Credit Settlement**: `/v1/user/subscription` may lag a few seconds right after the final POST; re-query after rendering/mixing to report exact settled usage.
   - **Cache Every MP3**: Skip API call if `output/voiceover/<sid>_v4.mp3` already exists and is `> 8 KB`, so audio remixes cost **0 credits**.

2. **Real 30fps RMS Lip-Sync Envelope**:
   - After assembling `voiceover_master.wav` (`pcm_s16le`, 44.1 kHz stereo, `loudnorm=I=-16.0:TP=-2.0:LRA=8`), compute per-frame RMS over each `sr / 30` window, normalize `clamp01((rms - 0.018) / 0.14)`, and apply a 3-frame `[0.25, 0.5, 0.25]` smoothing kernel.
   - Export `LIP_SYNC` array (`3600` floats) inside `src/timeline_sync.js` and pass `LIP_SYNC[frame]` as `mouthOpen` to the Host renderer (`mouthOpen > 0.14` opens mouth proportionally!).

---

## 2. Broadcast Audio Mastering (Zero Clipping, Exact Duration)

- **Sidechain Ducking**: Split the voiceover track via `asplit=2[vo_dry][vo_sc]`, route the 3-act BGM bus through:
  `[bgm_bus][vo_sc]sidechaincompress=threshold=0.04:ratio=3.6:attack=25:release=380:makeup=1.0[bgm_ducked]`
  so music smoothly drops ~5 dB whenever the narrator speaks and swells naturally on lightning/gong beats.
- **Exact Duration Guard**: Always put `apad=whole_dur=<DUR + 0.2>,atrim=0:<DUR>,asetpts=PTS-STARTPTS` right BEFORE the final limiter so `-shortest` NEVER trims 0.2–0.3s off the end of the video (`nb_frames` must equal `DUR * 30` exactly!).
- **Safe Post-AAC Headroom**: AAC encoding adds ~+0.8 to +1.2 dB inter-sample overshoot. Always end the filtergraph with:
  `alimiter=limit=0.72:attack=3:release=50:level=false[aout]`
  Notice **`level=false` is mandatory** (FFmpeg's default `level=true` boosts quiet signals back up!). This reliably delivers `mean_volume ≈ -16.8 to -17.5 dB` and `max_volume ≈ -1.0 to -2.2 dB` with zero clipping.
- **Clean Rec.709 Metadata**: Pass `-map_metadata -1` (strips stray MP3 album-art `bin_data` streams!) AND include `setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv` inside `-vf` alongside `-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv`.

---

## 3. Production Bug Checklist (Already Fixed in Skill Templates!)

| Bug Observed in Production | Root Cause | Permanent Fix |
|---|---|---|
| **Playwright `wait_for_function` timed out (`window.__ready`)** | External server served wrong root dir or Windows registry returned `text/plain` for `.js` ES modules. | Embed `ThreadingHTTPServer(("127.0.0.1", 0))` directly inside `render_2d_film.py` with explicit `.js -> application/javascript; charset=utf-8` MIME map! |
| **Lightning strike shifted 1 frame late** | IEEE-754 double precision: `10.8 - 8.8 - 2.0 = -1.77e-15` → `Math.floor(-1.77e-15 * 30) = -1`. | Always compute `Math.floor((lt - triggerSec) * FPS + 1e-4)` AND pass exact `t0 + 1/30.0` (never rounded `0.0333`) in audit times! |
| **10–15px border band on shaken lightning frames** | `drawImage(bg, 0, 0)` and `fillRect(0, 0, 1920, 1080)` shifted inside `ctx.translate(sh.dx, sh.dy)`. | Draw backgrounds at `(-30, -30, 1980, 1140)` and tint flashes at `(-60, -60, 2040, 1200)`. |
| **Title drifted into chapter eyebrow during camera zoom** | Scene headline was drawn inside the `ctx.scale(zoomP, zoomP)` block. | Always call `ctx.restore()` BEFORE drawing top headers & subtitles! |
| **Long Vietnamese subtitle (>95 chars) touched pill border** | Fixed `34px` font exceeded `1760px` max pill width. | `drawSubtitleBar` loops `while (tw > 1640 && fs > 23) fs -= 2` so every line keeps generous side padding. |
| **Stickman arms/legs vanished on dark night scenes** | Pure `#0A0806` black limbs blended into `#06080F` / `#182433` sky. | `makeLimbStroker(ctx, darkBg)` strokes a bright `rgba(225,240,255,0.85)` outer sticker rim before black ink on dark scenes. |
