# 100% Free BGM, Real SFX & Broadcast Audio Mastering

Never spend ElevenLabs credits on background music or sound effects. All assets below are directly downloadable via official public endpoints with **0 login, 0 CAPTCHA, 0 cost**, under **CC0 / Public Domain / CC BY**.

---

## 1. Verified Free Sources

### A. Cinematic & East-Asian BGM — Incompetech (Kevin MacLeod, CC BY 4.0)
Direct MP3 endpoint: `https://incompetech.com/music/royalty-free/mp3-royaltyfree/<URL-encoded Title>.mp3`

| Track | Mood / Instruments | Best For |
|---|---|---|
| `Eastminster.mp3` | East Asian koto + solemn string drone | Opening history, exile, political tension, strategy |
| `Eastern Thought.mp3` | Atmospheric contemplative East Asian plucked strings | Reflection, journey, quiet narration |
| `Nu Flute.mp3` | Bamboo *Dizi* flute + warm strings | Traditional village, river, biographical exposition |
| `Ripples.mp3` | Guzheng / đàn tranh plucking | Poetic transition, rural or tranquil scenes |
| `Senbazuru.mp3` | Warm koto + cello + flute swell | Imperial triumph, coronation, emotional legacy finale |
| `Crossing the Chasm.mp3` | Dramatic orchestral momentum | Battles, naval clash, climax turning points |
| `Cambodian Odyssey.mp3` | Darker mystical flute + percussion | Mystery, night tension, stealth |

*(Always include standard CC BY 4.0 attribution in `CREDITS_AUDIO.txt` / video description.)*

### B. Real Field-Recorded SFX — Wikimedia Commons MediaWiki API
Query via official API: `https://commons.wikimedia.org/w/api.php` (batch `titles=` in a single call with a polite descriptive `User-Agent` to avoid HTTP 429; strip `?utm_source=...` when downloading from `upload.wikimedia.org`).

Verified real recordings:
- **Crackling campfire (Stereo 44.1 kHz, rich)**: `File:WWS Bonfireburning.ogg` (CC BY 4.0)
- **Night storm rain & distant thunder**: `File:Rain and thunder (1).ogg` (Public Domain)
- **Sharp rolling thunderclap**: `File:Thunder.ogg` (CC BY 3.0 — trim from `0.7s..5.8s`)
- **Gentle river water**: `File:Shallow small river with stony riverbed.ogg` (Public Domain)
- **Ocean waves against hull**: `File:Oceanwavescrushing.ogg` (CC BY 3.0)
- **Historical cannon blast**: `File:01 Salute Cannon Reveille.ogg` (Public Domain — **IMPORTANT: trim strictly `0.0s..2.3s` before the trailing bugle starts at `3.0s`!**)
- **Deep ceremonial bronze gong (15s decay)**: `File:Meditation Gong.ogg` (CC0)
- **Vibrant temple bell / short gong**: `File:Gong or bell vibrant (short).ogg` (CC0 — add `lowpass=f=1450,aecho=0.8:0.75:140:0.35` for distant pagoda bell!)

### C. Weapon, Wood & Foley SFX — OpenGameArt (CC0 Public Domain)
- **RPG Sound Pack** by *artisticdude* (`https://opengameart.org/content/rpg-sound-pack`, CC0):
  - `sword-unsheathe.wav` .. `sword-unsheathe5.wav` (crisp steel sword draw *shing!*)
  - `wood-small.wav` (wooden game piece / prop tap)
  - `cloth-heavy.wav`, `door.wav`, `metal-ringing.wav`
  *(Skip macOS `__MACOSX/._*` resource fork entries when unzipping!)*

*(Note: Avoid `freepd.com` — permanently closed — and avoid sites returning HTTP 403 to direct clients.)*

---

## 2. Broadcast 4-Stem Mastering Architecture (FFmpeg)

Mix with `-c:v copy` (takes ~20s, never re-encodes video!).

1. **Stage 1 — Stereo Voice Master (`_mix_voice_120s.wav`)**:
   - Place narrator clips (`I=-16 LUFS`) and character dialogue clips (`I=-15 LUFS`) at exact `adelay` timestamps with `highpass=f=75`, `aresample=44100`, `aformat=channel_layouts=stereo`.
2. **Stage 2 — Multi-Act BGM Master (`_mix_bgm_120s.wav`)**:
   - Normalize each musical act to **`I=-18.5` to `-18.0 LUFS`** (`volume=1.08`), with `2.0–2.8s` crossfades between acts and a `3.5s` fade-out at the end.
3. **Stage 3 — Scene SFX Master (`_mix_sfx_120s.wav`)**:
   - Crossfade ambient beds (`1.2–1.4s`) across chapter boundaries; place featured spot SFX (lightning thunder, sword draw, cannon boom, coronation gong, pagoda bell) frame-accurately via `adelay`.
   - Always run a quick `volumedetect` / RMS envelope check on raw SFX before mixing so noisy or flat clips are caught immediately.
4. **Stage 4 — Voice-Keyed Sidechain Ducking & Brickwall Limiter**:
   ```text
   [1:a]asplit=3[vo_main][vo_sc_bgm][vo_sc_sfx];
   [2:a][vo_sc_bgm]sidechaincompress=threshold=0.022:ratio=3.5:attack=65:release=600:makeup=1[bgm_ducked];
   [3:a][vo_sc_sfx]sidechaincompress=threshold=0.020:ratio=2.4:attack=40:release=400:makeup=1[sfx_ducked];
   [vo_main][bgm_ducked][sfx_ducked]amix=inputs=3:duration=first:normalize=0,
   aformat=channel_layouts=stereo,alimiter=limit=0.82:attack=3:release=50:level=false[aout]
   ```
   - Encode Stereo AAC (`-ac 2 -ar 44100 -b:a 192k -movflags +faststart`).
   - Always pass `level=false` on `alimiter` with `limit=0.82` so post-AAC true peak stays safely at **`-1.9` to `-1.5 dB`** (zero clipping!).
   - Delete intermediate `_mix_*.wav` stems after muxing and save `CREDITS_AUDIO.txt`.
