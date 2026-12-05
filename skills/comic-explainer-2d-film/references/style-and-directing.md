# Style Lock, Anti-Cloning Character Design & Directing Grammar

Distilled from forensic 30 fps / 400% pixel-zoom study of viral Vietnamese 2D comic explainers and validated across 3 complete productions.

---

## 1. Visual Hierarchy (The "Clean Ink Over Soft Stage" Rule)

| Layer | Visual Spec | Why It Works |
|---|---|---|
| **Characters & Props** | Crisp `#0A0806` vector ink (`6.0–6.4px` at 1080p, `lineCap="round"`, `lineJoin="round"`), **100% flat cel fills** (zero muddy gradients on characters), subtle white sparkle dot in eyes. | Reads instantly at both desktop 1080p and mobile thumbnails. |
| **Dark-Scene Sticker Rim** | On dark backgrounds (`#06050D`, storm night, snow night), stroke thin stickman arms & legs FIRST with `rgba(225, 240, 255, 0.85)` at `width + 5.5px`, THEN stroke `#0A0806` on top. | Prevents black stick limbs from disappearing into night backgrounds (eliminates "floating shoes/hands"). |
| **Backgrounds (3 Modes)** | 1) **Pure `#FFFFFF` Studio** (hooks, dossier cards, punchline outro)<br>2) **Soft Watercolor Parchment** (`#F6E9CA` / `#FAF0E6` / `#F8ECD2`, cached once to offscreen canvas)<br>3) **Low-Contrast Crayon / Ink-Wash Landscape** (storms, cliffs, snowy roofs — lower contrast than foreground ink!). | Keeps visual focus 100% on actors and comic expressions while changing mood rapidly across acts. |
| **Typography** | Heavy bold Vietnamese-safe sans (`900 ... 'Segoe UI', 'Trebuchet MS', sans-serif`) with thick dark outline (`0.21 × fontSize`) + optional glow on dark scenes. | Crisp Vietnamese double-diacritics (`Ế`, `Ễ`, `Ổ`, `Ặ`) with zero clipping. |

---

## 2. Original IP Character Variants (Never Clone Existing Channels!)

Always differentiate your channel's Host silhouette across **4 traits**: head shape, hairstyle/headwear, torso outfit, and signature prop.

| Built-in Variant (`host_variants.js`) | Head Shape | Hair / Headwear | Outfit & Signature Prop | Best Genre Fit |
|---|---|---|---|---|
| **`thusu`** (*Thư Sinh Quạt Xếp*) | Smooth rounded oval | Dark-slate topknot bun + fluttering **jade-teal ribbon** + curved side-bang | Jade-teal cross-collar tunic (`#1F8A7E`) + cream lapel + **folding paper fan** | History, Wuxia, Folklore, Literature |
| **`beanie`** (*Mèo Mũ Len Cam*) | Round circle | **Burnt-orange ribbed beanie** with folded cat-ear corners + round wire glasses | Midnight-navy hoodie (`#2B3A67`) + pocket & cream drawstrings | Science, Tech, Modern Pop Culture |
| **`scarf`** (*Lãng Khách Khăn Đỏ*) | Soft teardrop | Curly espresso-brown hair tufts (`#4A3123`) | Charcoal knit sweater (`#3B4250`) + **fluttering crimson scarf** (`#C93338`) | Action, Biography, Storytelling |

### Multi-Stage Biography Cast Rule
For biographical subjects, build **2–3 visual stages** on the SAME base rig proportions so viewers feel time passing immediately:
- **Stage 1 (`youth`)**: Bright, open colors, neat hair, warm smile, humble/playful prop.
- **Stage 2 (`peak` / `demon` / `immortal`)**: Grand flowing cloak/mantle behind torso, dramatic hair/headband/crest, signature aura color.
- **Stage 3 (`lonely` / `aged` / `awakened`)**: Muted/weathered cloak, silver frost temple streaks (`tóc điểm sương`), softer sad eyes, symbolic farewell prop.

---

## 3. Directing & Motion Pacing Grammar (Zero Dead Screens!)

- **Frame 0 Poster Rule**: NEVER fade up from black on `t = 0.0`. Frame 0 MUST be an instantly clickable thumbnail poster (split-screen contrast teaser on left + Host pointing on right + bold title top-center).
- **1-Frame Instant Pose Swaps**: Snap Host/character expressions and arm poses cleanly in **1 frame** (no rubbery tweening on limbs!) right on punchlines, plot twists, or lightning impacts.
- **30fps Smooth Motion Curves (`cubicOut` / `easeInOutQuad`)**: Reserve smooth 30fps interpolation for:
  - Dossier stat cards sliding in (`10–11 frames`, `0.35s`)
  - Host `corner_peek` sliding in from top-right tilted `-0.58 rad` (`8 frames`, `0.28s`)
  - Red stamp slam (`scale 1.85 → 1.0` in `4 frames` + 5-frame damped camera shake!)
  - Dramatic camera push-ins (`scale 1.0 → 1.16` over `1.2–3.5s`)
  - Dual-mode transitions: Hard Cut for comedic punchlines; **Exact 9-frame White Flash** (`renderWhiteFlash9F`) for major act climaxes!

---

## 4. Layout Safety Zones (`1920×1080`)

Respect these strict Y-bands so titles, actors, VFX, and subtitles NEVER collide:
- **Top Chapter Eyebrow**: `y = 60 – 72` (`fontSize 34–36`)
- **Main Scene Title / Callout**: `y = 110 – 175` (`fontSize 46–64`) — **ALWAYS draw OUTSIDE camera-zoom transforms** so zooming never pushes the title into the chapter eyebrow!
- **Active Character Stage**: `y_center = 575 – 615` at `scale = 1.35 – 1.50` (keeps head crowns cleanly below `y = 240` and feet cleanly above `y = 945`).
- **Auto-Fit Subtitle Pill**: Pinned at `y = 972 – 1040` (`h = 68`, centered `x = 960`, `maxWidth = 1760`). Auto-shrinks font from `34px` down to `23px` whenever text width exceeds `1640px`.
