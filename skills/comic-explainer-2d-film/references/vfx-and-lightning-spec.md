# VFX & Dual-Mode Lightning Engineering Specification

Every effect in `resources/vfx_core.js` is 100% deterministic (`mulberry32` seeded PRNG) so parallel Playwright workers rendering disjoint frame ranges produce identical output at every boundary.

---

## 1. Lightning Mode 1 — Comic Red-Orange VS Split Bolt (`renderComicVSLightning`)

Used for dramatic ideological splits, rivalries, betrayals, and comparison battles (e.g., *Eel vs Electric Knifefish*, *Bắc Ly vs Bắc Khuyết*, *Diệp Đỉnh Chi vs Palace*).

- **Geometry**: Crisp 8-point closed zigzag polygon slicing diagonally from `(1035, -20)` to `(790, 1100)` with sharp `lineJoin = "miter"`, `miterLimit = 4`.
- **Fill & Stroke**: Vertical linear gradient `#C42A24 → #D64B2A → #DE6F36` with thick `#0A0806` `10px` outer ink stroke.
- **Animation**: Top-down vertical clip wipe over **4 frames** using `easeOutExpo(localFrame / 4.0)`.
- **Choreography Pairing**:
  - Push left/right characters outward by `20–26px` recoil (`cubicOut`) starting on `localFrame = 2`.
  - Fire a 5-frame damped camera shake (`calcDampedShake(localFrame - 2, 5, 11, 8)`).
  - Sync sharp blade/crack SFX (`oga_sword-unsheathe.wav`, `highpass=f=300`) right at `localFrame = 1` (`+0.033s`).

---

## 2. Lightning Mode 2 — Exact 9-Frame Physical Atmospheric Strike (`renderStormLightning`)

Used for storms, martial-vein awakenings (`gold`), demonic transformations (`crimson`), and blade-clash shockwaves (`gold`/`cyan`).

- **Procedural Tree**: 5-depth recursive midpoint displacement (`subdivideBolt`) along `(x0, y0) → (x1, y1)` + 3 deterministic forked branches at `30%`, `52%`, and `72%` of trunk length.
- **3-Layer Additive Glow Stack (`globalCompositeOperation = "lighter"`)**:
  1. **Outer Halo**: `lineWidth = 22`, `shadowBlur = 24`, colored (`#4DB8FF` cyan / `#FFB830` gold / `#C81E4C` crimson).
  2. **Mid Plasma**: `lineWidth = 10`, `shadowBlur = 8`, lighter tint (`#A6ECFF` / `#FFF099` / `#FF75A8`).
  3. **White Hot Core**: `lineWidth = 3.5–5.0`, `shadowBlur = 0`, pure `#FFFFFF`.
- **Mandatory 9-Frame Temporal Profile (30 fps)**:
  - **F0**: Subtle cloud pre-glow ionization halo at `(x0, y0)` only (`0.32` radial gradient).
  - **F1**: **MAIN STRIKE** — All 3 layers active + controlled ambient tint wash (`alpha = 0.25–0.26`, **NEVER 100% blinding white blowout!**) + 1-frame character transformation/shock swap + thunderclap SFX!
  - **F2**: **PEAK JITTER** — Vertex jitter `±6px`, core thickens to `5.0px`, tint wash `0.14`.
  - **F3**: **DARK DIP** — Core & mid layers shut off completely (`0.00`), leaving only `0.18` outer afterimage! This single frame creates the authentic high-voltage physical flicker.
  - **F4**: **RE-STRIKE (80%)** — Re-ignites with `±4px` jitter, `3.5px` core, `0.12` tint wash.
  - **F5–F8**: Smooth exponential afterglow decay (`outerA: 0.42 → 0.22 → 0.09 → 0.03`).
- **Title Clearance Rule**: NEVER display a top-center headline across the lightning trunk during `F1–F6`. Reveal grand reveal titles at `localFrame >= 7` (or pin them in the bottom foreground band) so text never collides with the bolt!

---

## 3. Directional Motion Blur — 4-Layer Ghost `smear_slash`

Used for anime/wuxia dashes, sword cleaves, and dual-clash charges:
- Span exactly **5 frames** (`localFrame = 0..4`), linearly translating actor from `startX → endX`.
- Draw 4 staggered copies in one frame with trailing offset & rising opacity:
  `[[-180, 0.16], [-120, 0.30], [-60, 0.50], [0, 1.0]]` (flip sign for right-to-left dashes).
- Layer a single `lighter`-blended sword arc crescent (`lineWidth = 14–18`, `shadowBlur = 22`) on the strike frame + sync `oga_sword-unsheathe.wav`.
- **Spacing Rule**: Stop lunging attackers at a clear combat distance (e.g., `x = 740` vs `x = 1180` so sword tips collide cleanly at `x = 960`) — NEVER slide one character's body on top of another's face!

---

## 4. Additive Qi Aura, Transitions & Shake Overscan

- **Additive Qi / Ultra Instinct Aura (`renderMartialAura`)**: `globalCompositeOperation = "lighter"`, radial core halo + 28–30 rising elliptical flame plumes modulated by `Math.sin(phase * Math.PI)` + 4 crackling 15fps static mini-arcs (`gold`, `cyan`, or `crimson`).
- **9-Frame White Flash Transition (`renderWhiteFlash9F`)**: Centered on major Act boundaries — 4 frames ramp up (`0.25→1.0`), 1 frame peak hold (`1.0`), 4 frames fade out (`0.75→0.0`).
- **Camera Shake Overscan Mandate**:
  - Whenever a scene applies `ctx.translate(sh.dx, sh.dy)` from `calcDampedShake`, draw its cached background canvas with **30px overscan**:
    `ctx.drawImage(bgCanvas, -30, -30, 1980, 1140);`
  - Similarly, draw ambient lightning tint overlays at `ctx.fillRect(-60, -60, 2040, 1200)`.
  - Without overscan, shaken frames reveal ugly 10–15px solid strips along the top/left edges!
