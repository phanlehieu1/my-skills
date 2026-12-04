# 3D Architecture, Rigging & Rendering Gotchas

Hard-won pitfalls discovered and eliminated during full 2-minute Three.js production. Check every item when authoring new scenes so defects never reach a render.

---

## 1. Geometry & Normals

### Never put front + back triangles into one shared-vertex `BufferGeometry`
- **Bug**: Adding reversed indices `(a, b, d)` AND `(d, b, a)` to the same vertex buffer causes `computeVertexNormals()` to average `+N` and `-N` into zero/corrupted normals → curved boat hulls look like crumpled dark paper.
- **Fix**: Emit **single-sided outward-wound triangles ONLY**, call `computeVertexNormals()`, and set `side: THREE.DoubleSide` on the `MeshStandardMaterial` so WebGL automatically flips normals on the inside faces. (Already fixed in `resources/scene_utils.js`.)

### Never apply non-uniform `scale(sx, 1, sz)` to a Y-rotated `ConeGeometry` (4-sided pyramid roof)
- **Bug**: Rotating a 4-sided cone by `rotation.y = Math.PI / 4` and then scaling `(1.18, 1.0, 0.56)` in parent/object order shears the square diagonally into a skewed parallelogram roof!
- **Fix**: Build roofs with axis-aligned centered vertices (`buildImperialHippedRoofGeometry` in `resources/scene_utils.js`) — symmetrical 4-slope hipped roof with concave curvature, upturned corners (`mái đao`), and a closed underside soffit ceiling.

### Orienting curved `CylinderGeometry` boat canopies (`mui thuyền`)
- In Three.js `CylinderGeometry`, `theta = 0` is along **`+Z`** and cylinder length runs along **`Y`**.
- To form an arch running along boat `Z` and curving OVER `+Y`:
  ```js
  const geo = new THREE.CylinderGeometry(r, r, len, 18, 1, true, Math.PI * 0.53, Math.PI * 0.94);
  geo.rotateX(Math.PI / 2); // y -> z, z -> -y, so theta in [pi/2, 3pi/2] arches cleanly over +Y!
  ```
- Keep internal boat floorboards narrower and shorter than the curved hull bottom so box corners never poke beneath the waterline.

### Sail battens on billowing cloth
- Straight cylinders poke out at the edges and bury inside the belly of a vertex-animated billowing sail.
- Use narrow multi-segment `PlaneGeometry` rib ribbons updated with the exact same parabolic `u * v` bulge equation (offset `-0.014` forward of the sail surface) so every bamboo batten hugs the cloth seamlessly edge-to-edge.

### Close interior architecture behind columns & pavilions
- Always extend palace back walls all the way up into the roof soffit and add a horizontal veranda soffit ceiling slab so low-angle close-ups never leak blue sky between the architrave beam and roof.
- Never place a lone roofless column in front of an infinite ocean; build a complete pavilion wall/columns/roof alcove or courtyard perimeter walls + trees + distant hills.
- For outdoor/window exteriors, add dark silhouette rooflines/trees outside lower window panes so they never read as a pitch-black void.

---

## 2. Character Rigging, Cloth & IK

### Rigid plank capes vs. gravity-draped cloth
- A 2-box hinged cape attached to `chest` sticks out horizontally at `90°` like a table when the character crouches/kneels and slices through nearby characters when flapping.
- `resources/rig.js` fixes this with a **10×12 multi-row vertex-animated cloth mesh** mounted on `capePivot` with a closed shoulder mantle collar and counter-rotation `-(spineLower.rx + chest.rx) * 0.85` so gravity always pulls the cape downward naturally. Also clamp `frontFlapPivot.rotation.x` (`>= -0.36`) when crouching.

### Grounded one-knee-down kneel vs. floating toe-tip crouch
- Bending both hips/knees deeply without lowering one knee creates an awkward toe-tip hover.
- Use an asymmetric **one-knee-down heroic kneel**: front leg planted flat (`hip.x = -1.22, knee.x = 1.28, ankle.x = -0.06`), rear knee lowered (`hip.x = 0.14, knee.x = 1.48, ankle.x = -0.42`), followed by `snapFeetToY(GROUND_Y)`.

### Guaranteed `0.000 m` prop grip IK (spears, oars, war pieces, railings)
- **Never hardcode world coordinates for a tilted prop** (a `0.05 rad` tilt shifts a `1.15 m` spear grip by `6+ cm`, creating a visible detached hand!).
- Attach an invisible `THREE.Object3D` grip marker directly to the prop group, call `prop.updateMatrixWorld(true)`, and read `gripMarker.getWorldPosition(tmpV)` into `solveArmIK`.
- Always check total arm reach (`UPPER_ARM_LEN + FOREARM_LEN + hand ≈ 0.585 m`). If a character slides a piece across a wide table, either raise the table height (`~0.92 m`), have the character lean/step laterally with the push, or shrink table depth so the piece stays strictly inside `< 0.54 m` of the shoulder on every frame.
- For resting a hand on top of a railing (`RAIL_TOP_Y`), target `RAIL_TOP_Y + 0.052` with a gently relaxed elbow pole (`y ≈ -0.08`) so the forearm approaches from ABOVE without penetrating the stone rail.

### Preventing weapon / rigging collisions with faces & hats
- **Boatman oar**: Terminate handle at chest height (`~1.20 m`), angle outward (`+Z` tilt into water outside hull), and stand clear of the `nón lá` brim radius (`0.295 m`).
- **Sword draw & raise**: Never snap a sword into hand in 1 frame. Animate a `0.5s` draw pull while scaling `rightArm.handSword.scale.y` from `0.28 → 1.0`, then raise with outward shoulder roll (`rx ≈ -2.14, rz ≈ -0.68`) so the blade stands cleanly beside the silhouette, never crossing the face.
- **Ship rigging stays**: NEVER run a centerline forestay from masthead to bow tip if a character stands on the bow centerline — it will pass straight through their face! Use twin port/starboard outer bow stays (`x = ±0.96`).

---

## 3. Lighting, Particles, Sky & HUD

- **Directional twilight skies**: When a scene has both front and reverse camera angles (e.g., looking toward sunset over water vs. looking back at a character), pass `horizonOpposite` to `createSkyDome` so the direction opposite the sun stays deep cool twilight instead of glowing like a second sunset.
- **No square `PointsMaterial` embers**: `THREE.Points` renders harsh flat squares on SwiftShader. Always use soft radial-gradient `THREE.Sprite` particles with `AdditiveBlending` and tiny scale (`0.022–0.036`).
- **Avoid parchment blowout**: On candlelit tabletop maps, set map material `roughness: 0.96, metalness: 0.0`, keep table lamp intensity moderate (`~4.0`), and offset city text labels `~52–56 px` north (`-Z`) of red city dots so 3D pieces never occlude lettering from a 45° camera angle.
- **Headless SwiftShader white frames & server timeouts**:
  - Launch Chromium with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`.
  - Call `renderer.getContext().finish()` at the end of `renderAtTime(t)` + wait `requestAnimationFrame` before `page.screenshot()`.
  - Serve static assets with `scripts/serve_threaded.py` (`ThreadingHTTPServer`), never `python -m http.server`.
