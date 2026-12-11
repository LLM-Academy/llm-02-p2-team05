// 편집 화면 왼쪽에서 넣고 바꾸는 것들: 스킨, 블록, 미니블록, 이미지, 요소, 텍스트.
// 위치와 크기는 너비 900을 기준으로 적습니다. 색은 "@ink"처럼 이름으로 적어 스킨을 바꾸면 함께 바뀝니다.
// 그림은 모두 이 파일에서 직접 그린 것입니다 (다른 서비스의 그림을 쓰지 않습니다).

/* 1. 스킨: 색과 글꼴 묶음 */
const pal = (bg, ink, sub, tint, line, accent, dark, on) => ({ bg, ink, sub, tint, line, accent, dark, on });
const SKINS = [ // [값, 이름, 색, 글꼴, 어두운 바탕]
  ["clean", "클린 블루", pal("#ffffff", "#1d2530", "#5f6a78", "#eef3f8", "#d8e0e8", "#2f6fde", "#17365f", "#ffffff"), "sans"],
  ["navy", "네이비 클래식", pal("#ffffff", "#16213d", "#5c6478", "#f3f0e8", "#d9d5c8", "#b08d4f", "#1b2a52", "#ffffff"), "serif"],
  ["night", "블랙 럭셔리", pal("#14130f", "#f4efe4", "#b9b09f", "#211f19", "#3a362c", "#c9a660", "#000000", "#f4efe4"), "serif", 1],
  ["green", "내추럴 그린", pal("#fbfaf5", "#24332a", "#5f6a5a", "#e9efe2", "#d3dccb", "#5f8a5b", "#2c4a37", "#ffffff"), "dodum"],
  ["sand", "웜 샌드", pal("#fbf7f0", "#3d3128", "#776859", "#f1e7d9", "#e0d3c1", "#b9784a", "#5a4030", "#ffffff"), "batang"],
  ["rose", "로즈", pal("#fff9f9", "#42262e", "#7f5e67", "#fae8ea", "#f0d5d9", "#c9667a", "#7a3346", "#ffffff"), "dodum"],
  ["pop", "팝 오렌지", pal("#ffffff", "#181818", "#5a5a5a", "#fff1cf", "#e6d9b4", "#ff6a3d", "#2233c9", "#ffffff"), "black"],
  ["mono", "모노", pal("#ffffff", "#000000", "#5c5c5c", "#f2f2f2", "#cfcfcf", "#333333", "#000000", "#ffffff"), "sans"],
];
const skinOf = (e) => SKINS.find((x) => x[0] === e?.skin) || null;
const rgbOf = (c) => { const h = /^#([0-9a-f]{6})$/i.exec(c || ""); return h ? [0, 2, 4].map((i) => parseInt(h[1].slice(i, i + 2), 16)) : (/rgba?\(([^)]+)\)/.exec(c || "")?.[1].match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); };
const lumOf = (c) => { const [r, g, b] = rgbOf(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
const satOf = (c) => { const v = rgbOf(c), m = Math.max(...v); return m ? (m - Math.min(...v)) / m : 0; };
function token(c, p) {
  if (c === "@onac") return lumOf(p.accent) > 0.6 ? "#111111" : "#ffffff";
  return c?.[0] === "@" ? p[c.slice(1)] || "#111111" : c;
}
// AI가 만든 요소의 색을 밝기로 나눠 스킨 색으로 바꿉니다. mine: 사람이 직접 고른 값 (그대로 둡니다)
function dress(el, e, mine, made) {
  const skin = skinOf(e), p = skin?.[2] || lookPal(), out = { ...el };
  for (const k of ["fill", "c", "sc"]) if (out[k]?.[0] === "@") out[k] = token(out[k], p);
  if (!skin) return out;
  if (el.t === "text" || el.t === "table") if ((made ? mine.font === undefined : !el.font) && (skin[3] !== "black" || el.fs >= 26)) out.font = skin[3];
  if (!made) return out;
  if (el.fill && mine.fill === undefined && !/^rgba/.test(el.fill) && !String(el.fill).startsWith("@")) {
    const l = lumOf(el.fill), s = satOf(el.fill);
    out.fill = el.h <= 3 && el.t === "shape" ? p.line : l > 0.97 ? p.bg : s > 0.35 && l > 0.3 && l < 0.8 ? p.accent : l < 0.3 ? p.dark : p.tint;
  }
  if (el.t === "text" && mine.c === undefined) {
    const l = lumOf(el.c);
    out.c = out.fill ? (lumOf(out.fill) > 0.55 ? "#111111" : "#ffffff") : l > 0.7 ? p.on : l < 0.25 ? p.ink : p.sub;
  }
  if (el.t === "img" && skin[4]) out.blend = 0;
  return out;
}

/* 2. 아이콘과 모양 */
const ICONS = { // 24×24 칸에 선으로 그린 그림: [이름, 선]
  glasses: ["안경 둥근테", "M2 13a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0-8.4 0M13.6 13a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0-8.4 0M10.4 12.4q1.6-1.6 3.2 0M2 12.6L3.6 6M22 12.6L20.4 6"],
  square: ["안경 네모테", "M1.8 10h8.4v4q0 3.2-4.2 3.2T1.8 14zM13.8 10h8.4v4q0 3.2-4.2 3.2t-4.2-3.2zM10.2 11.4q1.8-1.2 3.6 0M1.8 10.4L3.4 6M22.2 10.4L20.6 6"],
  cat: ["안경 캣아이", "M1 8q5 0 9.4 2.4q.6 6-4.2 6T1 8zM23 8q-5 0-9.4 2.4q-.6 6 4.2 6T23 8zM10.4 11q1.6-1 3.2 0"],
  side: ["안경 측면", "M3 8v7M3 9.5h15q3 0 3.5 4v2M3 8.5q2 0 2 3t-2 3.5"],
  lens: ["렌즈", "M12 3a9 9 0 1 0 .01 0M7.5 9.5Q9 6.5 12 6.3M16.5 14.5Q15 17.5 12 17.7"],
  face: ["얼굴", "M12 2.5c5 0 7.2 3.5 7.2 8.2S16 21.5 12 21.5 4.8 15.4 4.8 10.7 7 2.5 12 2.5M7 10.5h4v2.6H7zM13 10.5h4v2.6h-4zM11 11.5h2M10 17.5q2 1.4 4 0"],
  feather: ["가벼움", "M20.5 3.5C12 3.5 7 8 7 15v2h2.5c7 0 11-5 11-13.5zM3.5 20.5L14.5 9.5M9 15h5"],
  shield: ["튼튼함", "M12 2.5l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6zM8.3 12l2.7 2.7 4.8-5.2"],
  sun: ["자외선", "M12 7.5a4.5 4.5 0 1 0 .01 0M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3L19 19M5 19l1.7-1.7M17.3 6.7L19 5"],
  ruler: ["치수", "M2 8.5h20v7H2zM6 8.5v3M10 8.5v4.5M14 8.5v3M18 8.5v4.5"],
  drop: ["물방울", "M12 2.5c4 5 6.2 8.2 6.2 11.5a6.2 6.2 0 0 1-12.4 0c0-3.3 2.2-6.5 6.2-11.5"],
  box: ["상자", "M3 7.5L12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9M7.5 5.2l9 4.6"],
  check: ["확인", "M4 12.5L9.5 18L20 6.5"],
  checkc: ["확인 원", "M12 2.5a9.5 9.5 0 1 0 .01 0M7.5 12.4l3 3 6-6.6"],
  star: ["별", "M12 2.8l2.8 6 6.4.8-4.7 4.5 1.2 6.5L12 17.4l-5.7 3.2 1.2-6.5L2.8 9.6l6.4-.8z"],
  heart: ["하트", "M12 20.5C5 15.5 2.8 12 2.8 8.7A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9.2 1.7c0 3.3-2.2 6.8-9.2 11.8z"],
  medal: ["메달", "M12 2.5a6 6 0 1 0 .01 0M8.3 13.4L7 22l5-3 5 3-1.3-8.6M9.5 8.6l1.8 1.8 3.2-3.5"],
  gift: ["선물", "M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C7 8 6 3 9 3s3 5 3 5 0-5 3-5 2 5-3 5"],
  truck: ["배송", "M2 6h12v10.5H2zM14 10h4.5l3.5 3.5v3h-8M6.5 15a2 2 0 1 0 .01 0M17.5 15a2 2 0 1 0 .01 0"],
  globe: ["해외", "M12 2.5a9.5 9.5 0 1 0 .01 0M2.5 12h19M12 2.5c-5.5 6-5.5 13 0 19c5.5-6 5.5-13 0-19"],
  clock: ["시간", "M12 2.5a9.5 9.5 0 1 0 .01 0M12 7v5.4l3.6 2"],
  calendar: ["날짜", "M3.5 5h17v15.5h-17zM3.5 10h17M8 2.5v4.5M16 2.5v4.5"],
  mail: ["메일", "M3 5.5h18v13H3zM3 6l9 7 9-7"],
  phone: ["전화", "M6 3h3l2 5-2.5 1.6a12 12 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3C10 21 3 14 3 6a3 3 0 0 1 3-3z"],
  chat: ["대화", "M3.5 4h17v12.5H11l-5 4v-4H3.5zM8 9h8M8 12.3h5"],
  user: ["사람", "M12 3a4.5 4.5 0 1 0 .01 0M3.5 21c0-5 3.5-7.5 8.5-7.5s8.5 2.5 8.5 7.5"],
  pin: ["위치", "M12 2.5a7 7 0 0 1 7 7c0 5-7 12-7 12S5 14.5 5 9.5a7 7 0 0 1 7-7zM12 7a2.5 2.5 0 1 0 .01 0"],
  cart: ["장바구니", "M2 3.5h3l2.5 12h11l2.5-9H6M9 18.5a1.3 1.3 0 1 0 .01 0M17 18.5a1.3 1.3 0 1 0 .01 0"],
  doc: ["문서", "M6 2.5h8.5L19 7v14.5H6zM14 2.5V7.5h5M9 12h7M9 16h7"],
  warn: ["주의", "M12 3L22 20.5H2zM12 9.5v5M12 17.2v.6"],
  front: ["정면 그림", "M2 7.6h8.6q.6 0 .6.8c0 3.4-1 6-4.6 6S2 11.600 2 7.600M13.400 7.600H22c0 4-1 6.800-4.600 6.800s-4.600-2.600-4.600-6q0-.800.600-.800M11.200 9.200q.800-.700 1.600 0"],
};
const LINES = { // 100×100 칸에 선으로 그린 모양: [이름, 선, 점선]
  dash: ["점선", "M0 50H100", "8 6"], dot: ["작은 점선", "M0 50H100", "2 5"], double: ["두 줄", "M0 35H100M0 65H100"],
  toward: ["화살표 선", "M0 50H99M94 15L99 50L94 85"], both: ["양쪽 화살표", "M1 50H99M6 15L1 50L6 85M94 15L99 50L94 85"], size: ["치수 선", "M1 50H99M1 5V95M99 5V95"],
  wave: ["물결", "M0 50Q6 0 12.500 50T25 50T37.500 50T50 50T62.500 50T75 50T87.500 50T100 50"], slash: ["빗금", "M1 99L99 1"], curve: ["굽은 화살표", "M2 10Q80 0 92 92M78 74L92 94L99 70"], bracket: ["괄호", "M0 5V50H100V5"],
};
const ring = (n, f) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2, r = f(i); return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`; });
Object.assign(PATHS, {
  diamond: "M50 2L98 50L50 98L2 50Z", penta: "M" + ring(5, () => 48).join("L") + "Z", hexa: "M" + ring(6, () => 48).join("L") + "Z",
  burst: "M" + ring(32, (i) => (i % 2 ? 41 : 49)).join("L") + "Z", spark: "M50 2Q54 46 98 50Q54 54 50 98Q46 54 2 50Q46 46 50 2Z",
  half: "M2 75A48 48 0 0 1 98 75Z", arch: "M2 98V50A48 48 0 0 1 98 50V98Z", ribbon: "M0 10H100L86 50L100 90H0L14 50Z", tagshape: "M2 50L28 8H98V92H28Z",
  flower: "M50 30C40 -8 10 10 30 35C-8 30 -8 70 30 65C10 90 40 108 50 70C60 108 90 90 70 65C108 70 108 30 70 35C90 10 60 -8 50 30Z", plus: "M36 2H64V36H98V64H64V98H36V64H2V36H36Z", para: "M22 5H100L78 95H0Z", brush: "M2 40Q20 22 48 30T98 22Q92 45 99 60Q70 72 46 70T4 80Q10 60 2 40Z",
});
SHAPE_KINDS.push(["diamond", "마름모"], ["penta", "오각형"], ["hexa", "육각형"], ["burst", "톱니 배지"], ["spark", "반짝임"], ["half", "반원"], ["arch", "아치"], ["ribbon", "리본"], ["tagshape", "가격표"], ["flower", "꽃"], ["plus", "더하기"], ["para", "기운 네모"], ["brush", "붓 자국"]);
FONTS.push(["dodum", "고운 돋움", "'Gowun Dodum', var(--kr)"], ["batang", "고운 바탕", "'Gowun Batang', serif"], ["jua", "주아", "'Jua', var(--kr)"], ["dohyeon", "도현", "'Do Hyeon', var(--kr)"], ["gaegu", "개구", "'Gaegu', cursive"], ["song", "송명", "'Song Myung', serif"], ["play", "Playfair", "'Playfair Display', 'Nanum Myeongjo', serif"], ["mont", "Montserrat", "'Montserrat', var(--kr)"]);

/* 3. 넣을 것을 만드는 도우미 */
const T = (text, x, y, w, fs, more) => ({ t: "text", text, x, y, w, h: fs * 1.5, fs, fw: 400, lh: 1.5, c: "@ink", al: "left", ...more });
const PH = (text, x, y, w, fs, more) => T(text, x, y, w, fs, { ph: 1, ...more }); // 사람이 바꿔 써야 하는 안내 글
const R = (x, y, w, h, fill, more) => ({ t: "shape", k: "rect", x, y, w, h, fill, ...more });
const IMG = (src, x, y, w, h, more) => ({ t: "img", src, x, y, w, h, fit: "cover", ...more });
const IC = (k, x, y, s, fill = "@accent", more) => ({ t: "shape", k: "i:" + k, x, y, w: s, h: s, fill, ...more });
const TB = (rows, x, y, w, fs, k = "line", more) => ({ t: "table", k, rows, x, y, w, h: rows.split("\n").length * fs * 2.4, fs, fw: 400, lh: 1.5, c: "@ink", sc: "@line", fill: "@tint", ...more });
const mid = { al: "center" }, bold = { fw: 700 };
const BADGE = (text, x, y, w, fs = 18, more) => T(text, x, y, w, fs, { al: "center", fw: 700, fill: "@accent", c: "@onac", py: 8, px: 14, rad: 999, ...more });
const extraSrc = (i) => (S.extra[i] ? "@x" + i : "");
// 상세페이지의 사양과 거래 조건을 그대로 가져옵니다
function facts(sec) {
  const els = baseOf("page").flatMap((p) => p.els), out = [];
  for (const x of els) if (x.id.startsWith(sec + "/dt:")) { const v = els.find((y) => y.id === x.id.replace("/dt:", "/dd:")); out.push([x.text, v ? v.text : ""]); }
  return out;
}
const factRows = (sec) => facts(sec).map((r) => r.map((x) => x.replace(/\|/g, "/")).join("|")).join("\n") || "항목|내용\n항목|내용";
const factRowsH = (sec, fs) => Math.max(2, facts(sec).length) * fs * 2.5;
const HUES = { black: "#1a1a1a", silver: "#c4c7cb", brown: "#6b4226", gold: "#c9a24e", navy: "#22305c" };

/* 4. 블록: 페이지를 이루는 큰 덩어리 */
const item = (name, h, els, more) => ({ name, h, els, ...more });
const three = (f) => [0, 1, 2].flatMap((i) => f(i, 60 + i * 270));
const BLOCKS = [
  ["제목", [
    item("빈 블록", 300, () => []),
    item("큰 제목", 240, () => [PH("제목을 적어 주세요", 90, 60, 720, 50, { ...mid, ...bold, lh: 1.25 }), PH("짧은 설명을 적어 주세요", 150, 146, 600, 21, { ...mid, c: "@sub" })]),
    item("작은 제목과 글", 260, () => [R(60, 56, 48, 4, "@accent"), PH("제목을 적어 주세요", 60, 72, 780, 36, bold), PH("내용을 적어 주세요. 두세 줄이 읽기 좋습니다.", 60, 144, 780, 20, { c: "@sub" })]),
  ]],
  ["사진", [
    item("사진 크게", 600, () => [IMG("@front", 0, 0, 900, 600)]),
    item("사진 위에 글", 480, () => [IMG("@front", 0, 0, 900, 480), R(0, 0, 900, 480, "#000000", { o: 0.45 }), PH("사진 위의 제목", 90, 180, 720, 48, { ...mid, ...bold, c: "#ffffff", lh: 1.25 }), PH("짧은 설명을 적어 주세요", 150, 258, 600, 20, { ...mid, c: "#ffffff" })]),
    item("사진 왼쪽, 글 오른쪽", 460, () => [IMG("@front", 0, 0, 450, 460), PH("제목을 적어 주세요", 500, 130, 350, 34, { ...bold, lh: 1.3 }), PH("사진에서 눈여겨볼 점을 적어 주세요.", 500, 206, 350, 19, { c: "@sub" })]),
    item("글 왼쪽, 사진 오른쪽", 460, () => [IMG("@front", 450, 0, 450, 460), PH("제목을 적어 주세요", 50, 130, 350, 34, { ...bold, lh: 1.3 }), PH("사진에서 눈여겨볼 점을 적어 주세요.", 50, 206, 350, 19, { c: "@sub" })]),
    item("사진 2장", 420, () => [IMG("@front", 60, 50, 380, 300), IMG(extraSrc(0), 460, 50, 380, 300), PH("사진 설명", 60, 358, 380, 17, { ...mid, c: "@sub" }), PH("사진 설명", 460, 358, 380, 17, { ...mid, c: "@sub" })]),
    item("둥근 사진 3장", 400, () => three((i, x) => [IMG(i ? extraSrc(i - 1) : "@front", x + 20, 50, 200, 200, { mk: "circle" }), PH("이름", x, 268, 240, 21, { ...mid, ...bold }), PH("짧은 설명", x, 304, 240, 17, { ...mid, c: "@sub" })])),
  ]],
  ["제품 소개", [
    item("POINT 01", 720, () => [BADGE("POINT 01", 375, 60, 150), PH("가장 자랑하고 싶은 점", 90, 124, 720, 42, { ...mid, ...bold, lh: 1.3 }), PH("왜 좋은지 한두 줄로 적어 주세요", 150, 192, 600, 20, { ...mid, c: "@sub" }), IMG("@front", 90, 260, 720, 400, { rad: 16 })]),
    item("아이콘 특징 3개", 330, () => three((i, x) => [IC(["feather", "shield", "face"][i], x + 90, 60, 60), PH(["가벼움", "튼튼함", "편안함"][i], x, 140, 240, 23, { ...mid, ...bold }), PH("한 줄 설명", x, 182, 240, 17, { ...mid, c: "@sub" })]), { fill: "@tint" }),
    item("카드 3개", 380, () => three((i, x) => [R(x, 60, 240, 260, "@bg", { k: "round", rad: 18, sw: 1, sc: "@line" }), T("0" + (i + 1), x + 24, 84, 190, 30, { ...bold, c: "@accent" }), PH("특징 이름", x + 24, 142, 190, 23, bold), PH("특징을 두 줄로 적어 주세요", x + 24, 188, 190, 17, { c: "@sub" })]), { fill: "@tint" }),
    item("번호 목록", 420, () => [0, 1, 2].flatMap((i) => [R(60, 60 + i * 105, 54, 54, "@accent", { k: "ellipse" }), T(String(i + 1), 60, 70 + i * 105, 54, 23, { ...mid, ...bold, c: "@onac" }), PH("제목", 140, 56 + i * 105, 700, 23, bold), PH("설명을 적어 주세요", 140, 92 + i * 105, 700, 18, { c: "@sub" })])),
    item("색상 종류", 320, () => { const cs = (S.a.colors || []).slice(0, 5), n = cs.length || 3, w = 780 / n; return [T("Colors", 60, 46, 780, 32, { ...mid, ...bold }), ...Array.from({ length: n }, (_, i) => [R(60 + w * i + w / 2 - 45, 120, 90, 90, HUES[cs[i]] || "@line", { k: "ellipse", sw: 1, sc: "@line" }), (cs[i] ? T : PH)(cs[i] ? COLORS.find((c) => c[0] === cs[i])[2] : "색 이름", 60 + w * i, 226, w, 19, mid)]).flat()]; }),
  ]],
  ["사양과 거래", [
    item("사양표", () => 190 + factRowsH("specs", 19), () => [T("Key specs", 60, 50, 780, 34, bold), TB(factRows("specs"), 60, 120, 780, 19)]),
    item("사이즈 그림", 440, () => { const [l, b, t] = S.a.size ? size() : ["00", "00", "000"], f = S.a.size ? T : PH; return [T("Size", 60, 40, 780, 34, { ...mid, ...bold }), { t: "shape", k: "i:front", x: 260, y: 30, w: 380, h: 380, fill: "@ink", sw: 4 }, { t: "shape", k: "l:size", x: 292, y: 280, w: 138, h: 20, fill: "@accent", sw: 2 }, f(`Lens ${l} mm`, 252, 308, 218, 18, mid), { t: "shape", k: "l:size", x: 436, y: 136, w: 28, h: 18, fill: "@accent", sw: 2 }, f(`Bridge ${b} mm`, 350, 102, 200, 18, mid), f(`Temple ${t} mm`, 600, 190, 218, 18, mid)]; }, { fill: "@tint" }),
    item("거래 조건표", () => 190 + factRowsH("terms", 19), () => [T("Wholesale terms", 60, 50, 780, 34, bold), TB(factRows("terms"), 60, 120, 780, 19)]),
    item("주문 순서 4단계", 300, () => [0, 1, 2, 3].flatMap((i) => { const x = 45 + i * 205; return [R(x + 60, 60, 76, 76, "@accent", { k: "ellipse" }), IC(["mail", "glasses", "doc", "truck"][i], x + 80, 80, 36, "@onac"), T(["Inquiry", "Sample", "Order", "Delivery"][i], x, 156, 196, 21, { ...mid, ...bold }), ...(i < 3 ? [{ t: "shape", k: "l:toward", x: x + 152, y: 88, w: 36, h: 18, fill: "@sub", sw: 2 }] : [])]; })),
    item("자주 묻는 질문", 400, () => [T("FAQ", 60, 46, 780, 34, bold), ...[0, 1].flatMap((i) => [R(60, 120 + i * 120, 780, 100, "@tint", { k: "round", rad: 12 }), PH("Q. 질문을 적어 주세요", 88, 134 + i * 120, 720, 20, bold), PH("A. 답을 적어 주세요", 88, 170 + i * 120, 720, 18, { c: "@sub" })])]),
    item("숫자 비교", 480, () => [PH("비교 제목과 숫자를 실제 값으로 바꿔 주세요", 60, 50, 780, 30, { ...mid, ...bold }), { t: "chart", k: "bar", rows: "우리 제품,14\n비교 대상,25", x: 200, y: 120, w: 500, h: 310, fill: "@accent", c: "@ink" }]),
  ]],
  ["브랜드와 문의", [
    item("브랜드 소개", 320, () => [PH("우리 브랜드를 한 문장으로", 90, 90, 720, 38, { ...mid, ...bold, c: "@on", lh: 1.3 }), PH("언제부터, 왜 안경을 만드는지 적어 주세요", 150, 166, 600, 20, { ...mid, c: "@on" })], { fill: "@dark" }),
    item("샘플 문의 배너", 260, () => [T("Request a sample", 90, 70, 720, 40, { ...mid, ...bold, c: "@onac" }), S.a.email ? T(S.a.email, 150, 142, 600, 22, { ...mid, c: "@onac" }) : PH("이메일을 적어 주세요", 150, 142, 600, 22, { ...mid, c: "@onac" })], { fill: "@accent" }),
  ]],
];

/* 5. 미니블록: 블록 안에 들어가는 작은 덩어리. 넣으면 아래 내용이 밀려납니다. */
const MINIS = [
  ["글", [
    item("제목", 60, () => [PH("제목을 적어 주세요", 60, 0, 780, 36, bold)]),
    item("본문", 70, () => [PH("본문을 적어 주세요", 60, 0, 780, 20, { c: "@sub" })]),
    item("제목과 본문", 110, () => [PH("제목을 적어 주세요", 60, 0, 780, 32, bold), PH("본문을 적어 주세요", 60, 60, 780, 19, { c: "@sub" })]),
  ]],
  ["이미지", [
    item("이미지 1장", 400, () => [IMG("@front", 60, 0, 780, 400)]),
    item("이미지 3장", 220, () => [0, 1, 2].map((i) => IMG(i ? extraSrc(i - 1) : "@front", 60 + i * 265, 0, 250, 220))),
    item("이미지와 설명", 440, () => [IMG("@front", 150, 0, 600, 380), PH("사진 설명을 적어 주세요", 150, 392, 600, 18, { ...mid, c: "@sub" })]),
  ]],
  ["강조태그", [
    item("채운 태그", 48, () => [BADGE("POINT 01", 375, 0, 150, 18, { fill: "@dark", c: "@on" })]),
    item("선 태그", 48, () => [R(375, 0, 150, 43, "transparent", { k: "round", rad: 99, sw: 2, sc: "@ink" }), T("POINT 01", 375, 8, 150, 18, { ...mid, ...bold })]),
    item("손글씨 태그", 56, () => [T("point 01", 350, 0, 200, 36, { ...mid, font: "hand", c: "@accent" })]),
  ]],
  ["설명", [
    item("줄 아래 설명", 120, () => [PH("핵심 가치", 60, 0, 780, 26, bold), R(60, 46, 780, 2, "@ink"), PH("설명을 적어 주세요", 60, 62, 780, 18, { c: "@sub" })]),
    item("짧은 줄 설명", 110, () => [R(60, 0, 44, 3, "@accent"), PH("핵심 가치", 60, 14, 780, 26, bold), PH("설명을 적어 주세요", 60, 60, 780, 18, { c: "@sub" })]),
    item("상자 설명", 110, () => [R(60, 0, 780, 110, "@tint", { k: "round", rad: 14 }), PH("강조할 설명을 적어 주세요", 90, 38, 720, 21, { ...mid, ...bold })]),
    item("따옴표", 110, () => [T("“", 420, 0, 60, 60, { ...mid, ...bold, c: "@accent", lh: 1 }), PH("기억에 남을 한마디", 120, 56, 660, 25, { ...mid, font: "serif" })]),
  ]],
  ["목록", [
    item("체크 목록", 130, () => [0, 1, 2].flatMap((i) => [IC("checkc", 60, 2 + i * 44, 26), PH("내용을 적어 주세요", 100, i * 44, 740, 20)])),
    item("점 목록", 120, () => [0, 1, 2].flatMap((i) => [R(64, 12 + i * 40, 8, 8, "@accent", { k: "ellipse" }), PH("내용을 적어 주세요", 88, i * 40, 750, 19)])),
    item("표 목록", 140, () => [TB("항목|설명을 적어 주세요\n항목|설명을 적어 주세요\n항목|설명을 적어 주세요", 60, 0, 780, 18, "line", { ph: 1 })]),
    item("아이콘 카드 4개", 190, () => [0, 1, 2, 3].flatMap((i) => { const x = 60 + i * 198; return [R(x, 0, 186, 190, "@tint", { k: "round", rad: 14 }), IC(["feather", "shield", "face", "star"][i], x + 69, 26, 48), PH("핵심 가치", x, 90, 186, 20, { ...mid, ...bold }), PH("짧은 설명", x, 126, 186, 16, { ...mid, c: "@sub" })]; })),
  ]],
  ["구분", [
    item("가는 선", 24, () => [R(60, 11, 780, 2, "@line")]),
    item("점 세 개", 30, () => [0, 1, 2].map((i) => R(425 + i * 20, 10, 10, 10, "@accent", { k: "ellipse" }))),
    item("빈 자리", 60, () => [R(60, 0, 780, 60, "transparent")]),
  ]],
];

/* 6. 요소와 텍스트: 아무 데나 놓고 옮기는 것 */
const solo = (name, el) => item(name, el.h, () => [{ x: 0, y: 0, ...el }], { w: el.w });
const frame = (name, more) => solo(name, IMG("", 0, 0, 260, 260, more));
const linePick = (k) => solo(LINES[k][0], { t: "shape", k: "l:" + k, w: 320, h: ["slash", "curve"].includes(k) ? 160 : ["dash", "dot", "double"].includes(k) ? 12 : 30, fill: "@ink", sw: 2 });
const iconPick = (k) => solo(ICONS[k][0], { t: "shape", k: "i:" + k, w: 90, h: 90, fill: "@ink" });
const sticker = (name, k, text, w, h, fs, more) => item(name, h, () => [{ t: "shape", k, x: 0, y: 0, w, h, fill: "@accent", ...more }, T(text, 0, h / 2 - fs * 0.65, w, fs, { ...mid, ...bold, lh: 1.3, c: "@onac" })], { w });
const chart = (name, k, rows) => solo(name, { t: "chart", k, rows, w: 380, h: 250, fill: "@accent", c: "@ink" });
const ELEMENTS = [
  ["이미지 프레임", [frame("네모 프레임", {}), frame("둥근 프레임", { rad: 28 }), frame("원 프레임", { mk: "circle" }), frame("아치 프레임", { mk: "arch" }), frame("육각 프레임", { mk: "hexa" }), frame("인증마크 자리", { fit: "contain", mk: "mark" })]],
  ["안경 그림", ["glasses", "square", "cat", "side", "lens", "face"].map(iconPick)],
  ["심볼", ["check", "checkc", "star", "heart", "medal", "shield", "warn", "feather", "sun", "drop", "ruler", "user"].map(iconPick)],
  ["아이콘", ["truck", "box", "globe", "clock", "calendar", "mail", "phone", "chat", "pin", "cart", "doc", "gift"].map(iconPick)],
  ["선", [solo("선", R(0, 0, 320, 3, "@ink", { k: "line" })), ...Object.keys(LINES).map(linePick)]],
  ["도형", SHAPE_KINDS.filter(([k]) => k !== "line").map(([k, t]) => solo(t, { t: "shape", k, w: 160, h: 160, fill: "@accent", sc: "#111111", sw: 0 }))],
  ["스티커", [sticker("NEW 배지", "burst", "NEW", 140, 140, 30), sticker("BEST 리본", "ribbon", "BEST", 220, 70, 28), sticker("가격표", "tagshape", "SALE", 190, 90, 28), sticker("말풍선", "bubble", "Hello!", 200, 130, 26, {}), sticker("둥근 배지", "ellipse", "TOP", 120, 120, 30), sticker("붓 자국", "brush", "POINT", 260, 90, 30)]],
  ["차트", [chart("막대", "bar", "A,30\nB,50\nC,80"), chart("가로 막대", "hbar", "A,30\nB,50\nC,80"), chart("선", "line", "1월,20\n2월,45\n3월,40\n4월,80"), chart("원", "pie", "A,50\nB,30\nC,20")]],
  ["표", [["선 표", "line"], ["칸 표", "box"], ["머리글 표", "head"]].map(([n, k]) => solo(n, TB("항목|내용 1|내용 2\n구분 1|-|-\n구분 2|-|-", 0, 0, 420, 17, k)))],
  ["그라데이션", [["위에서 어둡게", "gv", "#000000", "transparent"], ["아래로 어둡게", "gv", "transparent", "#000000"], ["하늘", "gv", "#3fa0bd", "#9adcee"], ["노을", "gv", "#ff6a2f", "#ffb764"], ["분홍", "gv", "#efc7e6", "#f8f0dc"], ["보라", "gh", "#3023ae", "#c86dd7"], ["금색", "gh", "#c2a163", "#f1e3c2"], ["먹색", "gh", "#111111", "#55524c"]].map(([n, k, a, b]) => solo(n, { t: "shape", k, w: 300, h: 180, fill: a, sc: b }))],
];
const label1 = (name, w, h, els) => item(name, h, () => els, { w });
const TEXTS = [
  ["일반 텍스트", [label1("큰 제목 텍스트", 560, 64, [PH("큰 제목을 적어 주세요", 0, 0, 560, 42, bold)]), label1("부제목 텍스트", 460, 44, [PH("부제목을 적어 주세요", 0, 0, 460, 28, { fw: 600 })]), label1("본문 텍스트", 440, 34, [PH("본문을 적어 주세요", 0, 0, 440, 19)])]],
  ["글꼴별", FONTS.map(([v, name]) => label1(name, 400, 60, [PH(name + " 글꼴", 0, 0, 400, 34, { font: v, al: "center" })]))],
  ["꾸민 글자", [
    label1("형광펜", 300, 50, [PH("강조할 글", 0, 0, 300, 28, { ...mid, ...bold, fill: "#fff0a3", c: "#111111", py: 4, px: 12 })]),
    label1("검은 상자", 300, 56, [PH("강조할 글", 0, 0, 300, 26, { ...mid, ...bold, fill: "#111111", c: "#ffffff", py: 8, px: 14 })]),
    label1("둥근 태그", 200, 46, [BADGE("NEW", 0, 0, 200, 20)]),
    label1("버튼", 240, 52, [BADGE("Contact us", 0, 0, 240, 20, { rad: 0, fill: "@dark", c: "@on", py: 11 })]),
    label1("밑줄 글", 320, 56, [PH("밑줄 있는 글", 0, 0, 320, 30, { ...mid, ...bold }), R(40, 50, 240, 4, "@accent")]),
    label1("겹친 글자", 360, 70, [T("POINT", 4, 4, 360, 46, { ...mid, font: "black", c: "@accent" }), T("POINT", 0, 0, 360, 46, { ...mid, font: "black" })]),
  ]],
];
const LIBS = { block: BLOCKS, mini: MINIS, el: ELEMENTS, text: TEXTS };
const tall = (it) => (typeof it.h === "function" ? it.h() : it.h);

/* 7. 차트와 표 그리기 */
function chartSVG(el) {
  const rows = String(el.rows || "").split("\n").map((x) => x.split(",")).filter((x) => x.length > 1).slice(0, 12).map(([n, v]) => [n.trim(), Math.max(0, numOr(v))]);
  const max = Math.max(1, ...rows.map((x) => x[1])), n = rows.length || 1, f = col(el.fill, "#c2a163"), ink = col(el.c, "#111111"), text = (x, y, s, a = "middle") => `<text x="${x}" y="${y}" text-anchor="${a}" fill="${ink}" font-size="15">${esc(s)}</text>`;
  let g = "";
  if (el.k === "hbar") { const h = 240 / n; rows.forEach(([t, v], i) => { const w = (v / max) * 230; g += text(84, 10 + h * i + h / 2 + 5, t, "end") + `<rect x="92" y="${10 + h * i + h * 0.2}" width="${w}" height="${h * 0.6}" rx="4" fill="${f}"/>` + text(98 + w, 10 + h * i + h / 2 + 5, v, "start"); }); }
  else if (el.k === "pie") { const sum = rows.reduce((a, x) => a + x[1], 0) || 1; let at = 0; rows.forEach(([t, v], i) => { const a = (at / sum) * 6.2832 - 1.5708, b = ((at + v) / sum) * 6.2832 - 1.5708, p = (r, q) => `${(130 + r * Math.cos(q)).toFixed(1)} ${(130 + r * Math.sin(q)).toFixed(1)}`; at += v; const o = Math.max(0.25, 1 - i * 0.25); g += (v >= sum ? `<circle cx="130" cy="130" r="110" fill="${f}"/>` : `<path d="M130 130L${p(110, a)}A110 110 0 ${b - a > 3.1416 ? 1 : 0} 1 ${p(110, b)}Z" fill="${f}" fill-opacity="${o}"/>`) + `<rect x="262" y="${40 + i * 30}" width="15" height="15" fill="${f}" fill-opacity="${o}"/>` + text(284, 53 + i * 30, `${t} ${v}`, "start"); }); }
  else { const w = 380 / n, pt = rows.map(([, v], i) => [10 + w * i + w / 2, 218 - (v / max) * 180]); rows.forEach(([t, v], i) => { const [x, y] = pt[i]; if (el.k === "bar") g += `<rect x="${x - w * 0.28}" y="${y}" width="${w * 0.56}" height="${218 - y}" rx="4" fill="${f}"/>`; g += text(x, y - 8, v) + text(x, 244, t); }); g += `<path d="M6 218H394" stroke="${ink}" stroke-opacity=".3"/>`; if (el.k === "line") g += `<polyline points="${pt.map((x) => x.join(",")).join(" ")}" fill="none" stroke="${f}" stroke-width="4"/>` + pt.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${f}"/>`).join(""); }
  return `<svg viewBox="0 0 400 260" aria-hidden="true">${g}</svg>`;
}
function tableHTML(el, u) {
  const rows = String(el.rows || "").split("\n").slice(0, 30).map((x) => x.split("|").slice(0, 6)), n = Math.max(1, ...rows.map((x) => x.length)), line = `${u(1)} solid ${col(el.sc, "#d9d5cb")}`;
  return `<div style="display:grid;grid-template-columns:repeat(${n},1fr);${el.k === "box" ? `border-top:${line};border-left:${line}` : `border-top:${line}`}">${rows.map((r, i) => Array.from({ length: n }, (_, j) => `<span style="padding:${u(numOr(el.fs) * 0.45)} ${u(numOr(el.fs) * 0.6)};border-bottom:${line};${el.k === "box" ? `border-right:${line};` : ""}${el.k === "head" && !i || el.k === "box" && !j ? `background:${col(el.fill)};font-weight:700;` : el.k === "line" && !j ? "font-weight:600;" : ""}">${esc((r[j] || "").trim())}</span>`).join("")).join("")}</div>`;
}

/* 8. 왼쪽 패널 */
const thumb = (els, w, h) => { const e = editOf(tabNow()); return `<span class="ed-thumb">${pageBox({ w, h, els: els.map((x, i) => dress({ id: "t" + i, ...x }, e, {}, false)) }, 0, false)}</span>`; };
function libHTML(name) {
  const wide = name === "block" || name === "mini";
  return `<input type="search" class="ed-find" placeholder="찾기" aria-label="넣을 것 찾기"><div class="ed-cats">${LIBS[name].map(([c], i) => `<button type="button" data-cat="${i}">${c}</button>`).join("")}</div>` + LIBS[name].map(([c, list], i) => `<section data-sec="${i}"><h3>${c}</h3><div class="ed-lib lib-${name}">${list.map((it, j) => {
    const w = wide ? 900 : it.w, h = tall(it);
    const pad = wide ? 0 : name === "text" ? 20 : Math.max(w, h) * 0.12, side = name === "el" ? Math.max(w, h) + pad * 2 : 0, W = side || w + pad * 2, H = side || h + pad * 2;
    const els = it.els().map((x) => ({ ...x, x: x.x + (W - w) / 2, y: x.y + (H - h) / 2 }));
    return `<button type="button" data-add="lib:${name}:${i}:${j}" data-name="${esc(`${c} ${it.name}`)}" title="${esc(it.name)}" aria-label="${esc(it.name)} 넣기">${thumb(els, W, Math.max(H, wide ? 60 : 0))}${name === "el" ? "" : `<small>${esc(it.name)}</small>`}</button>`;
  }).join("")}</div></section>`).join("");
}
function skinHTML() {
  const skin = editOf(tabNow())?.skin || "", sw = (p) => ["bg", "tint", "accent", "dark", "ink"].map((k) => `<i style="background:${p[k]}"></i>`).join("");
  return `<p>원하는 느낌을 적으면 AI가 상세페이지를 처음부터 새로 디자인합니다. 배치, 글자 크기, 움직임도 말할 수 있습니다. 비워 두면 AI가 알아서 정합니다.</p>
    <textarea id="ai-look" rows="3" maxlength="200" aria-label="원하는 느낌" placeholder="예: 90년대 잡지처럼 사진을 겹치고 글자는 아주 크게">${esc(AI.lookNote || "")}</textarea>
    ${AI.busy.design ? busyHTML("디자인하고 있습니다. 1~2분 걸립니다.") : `<button type="button" class="main" data-lookai${AI.text ? "" : " disabled"}>AI로 새로 디자인</button>`}${errHTML("design")}${offHTML("text")}
    ${S.look ? `${S.lookWhy ? `<p>${esc(S.lookWhy)}</p>` : ""}${S.lookMissed ? `<p>못 한 것: ${esc(S.lookMissed)}</p>` : ""}<button type="button" class="sub" data-lookreset>처음 디자인으로</button>` : ""}
    ${freeView() ? "" : `    <h3>색만 바꾸기</h3><div class="ed-skins"><button type="button" data-skin="" aria-pressed="${!skin}"><span>${sw(lookPal())}</span>지금 디자인</button>${SKINS.map(([v, n, p]) => `<button type="button" data-skin="${v}" aria-pressed="${skin === v}"><span>${sw(p)}</span>${n}</button>`).join("")}</div>
    <h3>배경색</h3><p>바꿀 블록의 빈 곳을 누른 뒤 고르세요.</p><div class="ed-grid sw">${SWATCHES.map((c) => `<button type="button" data-bg="${c}" style="background:${c}" aria-label="배경색 ${c}"></button>`).join("")}</div>`}`;
}
