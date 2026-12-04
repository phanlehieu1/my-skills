import * as THREE from "three";
import { createFabricTexture, createImperialRobeTexture } from "./textures.js";

export function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Reusable articulated 3D stick-figure builder.
 * Guarantees seamless joints, curved non-stiff coat panels, exact foot grounding, and analytical 2-bone arm IK.
 *
 * Presets:
 * - "nguyen_anh_young"   (Scene 1 & 2: indigo Giao Linh tunic + khan van + side sword)
 * - "nguyen_anh_general" (Scene 3 & 4: royal navy war coat + bronze pauldrons + cape + drawn/sheathed sword)
 * - "gia_long_emperor"   (Scene 5 & 6: imperial gold dragon robe + imperial crown + optional silver beard)
 * - "retainer"           (Soldiers / boatmen: warm earth/slate tunic + conical hat or headband)
 * - "advisor_west"       (Pigneau / Western engineer: dark clerical coat + white collar + brimmed hat)
 * - "mandarin"           (Imperial court official: cerulean or vermilion court robe + winged mandarin hat)
 */
export function createStickCharacter(options = {}) {
  // Support both `preset` (Scenes 1-2) and `style` (Scenes 3-6) seamlessly
  const styleMap = {
    lord_young: { preset: "nguyen_anh_young" },
    general: { preset: "nguyen_anh_general", hasCape: true },
    emperor: { preset: "gia_long_emperor", hasCape: true },
    emperor_aged: { preset: "gia_long_emperor", elder: true, hasCape: true },
    retainer: { preset: "retainer", hatStyle: "nonla" },
    sailor: { preset: "retainer", coatColor: "#31465c", hatStyle: "headband" },
    viet_general: { preset: "nguyen_anh_general", coatColor: "#5c2f24", hatStyle: "helmet", hasCape: false },
    western_advisor: { preset: "advisor_west", hasCape: false },
    mandarin_blue: { preset: "mandarin", coatColor: "#26536b" },
    mandarin_red: { preset: "mandarin", coatColor: "#822a22" },
  };
  const mapped = options.style && styleMap[options.style] ? { ...styleMap[options.style], ...options } : options;
  const {
    preset = "nguyen_anh_young",
    scale = 1.0,
    elder = false,
    hasSword = preset.startsWith("nguyen_anh"),
    hasCape = preset === "nguyen_anh_general",
    coatColor = null,
    sashColor = null,
    hatStyle = null,
    seed = 205,
  } = mapped;

  const root = new THREE.Group();
  root.name = `Char_${preset}`;
  root.scale.setScalar(scale);

  // Palette per preset
  let baseCoat = "#2b4970";
  let accentCoat = "#3a608e";
  let darkPant = 0x1e334f;
  let sashHex = 0x993428;
  let trimHex = 0xd9ab54;
  let useImperialTex = false;

  if (preset === "nguyen_anh_general") {
    baseCoat = "#213c63";
    accentCoat = "#325685";
    darkPant = 0x182a45;
    sashHex = 0x9e2c22;
    trimHex = 0xe0b254;
  } else if (preset === "gia_long_emperor") {
    baseCoat = elder ? "#c49435" : "#d8a538";
    accentCoat = "#f0cf6e";
    darkPant = 0x7c251c;
    sashHex = 0x9e241b;
    trimHex = 0xf2cb68;
    useImperialTex = true;
  } else if (preset === "retainer") {
    baseCoat = coatColor || "#5a4636";
    accentCoat = "#735a45";
    darkPant = 0x2e2620;
    sashHex = sashColor || 0x7a3326;
    trimHex = 0xb5915a;
  } else if (preset === "advisor_west") {
    baseCoat = "#252933";
    accentCoat = "#353b4a";
    darkPant = 0x1c1f26;
    sashHex = 0x4b2f26;
    trimHex = 0xe8dfd0;
  } else if (preset === "mandarin") {
    baseCoat = coatColor || "#2d5278";
    accentCoat = "#3c6a96";
    darkPant = 0x1b2e45;
    sashHex = sashColor || 0x9c2e24;
    trimHex = 0xdcb056;
  }

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6d2ba, roughness: 0.62, metalness: 0.02 });
  const tunicTex = useImperialTex
    ? createImperialRobeTexture(baseCoat, accentCoat, seed)
    : createFabricTexture(baseCoat, accentCoat, seed);
  const tunicMat = new THREE.MeshStandardMaterial({ map: tunicTex, roughness: useImperialTex ? 0.58 : 0.74, metalness: useImperialTex ? 0.14 : 0.05 });
  const darkIndigoMat = new THREE.MeshStandardMaterial({ color: darkPant, roughness: 0.78, metalness: 0.05 });
  const sashMat = new THREE.MeshStandardMaterial({ color: sashHex, roughness: 0.68, metalness: 0.06 });
  const goldMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.32, metalness: 0.80 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x9c7438, roughness: 0.38, metalness: 0.72 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x38271e, roughness: 0.76, metalness: 0.06 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.90 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x161318, roughness: 0.14, metalness: 0.1 });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xfff3de });
  const browMat = new THREE.MeshStandardMaterial({ color: elder ? 0x6f6864 : 0x1c1718, roughness: 0.68 });
  const scabbardMat = new THREE.MeshStandardMaterial({ color: 0x352019, roughness: 0.46, metalness: 0.24 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xdce4ee, roughness: 0.18, metalness: 0.92 });
  const hatDarkMat = new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.72, metalness: 0.08 });
  const bambooHatMat = new THREE.MeshStandardMaterial({ color: 0xc29e65, roughness: 0.88, side: THREE.DoubleSide });

  const THIGH_LEN = 0.34;
  const SHIN_LEN = 0.33;
  const FOOT_H = 0.058;
  const UPPER_ARM_LEN = 0.275;
  const FOREARM_LEN = 0.265;
  const HIP_X = 0.088;
  const SHOULDER_X = 0.172;
  const BASE_PELVIS_Y = THIGH_LEN + SHIN_LEN + FOOT_H;

  // === PELVIS ===
  const pelvis = new THREE.Group();
  pelvis.position.set(0, BASE_PELVIS_Y, 0);
  root.add(pelvis);

  const pelvisCore = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.110, 0.11, 16), darkIndigoMat);
  pelvisCore.position.y = 0.02;
  pelvisCore.castShadow = true;
  pelvisCore.receiveShadow = true;
  pelvis.add(pelvisCore);

  const sashBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.114, 0.116, 0.068, 18), sashMat);
  sashBelt.position.y = 0.068;
  sashBelt.castShadow = true;
  pelvis.add(sashBelt);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.048, 0.026), goldMat);
  beltBuckle.position.set(0, 0.068, 0.114);
  pelvis.add(beltBuckle);

  // Curved split coat flaps
  function createCurvedCoatPanel(arcCenterAngle, arcSpan, length) {
    const pivot = new THREE.Group();
    const g = new THREE.CylinderGeometry(0.114, 0.152, length, 14, 1, true, arcCenterAngle - arcSpan / 2, arcSpan);
    g.translate(0, -length / 2, 0);
    const panelMat = tunicMat.clone();
    panelMat.side = THREE.DoubleSide;
    const panel = new THREE.Mesh(g, panelMat);
    panel.castShadow = true;
    panel.receiveShadow = true;
    pivot.add(panel);

    const trimGeo = new THREE.CylinderGeometry(0.149, 0.153, 0.024, 14, 1, true, arcCenterAngle - arcSpan / 2, arcSpan);
    trimGeo.translate(0, -length + 0.012, 0);
    const trimM = (preset === "gia_long_emperor" ? sashMat : goldMat).clone();
    trimM.side = THREE.DoubleSide;
    pivot.add(new THREE.Mesh(trimGeo, trimM));
    return pivot;
  }

  const flapLen = preset === "gia_long_emperor" || preset === "mandarin" ? 0.42 : 0.30;
  const frontFlapPivot = createCurvedCoatPanel(0, 1.42, flapLen);
  frontFlapPivot.position.set(0, 0.036, 0);
  pelvis.add(frontFlapPivot);

  const backFlapPivot = createCurvedCoatPanel(Math.PI, 1.54, flapLen + 0.03);
  backFlapPivot.position.set(0, 0.036, 0);
  pelvis.add(backFlapPivot);

  // === OPTIONAL SIDE SWORD RIG (properly angled hilt UP-FORWARD, scabbard DOWN-BACK) ===
  let swordRig = null;
  let swordGripMarker = null;
  let scabbardRestMarker = null;
  let hipHiltGroup = null;
  if (hasSword) {
    swordRig = new THREE.Group();
    swordRig.position.set(0.165, 0.065, 0.065);
    swordRig.rotation.set(-0.44, -0.22, -0.06);
    pelvis.add(swordRig);

    const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.02, 0.02), sashMat);
    hanger.position.set(-0.042, 0, 0);
    swordRig.add(hanger);

    const scabbardLen = 0.62;
    const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.013, scabbardLen, 10), scabbardMat);
    scabbard.rotation.x = Math.PI / 2;
    scabbard.position.z = -scabbardLen / 2 + 0.05;
    scabbard.castShadow = true;
    swordRig.add(scabbard);

    const scabbardTip = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.058, 10), goldMat);
    scabbardTip.rotation.x = -Math.PI / 2;
    scabbardTip.position.z = -scabbardLen + 0.025;
    swordRig.add(scabbardTip);

    for (const rz of [-0.09, 0.045]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.024, 10), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.z = rz;
      swordRig.add(ring);
    }

    // Detachable hilt part (can hide when sword is drawn into hand!)
    hipHiltGroup = new THREE.Group();
    swordRig.add(hipHiltGroup);

    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.016, 14), goldMat);
    guard.rotation.x = Math.PI / 2;
    guard.position.z = 0.075;
    guard.castShadow = true;
    hipHiltGroup.add(guard);

    const hiltLen = 0.165;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, hiltLen, 10), sashMat);
    hilt.rotation.x = Math.PI / 2;
    hilt.position.z = 0.083 + hiltLen / 2;
    hilt.castShadow = true;
    hipHiltGroup.add(hilt);

    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), goldMat);
    pommel.position.z = 0.083 + hiltLen + 0.012;
    hipHiltGroup.add(pommel);

    swordGripMarker = new THREE.Object3D();
    swordGripMarker.position.set(0.0, 0.008, 0.083 + hiltLen * 0.56);
    swordRig.add(swordGripMarker);

    scabbardRestMarker = new THREE.Object3D();
    scabbardRestMarker.position.set(0.032, -0.008, -0.11);
    swordRig.add(scabbardRestMarker);
  }

  // === SPINE & CHEST ===
  const spineLower = new THREE.Group();
  spineLower.position.set(0, 0.08, 0);
  pelvis.add(spineLower);

  const waistMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.104, 0.205, 16), tunicMat);
  waistMesh.position.y = 0.095;
  waistMesh.castShadow = true;
  waistMesh.receiveShadow = true;
  spineLower.add(waistMesh);

  const chest = new THREE.Group();
  chest.position.set(0, 0.18, 0);
  spineLower.add(chest);

  const torsoJoint = new THREE.Mesh(new THREE.SphereGeometry(0.1155, 16, 10), tunicMat);
  torsoJoint.scale.set(1.0, 0.55, 1.0);
  chest.add(torsoJoint);

  const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.116, 0.22, 18), tunicMat);
  chestMesh.position.y = 0.105;
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  chest.add(chestMesh);

  const shoulderCap = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.215, 8, 14), tunicMat);
  shoulderCap.rotation.z = Math.PI / 2;
  shoulderCap.position.set(0, 0.188, 0);
  shoulderCap.castShadow = true;
  chest.add(shoulderCap);

  // Chest emblems by preset
  if (preset === "advisor_west") {
    // Crisp white clerical collar bands
    for (const side of [-1, 1]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.09, 0.012), goldMat);
      band.position.set(side * 0.018, 0.17, 0.128);
      chest.add(band);
    }
  } else if (preset === "gia_long_emperor") {
    // Imperial crimson collar V-trim + richly framed golden dragon medallion (zero Z-clip!)
    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.195, 0.012), sashMat);
      lapel.position.set(side * 0.032, 0.118, 0.129);
      lapel.rotation.z = side * 0.34;
      lapel.rotation.x = -0.075;
      chest.add(lapel);
    }
    const medRing = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.010, 20), sashMat);
    medRing.rotation.x = Math.PI / 2;
    medRing.position.set(0, 0.095, 0.133);
    chest.add(medRing);
    const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.012, 20), goldMat);
    medallion.rotation.x = Math.PI / 2;
    medallion.position.set(0, 0.095, 0.136);
    chest.add(medallion);
  } else if (preset !== "retainer") {
    // Giao Linh gold lapel lines aligned cleanly to chest taper slope (zero collar corner clipping!)
    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.195, 0.012), goldMat);
      lapel.position.set(side * 0.030, 0.118, 0.129);
      lapel.rotation.z = side * 0.34;
      lapel.rotation.x = -0.075;
      chest.add(lapel);
    }
  }

  // Optional bronze shoulder pauldrons for General preset
  if (preset === "nguyen_anh_general") {
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        bronzeMat
      );
      pauldron.position.set(side * 0.175, 0.205, 0);
      pauldron.rotation.z = -side * 0.32;
      pauldron.castShadow = true;
      chest.add(pauldron);
    }
  }

  // Soft gravity-draped multi-row cloth cape (eliminates 90-degree rigid board & neck collar gap!)
  let capePivot = null;
  let capeMesh = null;
  let capeBasePos = null;
  if (hasCape) {
    const capeMat = new THREE.MeshStandardMaterial({
      color: 0x8a2820,
      roughness: 0.72,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    capePivot = new THREE.Group();
    capePivot.position.set(0, 0.218, -0.105);
    chest.add(capePivot);

    // Shoulder mantle collar wrapping seamlessly behind neck (closes white back gap!)
    const mantle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.145, 0.08, 16, 1, true, Math.PI * 0.55, Math.PI * 0.90),
      capeMat
    );
    mantle.position.set(0, -0.02, 0.09);
    capePivot.add(mantle);

    const capeGeo = new THREE.PlaneGeometry(0.36, 0.78, 10, 12);
    capeGeo.translate(0, -0.39, 0);
    // Give subtle conical drape flare + natural vertical folds at rest
    const cp = capeGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i);
      const y = cp.getY(i); // 0 -> -0.78
      const v = Math.min(1, Math.max(0, -y / 0.78));
      const flare = 1.0 + v * 0.35;
      const nx = x * flare;
      const curveBack = -0.032 - v * 0.075 - Math.cos((x / 0.18) * Math.PI * 0.5) * 0.028;
      const pleat = Math.sin((x / 0.18) * Math.PI * 3.0) * 0.012 * v;
      cp.setXYZ(i, nx, y, curveBack + pleat);
    }
    capeGeo.computeVertexNormals();
    capeBasePos = new Float32Array(cp.array);
    capeMesh = new THREE.Mesh(capeGeo, capeMat);
    capeMesh.castShadow = true;
    capeMesh.receiveShadow = true;
    capePivot.add(capeMesh);
  }

  const torsoCenterMarker = new THREE.Object3D();
  torsoCenterMarker.position.set(0, 0.09, 0);
  chest.add(torsoCenterMarker);

  // === NECK & HEAD ===
  const neck = new THREE.Group();
  neck.position.set(0, 0.225, 0);
  chest.add(neck);

  const neckCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.095, 12), skinMat);
  neckCyl.position.y = 0.04;
  neckCyl.castShadow = true;
  neck.add(neckCyl);

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.016, 8, 16), preset === "retainer" ? sashMat : goldMat);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = 0.016;
  neck.add(collarRing);

  const head = new THREE.Group();
  head.position.set(0, 0.09, 0);
  neck.add(head);

  const HEAD_R = 0.182;
  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R, 26, 20), skinMat);
  headSphere.scale.set(0.95, 1.04, 0.96);
  headSphere.position.y = HEAD_R * 0.92;
  headSphere.castShadow = true;
  headSphere.receiveShadow = true;
  head.add(headSphere);

  // Expressive Face
  const faceY = HEAD_R * 0.90;
  const eyeZ = HEAD_R * 0.91;
  const eyeGeo = new THREE.SphereGeometry(0.024, 12, 10);

  const leftEyeGroup = new THREE.Group();
  leftEyeGroup.position.set(0.060, faceY, eyeZ);
  head.add(leftEyeGroup);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.scale.set(0.82, 1.24, 0.55);
  leftEyeGroup.add(leftEye);
  const leftCatch = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 8, 8), catchlightMat);
  leftCatch.position.set(0.008, 0.010, 0.012);
  leftEyeGroup.add(leftCatch);

  const rightEyeGroup = new THREE.Group();
  rightEyeGroup.position.set(-0.060, faceY, eyeZ);
  head.add(rightEyeGroup);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.scale.set(0.82, 1.24, 0.55);
  rightEyeGroup.add(rightEye);
  const rightCatch = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 8, 8), catchlightMat);
  rightCatch.position.set(0.008, 0.010, 0.012);
  rightEyeGroup.add(rightCatch);

  const browGeo = new THREE.CapsuleGeometry(0.0085, 0.042, 4, 8);
  browGeo.rotateZ(Math.PI / 2);
  const leftBrow = new THREE.Mesh(browGeo, browMat);
  leftBrow.position.set(0.062, faceY + 0.046, eyeZ + 0.004);
  leftBrow.rotation.z = 0.08;
  head.add(leftBrow);

  const rightBrow = new THREE.Mesh(browGeo, browMat);
  rightBrow.position.set(-0.062, faceY + 0.046, eyeZ + 0.004);
  rightBrow.rotation.z = -0.08;
  head.add(rightBrow);

  const mouthGeo = new THREE.CapsuleGeometry(0.0055, 0.034, 4, 8);
  mouthGeo.rotateZ(Math.PI / 2);
  const mouth = new THREE.Mesh(mouthGeo, new THREE.MeshStandardMaterial({ color: 0x452b22, roughness: 0.8 }));
  mouth.position.set(0, faceY - 0.064, eyeZ - 0.006);
  head.add(mouth);

  // Inner dark speaking mouth oval (hidden at rest, scales smoothly when speaking!)
  const openMouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x2d1614, roughness: 0.9 })
  );
  openMouth.scale.set(1.15, 0.25, 0.45);
  openMouth.position.set(0, faceY - 0.065, eyeZ - 0.005);
  openMouth.visible = false;
  head.add(openMouth);

  // Connected, naturally sculpted silver beard & mustache seated flush on jaw for elder Gia Long (Scene 6)
  if (elder) {
    const beardMat = new THREE.MeshStandardMaterial({ color: 0xd8d4ce, roughness: 0.78 });
    // Softly sculpted jaw-hugging chin beard
    const chinBeard = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), beardMat);
    chinBeard.scale.set(0.88, 1.55, 0.65);
    chinBeard.position.set(0, faceY - 0.118, eyeZ - 0.036);
    head.add(chinBeard);
    // Smooth connected curved mustache arc seated flush above mouth
    const stacheArc = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0095, 8, 18, Math.PI * 0.85), beardMat);
    stacheArc.rotation.z = Math.PI * 0.075;
    stacheArc.position.set(0, faceY - 0.072, eyeZ - 0.014);
    head.add(stacheArc);
  }

  // === HEADWEAR BY PRESET ===
  const ribbons = [];
  const effectiveHat = hatStyle || (
    preset === "gia_long_emperor" ? "emperor_crown" :
    preset === "advisor_west" ? "brimmed_hat" :
    preset === "mandarin" ? "mandarin_hat" :
    preset === "retainer" ? "non_la" : "khan_van"
  );

  if (effectiveHat === "khan_van") {
    const turbanGroup = new THREE.Group();
    turbanGroup.position.set(0, HEAD_R * 1.38, -0.012);
    turbanGroup.rotation.x = -0.14;
    head.add(turbanGroup);

    for (let i = 0; i < 3; i++) {
      const r = 0.168 - i * 0.012;
      const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.029, 10, 24), i === 1 ? tunicMat : darkIndigoMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = i * 0.034;
      band.castShadow = true;
      turbanGroup.add(band);
    }
    const turbanCap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), darkIndigoMat);
    turbanCap.position.y = 0.03;
    turbanGroup.add(turbanCap);

    const frontJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), goldMat);
    frontJewel.scale.set(0.8, 1.15, 0.55);
    frontJewel.position.set(0, 0.036, 0.185);
    turbanGroup.add(frontJewel);

    const topKnot = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), darkIndigoMat);
    topKnot.scale.set(1.0, 0.85, 1.0);
    topKnot.position.set(0, 0.175, -0.015);
    turbanGroup.add(topKnot);

    const hairpin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.21, 8), goldMat);
    hairpin.rotation.z = Math.PI / 2;
    hairpin.position.set(0, 0.175, -0.015);
    turbanGroup.add(hairpin);

    const pinTip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), goldMat);
    pinTip.position.set(0.108, 0.175, -0.015);
    turbanGroup.add(pinTip);

    for (const side of [-1, 1]) {
      const rSeg1 = new THREE.Group();
      rSeg1.position.set(side * 0.045, 0.01, -0.175);
      turbanGroup.add(rSeg1);
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.17, 0.009), tunicMat);
      m1.position.set(0, -0.085, -0.015);
      rSeg1.add(m1);

      const rSeg2 = new THREE.Group();
      rSeg2.position.set(0, -0.165, -0.015);
      rSeg1.add(rSeg2);
      const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.16, 0.008), tunicMat);
      m2.position.set(0, -0.08, -0.012);
      rSeg2.add(m2);
      const tipG = new THREE.Mesh(new THREE.BoxGeometry(0.033, 0.022, 0.009), goldMat);
      tipG.position.set(0, -0.155, -0.012);
      rSeg2.add(tipG);

      ribbons.push({ side, seg1: rSeg1, seg2: rSeg2 });
    }
  } else if (effectiveHat === "emperor_crown") {
    // Imperial Nguyen dynasty Mũ Xung Thiên (black lacquered crown with upturned golden dragon wings & crest)
    const crown = new THREE.Group();
    crown.position.set(0, HEAD_R * 1.38, -0.005);
    head.add(crown);

    const baseBand = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.176, 0.12, 20), hatDarkMat);
    baseBand.position.y = 0.05;
    baseBand.castShadow = true;
    crown.add(baseBand);

    const goldBand = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.016, 8, 24), goldMat);
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.y = 0.008;
    crown.add(goldBand);

    const upperTier = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.142, 0.13, 18), hatDarkMat);
    upperTier.position.set(0, 0.155, -0.015);
    upperTier.castShadow = true;
    crown.add(upperTier);

    // Ornate golden dragon flame emblem on front
    const frontCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), goldMat);
    frontCrest.scale.set(0.85, 1.35, 0.45);
    frontCrest.position.set(0, 0.11, 0.158);
    crown.add(frontCrest);

    const topFinial = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), goldMat);
    topFinial.position.set(0, 0.235, -0.015);
    crown.add(topFinial);

    // Upturned imperial wings (cánh chuồn vàng hướng lên)
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.16, 0.06), goldMat);
      wing.position.set(side * 0.185, 0.145, -0.04);
      wing.rotation.z = -side * 0.38;
      wing.castShadow = true;
      crown.add(wing);
    }
  } else if (effectiveHat === "mandarin_hat") {
    const hat = new THREE.Group();
    hat.position.set(0, HEAD_R * 1.40, -0.005);
    head.add(hat);
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.165, 0.13, 16), hatDarkMat);
    dome.position.y = 0.055;
    hat.add(dome);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.164, 0.013, 8, 20), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.005;
    hat.add(band);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.042, 0.014), hatDarkMat);
      wing.position.set(side * 0.21, 0.065, -0.035);
      hat.add(wing);
    }
  } else if (effectiveHat === "non_la") {
    const non = new THREE.Mesh(new THREE.ConeGeometry(0.295, 0.165, 22, 1, true), bambooHatMat);
    non.position.set(0, HEAD_R * 1.66, 0);
    non.castShadow = true;
    head.add(non);
  } else if (effectiveHat === "brimmed_hat") {
    const hat = new THREE.Group();
    hat.position.set(0, HEAD_R * 1.48, 0);
    head.add(hat);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.016, 20), hatDarkMat);
    brim.castShadow = true;
    hat.add(brim);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.155, 0.13, 16), hatDarkMat);
    top.position.y = 0.07;
    hat.add(top);
  } else if (effectiveHat === "headband") {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.024, 8, 20), sashMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, HEAD_R * 1.32, 0);
    head.add(band);
  } else if (effectiveHat === "helmet") {
    const helm = new THREE.Group();
    helm.position.set(0, HEAD_R * 1.24, 0);
    head.add(helm);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), bronzeMat);
    dome.castShadow = true;
    helm.add(dome);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.018, 8, 20), goldMat);
    rim.rotation.x = Math.PI / 2;
    helm.add(rim);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.11, 10), goldMat);
    spike.position.y = 0.235;
    helm.add(spike);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.14, 10), sashMat);
    plume.rotation.x = Math.PI;
    plume.position.set(0, 0.21, -0.04);
    helm.add(plume);
  }

  // === ARTICULATED ARMS WITH SEAMLESS JOINTS ===
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * SHOULDER_X, 0.185, 0);
    chest.add(shoulder);

    shoulder.add(new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), tunicMat));

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, UPPER_ARM_LEN - 0.055, 8, 12), tunicMat);
    upper.position.y = -UPPER_ARM_LEN / 2;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -UPPER_ARM_LEN, 0);
    shoulder.add(elbow);

    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), tunicMat));

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, FOREARM_LEN - 0.050, 8, 12), tunicMat);
    forearm.position.y = -FOREARM_LEN / 2;
    forearm.castShadow = true;
    elbow.add(forearm);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.035, 0.024, 12), goldMat);
    cuff.position.y = -FOREARM_LEN + 0.022;
    elbow.add(cuff);

    const wrist = new THREE.Group();
    wrist.position.set(0, -FOREARM_LEN, 0);
    elbow.add(wrist);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
    hand.scale.set(0.86, 1.12, 0.74);
    hand.position.y = -0.034;
    hand.castShadow = true;
    wrist.add(hand);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.022, 4, 6), skinMat);
    thumb.position.set(-side * 0.024, -0.026, 0.018);
    thumb.rotation.z = side * 0.55;
    wrist.add(thumb);

    const handCenter = new THREE.Object3D();
    handCenter.position.set(0, -0.035, 0);
    wrist.add(handCenter);

    // Optional drawn sword mounted cleanly in right hand (hidden by default; shown in Scene 4!)
    let handSword = null;
    if (side === -1 && hasSword) {
      handSword = new THREE.Group();
      handSword.visible = false;
      handSword.position.set(0, -0.035, 0.015);
      // Extends cleanly forward-downward along wrist grip axis
      handSword.rotation.set(Math.PI / 2, 0, 0);
      wrist.add(handSword);

      const hGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.15, 10), sashMat);
      handSword.add(hGrip);
      const hPom = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 8), goldMat);
      hPom.position.y = -0.085;
      handSword.add(hPom);
      const hGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.016, 14), goldMat);
      hGuard.position.y = 0.082;
      handSword.add(hGuard);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.68, 0.008), bladeMat);
      blade.position.y = 0.43;
      blade.castShadow = true;
      handSword.add(blade);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.09, 4), bladeMat);
      tip.rotation.y = Math.PI / 4;
      tip.position.y = 0.815;
      handSword.add(tip);
    }

    return { shoulder, elbow, wrist, handCenter, handSword };
  }

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // === ARTICULATED LEGS WITH SEAMLESS KNEES & SCULPTED BOOTS ===
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * HIP_X, -0.015, 0);
    pelvis.add(hip);

    hip.add(new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), darkIndigoMat));

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, THIGH_LEN - 0.065, 8, 12), darkIndigoMat);
    thigh.position.y = -THIGH_LEN / 2;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -THIGH_LEN, 0);
    hip.add(knee);

    knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), darkIndigoMat));

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, SHIN_LEN - 0.055, 8, 12), darkIndigoMat);
    shin.position.y = -SHIN_LEN / 2;
    shin.castShadow = true;
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.set(0, -SHIN_LEN, 0);
    knee.add(ankle);

    const ankleWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.039, 0.046, 10), bootMat);
    ankleWrap.position.set(0, -0.015, 0.004);
    ankleWrap.castShadow = true;
    ankle.add(ankleWrap);

    const bootBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.033, 0.115, 8, 12), bootMat);
    bootBody.rotation.x = Math.PI / 2;
    bootBody.scale.set(1.06, 1.0, 0.78);
    bootBody.position.set(0, -FOOT_H + 0.026, 0.048);
    bootBody.castShadow = true;
    bootBody.receiveShadow = true;
    ankle.add(bootBody);

    const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.012, 12), soleMat);
    sole.scale.set(1.02, 1.0, 2.35);
    sole.position.set(0, -FOOT_H + 0.006, 0.048);
    sole.receiveShadow = true;
    ankle.add(sole);

    const heelMarker = new THREE.Object3D();
    heelMarker.position.set(0, -FOOT_H, -0.028);
    ankle.add(heelMarker);

    const toeMarker = new THREE.Object3D();
    toeMarker.position.set(0, -FOOT_H, 0.125);
    ankle.add(toeMarker);

    return { hip, knee, ankle, heelMarker, toeMarker };
  }

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  // Scratch vectors for zero-GC IK & grounding
  const _S = new THREE.Vector3();
  const _T = new THREE.Vector3();
  const _E = new THREE.Vector3();
  const _u = new THREE.Vector3();
  const _v = new THREE.Vector3();
  const _pole = new THREE.Vector3();
  const _dirLocal = new THREE.Vector3();
  const _parentInvQ = new THREE.Quaternion();
  const _worldQ = new THREE.Quaternion();
  const _down = new THREE.Vector3(0, -1, 0);
  const _m1 = new THREE.Vector3();
  const _m2 = new THREE.Vector3();
  const _m3 = new THREE.Vector3();
  const _m4 = new THREE.Vector3();

  function solveArmIK(armOrSide, targetWorld, poleLocal, weight = 1.0, arcOffsetLocal = null) {
    if (weight <= 0.0001) return;
    const arm = typeof armOrSide === "number" ? (armOrSide > 0 ? leftArm : rightArm) : armOrSide;
    const fkShoulderQ = arm.shoulder.quaternion.clone();
    const fkElbowQ = arm.elbow.quaternion.clone();

    root.updateMatrixWorld(true);
    arm.shoulder.getWorldPosition(_S);
    _T.copy(targetWorld);

    const arc = Math.sin(weight * Math.PI);
    if (arc > 0.001 && arcOffsetLocal) {
      const worldArc = arcOffsetLocal.clone().applyQuaternion(root.getWorldQuaternion(_worldQ));
      _T.addScaledVector(worldArc, arc);
    }

    const L1 = UPPER_ARM_LEN * scale;
    const L2 = (FOREARM_LEN + 0.034) * scale;
    _u.subVectors(_T, _S);
    let d = _u.length();
    d = Math.max(Math.abs(L1 - L2) + 0.04, Math.min(L1 + L2 - 0.005, d));
    _u.normalize();

    _pole.copy(poleLocal).normalize().applyQuaternion(root.getWorldQuaternion(_worldQ));
    _v.copy(_pole).addScaledVector(_u, -_pole.dot(_u));
    if (_v.lengthSq() < 1e-6) _v.set(poleLocal.x, 0, 1);
    _v.normalize();

    const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    _E.copy(_S).addScaledVector(_u, L1 * cosA).addScaledVector(_v, L1 * sinA);

    chest.getWorldQuaternion(_parentInvQ).invert();
    _dirLocal.subVectors(_E, _S).normalize().applyQuaternion(_parentInvQ);
    const ikShoulderQ = new THREE.Quaternion().setFromUnitVectors(_down, _dirLocal);
    arm.shoulder.quaternion.copy(fkShoulderQ).slerp(ikShoulderQ, weight);
    arm.shoulder.updateMatrixWorld(true);

    arm.elbow.getWorldPosition(_E);
    arm.shoulder.getWorldQuaternion(_parentInvQ).invert();
    _dirLocal.subVectors(_T, _E).normalize().applyQuaternion(_parentInvQ);
    const ikElbowQ = new THREE.Quaternion().setFromUnitVectors(_down, _dirLocal);
    arm.elbow.quaternion.copy(fkElbowQ).slerp(ikElbowQ, weight);
    root.updateMatrixWorld(true);
  }

  // Exact foot grounding onto ANY horizontal surface height surfaceY (world Y)
  function snapFeetToY(surfaceY) {
    root.updateMatrixWorld(true);
    leftLeg.heelMarker.getWorldPosition(_m1);
    leftLeg.toeMarker.getWorldPosition(_m2);
    rightLeg.heelMarker.getWorldPosition(_m3);
    rightLeg.toeMarker.getWorldPosition(_m4);
    const minY = Math.min(_m1.y, _m2.y, _m3.y, _m4.y);
    pelvis.position.y += (surfaceY - minY) / scale;
    root.updateMatrixWorld(true);
  }

  // Exact foot grounding in local parent space (perfect when standing on a bobbing ship deck!)
  function snapFeetToLocalY(localSurfaceY) {
    root.updateMatrixWorld(true);
    const invParent = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const minLocalY = Math.min(
      leftLeg.heelMarker.getWorldPosition(_m1).applyMatrix4(invParent).y,
      leftLeg.toeMarker.getWorldPosition(_m2).applyMatrix4(invParent).y,
      rightLeg.heelMarker.getWorldPosition(_m3).applyMatrix4(invParent).y,
      rightLeg.toeMarker.getWorldPosition(_m4).applyMatrix4(invParent).y
    );
    pelvis.position.y += (localSurfaceY - minLocalY);
    root.updateMatrixWorld(true);
  }

  function updateClothAndWind(t, windStrength = 1.0, walkEnv = 0.0) {
    const maxForwardThigh = Math.min(leftLeg.hip.rotation.x, rightLeg.hip.rotation.x);
    const maxBackThigh = Math.max(leftLeg.hip.rotation.x, rightLeg.hip.rotation.x);
    const flutter = (Math.sin(t * 2.6) * 0.024 + Math.sin(t * 4.3) * 0.010) * Math.min(windStrength, 1.5);
    // Clamped front coat drape so crouching drapes downward naturally instead of poking horizontally!
    frontFlapPivot.rotation.x = Math.max(-0.36, Math.min(-0.04, maxForwardThigh * 0.36 - 0.05)) + flutter;
    backFlapPivot.rotation.x = Math.min(0.38, Math.max(0.04, maxBackThigh * 0.45 + 0.08)) + flutter * 1.15;

    for (const r of ribbons) {
      const ph = t * (2.6 + windStrength * 0.9) + r.side * 0.7;
      r.seg1.rotation.x = Math.min(0.45, 0.16 + windStrength * 0.09 + walkEnv * 0.12) + Math.sin(ph) * 0.07 * Math.min(windStrength, 1.5);
      r.seg1.rotation.z = r.side * 0.07 + Math.cos(ph * 0.8) * 0.04 * Math.min(windStrength, 1.5);
      r.seg2.rotation.x = 0.10 + Math.sin(ph - 0.9) * 0.09 * Math.min(windStrength, 1.5);
      r.seg2.rotation.z = Math.cos(ph * 0.9 - 0.6) * 0.05 * Math.min(windStrength, 1.5);
    }

    if (capePivot && capeMesh && capeBasePos) {
      // Gravity counter-rotation prevents cape from tilting into a horizontal shelf when leaning/crouching!
      const torsoPitch = spineLower.rotation.x + chest.rotation.x;
      capePivot.rotation.x = -torsoPitch * 0.85;
      const pos = capeMesh.geometry.attributes.position;
      const wCap = Math.min(windStrength, 2.0);
      for (let i = 0; i < pos.count; i++) {
        const bx = capeBasePos[i * 3];
        const by = capeBasePos[i * 3 + 1];
        const bz = capeBasePos[i * 3 + 2];
        const v = Math.min(1, Math.max(0, -by / 0.78));
        const swayZ = -(0.06 + wCap * 0.085 + walkEnv * 0.06) * v * v;
        const rippleZ = Math.sin(t * (3.6 + wCap * 0.8) - v * 4.2 + bx * 4.0) * (0.025 + 0.018 * wCap) * v;
        const rippleX = Math.cos(t * 2.4 - v * 3.0) * 0.018 * wCap * v;
        pos.setXYZ(i, bx + rippleX, by, bz + swayZ + rippleZ);
      }
      pos.needsUpdate = true;
      capeMesh.geometry.computeVertexNormals();
    }
  }

  function setSpeaking(openAmount = 0) {
    const a = Math.max(0, Math.min(1, openAmount));
    if (a > 0.08) {
      mouth.visible = false;
      openMouth.visible = true;
      openMouth.scale.set(0.95 + a * 0.35, 0.35 + a * 0.95, 0.48);
    } else {
      mouth.visible = true;
      openMouth.visible = false;
    }
  }

  function updateBlinkAndBrows(t, concern = 0, resolve = 0, blinkTimes = [2.4, 6.7, 12.2, 16.8]) {
    let eyeScaleY = 1.0;
    for (const bt of blinkTimes) {
      const b = 1.0 - smoothstep(bt - 0.07, bt, t) * (1.0 - smoothstep(bt + 0.01, bt + 0.09, t)) * 0.92;
      eyeScaleY = Math.min(eyeScaleY, b);
    }
    leftEyeGroup.scale.y = eyeScaleY;
    rightEyeGroup.scale.y = eyeScaleY;

    leftBrow.rotation.z = lerp(0.06 - concern * 0.15, 0.17, resolve);
    rightBrow.rotation.z = lerp(-0.06 + concern * 0.15, -0.17, resolve);
    leftBrow.position.y = faceY + 0.046 + concern * 0.007 - resolve * 0.005;
    rightBrow.position.y = faceY + 0.046 + concern * 0.007 - resolve * 0.005;
  }

  function setSwordDrawn(drawn) {
    if (hipHiltGroup) hipHiltGroup.visible = !drawn;
    if (rightArm.handSword) rightArm.handSword.visible = drawn;
  }

  function resetNeutralPose() {
    pelvis.position.set(0, BASE_PELVIS_Y, 0);
    pelvis.rotation.set(0, 0, 0);
    spineLower.rotation.set(0, 0, 0);
    chest.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    leftLeg.hip.rotation.set(-0.05, 0, 0.03);
    leftLeg.knee.rotation.set(0.07, 0, 0);
    leftLeg.ankle.rotation.set(-0.02, 0, 0);
    rightLeg.hip.rotation.set(0.05, 0, -0.03);
    rightLeg.knee.rotation.set(0.05, 0, 0);
    rightLeg.ankle.rotation.set(-0.10, 0, 0);
    leftArm.shoulder.rotation.set(0.03, 0, 0.18);
    leftArm.elbow.rotation.set(-0.22, 0, 0);
    leftArm.wrist.rotation.set(0, 0, 0);
    rightArm.shoulder.rotation.set(-0.03, 0, -0.14);
    rightArm.elbow.rotation.set(-0.22, 0, 0);
    rightArm.wrist.rotation.set(0, 0, 0);
  }

  function auditMetrics(expectedSurfaceY = null) {
    root.updateMatrixWorld(true);
    const minFootY = Math.min(
      leftLeg.heelMarker.getWorldPosition(_m1).y,
      leftLeg.toeMarker.getWorldPosition(_m2).y,
      rightLeg.heelMarker.getWorldPosition(_m3).y,
      rightLeg.toeMarker.getWorldPosition(_m4).y
    );
    const rElbow = rightArm.elbow.getWorldPosition(new THREE.Vector3());
    const rHand = rightArm.handCenter.getWorldPosition(new THREE.Vector3());
    const torso = torsoCenterMarker.getWorldPosition(new THREE.Vector3());
    const elbowClear = Math.hypot(rElbow.x - torso.x, rElbow.z - torso.z) - (0.132 + 0.036) * scale;
    const mid = rElbow.clone().lerp(rHand, 0.5);
    const forearmClear = Math.hypot(mid.x - torso.x, mid.z - torso.z) - (0.122 + 0.032) * scale;

    return {
      footGap_m: expectedSurfaceY === null ? 0 : Number((minFootY - expectedSurfaceY).toFixed(4)),
      elbowTorsoClearance_m: Number(elbowClear.toFixed(4)),
      forearmTorsoClearance_m: Number(forearmClear.toFixed(4)),
    };
  }

  // Unified aliases so Scenes 1-6 all share exact grounding, IK, cloth, and telemetry helpers
  let _lastConcern = 0;
  let _lastResolve = 0;
  function setExpression(resolve = 0, concern = 0) {
    _lastResolve = resolve;
    _lastConcern = concern;
  }
  function updateSecondaryMotion(t, windStrength = 1.0, walkEnv = 0.0) {
    updateClothAndWind(t, windStrength, walkEnv);
    updateBlinkAndBrows(t, _lastConcern, _lastResolve);
  }
  function measureGrounding(surfaceY) {
    return auditMetrics(surfaceY).footGap_m;
  }
  function measureRightArmClearance() {
    const m = auditMetrics(null);
    return { elbowClear: m.elbowTorsoClearance_m, forearmClear: m.forearmTorsoClearance_m };
  }

  return {
    root,
    pelvis,
    spineLower,
    chest,
    neck,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    swordRig,
    swordGripMarker,
    scabbardRestMarker,
    torsoCenterMarker,
    BASE_PELVIS_Y,
    solveArmIK,
    snapFeetToY,
    snapFeetToLocalY,
    snapToGround: snapFeetToY,
    updateClothAndWind,
    updateBlinkAndBrows,
    updateSecondaryMotion,
    setExpression,
    setSpeaking,
    setSwordDrawn,
    setDrawnSword: setSwordDrawn,
    resetNeutralPose,
    auditMetrics,
    measureGrounding,
    measureRightArmClearance,
  };
}
