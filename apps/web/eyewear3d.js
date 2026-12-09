// 제품 정보로 만든 예시 안경. 투명 배경 이미지로 찍어 제품 그림과 착용 사진에 씁니다. 단위는 mm.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";

const LENS = { w: 25, h: 22, gap: 18 };
const BEND = 190; // 앞테가 얼굴을 따라 휘는 반지름

function lensPoint(t, grow = 0) {
  const pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  const c = pow(Math.cos(t), 0.86), s = pow(Math.sin(t), 0.86);
  return [(LENS.w + grow) * c * (1 + 0.07 * s), (LENS.h + grow) * s];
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

function glasses({ kind, color, lens = "#eef4ff", tint = 0.08, arms = true }) {
  const g = new THREE.Group(), acetate = kind === "acetate";
  const add = (geo, mat, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = shadow; g.add(m); return m; };
  const metal = (c, rough = 0.24) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: rough, clearcoat: 0.3 });
  const steel = metal("#c9ced6", 0.2);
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

let renderer, env;
function studio() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  // 부드러운 큰 조명과 어두운 면을 섞어야 금속 테두리가 살아납니다.
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: "#8c8c8a", side: THREE.BackSide })));
  const box = (w, h, pos, power) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); room.add(m); };
  box(46, 22, [0, 34, 8], 4.5); box(9, 46, [-34, 8, 14], 5); box(9, 46, [34, 10, 6], 3.4); box(30, 5, [4, 10, 38], 2.4);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ color: "#161616", side: THREE.DoubleSide }));
  dark.position.set(0, -22, 26); dark.lookAt(0, 0, 0); room.add(dark);
  env = new THREE.PMREMGenerator(renderer).fromScene(room, 0.015).texture;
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
  Object.assign(LENS, { w: lens / 2, h: lens * 0.44, gap: bridge });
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
