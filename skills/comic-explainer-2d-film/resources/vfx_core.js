// Reusable Deterministic 2D Comic Explainer VFX & Background Core (1920x1080 @ 30fps)
// Features: Seeded PRNG, Easing, Damped Shake, Cached Backgrounds, Dual Lightning Modes,
//           Additive Qi Aura, Rune Mandala, Weather Particles, 9F White Flash, Auto-Fit Subtitles.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp01(x) { return Math.max(0, Math.min(1, x)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function cubicOut(t) { const u = 1 - clamp01(t); return 1 - u * u * u; }
export function easeOutExpo(t) { const c = clamp01(t); return c >= 1 ? 1 : 1 - Math.pow(2, -10 * c); }
export function easeInOutQuad(t) { const c = clamp01(t); return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2; }

// Always use +1e-4 epsilon when converting seconds -> discrete 30fps frame index to avoid IEEE-754 floor drift!
export function localFrameAt(localSec, triggerSec, fps = 30) {
  return Math.floor((localSec - triggerSec) * fps + 1e-4);
}

export function calcDampedShake(localFrame, maxFrames, ampX = 10, ampY = 8, seed = 11) {
  if (localFrame < 0 || localFrame >= maxFrames) return { dx: 0, dy: 0 };
  const decay = 1.0 - localFrame / maxFrames;
  const signX = localFrame % 2 === 0 ? 1 : -1;
  const signY = (localFrame + seed) % 2 === 0 ? -1 : 1;
  return {
    dx: Math.round(signX * ampX * decay * decay),
    dy: Math.round(signY * ampY * decay * decay),
  };
}

// === CACHED PROCEDURAL BACKGROUNDS (Always draw at -30, -30, 1980, 1140 during camera shake!) ===

export function createParchmentBg(w = 1920, h = 1080, tint = "warm") {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  const rand = mulberry32(tint === "warm" ? 101 : (tint === "peach" ? 202 : 303));

  ctx.fillStyle = tint === "peach" ? "#FAF0E6" : (tint === "sunrise" ? "#FDF2DC" : "#F6E9CA");
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 145; i++) {
    const rx = rand() * w, ry = rand() * h, rad = 95 + rand() * 245;
    const g = ctx.createRadialGradient(rx, ry, 10, rx, ry, rad);
    const col = tint === "peach"
      ? (rand() > 0.5 ? "rgba(242, 188, 198, 0.16)" : "rgba(255, 245, 232, 0.22)")
      : (tint === "sunrise"
        ? (rand() > 0.5 ? "rgba(245, 196, 118, 0.18)" : "rgba(255, 249, 236, 0.22)")
        : (rand() > 0.5 ? "rgba(214, 182, 128, 0.15)" : "rgba(255, 248, 232, 0.18)"));
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(246, 233, 202, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(rx - rad, ry - rad, rad * 2, rad * 2);
  }

  ctx.fillStyle = tint === "peach" ? "rgba(182, 148, 152, 0.18)" : "rgba(148, 128, 96, 0.18)";
  ctx.beginPath();
  ctx.moveTo(0, 900); ctx.quadraticCurveTo(360, 740, 720, 855);
  ctx.quadraticCurveTo(1100, 710, 1460, 845); ctx.quadraticCurveTo(1720, 765, 1920, 875);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

  const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.36, w / 2, h / 2, w * 0.72);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(155, 118, 66, 0.22)");
  ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);
  return c;
}

export function createStormNightBg(w = 1920, h = 1080, warmHorizon = false) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  const rand = mulberry32(warmHorizon ? 404 : 505);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#0D1324");
  sky.addColorStop(0.55, warmHorizon ? "#221D32" : "#1A253E");
  sky.addColorStop(1, warmHorizon ? "#382127" : "#253147");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 22; i++) {
    const cx = -100 + (i / 21) * (w + 200), cy = 70 + rand() * 85, rad = 115 + rand() * 115;
    const cg = ctx.createRadialGradient(cx, cy, 15, cx, cy, rad);
    cg.addColorStop(0, "rgba(38, 48, 76, 0.90)");
    cg.addColorStop(1, "rgba(14, 20, 38, 0)");
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = "#151F2E";
  ctx.beginPath();
  ctx.moveTo(0, 810); ctx.quadraticCurveTo(480, 700, 1020, 795);
  ctx.quadraticCurveTo(1500, 875, 1920, 755);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

  for (let i = 0; i < 2800; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.06)";
    ctx.fillRect(rand() * w, rand() * h, 2.5, 2.5);
  }
  return c;
}

export function createMoonlightSkyBg(w = 1920, h = 1080, snowRidge = false) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  const rand = mulberry32(snowRidge ? 859 : 631);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, snowRidge ? "#0F1B33" : "#192242");
  sky.addColorStop(0.55, snowRidge ? "#243B60" : "#334372");
  sky.addColorStop(1, snowRidge ? "#557198" : "#6B78A6");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

  const mg = ctx.createRadialGradient(960, 300, 50, 960, 300, 330);
  mg.addColorStop(0, "rgba(255, 252, 236, 0.96)");
  mg.addColorStop(0.4, "rgba(205, 228, 255, 0.36)");
  mg.addColorStop(1, "rgba(140, 180, 240, 0)");
  ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(960, 300, 330, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#FFFDF5"; ctx.beginPath(); ctx.arc(960, 300, snowRidge ? 114 : 96, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "#172238";
  ctx.beginPath();
  ctx.moveTo(0, 840); ctx.quadraticCurveTo(540, 770, 960, 835);
  ctx.quadraticCurveTo(1440, 895, 1920, 820);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

  if (snowRidge) {
    ctx.fillStyle = "#DDE8F6";
    ctx.beginPath();
    ctx.moveTo(0, 855); ctx.quadraticCurveTo(960, 825, 1920, 855);
    ctx.lineTo(1920, 882); ctx.quadraticCurveTo(960, 852, 0, 882); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#19263D"; ctx.fillRect(0, 875, w, 205);
  }
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.04)";
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }
  return c;
}

// === LIGHTNING MODE 1: Comic Red-Orange 7-Vertex VS Split Bolt ===
export function renderComicVSLightning(ctx, localFrame) {
  if (localFrame < 0) return;
  const p = easeOutExpo(localFrame / 4.0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1920, 1080 * p);
  ctx.clip();

  const pts = [
    [1035, -20], [935, 380], [1195, 435], [980, 1100],
    [790, 1100], [975, 540], [715, 465], [925, -20],
  ];
  const grad = ctx.createLinearGradient(0, 0, 0, 1080);
  grad.addColorStop(0.0, "#C42A24");
  grad.addColorStop(0.55, "#D64B2A");
  grad.addColorStop(1.0, "#DE6F36");

  ctx.fillStyle = grad;
  ctx.strokeStyle = "#0A0806";
  ctx.lineWidth = 10;
  ctx.lineJoin = "miter";
  ctx.miterLimit = 4;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

// === LIGHTNING MODE 2: Exact 9-Frame Midpoint-Displacement Strike (cyan / gold / crimson!) ===
export function subdivideBolt(x0, y0, x1, y1, depth, jitterRatio, rand) {
  if (depth <= 0) return [[x0, y0], [x1, y1]];
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const nx = -dy / (len || 1), ny = dx / (len || 1);
  const disp = (rand() - 0.5) * 2.0 * jitterRatio * len;
  const mx = (x0 + x1) * 0.5 + nx * disp;
  const my = (y0 + y1) * 0.5 + ny * disp;
  const left = subdivideBolt(x0, y0, mx, my, depth - 1, jitterRatio * 0.85, rand);
  const right = subdivideBolt(mx, my, x1, y1, depth - 1, jitterRatio * 0.85, rand);
  return left.slice(0, -1).concat(right);
}

function buildBoltTree(x0, y0, x1, y1, seed, jitterShift = 0) {
  const rand = mulberry32(seed);
  const main = subdivideBolt(x0, y0, x1, y1, 5, 0.22, rand);
  if (jitterShift !== 0) {
    const r2 = mulberry32(seed + 777);
    for (let i = 2; i < main.length - 2; i++) {
      main[i] = [main[i][0] + (r2() - 0.5) * 2 * jitterShift, main[i][1] + (r2() - 0.5) * 2 * jitterShift];
    }
  }
  const branches = [];
  const dxAll = x1 - x0, dyAll = y1 - y0;
  const baseAng = Math.atan2(dyAll, dxAll);
  const totalLen = Math.hypot(dxAll, dyAll);
  for (const [frac, side, lenFrac] of [[0.30, -1, 0.36], [0.52, 1, 0.42], [0.72, -1, 0.28]]) {
    const idx = Math.floor(main.length * frac);
    const [bx0, by0] = main[idx];
    const ang = baseAng + side * (0.38 + rand() * 0.36);
    const blen = totalLen * lenFrac;
    branches.push(subdivideBolt(bx0, by0, bx0 + Math.cos(ang) * blen, by0 + Math.sin(ang) * blen, 4, 0.24, rand));
  }
  return { main, branches };
}

function strokePolyline(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
}

export function renderStormLightning(ctx, localFrame, x0, y0, x1, y1, seed = 901, colorMode = "cyan") {
  if (localFrame < 0 || localFrame >= 9) return { flashAlpha: 0 };

  const palette = {
    cyan:    { outer: "#4DB8FF", mid: "#A6ECFF", tint: "214, 240, 255" },
    gold:    { outer: "#FFB830", mid: "#FFF099", tint: "255, 242, 196" },
    crimson: { outer: "#C81E4C", mid: "#FF75A8", tint: "255, 175, 205" },
  }[colorMode] || { outer: "#4DB8FF", mid: "#A6ECFF", tint: "214, 240, 255" };

  if (localFrame === 0) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(x0, y0, 12, x0, y0, 240);
    g.addColorStop(0, `rgba(${palette.tint}, 0.32)`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(x0 - 250, y0 - 250, 500, 500);
    ctx.restore();
    return { flashAlpha: 0 };
  }

  const jitter = localFrame === 2 ? 6 : (localFrame === 4 ? 4 : 0);
  const { main, branches } = buildBoltTree(x0, y0, x1, y1, seed, jitter);

  const profiles = {
    1: { outerA: 0.60, midA: 0.90, coreA: 1.0, coreW: 4.4, flash: 0.25 },
    2: { outerA: 0.74, midA: 0.95, coreA: 1.0, coreW: 5.0, flash: 0.14 },
    3: { outerA: 0.18, midA: 0.00, coreA: 0.0, coreW: 0.0, flash: 0.00 }, // F3 Dark Dip!
    4: { outerA: 0.54, midA: 0.76, coreA: 0.9, coreW: 3.5, flash: 0.12 }, // F4 Re-strike!
    5: { outerA: 0.42, midA: 0.24, coreA: 0.0, coreW: 0.0, flash: 0.04 },
    6: { outerA: 0.22, midA: 0.00, coreA: 0.0, coreW: 0.0, flash: 0.00 },
    7: { outerA: 0.09, midA: 0.00, coreA: 0.0, coreW: 0.0, flash: 0.00 },
    8: { outerA: 0.03, midA: 0.00, coreA: 0.0, coreW: 0.0, flash: 0.00 },
  };
  const pr = profiles[localFrame];

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round"; ctx.lineJoin = "round";

  if (pr.outerA > 0.15) {
    for (const [gx, gy, gr] of [[x0, y0, 260], [x1, y1, 210]]) {
      const hg = ctx.createRadialGradient(gx, gy, 10, gx, gy, gr);
      hg.addColorStop(0, `rgba(${palette.tint}, ${pr.outerA * 0.65})`);
      hg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = hg; ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
  }
  if (pr.outerA > 0) {
    ctx.globalAlpha = pr.outerA;
    ctx.strokeStyle = palette.outer; ctx.shadowColor = palette.outer; ctx.shadowBlur = 24;
    ctx.lineWidth = 22; strokePolyline(ctx, main);
    ctx.lineWidth = 10; for (const br of branches) strokePolyline(ctx, br);
  }
  if (pr.midA > 0) {
    ctx.globalAlpha = pr.midA;
    ctx.strokeStyle = palette.mid; ctx.shadowColor = palette.mid; ctx.shadowBlur = 8;
    ctx.lineWidth = 10; strokePolyline(ctx, main);
    ctx.lineWidth = 4.5; for (const br of branches) strokePolyline(ctx, br);
  }
  if (pr.coreA > 0 && pr.coreW > 0) {
    ctx.globalAlpha = pr.coreA;
    ctx.strokeStyle = "#FFFFFF"; ctx.shadowBlur = 0;
    ctx.lineWidth = pr.coreW; strokePolyline(ctx, main);
    ctx.lineWidth = pr.coreW * 0.45; for (const br of branches) strokePolyline(ctx, br);
  }
  ctx.restore();

  if (pr.flash > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(${palette.tint}, ${pr.flash})`;
    ctx.fillRect(-60, -60, 2040, 1200);
    ctx.restore();
  }
  return { flashAlpha: pr.flash };
}

// === ADDITIVE ENERGY / MARTIAL AURA ("cyan" | "gold" | "crimson") ===
export function renderMartialAura(ctx, cx, cy, t, intensity = 1.0, colorMode = "cyan") {
  const pal = {
    cyan:    { c0: "225, 250, 255", c1: "45, 168, 255", c2: "10, 48, 180", arc: "#C4F6FF", glow: "#38B8FF" },
    gold:    { c0: "255, 252, 215", c1: "245, 174, 42", c2: "160, 74, 10", arc: "#FFF09E", glow: "#FFA500" },
    crimson: { c0: "255, 210, 235", c1: "212, 32, 86",  c2: "90, 10, 120", arc: "#FF92C4", glow: "#D81B60" },
  }[colorMode] || { c0: "225, 250, 255", c1: "45, 168, 255", c2: "10, 48, 180", arc: "#C4F6FF", glow: "#38B8FF" };

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const baseG = ctx.createRadialGradient(cx, cy, 30, cx, cy, 300);
  baseG.addColorStop(0, `rgba(${pal.c0}, ${0.42 * intensity})`);
  baseG.addColorStop(0.5, `rgba(${pal.c1}, ${0.28 * intensity})`);
  baseG.addColorStop(1, `rgba(${pal.c2}, 0)`);
  ctx.fillStyle = baseG; ctx.beginPath(); ctx.arc(cx, cy, 300, 0, Math.PI * 2); ctx.fill();

  for (let i = 0; i < 28; i++) {
    const phase = (t * 2.5 + i * 0.37) % 1.0;
    const px = cx + Math.sin(i * 2.1 + t * 3.0) * 165 * (1.0 - phase * 0.35);
    const py = cy + 150 - phase * 480;
    const rx = (56 + (i % 4) * 18) * (1.0 - phase * 0.45);
    const ry = (122 + (i % 3) * 34) * (1.0 - phase * 0.35);
    const alpha = Math.sin(phase * Math.PI) * 0.40 * intensity;
    const g = ctx.createRadialGradient(px, py, 6, px, py, ry);
    g.addColorStop(0, `rgba(${pal.c0}, ${Math.min(1, alpha * 1.45)})`);
    g.addColorStop(0.45, `rgba(${pal.c1}, ${alpha})`);
    g.addColorStop(1, `rgba(${pal.c2}, 0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }

  const f = Math.floor(t * 15);
  const rand = mulberry32(f * 31 + 17);
  ctx.strokeStyle = pal.arc; ctx.lineWidth = 3.0; ctx.shadowColor = pal.glow; ctx.shadowBlur = 12;
  for (let a = 0; a < 4; a++) {
    const ax0 = cx + (rand() - 0.5) * 260, ay0 = cy + (rand() - 0.5) * 220;
    const pts = subdivideBolt(ax0, ay0, ax0 + (rand() - 0.5) * 140, ay0 + (rand() - 0.5) * 140, 3, 0.3, rand);
    ctx.globalAlpha = 0.72 * intensity;
    strokePolyline(ctx, pts);
  }
  ctx.restore();
}

// === WEATHER, PARTICLES & 9-FRAME WHITE FLASH TRANSITION ===
export function renderRainOverlay(ctx, t, count = 180) {
  ctx.save();
  ctx.strokeStyle = "rgba(215, 232, 255, 0.35)"; ctx.lineWidth = 1.6;
  for (let i = 0; i < count; i++) {
    const rx = (i * 197.3) % 1920;
    const ry = ((i * 83.7 + t * (1280 + (i % 5) * 190)) % 1240) - 80;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 34 + (i % 4) * 14); ctx.stroke();
  }
  ctx.restore();
}

export function renderSnowfall(ctx, t, count = 72) {
  ctx.save(); ctx.fillStyle = "#FFFFFF";
  for (let i = 0; i < count; i++) {
    const px = ((i * 193 + Math.sin(t * 1.4 + i) * 38 + t * 22) % 2000) - 40;
    const py = ((i * 117 + t * (65 + (i % 4) * 24)) % 1160) - 40;
    ctx.globalAlpha = 0.45 + (i % 3) * 0.20;
    ctx.beginPath(); ctx.arc(px, py, 2.5 + (i % 4) * 1.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function renderBlossomPetals(ctx, t, count = 32, color = "#F4A4B8") {
  ctx.save(); ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const px = ((i * 227 + t * (95 + (i % 4) * 26)) % 2100) - 90;
    const py = ((i * 139 + t * (72 + (i % 3) * 20)) % 1180) - 50;
    ctx.save(); ctx.translate(px, py); ctx.rotate(t * (1.2 + (i % 3) * 0.5) + i); ctx.globalAlpha = 0.72;
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

export function renderGoldenMotes(ctx, cx, cy, t, spread = 240, intensity = 1.0) {
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 36; i++) {
    const p = (t * 0.75 + i * 0.13) % 1.0;
    const px = cx + Math.sin(i * 3.1 + t * 2.2) * spread * (0.4 + p * 0.8);
    const py = cy + 160 - p * 460;
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.85 * intensity;
    ctx.fillStyle = i % 2 === 0 ? "#FFF4B0" : "#80ECFF";
    ctx.beginPath(); ctx.arc(px, py, (4 + (i % 4) * 2.2) * (1.0 - p * 0.5), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function renderWhiteFlash9F(ctx, t, centerTime) {
  const f = Math.round((t - (centerTime - 4 / 30)) * 30);
  if (f < 0 || f > 8) return;
  const alpha = f <= 3 ? (f + 1) / 4.0 : (f === 4 ? 1.0 : (8 - f) / 4.0);
  ctx.save(); ctx.fillStyle = `rgba(244, 246, 250, ${alpha})`; ctx.fillRect(0, 0, 1920, 1080); ctx.restore();
}

// === TYPOGRAPHY, STAMPS, CARDS & AUTO-FIT SUBTITLE BAR ===
export function drawComicTitle(ctx, text, x, y, fontSize = 62, variant = "orange_maroon") {
  ctx.save();
  ctx.font = `900 ${fontSize}px 'Segoe UI', 'Trebuchet MS', sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";

  const styles = {
    orange_maroon:      { stroke: "#6B0000", fill: "#F36B21", shadow: "rgba(0,0,0,0.34)", blur: 8, ox: 4, oy: 5 },
    jade_ink:           { stroke: "#0F3834", fill: "#22B8A6", shadow: "rgba(0,0,0,0.22)", blur: 6, ox: 0, oy: 4 },
    amber_gold:         { stroke: "#4A1E08", fill: "#F5B841", shadow: "rgba(0,0,0,0.34)", blur: 8, ox: 3, oy: 4 },
    black_white_stroke: { stroke: "#FFFFFF", fill: "#101218", shadow: "transparent",      blur: 0, ox: 0, oy: 0 },
    white_cyan_glow:    { stroke: "#071828", fill: "#FFFFFF", shadow: "#42D4FF",          blur: 18, ox: 0, oy: 0 },
    gold_celestial:     { stroke: "#2E1A04", fill: "#FFF8DC", shadow: "#FFC842",          blur: 20, ox: 0, oy: 0 },
    crimson_demon:      { stroke: "#240410", fill: "#FFF0F5", shadow: "#FF2A6D",          blur: 22, ox: 0, oy: 0 },
  };
  const st = styles[variant] || styles.orange_maroon;
  ctx.shadowColor = st.shadow; ctx.shadowBlur = st.blur; ctx.shadowOffsetX = st.ox; ctx.shadowOffsetY = st.oy;
  ctx.strokeStyle = st.stroke; ctx.lineWidth = Math.max(8, fontSize * 0.21);
  ctx.strokeText(text, x, y);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = st.fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawRedStamp(ctx, label, x, y, scale = 1.0, rot = -0.15) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(scale, scale);
  ctx.font = "900 48px 'Segoe UI', sans-serif";
  const w = ctx.measureText(label).width + 64, h = 84;
  ctx.shadowColor = "rgba(0,0,0,0.38)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 6;
  ctx.fillStyle = "#A81A1A"; ctx.strokeStyle = "#560808"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 12); ctx.fill();
  ctx.shadowColor = "transparent"; ctx.stroke();
  ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, 0, 2);
  ctx.restore();
}

export function drawDossierCard(ctx, x, y, tag, text, colorHex) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = "#0A0806"; ctx.lineWidth = 5.5;
  ctx.shadowColor = "rgba(0,0,0,0.12)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
  ctx.beginPath(); ctx.roundRect(-475, -54, 950, 108, 20); ctx.fill();
  ctx.shadowColor = "transparent"; ctx.stroke();

  ctx.fillStyle = colorHex;
  ctx.beginPath(); ctx.roundRect(-471, -50, 215, 100, [16, 0, 0, 16]); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-256, -54); ctx.lineTo(-256, 54); ctx.stroke();

  ctx.fillStyle = "#FFFFFF"; ctx.font = "900 29px 'Segoe UI', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(tag, -363, 1);

  ctx.fillStyle = "#161922"; ctx.font = "800 27px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
  ctx.fillText(text, -230, 2);
  ctx.restore();
}

export function drawSubtitleBar(ctx, text, darkScene = false) {
  if (!text) return;
  ctx.save();
  let fs = 34;
  ctx.font = `800 ${fs}px 'Segoe UI', 'Trebuchet MS', sans-serif`;
  let tw = ctx.measureText(text).width;
  while (tw > 1640 && fs > 23) {
    fs -= 2;
    ctx.font = `800 ${fs}px 'Segoe UI', 'Trebuchet MS', sans-serif`;
    tw = ctx.measureText(text).width;
  }
  const w = Math.min(1760, tw + 82), h = 68;
  const x = 960 - w / 2, y = 972;

  ctx.fillStyle = darkScene ? "rgba(8, 12, 22, 0.86)" : "rgba(18, 22, 30, 0.90)";
  ctx.strokeStyle = darkScene ? "rgba(190, 225, 255, 0.44)" : "#0A0806";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill(); ctx.stroke();

  ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, 960, y + h / 2 + 1);
  ctx.restore();
}
