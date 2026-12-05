// 3 ORIGINAL NON-CLONED HOST MASCOT VARIANTS + DARK-SCENE STICKER RIM + LIVE RMS LIP-SYNC
// Variants: "thusu" (Jade Topknot + Folding Fan), "beanie" (Burnt-Orange Beanie + Navy Hoodie + Glasses),
//           "scarf" (Curly Espresso Hair + Charcoal Sweater + Crimson Scarf)
// Poses:    "point_explain", "fan_smirk", "glasses_nerd", "shocked_sweat", "corner_peek", "warm_bow"

export const INK = "#0A0806";

export function setInk(ctx, width = 6.0) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}

// Reusable stick-limb stroker: adds a bright outer sticker rim on dark backgrounds so thin limbs never vanish!
export function makeLimbStroker(ctx, darkBg = false) {
  return (drawFn, w = 6.0) => {
    if (darkBg) {
      ctx.strokeStyle = "rgba(225, 240, 255, 0.85)";
      ctx.lineWidth = w + 5.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      drawFn();
      ctx.stroke();
    }
    setInk(ctx, w);
    drawFn();
    ctx.stroke();
  };
}

export function drawHostVariant(
  ctx, x, y,
  scale = 1.0,
  variant = "thusu",
  pose = "point_explain",
  flipX = false,
  extraRot = 0,
  darkBg = false,
  mouthOpen = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(extraRot);
  ctx.scale(flipX ? -scale : scale, scale);

  const limbStroke = makeLimbStroker(ctx, darkBg);
  const isCorner = pose === "corner_peek";

  if (!isCorner) {
    limbStroke(() => {
      ctx.beginPath(); ctx.moveTo(-20, 128); ctx.lineTo(-24, 198); ctx.moveTo(20, 128); ctx.lineTo(24, 198);
    }, 6.0);
    setInk(ctx, 5.8);
    ctx.fillStyle = variant === "thusu" ? "#263638" : (variant === "beanie" ? "#FFFFFF" : "#2E2726");
    for (const [fx, dir] of [[-24, -1], [24, 1]]) {
      ctx.beginPath(); ctx.ellipse(fx + dir * 10, 202, 17, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  // --- TORSO ---
  setInk(ctx, 6.2);
  if (variant === "thusu") {
    ctx.fillStyle = "#1F8A7E";
    ctx.beginPath();
    ctx.moveTo(-44, 24); ctx.quadraticCurveTo(-56, 86, -54, 136);
    ctx.quadraticCurveTo(0, 144, 54, 136); ctx.quadraticCurveTo(56, 86, 44, 24);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#F7F0DF";
    ctx.beginPath(); ctx.moveTo(-26, 24); ctx.lineTo(14, 72); ctx.lineTo(26, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#124C48";
    ctx.beginPath(); ctx.roundRect(-52, 92, 104, 22, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#E8B84B";
    ctx.beginPath(); ctx.arc(0, 103, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (variant === "beanie") {
    ctx.fillStyle = "#2B3A67";
    ctx.beginPath(); ctx.roundRect(-48, 26, 96, 108, 22); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#1F2B4E";
    ctx.beginPath(); ctx.roundRect(-30, 86, 60, 34, 10); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#FAF5E8"; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(-12, 34); ctx.lineTo(-14, 66); ctx.moveTo(12, 34); ctx.lineTo(14, 66); ctx.stroke();
  } else {
    ctx.fillStyle = "#3B4250";
    ctx.beginPath(); ctx.roundRect(-46, 26, 92, 108, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#C93338";
    ctx.beginPath();
    ctx.moveTo(28, 30); ctx.quadraticCurveTo(76, 40, 86, 84);
    ctx.lineTo(58, 94); ctx.quadraticCurveTo(46, 56, 18, 46); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-48, 20, 96, 26, 12); ctx.fill(); ctx.stroke();
  }

  // --- ARMS & PROP ---
  ctx.fillStyle = "#FCE8D5";
  if (pose === "point_explain") {
    limbStroke(() => { ctx.beginPath(); ctx.moveTo(-46, 50); ctx.quadraticCurveTo(-86, 60, -112, 34); }, 6.0);
    setInk(ctx, 5.5); ctx.beginPath(); ctx.arc(-114, 34, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    limbStroke(() => { ctx.beginPath(); ctx.moveTo(-124, 28); ctx.lineTo(-142, 18); }, 5.5);
    limbStroke(() => { ctx.beginPath(); ctx.moveTo(46, 54); ctx.quadraticCurveTo(70, 84, 60, 110); }, 6.0);
    if (variant === "thusu") {
      ctx.save(); ctx.translate(68, 102); ctx.rotate(0.42);
      ctx.fillStyle = "#FAF3E0"; setInk(ctx, 4.5);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 48, -Math.PI * 0.72, -Math.PI * 0.22); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.restore();
    }
  } else if (pose === "fan_smirk") {
    if (variant === "thusu") {
      limbStroke(() => { ctx.beginPath(); ctx.moveTo(-46, 54); ctx.quadraticCurveTo(-74, 48, -44, 12); }, 6.0);
      limbStroke(() => { ctx.beginPath(); ctx.moveTo(46, 54); ctx.quadraticCurveTo(64, 86, 52, 114); }, 6.0);
      ctx.save(); ctx.translate(-34, 14);
      ctx.fillStyle = "#FAF3E0"; setInk(ctx, 4.8);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 56, -Math.PI * 0.85, -Math.PI * 0.15); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.restore();
    } else {
      limbStroke(() => { ctx.beginPath(); ctx.moveTo(-46, 54); ctx.quadraticCurveTo(-82, 66, -94, 34); }, 6.0);
      setInk(ctx, 5.5); ctx.beginPath(); ctx.arc(-96, 30, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      limbStroke(() => { ctx.beginPath(); ctx.moveTo(46, 54); ctx.quadraticCurveTo(68, 86, 54, 114); }, 6.0);
    }
  } else if (pose === "glasses_nerd") {
    limbStroke(() => { ctx.beginPath(); ctx.moveTo(-46, 52); ctx.quadraticCurveTo(-88, 30, -60, -18); }, 6.0);
    setInk(ctx, 5.5); ctx.beginPath(); ctx.arc(-58, -20, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    limbStroke(() => { ctx.beginPath(); ctx.moveTo(46, 54); ctx.quadraticCurveTo(64, 86, 50, 114); }, 6.0);
  } else if (pose === "shocked_sweat") {
    for (const s of [-1, 1]) {
      limbStroke(() => { ctx.beginPath(); ctx.moveTo(s * 46, 50); ctx.quadraticCurveTo(s * 86, 12, s * 96, -38); }, 6.0);
      setInk(ctx, 5.5); ctx.beginPath(); ctx.arc(s * 96, -42, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else {
    for (const s of [-1, 1]) {
      limbStroke(() => { ctx.beginPath(); ctx.moveTo(s * 46, 56); ctx.quadraticCurveTo(s * 80, 74, s * 96, 48); }, 6.0);
      setInk(ctx, 5.5); ctx.beginPath(); ctx.ellipse(s * 104, 44, 16, 10, s * -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  // --- NECK & DISTINCT HEAD / HAIR SILHOUETTE ---
  setInk(ctx, 5.5); ctx.fillStyle = "#FCE8D5"; ctx.fillRect(-10, 8, 20, 20);
  setInk(ctx, 6.4);
  if (variant === "thusu") {
    ctx.beginPath(); ctx.ellipse(0, -40, 62, 58, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#222A38"; ctx.beginPath(); ctx.arc(0, -112, 23, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#22B8A6";
    ctx.beginPath(); ctx.roundRect(-24, -100, 48, 12, 5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, -96); ctx.quadraticCurveTo(54, -92, 66, -68);
    ctx.lineTo(52, -62); ctx.quadraticCurveTo(42, -82, 16, -88); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#222A38";
    ctx.beginPath(); ctx.arc(0, -44, 64, Math.PI * 1.04, Math.PI * 1.96);
    ctx.quadraticCurveTo(26, -64, -12, -56); ctx.quadraticCurveTo(-44, -52, -64, -38); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (variant === "beanie") {
    ctx.beginPath(); ctx.arc(0, -38, 60, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#3D2B24";
    ctx.beginPath(); ctx.moveTo(-58, -52); ctx.lineTo(-42, -38); ctx.lineTo(-26, -54); ctx.lineTo(44, -52);
    ctx.lineTo(58, -42); ctx.lineTo(58, -62); ctx.lineTo(-58, -62); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#E86A2C";
    ctx.beginPath(); ctx.moveTo(-64, -56); ctx.lineTo(-56, -114);
    ctx.quadraticCurveTo(-30, -98, 0, -102); ctx.quadraticCurveTo(30, -98, 56, -114); ctx.lineTo(64, -56);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#CC551C"; ctx.beginPath(); ctx.roundRect(-66, -68, 132, 22, 10); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.ellipse(0, -40, 58, 58, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#4A3123";
    for (const [hx, hy, hr] of [[-48, -74, 24], [-22, -94, 28], [14, -96, 28], [46, -78, 24], [-58, -50, 18], [56, -50, 18]]) {
      ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = "#FCE8D5"; ctx.beginPath(); ctx.ellipse(0, -34, 52, 48, 0, 0, Math.PI * 2); ctx.fill();
  }

  // --- EYES & LIVE RMS LIP-SYNC MOUTH ---
  setInk(ctx, 5.2);
  if (pose === "shocked_sweat") {
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(-20, -34, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(20, -34, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-20, -34, 4.2, 0, Math.PI * 2); ctx.arc(20, -34, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#6CD4FF"; setInk(ctx, 3.8);
    ctx.beginPath(); ctx.moveTo(42, -56); ctx.quadraticCurveTo(51, -38, 42, -32); ctx.quadraticCurveTo(33, -38, 42, -56); ctx.fill(); ctx.stroke();
  } else if (pose === "fan_smirk" || pose === "corner_peek" || pose === "warm_bow") {
    ctx.beginPath(); ctx.arc(-20, -34, 11, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(20, -34, 11, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else {
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(-20, -34, 5.5, 9.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(20, -34, 5.5, 9.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(-22, -38, 2.3, 0, Math.PI * 2); ctx.arc(18, -38, 2.3, 0, Math.PI * 2); ctx.fill();
  }

  setInk(ctx, 4.8);
  if (mouthOpen > 0.14) {
    ctx.fillStyle = "#B83B40";
    ctx.beginPath(); ctx.ellipse(0, -3, 10 + mouthOpen * 6, 4 + mouthOpen * 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (pose === "shocked_sweat") {
    ctx.fillStyle = "#A0242C";
    ctx.beginPath(); ctx.roundRect(-16, -10, 32, 18, 8); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-12, -3); ctx.quadraticCurveTo(0, 6, 12, -3); ctx.stroke();
  }

  if ((variant === "beanie" || pose === "glasses_nerd") && pose !== "shocked_sweat") {
    ctx.fillStyle = pose === "glasses_nerd" ? "rgba(225, 246, 255, 0.85)" : "rgba(255,255,255,0.22)";
    setInk(ctx, 4.4);
    ctx.beginPath(); ctx.arc(-21, -34, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(21, -34, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3, -34); ctx.lineTo(3, -34); ctx.stroke();
    if (pose === "glasses_nerd") {
      ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-30, -24); ctx.lineTo(-14, -44); ctx.moveTo(12, -24); ctx.lineTo(28, -44); ctx.stroke();
    }
  }
  ctx.restore();
}
