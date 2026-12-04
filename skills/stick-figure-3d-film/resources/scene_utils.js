import * as THREE from "three";

export function createSkyDome({
  sunDir = new THREE.Vector3(0.28, 0.14, -0.95).normalize(),
  zenith = 0x18233d,
  mid = 0x463d58,
  horizon = 0xd87f4a,
  horizonOpposite = null,
  sunGlow = 0xffcc84,
  sunDiscIntensity = 1.15,
  fireGlow = 0xd85a2b,
  fireStrength = 0.0,
  fireDir = new THREE.Vector3(-0.58, 0.04, -0.81).normalize(),
  belowColor = new THREE.Color(0x382829),
}) {
  const geo = new THREE.SphereGeometry(115, 36, 22);
  const oppCol = horizonOpposite !== null ? new THREE.Color(horizonOpposite) : new THREE.Color(horizon);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() },
      uZenithColor: { value: new THREE.Color(zenith) },
      uMidColor: { value: new THREE.Color(mid) },
      uHorizonColor: { value: new THREE.Color(horizon) },
      uHorizonOppColor: { value: oppCol },
      uSunGlowColor: { value: new THREE.Color(sunGlow) },
      uSunDisc: { value: sunDiscIntensity },
      uFireGlowColor: { value: new THREE.Color(fireGlow) },
      uFireStrength: { value: fireStrength },
      uFireDir: { value: fireDir.clone().normalize() },
      uBelowColor: { value: belowColor instanceof THREE.Color ? belowColor : new THREE.Color(belowColor) },
      uFlash: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uHorizonOppColor;
      uniform vec3 uSunGlowColor;
      uniform float uSunDisc;
      uniform vec3 uFireGlowColor;
      uniform float uFireStrength;
      uniform vec3 uFireDir;
      uniform vec3 uBelowColor;
      uniform float uFlash;
      varying vec3 vWorldDir;

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec2 horizD = normalize(vec2(d.x, d.z) + vec2(0.0001));
        vec2 horizS = normalize(vec2(uSunDir.x, uSunDir.z) + vec2(0.0001));
        float towardSun = smoothstep(-0.45, 0.75, dot(horizD, horizS));
        vec3 horizCol = mix(uHorizonOppColor, uHorizonColor, towardSun);
        vec3 col = mix(horizCol, uMidColor, smoothstep(0.0, 0.26, h));
        col = mix(col, uZenithColor, smoothstep(0.20, 0.72, h));

        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += uSunGlowColor * pow(sunAmt, 10.0) * 0.48;
        col += vec3(1.0, 0.90, 0.72) * smoothstep(0.9972, 0.9993, sunAmt) * uSunDisc;

        if (uFireStrength > 0.001) {
          float fireAmt = max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uFireDir.x, 0.0, uFireDir.z))), 0.0);
          float lowBand = 1.0 - smoothstep(0.0, 0.19, h);
          col += uFireGlowColor * pow(fireAmt, 6.0) * lowBand * uFireStrength;
        }

        // Subtle distant storm glow (never a harsh white strobe)
        col += vec3(0.18, 0.24, 0.34) * uFlash * (1.0 - smoothstep(0.0, 0.55, h));
        col = mix(col, uBelowColor, smoothstep(0.02, -0.08, d.y));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return { mesh: new THREE.Mesh(geo, mat), mat };
}

export function createWaterSurface({
  sunDir = new THREE.Vector3(0.28, 0.14, -0.95).normalize(),
  deepColor = 0x182538,
  shallowColor = 0x423d52,
  sunColor = 0xffc278,
  fogColor = 0x553f49,
  fogDensity = 0.020,
  waveScale = 1.0,
  pointGlowColor = 0xff9f45,
  pointGlowStrength = 1.0,
}) {
  const geo = new THREE.PlaneGeometry(180, 180, 88, 88);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir.clone().normalize() },
      uDeepColor: { value: new THREE.Color(deepColor) },
      uShallowColor: { value: new THREE.Color(shallowColor) },
      uSunColor: { value: new THREE.Color(sunColor) },
      uPointPos: { value: new THREE.Vector3(0, 2, 0) },
      uPointColor: { value: new THREE.Color(pointGlowColor) },
      uPointStrength: { value: pointGlowStrength },
      uFogColor: { value: new THREE.Color(fogColor) },
      uFogDensity: { value: fogDensity },
      uWaveScale: { value: waveScale },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWaveScale;
      varying vec3 vWorldPos;
      varying float vWaveH;
      void main() {
        vec3 pos = position;
        float w1 = sin(pos.x * 0.9 + uTime * 1.65) * cos(pos.z * 0.85 - uTime * 1.3) * 0.026 * uWaveScale;
        float w2 = sin(pos.x * 2.4 - pos.z * 1.9 + uTime * 2.4) * 0.011 * uWaveScale;
        pos.y += w1 + w2;
        vWaveH = w1 + w2;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSunColor;
      uniform vec3 uPointPos;
      uniform vec3 uPointColor;
      uniform float uPointStrength;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uWaveScale;
      varying vec3 vWorldPos;
      varying float vWaveH;

      void main() {
        float nx = (cos(vWorldPos.x * 0.9 + uTime * 1.65) * 0.045
                  + cos(vWorldPos.x * 2.9 - vWorldPos.z * 2.1 + uTime * 2.5) * 0.035) * min(uWaveScale, 2.2);
        float nz = (-sin(vWorldPos.z * 0.85 - uTime * 1.3) * 0.045
                  - sin(vWorldPos.x * 2.4 + vWorldPos.z * 2.8 - uTime * 1.9) * 0.030) * min(uWaveScale, 2.2);
        vec3 N = normalize(vec3(-nx, 1.0, -nz));
        vec3 V = normalize(cameraPosition - vWorldPos);

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        vec3 col = mix(uDeepColor, uShallowColor, 0.25 + 0.65 * fresnel);

        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 60.0);
        float broadSpec = pow(max(dot(N, H), 0.0), 10.0);
        col += uSunColor * (spec * 1.25 + broadSpec * 0.25 * fresnel);

        if (uPointStrength > 0.001) {
          vec3 toP = uPointPos - vWorldPos;
          float distP = length(toP);
          vec3 Ldir = toP / max(distP, 0.001);
          vec3 HP = normalize(Ldir + V);
          float pSpec = pow(max(dot(N, HP), 0.0), 26.0);
          float atten = 1.0 / (1.0 + 0.14 * distP * distP);
          col += uPointColor * (pSpec * 1.0 + 0.22) * atten * uPointStrength;
        }

        col += vec3(0.24, 0.22, 0.22) * smoothstep(0.015 * uWaveScale, 0.036 * uWaveScale, vWaveH);

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return { mesh: new THREE.Mesh(geo, mat), mat };
}

export function createCurvedCoconutPalm(trunkMat, frondMat, scale = 1.0, lean = 0.28) {
  const g = new THREE.Group();
  const h = 4.9 * scale;
  const dx = lean * 2.1 * scale;

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(dx * 0.28, h * 0.35, 0),
    new THREE.Vector3(dx * 0.72, h * 0.72, 0),
    new THREE.Vector3(dx, h, 0),
  ]);
  const trunkGeo = new THREE.TubeGeometry(trunkCurve, 12, 0.11 * scale, 8, false);
  const pAttr = trunkGeo.attributes.position;
  for (let i = 0; i < pAttr.count; i++) {
    const y = pAttr.getY(i);
    const t = Math.max(0, Math.min(1, y / h));
    const cPt = trunkCurve.getPoint(t);
    const shrink = 1.25 - 0.55 * t;
    pAttr.setX(i, cPt.x + (pAttr.getX(i) - cPt.x) * shrink);
    pAttr.setZ(i, cPt.z + (pAttr.getZ(i) - cPt.z) * shrink);
  }
  trunkGeo.computeVertexNormals();
  g.add(new THREE.Mesh(trunkGeo, trunkMat));

  const crown = new THREE.Group();
  crown.position.set(dx, h, 0);
  g.add(crown);
  g.userData.crown = crown;

  for (let f = 0; f < 8; f++) {
    const angle = (f / 8) * Math.PI * 2 + (f % 2) * 0.2;
    const frondLen = (2.15 + (f % 3) * 0.22) * scale;
    const frondHeight = (0.55 + (f % 2) * 0.25) * scale;
    const frond = createArchedFrondMesh(frondMat, frondLen, frondHeight, 0.36 * scale);
    frond.rotation.y = angle;
    crown.add(frond);
  }
  return g;
}

function createArchedFrondMesh(mat, length, archHeight, maxWidth) {
  const segs = 9;
  const positions = [];
  const indices = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = t * length;
    const y = Math.sin(t * Math.PI * 0.85) * archHeight - t * t * (archHeight * 1.15);
    const halfW = Math.sin(Math.pow(t, 0.72) * Math.PI) * maxWidth;
    const droopV = -halfW * 0.38;
    positions.push(x, y + droopV, -halfW, x, y + 0.03, 0, x, y + droopV, halfW);
  }
  for (let i = 0; i < segs; i++) {
    const r0 = i * 3;
    const r1 = (i + 1) * 3;
    indices.push(r0, r1, r0 + 1, r0 + 1, r1, r1 + 1);
    indices.push(r0 + 1, r1 + 1, r0 + 2, r0 + 2, r1 + 1, r1 + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

export function buildSampanHullGeometry(scaleX = 1, scaleY = 1, scaleZ = 1) {
  const stations = [
    { z: -1.65, w: 0.02, bottomY: 0.38, topY: 0.48 },
    { z: -1.35, w: 0.24, bottomY: 0.14, topY: 0.44 },
    { z: -0.95, w: 0.44, bottomY: 0.02, topY: 0.39 },
    { z: -0.45, w: 0.54, bottomY: -0.04, topY: 0.36 },
    { z: 0.0,   w: 0.56, bottomY: -0.05, topY: 0.35 },
    { z: 0.45,  w: 0.54, bottomY: -0.04, topY: 0.36 },
    { z: 0.95,  w: 0.44, bottomY: 0.02, topY: 0.39 },
    { z: 1.35,  w: 0.24, bottomY: 0.14, topY: 0.44 },
    { z: 1.65,  w: 0.02, bottomY: 0.38, topY: 0.48 },
  ];
  const ringPts = 7;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < stations.length; i++) {
    const s = stations[i];
    const v = i / (stations.length - 1);
    const pts = [
      [-s.w, s.topY],
      [-s.w * 0.88, (s.bottomY + s.topY) * 0.48],
      [-s.w * 0.56, s.bottomY + 0.02],
      [0, s.bottomY],
      [s.w * 0.56, s.bottomY + 0.02],
      [s.w * 0.88, (s.bottomY + s.topY) * 0.48],
      [s.w, s.topY],
    ];
    for (let j = 0; j < ringPts; j++) {
      positions.push(pts[j][0] * scaleX, pts[j][1] * scaleY, s.z * scaleZ);
      uvs.push(j / (ringPts - 1), v * 3.0);
    }
  }
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < ringPts - 1; j++) {
      const a = i * ringPts + j;
      const b = (i + 1) * ringPts + j;
      const c = (i + 1) * ringPts + (j + 1);
      const d = i * ringPts + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Smooth single-sided lofted Vietnamese war-junk hull (chiến thuyền nhà Nguyễn, bow along -Z)
export function buildWarshipHullGeometry() {
  const stations = [
    { z: -4.10, wTop: 0.04, wMid: 0.03, wKeel: 0.02, keelY: 1.02, topY: 1.48 },
    { z: -3.55, wTop: 0.62, wMid: 0.42, wKeel: 0.14, keelY: 0.35, topY: 1.38 },
    { z: -2.85, wTop: 1.04, wMid: 0.84, wKeel: 0.42, keelY: 0.02, topY: 1.30 },
    { z: -1.85, wTop: 1.32, wMid: 1.18, wKeel: 0.76, keelY: -0.14, topY: 1.18 },
    { z: -0.60, wTop: 1.42, wMid: 1.30, wKeel: 0.88, keelY: -0.18, topY: 1.12 },
    { z:  0.80, wTop: 1.40, wMid: 1.28, wKeel: 0.84, keelY: -0.16, topY: 1.14 },
    { z:  2.10, wTop: 1.28, wMid: 1.12, wKeel: 0.68, keelY: -0.06, topY: 1.24 },
    { z:  3.20, wTop: 0.96, wMid: 0.76, wKeel: 0.38, keelY: 0.16, topY: 1.38 },
    { z:  3.85, wTop: 0.68, wMid: 0.48, wKeel: 0.22, keelY: 0.52, topY: 1.50 },
  ];
  const ringPts = 9;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < stations.length; i++) {
    const s = stations[i];
    const v = i / (stations.length - 1);
    const midY = s.keelY * 0.48 + s.topY * 0.52;
    const bilgeY = s.keelY + (s.topY - s.keelY) * 0.16;
    const pts = [
      [-s.wTop, s.topY],
      [-s.wMid, midY],
      [-s.wKeel, bilgeY],
      [-s.wKeel * 0.42, s.keelY + 0.03],
      [0, s.keelY],
      [s.wKeel * 0.42, s.keelY + 0.03],
      [s.wKeel, bilgeY],
      [s.wMid, midY],
      [s.wTop, s.topY],
    ];
    for (let j = 0; j < ringPts; j++) {
      positions.push(pts[j][0], pts[j][1], s.z);
      uvs.push(j / (ringPts - 1) * 2.0, v * 4.5);
    }
  }
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < ringPts - 1; j++) {
      const a = i * ringPts + j;
      const b = (i + 1) * ringPts + j;
      const c = (i + 1) * ringPts + (j + 1);
      const d = i * ringPts + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }
  // Transom stern cap at last station
  const lastBase = (stations.length - 1) * ringPts;
  const cIdx = positions.length / 3;
  const lastS = stations[stations.length - 1];
  positions.push(0, (lastS.keelY + lastS.topY) * 0.55, lastS.z);
  uvs.push(0.5, 0.5);
  for (let j = 0; j < ringPts - 1; j++) {
    indices.push(cIdx, lastBase + j + 1, lastBase + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// 100% symmetrical centered Vietnamese imperial hipped roof (mái đao cung đình Huế)
// Zero non-uniform shear! Concave slope curve + gracefully upturned corner eaves.
export function buildImperialHippedRoofGeometry(width, depth, ridgeLen, height, eaveUpturn = 0.22) {
  const hw = width / 2;
  const hd = depth / 2;
  const hr = Math.min(ridgeLen / 2, hw - 0.5);
  const segsU = 12;
  const segsV = 6;
  const positions = [];
  const uvs = [];
  const indices = [];

  function addSlopedFace(e0, e1, r0, r1, uvRepeatU, uvRepeatV) {
    const base = positions.length / 3;
    for (let iv = 0; iv <= segsV; iv++) {
      const v = iv / segsV; // 0 = eave bottom, 1 = ridge top
      const curveY = Math.pow(v, 1.32);
      for (let iu = 0; iu <= segsU; iu++) {
        const u = iu / segsU;
        const ex = e0.x + (e1.x - e0.x) * u;
        const ez = e0.z + (e1.z - e0.z) * u;
        const rx = r0.x + (r1.x - r0.x) * u;
        const rz = r0.z + (r1.z - r0.z) * u;

        const px = ex + (rx - ex) * v;
        const pz = ez + (rz - ez) * v;
        // Upturned Vietnamese roof corners (mái đao) concentrated at corners near eave
        const cornerFactor = Math.pow(Math.abs(u - 0.5) * 2.0, 3.0) * Math.pow(1.0 - v, 2.0);
        const py = curveY * height + cornerFactor * eaveUpturn;

        positions.push(px, py, pz);
        uvs.push(u * uvRepeatU, v * uvRepeatV);
      }
    }
    const stride = segsU + 1;
    for (let iv = 0; iv < segsV; iv++) {
      for (let iu = 0; iu < segsU; iu++) {
        const a = base + iv * stride + iu;
        const b = a + 1;
        const c = a + stride + 1;
        const d = a + stride;
        indices.push(a, b, d, b, c, d);
      }
    }
  }

  const fl = { x: -hw, z: hd };
  const fr = { x: hw, z: hd };
  const br = { x: hw, z: -hd };
  const bl = { x: -hw, z: -hd };
  const rl = { x: -hr, z: 0 };
  const rr = { x: hr, z: 0 };

  addSlopedFace(fl, fr, rl, rr, width / 1.4, 2.2);
  addSlopedFace(fr, br, rr, rr, depth / 1.4, 2.2);
  addSlopedFace(br, bl, rr, rl, width / 1.4, 2.2);
  addSlopedFace(bl, fl, rl, rl, depth / 1.4, 2.2);

  // Flat underside soffit closing bottom of roof (prevents any sky peeking from below!)
  const sb = positions.length / 3;
  positions.push(-hw, 0.0, hd, hw, 0.0, hd, hw, 0.0, -hd, -hw, 0.0, -hd);
  uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
  indices.push(sb, sb + 3, sb + 1, sb + 1, sb + 3, sb + 2);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
