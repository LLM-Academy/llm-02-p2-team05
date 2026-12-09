// 제품 정보로 만든 예시 안경. 투명 배경 이미지로 찍어 제품 그림과 착용 사진에 씁니다. 단위는 mm.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";

const LENS = { w: 25, h: 22, gap: 18, e: 0.86, cat: 0 }; // e가 작을수록 네모, cat은 바깥 위쪽을 올린 정도
const BEND = 190; // 앞테가 얼굴을 따라 휘는 반지름

function lensPoint(t, grow = 0) {
  const pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  const c = pow(Math.cos(t), LENS.e), s = pow(Math.sin(t), LENS.e);
  return [(LENS.w + grow) * c * (1 + 0.07 * s), (LENS.h + grow) * s + LENS.cat * (LENS.h + grow) * Math.max(0, c) * Math.max(0, s) ** 1.5];
}
let centerX = LENS.gap / 2 + LENS.w;

function bend(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getX(i) ** 2 / (2 * BEND));
  geo.computeVertexNormals();
  return geo;
}
const bendZ = (x) => -(x ** 2) / (2 * BEND);

// 잘게 나뉜 면이 각져 보이지 않게, 비슷한 방향의 면끼리 법선을 섞습니다.
function smooth(geo, limit = 0.8) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, at = new Map(), src = n.array.slice();
  const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 500)).join();
  for (let i = 0; i < p.count; i++) { const k = key(i); at.has(k) ? at.get(k).push(i) : at.set(k, [i]); }
  for (const same of at.values()) for (const i of same) {
    const v = [0, 0, 0];
    for (const j of same) {
      const dot = src[i * 3] * src[j * 3] + src[i * 3 + 1] * src[j * 3 + 1] + src[i * 3 + 2] * src[j * 3 + 2];
      if (dot > limit) for (let k = 0; k < 3; k++) v[k] += src[j * 3 + k];
    }
    const len = Math.hypot(...v) || 1;
    n.setXYZ(i, v[0] / len, v[1] / len, v[2] / len);
  }
  return g;
}

// 가운데가 살짝 볼록한 렌즈
function lensDisc(side) {
  const rings = 14, n = 96, pos = [], index = [];
  for (let r = 0; r <= rings; r++) for (let i = 0; i < n; i++) {
    const [x, y] = lensPoint((i / n) * Math.PI * 2, 0.6), k = r / rings;
    pos.push(side * centerX + side * x * k, y * k, 0.4 + 1.6 * (1 - k * k));
    if (r < rings) { const a = r * n + i, b = r * n + ((i + 1) % n); index.push(a, a + n, b, b, a + n, b + n); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}

// 호박색 바탕에 짙은 갈색이 번진 호피 무늬 아세테이트
let tortoiseMap;
function tortoise() {
  if (tortoiseMap) return tortoiseMap;
  const c = document.createElement("canvas"), x = c.getContext("2d");
  c.width = c.height = 512;
  x.fillStyle = "#8a4614"; x.fillRect(0, 0, 512, 512);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blot = (color, count, size) => {
    for (let i = 0; i < count; i++) {
      const px = rnd() * 512, py = rnd() * 512, rx = size * (0.5 + rnd()), ry = rx * (0.35 + rnd() * 0.4), turn = rnd() * 3;
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        x.save(); x.translate(px + dx, py + dy); x.rotate(turn); x.scale(rx, ry);
        const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, color); g.addColorStop(0.55, color); g.addColorStop(1, color.slice(0, 7) + "00");
        x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
      }
    }
  };
  blot("#d48a34b0", 26, 60); blot("#3a1708d8", 34, 58); blot("#1c0a05e0", 26, 34);
  tortoiseMap = new THREE.CanvasTexture(c);
  tortoiseMap.colorSpace = THREE.SRGBColorSpace;
  tortoiseMap.wrapS = tortoiseMap.wrapT = THREE.RepeatWrapping;
  tortoiseMap.repeat.set(1 / 62, 1 / 62);
  tortoiseMap.anisotropy = 8;
  return tortoiseMap;
}

function lensPath(side, grow, n = 120) {
  const pts = [];
  for (let i = 0; i < n; i++) { const [x, y] = lensPoint((i / n) * Math.PI * 2, grow); pts.push(new THREE.Vector2(side * (centerX + x), y)); }
  return pts;
}

// 옆에서 본 다리 모양을 두께만큼 밀어냅니다.
function temple(height, thick, from = 0, to = 1) {
  const mid = new THREE.CatmullRomCurve3([[0, 0], [45, 0], [88, -1], [104, -5], [120, -17], [136, -34]].map(([z, y]) => new THREE.Vector3(z, y, 0)));
  const up = [], down = [], n = 70;
  for (let i = 0; i <= n; i++) {
    const u = from + ((to - from) * i) / n, p = mid.getPointAt(u), t = mid.getTangentAt(u);
    const end = Math.sqrt(Math.max(0.05, Math.min(1, (1 - u) * 30)));
    const h = (height(u) / 2) * end;
    up.push(new THREE.Vector2(p.x - t.y * h, p.y + t.x * h)); down.unshift(new THREE.Vector2(p.x + t.y * h, p.y - t.x * h));
  }
  const b = Math.min(0.7, thick / 3);
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([...up, ...down]), { depth: thick - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 8 });
  g.translate(0, 0, -thick / 2 + b);
  g.rotateY(Math.PI / 2); // 앞뒤 길이가 -z를 향함
  return smooth(g);
}

function glasses({ kind, color, lens = "#eef4ff", tint = 0.08, arms = true, trim = "#c9ced6" }) {
  const g = new THREE.Group(), acetate = kind === "acetate";
  const add = (geo, mat, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = shadow; g.add(m); return m; };
  const metal = (c, rough = 0.24) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: rough, clearcoat: 0.3 });
  const steel = metal(trim, 0.2);
  const body = acetate
    ? new THREE.MeshPhysicalMaterial({ ...(color === "tortoise" ? { map: tortoise() } : { color }), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 })
    : metal(color);
  const glass = new THREE.MeshPhysicalMaterial({ color: lens, roughness: 0, transparent: true, opacity: tint, clearcoat: 1, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false });

  if (acetate) {
    // 두 렌즈 둘레와 브릿지를 한 장의 판으로 깎습니다.
    const half = [], n = 150, a0 = Math.PI * 0.92, a1 = Math.PI * 2 + Math.PI * 0.8;
    for (let i = 0; i <= n; i++) { const [x, y] = lensPoint(a0 + ((a1 - a0) * i) / n, 3.3); half.push([centerX + x, y]); }
    const first = half[0], last = half[n], s = new THREE.Shape();
    s.moveTo(first[0], first[1]);
    half.forEach(([x, y]) => s.lineTo(x, y));
    s.quadraticCurveTo(0, last[1] + 0.6, -last[0], last[1]);
    [...half].reverse().forEach(([x, y]) => s.lineTo(-x, y));
    s.quadraticCurveTo(0, first[1] + 3.5, first[0], first[1]);
    [-1, 1].forEach((side) => s.holes.push(new THREE.Path(lensPath(side, 0.4))));
    const geo = new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelSize: 0.9, bevelThickness: 0.9, bevelSegments: 6, curveSegments: 30 });
    geo.translate(0, 0, -1.3);
    add(smooth(geo), body);
  }

  for (const side of [-1, 1]) {
    add(acetate ? lensDisc(side) : bend(lensDisc(side)), glass, false);
    const edge = side * (centerX + LENS.w + 4), hinge = 9, z = acetate ? 0 : bendZ(edge);
    if (!acetate) {
      const loop = new THREE.CatmullRomCurve3(lensPath(side, 0.5, 90).map((p) => new THREE.Vector3(p.x, p.y, 0)), true);
      add(bend(new THREE.TubeGeometry(loop, 260, 0.95, 14, true)), body);
      const ex = side * (centerX + LENS.w), corner = new THREE.CatmullRomCurve3([[ex - side * 0.4, hinge, bendZ(ex)], [edge - side * 0.8, hinge, z + 0.6], [edge, hinge, z - 2], [edge, hinge, z - 7]].map((p) => new THREE.Vector3(...p)));
      add(new THREE.TubeGeometry(corner, 40, 1.15, 14), body);
      const nx = side * (LENS.gap / 2 + 0.6);
      const arm = new THREE.CatmullRomCurve3([[nx, -1, 0], [nx - side * 0.6, -2, -4.5], [nx - side * 1.8, -5, -6], [nx - side * 2, -7, -4.5]].map((p) => new THREE.Vector3(...p)));
      add(new THREE.TubeGeometry(arm, 30, 0.38, 8), steel);
      const pad = add(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.2, transparent: true, opacity: 0.55, clearcoat: 1 }));
      pad.scale.set(1.1, 5.6, 3); pad.position.set(nx - side * 2.4, -7.4, -4.4); pad.rotation.set(0.1, side * 0.5, side * 0.22);
    } else {
      const lug = add(new THREE.CapsuleGeometry(2.7, 4.5, 8, 18), body);
      lug.rotation.x = Math.PI / 2; lug.scale.set(0.75, 1, 1.25); lug.position.set(edge - side * 1.6, hinge, z - 2.2);
      const rivet = add(new THREE.SphereGeometry(0.75, 16, 12), steel);
      rivet.scale.z = 0.4; rivet.position.set(edge - side * 4.2, hinge + 1, 2.2);
    }
    if (!arms) continue;
    const bar = add(new THREE.BoxGeometry(1.8, acetate ? 4 : 2.4, 4.5), steel);
    bar.position.set(edge - side * (acetate ? 2.4 : 0.6), hinge, z - 6);
    const place = (m) => { m.position.set(edge - side * (acetate ? 1.6 : 0), hinge, z - 6); m.rotation.y = side * 0.035; };
    if (acetate) place(add(temple((u) => 6.4 - 2.2 * Math.min(1, u * 1.6) + 2 * Math.max(0, u - 0.7) * 3, 3.6), body));
    else {
      place(add(temple(() => 2.3, 1.2), body));
      place(add(temple((u) => 2.8 + 2.2 * Math.min(1, (u - 0.68) * 5), 2.6, 0.68, 1), new THREE.MeshPhysicalMaterial({ color: "#15171c", roughness: 0.2, clearcoat: 1 })));
    }
  }
  if (!acetate) {
    const b = LENS.gap / 2 + 0.8;
    const bridge = new THREE.CatmullRomCurve3([[-b, 5, 0], [-b * 0.55, 8.4, 0.9], [0, 9.6, 1.1], [b * 0.55, 8.4, 0.9], [b, 5, 0]].map((p) => new THREE.Vector3(...p)));
    add(new THREE.TubeGeometry(bridge, 60, 1.15, 14), body);
  }
  return g;
}

// 브로우라인: 위쪽은 두꺼운 아세테이트 눈썹, 아래는 얇은 금속테, 짙은 렌즈.
function browline({ brow = "#0b0b0c", gold = "#d6b46a", lens = "#1f3a24", tint = 0.82 } = {}) {
  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
  const metal = new THREE.MeshPhysicalMaterial({ color: gold, metalness: 1, roughness: 0.2, clearcoat: 0.4 });
  const acet = new THREE.MeshPhysicalMaterial({ color: brow, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.03 });
  const glass = new THREE.MeshPhysicalMaterial({ color: lens, roughness: 0.02, metalness: 0.1, transparent: true, opacity: tint, clearcoat: 1, envMapIntensity: 2, side: THREE.DoubleSide, depthWrite: false });
  const a0 = -0.12 * Math.PI, a1 = 1.06 * Math.PI, n = 140;
  const thick = (t, i) => (2.3 + 2.9 * Math.max(0, Math.cos(t * 0.78))) * Math.min(1, (n - i) / 14 + 0.25);
  const hinge = lensPoint(0.02 * Math.PI, 3)[1] + 1.5;
  for (const side of [-1, 1]) {
    add(lensDisc(side), glass);
    // 아래 금속테 (렌즈 둘레 전체를 감싸는 가는 선)
    const loop = new THREE.CatmullRomCurve3(lensPath(side, 0.45, 100).map((p) => new THREE.Vector3(p.x, p.y, 0.6)), true);
    add(new THREE.TubeGeometry(loop, 300, 0.62, 12, true), metal);
    // 위 눈썹 (바깥쪽 위가 가장 두껍고 코 쪽으로 가늘어짐)
    const inner = [], outer = [];
    for (let i = 0; i <= n; i++) {
      const t = a0 + ((a1 - a0) * i) / n, [ix, iy] = lensPoint(t, 0.2), [ox, oy] = lensPoint(t, 0.2 + thick(t, i));
      inner.push(new THREE.Vector2(side * (centerX + ix), iy)); outer.push(new THREE.Vector2(side * (centerX + ox), oy));
    }
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape([...outer, ...inner.reverse()]), { depth: 3.4, bevelSize: 0.9, bevelThickness: 0.9, bevelSegments: 6, curveSegments: 40 });
    geo.translate(0, 0, -1.2);
    add(smooth(geo), acet);
    // 눈썹 앞의 금속 장식 두 개
    for (const [t, k] of [[0.12 * Math.PI, 1], [0.3 * Math.PI, 0.8]]) {
      const [x, y] = lensPoint(t, 0.2 + thick(t, 10) * 0.55);
      const stud = add(new THREE.SphereGeometry(1, 20, 12), metal);
      stud.scale.set(1.6 * k, 0.6 * k, 0.45); stud.position.set(side * (centerX + x), y, 3.15); stud.rotation.z = side * -0.25;
    }
    // 코받침
    const nx = side * (LENS.gap / 2 + 0.6);
    const arm = new THREE.CatmullRomCurve3([[nx, -1, 0], [nx - side * 0.6, -2, -4.5], [nx - side * 1.8, -5, -6], [nx - side * 2, -7, -4.5]].map((p) => new THREE.Vector3(...p)));
    add(new THREE.TubeGeometry(arm, 30, 0.38, 8), metal);
    const pad = add(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.2, transparent: true, opacity: 0.5, clearcoat: 1 }));
    pad.scale.set(1.1, 5.6, 3); pad.position.set(nx - side * 2.4, -7.4, -4.4); pad.rotation.set(0.1, side * 0.5, side * 0.22);
    // 경첩과 다리 (아세테이트 다리 + 금속 리벳)
    const edge = side * (centerX + LENS.w + 4.5);
    const lug = add(new THREE.CapsuleGeometry(2.6, 4.2, 8, 18), acet);
    lug.rotation.x = Math.PI / 2; lug.scale.set(0.8, 1, 1.25); lug.position.set(edge - side * 1.8, hinge, -2.2);
    add(new THREE.BoxGeometry(1.6, 3.6, 4.2), metal).position.set(edge - side * 2.2, hinge, -6);
    const tm = add(temple((u) => 6.2 - 2.1 * Math.min(1, u * 1.6) + 2 * Math.max(0, u - 0.7) * 3, 3.4), acet);
    tm.position.set(edge - side * 1.5, hinge, -6); tm.rotation.y = side * 0.035;
    for (const dz of [-11, -14]) { const r = add(new THREE.CylinderGeometry(0.55, 0.55, 0.6, 16), metal); r.rotation.z = Math.PI / 2; r.position.set(edge - side * (1.5 - 1.9), hinge + 0.6, dz); }
  }
  // 브릿지 (렌즈 위쪽을 잇는 금속 막대)
  const b = LENS.gap / 2 + 1.2, top = lensPoint(0.92 * Math.PI, 0)[1] * 0.55;
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-b, top, 0.6], [-b * 0.5, top + 2.4, 1.2], [0, top + 3, 1.4], [b * 0.5, top + 2.4, 1.2], [b, top, 0.6]].map((p) => new THREE.Vector3(...p))), 60, 1.05, 14), metal);
  return g;
}

let renderer, env;
function studio() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  env = roomLight(renderer);
}
// 부드러운 큰 조명과 어두운 면을 섞어야 금속 테두리가 살아납니다.
function roomLight(r) {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: "#8c8c8a", side: THREE.BackSide })));
  const box = (w, h, pos, power) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); room.add(m); };
  box(46, 22, [0, 34, 8], 4.5); box(9, 46, [-34, 8, 14], 5); box(9, 46, [34, 10, 6], 3.4); box(30, 5, [4, 10, 38], 2.4);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ color: "#161616", side: THREE.DoubleSide }));
  dark.position.set(0, -22, 26); dark.lookAt(0, 0, 0); room.add(dark);
  return new THREE.PMREMGenerator(r).fromScene(room, 0.015).texture;
}

function snap(thing, cam, w, h) {
  studio();
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight("#ffffff", 1.2);
  scene.environment = env;
  sun.position.set(-60, 120, 160);
  scene.add(thing, sun);
  renderer.setClearColor(0, 0);
  renderer.setSize(w, h, false);
  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL("image/png");
  scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
  return url;
}

const METAL = { black: "#26272a", silver: "#c4c8cc", brown: "#7b5138", gold: "#d0ac68", navy: "#2b3c70" };
const ACETATE = { black: "#0b0b0c", silver: "#8d9295", brown: "tortoise", gold: "#b9822f", navy: "#17254f" };
const paint = (color, thick) => ({ kind: thick ? "acetate" : "metal", color: (thick ? ACETATE : METAL)[color] || METAL.black });

// 정면. 가로 160mm, 세로 64mm가 그림 한 장에 들어갑니다.
export function frontShot([lens, bridge], color, thick, worn) {
  Object.assign(LENS, { w: lens / 2, h: lens * 0.44, gap: bridge, e: 0.86, cat: 0 });
  centerX = LENS.gap / 2 + LENS.w;
  const far = 420, cam = new THREE.PerspectiveCamera((2 * Math.atan(32 / far) * 180) / Math.PI, 2.5, 5, 1000);
  cam.position.z = far;
  return snap(glasses({ ...paint(color, thick), arms: !worn }), cam, 1600, 640);
}

// 다리 옆면. 길이 방향 -6~length+6mm, 높이 10~-42mm.
export function sideShot(length, color, thick) {
  const g = new THREE.Group(), k = length / 140, part = (geo, p) => {
    const m = new THREE.Mesh(geo, p.kind === "acetate"
      ? new THREE.MeshPhysicalMaterial({ ...(p.color === "tortoise" ? { map: tortoise() } : { color: p.color }), roughness: 0.3, clearcoat: 1 })
      : new THREE.MeshPhysicalMaterial({ color: p.color, metalness: 1, roughness: 0.24 }));
    m.scale.z = k; g.add(m);
  };
  if (thick) part(temple((u) => 6.4 - 2.2 * Math.min(1, u * 1.6) + 6 * Math.max(0, u - 0.7), 3.6), paint(color, true));
  else { part(temple(() => 2.3, 1.2), paint(color, false)); part(temple((u) => 2.8 + 2.2 * Math.min(1, (u - 0.68) * 5), 2.6, 0.68, 1), { kind: "acetate", color: "#111112" }); }
  g.rotation.y = Math.PI / 2; // 앞쪽이 왼쪽, 끝이 오른쪽
  g.updateMatrixWorld(true);
  if (new THREE.Box3().setFromObject(g).max.x < length / 2) g.rotation.y = -Math.PI / 2;
  const cam = new THREE.OrthographicCamera(-6, length + 6, 10, -42, 1, 400);
  cam.position.z = 200;
  return snap(g, cam, Math.round((length + 12) * 8), 416);
}

// 첫 화면: 가까이서 천천히 돌아가는 3D 안경.
// 캔버스가 화면에서 빠지면 스스로 멈추고 정리합니다. 움직임 줄이기 설정이면 한 장만 그립니다.
export function liveHero(canvas, { size = [50, 20], color = "gold", thick = false, look = {}, model = "", lensTint = "", paused = () => false, dist = 330, yaw = 0, pitch = 0.06, roll = 0, sway = 0.7, lift = 0 } = {}) {
  // look: { shape: "round"|"square"|"cat", body: 색 또는 "tortoise", lens: 렌즈 색, tint: 0~1, trim: 장식 금속 색 }
  const shape = { round: [0.86, 0, 0.44], square: [0.55, 0, 0.4], cat: [0.6, 0.35, 0.38], browline: [0.72, 0.05, 0.4] }[look.shape || "round"];
  Object.assign(LENS, { w: size[0] / 2, h: size[0] * shape[2], gap: size[1], e: shape[0], cat: shape[1] });
  centerX = LENS.gap / 2 + LENS.w;
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight("#ffffff", 1.2), cam = new THREE.PerspectiveCamera(24, 1, 10, 2000);
  scene.environment = roomLight(r);
  sun.position.set(-60, 120, 160);
  // 검은 배경에서도 테두리 모양이 보이게, 뒤에서 비추는 가장자리 조명 두 개를 더합니다.
  const rimL = new THREE.DirectionalLight("#fff4e6", 2.2), rimR = new THREE.DirectionalLight("#e8eeff", 1.6);
  rimL.position.set(-180, 80, -140); rimR.position.set(200, 40, -120);
  const base = paint(color, thick);
  const g = look.shape === "browline" ? browline(look) : glasses({ ...base, ...(look.body && { kind: look.metal ? "metal" : "acetate", color: look.body }), ...(look.lens && { lens: look.lens }), ...(look.tint && { tint: look.tint }), ...(look.trim && { trim: look.trim }), arms: true });
  const pivot = new THREE.Group();
  if (!model) pivot.add(g);
  else {
    // 진짜 3D 파일(GLB)을 불러와 가로 140mm 크기로 맞춥니다. 못 불러오면 코드로 그린 안경을 씁니다.
    import("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js")
      .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(model))
      .then(({ scene: m }) => {
        const box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
        const k = 140 / Math.max(size.x, size.z);
        m.position.sub(mid).multiplyScalar(k);
        m.scale.setScalar(k);
        // 렌즈로 보이는 재질(이름에 lens·glass가 있거나 투명한 것)만 선글라스 색으로
        if (lensTint) m.traverse((o) => [].concat(o.material || []).forEach((mt) => {
          if (/lens|glass/i.test(mt.name) || mt.transparent || mt.opacity < 1) Object.assign(mt, { transparent: true, opacity: 0.85 }).color?.set(lensTint);
        }));
        pivot.add(m);
      })
      .catch(() => pivot.add(g));
  }
  scene.add(pivot, sun, rimL, rimR);
  cam.position.set(0, 14, dist); // 가까이서 크게
  cam.lookAt(0, 0, 0);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lean = 0, want = 0, t0 = performance.now(), held = 0, raf = 0;
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = w / h < 1.2 ? 40 : 24; // 좁은 화면은 조금 멀리
    cam.updateProjectionMatrix();
  };
  const move = (e) => { const b = canvas.getBoundingClientRect(); want = ((e.clientX - b.left) / b.width - 0.5) * 0.5; };
  addEventListener("pointermove", move);
  const stop = () => {
    cancelAnimationFrame(raf);
    removeEventListener("pointermove", move);
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    r.dispose();
  };
  const draw = (now) => {
    if (!canvas.isConnected) return stop();
    raf = requestAnimationFrame(draw);
    if (paused() || document.hidden) { t0 = now - held; return; } // 멈춘 동안은 시간을 세지 않음
    held = now - t0;
    const t = held / 1000;
    lean += (want - lean) * 0.05;
    pivot.rotation.y = yaw + Math.sin(t * 0.25) * sway + lean; // 위아래로 뜨지 않고 천천히 좌우로만
    pivot.rotation.x = pitch;
    pivot.rotation.z = roll;
    pivot.position.y = lift;
    fit();
    r.render(scene, cam);
  };
  if (still) { fit(); pivot.rotation.set(pitch, yaw, roll); pivot.position.y = lift; r.render(scene, cam); return; }
  raf = requestAnimationFrame(draw);
}
