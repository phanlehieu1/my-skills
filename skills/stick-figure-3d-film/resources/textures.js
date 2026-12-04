import * as THREE from "three";

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWoodTexture(baseHex = "#4f3728", grainHex = "#342217", seed = 101) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 65; i++) {
    const y = rand() * canvas.height;
    const h = 1 + rand() * 5;
    ctx.fillStyle = rand() > 0.5 ? "rgba(255, 210, 165, 0.045)" : "rgba(20, 12, 8, 0.09)";
    ctx.fillRect(0, y, canvas.width, h);
  }

  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 90; i++) {
    ctx.lineWidth = 0.6 + rand() * 1.8;
    ctx.globalAlpha = 0.14 + rand() * 0.22;
    const baseY = rand() * canvas.height;
    const amp = 1.5 + rand() * 5.0;
    const freq = 0.01 + rand() * 0.025;
    const phase = rand() * Math.PI * 2;
    ctx.beginPath();
    for (let x = 0; x <= canvas.width; x += 16) {
      const y = baseY + Math.sin(x * freq + phase) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let k = 0; k < 3; k++) {
    const kx = 60 + rand() * (canvas.width - 120);
    const ky = 30 + rand() * (canvas.height - 60);
    const kr = 6 + rand() * 10;
    const g = ctx.createRadialGradient(kx, ky, 1, kx, ky, kr);
    g.addColorStop(0, "rgba(24, 14, 9, 0.45)");
    g.addColorStop(1, "rgba(24, 14, 9, 0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(kx, ky, kr * 1.8, kr * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createFabricTexture(baseHex = "#2b4970", accentHex = "#3a608e", seed = 202) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = accentHex;
  for (let y = 0; y < 256; y += 4) {
    ctx.globalAlpha = 0.06 + rand() * 0.08;
    ctx.fillRect(0, y, 256, 1.5);
  }
  for (let x = 0; x < 256; x += 4) {
    ctx.globalAlpha = 0.05 + rand() * 0.07;
    ctx.fillRect(x, 0, 1.5, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createImperialRobeTexture(baseHex = "#d8a336", motifHex = "#f2cf70", seed = 309) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle golden silk sheen threads
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,240,185,0.08)" : "rgba(120,70,15,0.07)";
    ctx.fillRect(0, y, 256, 1.5);
  }

  // Stylized imperial cloud / medallion motifs
  ctx.strokeStyle = motifHex;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.28;
  for (let gx = 32; gx < 256; gx += 64) {
    for (let gy = 32; gy < 256; gy += 64) {
      ctx.beginPath();
      ctx.arc(gx, gy, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gx, gy, 8, 0, Math.PI * 1.5);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createStoneTexture(baseHex = "#8d8173", speckleHex = "#63584d", seed = 404) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Stone tile joints
  ctx.strokeStyle = "rgba(45, 38, 32, 0.24)";
  ctx.lineWidth = 3;
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    const rowOff = ((y / 64) % 2) * 64;
    for (let x = rowOff; x <= 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 64);
      ctx.stroke();
    }
  }

  // Natural granite speckles
  ctx.fillStyle = speckleHex;
  for (let i = 0; i < 900; i++) {
    ctx.globalAlpha = 0.06 + rand() * 0.14;
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1 + rand() * 3.5;
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createLanternTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#d97732");
  grad.addColorStop(0.25, "#ffd08c");
  grad.addColorStop(0.55, "#ffe4b0");
  grad.addColorStop(0.85, "#f0a250");
  grad.addColorStop(1, "#b85c24");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "rgba(85, 36, 14, 0.35)";
  ctx.lineWidth = 3;
  for (let y = 32; y < 256; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(70, 28, 12, 0.25)";
  for (let x = 0; x < 256; x += 42.66) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

export function createSmokeSpriteTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255, 224, 188, 0.48)");
  grad.addColorStop(0.45, "rgba(180, 130, 108, 0.22)");
  grad.addColorStop(1, "rgba(80, 62, 72, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Hand-painted antique parchment map of Dai Viet (South -> North along table X axis)
export function createVietnamMapTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const rand = mulberry32(303);

  // Aged warm rice-paper parchment base
  const bg = ctx.createRadialGradient(512, 256, 60, 512, 256, 560);
  bg.addColorStop(0, "#e6cfa2");
  bg.addColorStop(0.7, "#d3b582");
  bg.addColorStop(1, "#ad8b5c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  // Faint parchment speckles
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(90, 58, 28, 0.06)" : "rgba(255, 240, 200, 0.06)";
    ctx.fillRect(rand() * 1024, rand() * 512, 2 + rand() * 5, 2 + rand() * 5);
  }

  // Ornamental border frame
  ctx.strokeStyle = "#6c4828";
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 976, 464);
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, 956, 444);

  // Sea wave lines on lower side (East Sea)
  ctx.strokeStyle = "rgba(62, 86, 104, 0.25)";
  ctx.lineWidth = 2;
  for (let row = 0; row < 6; row++) {
    const wy = 320 + row * 26;
    ctx.beginPath();
    for (let x = 60; x < 960; x += 28) {
      ctx.arc(x, wy, 10, Math.PI * 1.1, Math.PI * 1.9);
    }
    ctx.stroke();
  }

  // Stylized S-shaped landmass of Vietnam laid horizontally (Left = South Gia Dinh, Right = North Thang Long)
  ctx.fillStyle = "#cca96f";
  ctx.strokeStyle = "#5c3b1e";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(105, 315); // Ca Mau / Mekong Delta
  ctx.quadraticCurveTo(185, 355, 290, 312); // Gia Dinh coast
  ctx.quadraticCurveTo(435, 295, 540, 326); // Quy Nhon / Thi Nai bulge
  ctx.quadraticCurveTo(645, 282, 730, 244); // Phu Xuan / Hue waist
  ctx.quadraticCurveTo(820, 265, 912, 195); // Red River Delta / Thang Long
  ctx.quadraticCurveTo(925, 112, 835, 92);  // Northern highlands
  ctx.quadraticCurveTo(690, 122, 580, 182); // Truong Son ridge
  ctx.quadraticCurveTo(430, 188, 300, 184);
  ctx.quadraticCurveTo(175, 212, 105, 315);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dashed red campaign sea route curving cleanly seaward around Thi Nai -> Phu Xuan -> Thang Long
  ctx.strokeStyle = "#9a2a1e";
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(245, 272);
  ctx.quadraticCurveTo(410, 385, 535, 345);
  ctx.quadraticCurveTo(645, 295, 700, 225);
  ctx.quadraticCurveTo(780, 195, 845, 162);
  ctx.stroke();
  ctx.setLineDash([]);

  // Key city markers with high-clearance labels readable cleanly above 3D war pieces in 3/4 view!
  const cities = [
    { x: 245, y: 272, name: "GIA ĐỊNH",   lx: -52, ly: -52 },
    { x: 525, y: 292, name: "THỊ NẠI",    lx: -44, ly: -56 },
    { x: 690, y: 215, name: "PHÚ XUÂN",   lx: -54, ly: -56 },
    { x: 845, y: 162, name: "THĂNG LONG", lx: -72, ly: -50 },
  ];
  ctx.font = "bold 22px 'Times New Roman', serif";
  for (const c of cities) {
    ctx.fillStyle = "#9d261c";
    ctx.beginPath();
    ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#361e0c";
    ctx.fillText(c.name, c.x + c.lx, c.y + c.ly);
  }

  // Compass rose top-left with Vietnamese direction labels (Bắc -> right, Nam -> left)
  ctx.strokeStyle = "#5c3b1e";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(115, 112, 32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(115, 72); ctx.lineTo(115, 152);
  ctx.moveTo(75, 112); ctx.lineTo(155, 112);
  ctx.stroke();
  ctx.font = "bold 16px 'Times New Roman', serif";
  ctx.fillStyle = "#6c2418";
  ctx.fillText("BẮC", 160, 117);
  ctx.fillText("NAM", 34, 117);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStoneCourtyardTexture(baseHex = "#b9a78e", lineHex = "#7d6d58", seed = 404) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Stone block variation
  const cols = 4;
  const rows = 4;
  const cw = 512 / cols;
  const ch = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw / 2);
    for (let c = -1; c <= cols; c++) {
      const shade = (rand() - 0.5) * 18;
      ctx.fillStyle = shade > 0 ? `rgba(255,245,225,${shade / 260})` : `rgba(35,28,22,${-shade / 240})`;
      ctx.fillRect(c * cw + offset, r * ch, cw - 3, ch - 3);
      ctx.strokeStyle = lineHex;
      ctx.lineWidth = 3;
      ctx.strokeRect(c * cw + offset, r * ch, cw, ch);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

export function createImperialRoofTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#c9922c";
  ctx.fillRect(0, 0, 256, 256);

  // Glazed yellow cylindrical tile ridges (ngói hoàng lưu ly)
  for (let x = 0; x < 256; x += 16) {
    const grad = ctx.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0, "#8f6118");
    grad.addColorStop(0.45, "#e7b94e");
    grad.addColorStop(0.8, "#b88224");
    grad.addColorStop(1, "#7c5212");
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 16, 256);
  }
  ctx.strokeStyle = "rgba(85, 50, 12, 0.35)";
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  return tex;
}

export function createImperialPlaqueTexture(text = "THÁI HÒA ĐIỆN") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#7a1c15";
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = "#e6b850";
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 172);
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 464, 144);

  ctx.fillStyle = "#f7d472";
  ctx.font = "bold 54px 'Times New Roman', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createImperialBannerTexture(bgHex = "#dca532", accentHex = "#99241b") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 228, 484);
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 30, 196, 452);

  // Stylized imperial cloud-dragon medallion in center
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 256, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 256, 38, 0.2, Math.PI * 1.75);
  ctx.stroke();
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(128, 256, 14, 0, Math.PI * 2);
  ctx.fill();

  // Traditional cloud scrolls top & bottom
  for (const cy of [95, 417]) {
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(96, cy, 18, Math.PI * 0.5, Math.PI * 1.9);
    ctx.arc(128, cy - 4, 20, Math.PI, Math.PI * 2);
    ctx.arc(160, cy, 18, Math.PI * 1.1, Math.PI * 0.5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
