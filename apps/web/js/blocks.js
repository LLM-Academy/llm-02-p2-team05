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
  boston: ["안경 보스턴", "M2 9.500q4-2 8.400 0c.4 4-1.200 7-4.200 7S1.600 13.500 2 9.500M13.600 9.500q4.400-2 8.400 0c.4 4-1.200 7-4.200 7s-4.600-3-4.200-7M10.400 10.800q1.600-1.400 3.200 0M2 9.800L3.600 5.500M22 9.800L20.400 5.500"],
  aviator: ["안경 보잉", "M2 8.500h8.200c.6 4.500-1.400 8.500-4.400 8.500S1.800 13 2 8.500M13.800 8.500H22c.2 4.500-.8 8.500-3.800 8.500s-5-4-4.400-8.500M10.200 8.500h3.600M10.300 11q1.700-1.500 3.400 0"],
  rimless: ["안경 무테", "M10.200 12q1.800-1.600 3.600 0M2 11L3.600 6M22 11L20.400 6M4 10h4.200M15.800 10H20M9.600 12.500q-.4 3.500-3.600 3.500t-3.800-3.500M21.800 12.500q-.6 3.500-3.800 3.500t-3.600-3.500"],
  half: ["안경 반무테", "M2 12.500V9h8.400v3.500M13.600 12.500V9H22v3.500M10.400 10.600q1.600-1.400 3.200 0M2 9.500L3.600 5.500M22 9.500L20.400 5.500M2.600 14.600q1 2.400 3.600 2.400t3.600-2.400M14.200 14.600q1 2.400 3.600 2.400t3.600-2.400"],
  shade: ["선글라스", "M2 9h8.400v3.500q0 4-4.200 4t-4.200-4zM13.600 9H22v3.500q0 4-4.200 4t-4.200-4zM10.400 10.600q1.600-1.200 3.200 0M2 9L3.600 5.500M22 9L20.400 5.500M3.500 13.500L8 9M5.200 16L10 11.200M15 13.500L19.500 9M16.800 16L21.600 11.200"],
  nosepad: ["코받침", "M8.500 4C5 8 4 13 5.500 18.500q2.500 2 4-1C11 13 10.500 8 8.500 4M15.500 4C19 8 20 13 18.500 18.500q-2.500 2-4-1C13 13 13.500 8 15.500 4"],
  hinge: ["경첩", "M2.500 8.500H10v7H2.500zM14 8.500h7.500v7H14zM10 10h4v4h-4zM12 6.500v11M5.500 12h.01M18.500 12h.01"],
  temple: ["안경다리", "M2.500 7v4.500M2.500 8.500h12.500c4 0 5.500 3 6.500 8q-1.800 1.800-3 0c-.8-3.500-2-5-4.500-5H2.500"],
  case: ["안경 케이스", "M2.500 11.500q0-4.500 4.500-4.500h10q4.500 0 4.500 4.500v2q0 4-4.500 4H7q-4.500 0-4.500-4zM2.500 12h19M10.500 12v2h3v-2"],
  cloth: ["안경닦이", "M3.500 4.500l1.700 1 1.700-1 1.700 1 1.700-1 1.700 1 1.700-1 1.700 1 1.700-1 1.700 1 1.700-1v15l-1.700-1-1.700 1-1.700-1-1.700 1-1.700-1-1.700 1-1.700-1-1.700 1-1.700-1-1.700 1zM8 14.500l6-6M11 16l6-6"],
  screw: ["나사", "M12 3a4 4 0 1 0 .01 0M9.800 5.200l4.400 3.600M10 10.800v7.700l2 2.500 2-2.500v-7.700M10 13.500l4-1M10 16l4-1"],
  leaf: ["친환경", "M20.500 3.500C9 3.500 4.500 8.500 4.500 14c0 3 2 5 5 5 6 0 11-4.500 11-15.500M3.500 21.500C6 15.500 10 11.500 15 9"],
  recycle: ["다시 쓰기", "M8.500 8L12 2.800 15.500 8M12 2.800l3 5.200M17.500 11l3.300 5.800q-.6 2-2.800 2H14M16 16.500l-2.300 2.300 2.300 2.300M10 18.800H6q-2.400 0-3-2l3-5.300M3.800 12.500l2.700-1 .8 2.800"],
  bend: ["탄성", "M3 17C3 7 21 7 21 17M6 4.500L3.500 7 6 9.500M18 4.500L20.500 7 18 9.500M3.500 7H8M20.500 7H16"],
  bolt: ["번개", "M13.500 2.500L4.500 13.500H11L9.500 21.500 19.500 10H13z"],
  eye: ["눈", "M1.800 12C6 5.500 18 5.500 22.200 12 18 18.500 6 18.500 1.800 12M12 9a3 3 0 1 0 .01 0"],
  smile: ["웃는 얼굴", "M12 2.500a9.500 9.500 0 1 0 .01 0M8.500 9.500v.6M15.500 9.500v.6M7.500 14q4.500 4.500 9 0"],
  thumb: ["좋아요", "M3 10.500h4v10H3zM7 11.500l4-8.500c2.500 0 3 1.500 2.500 3.500L13 9.500h6q2 0 1.700 2l-1.300 7q-.4 2-2.400 2H7"],
  crown: ["왕관", "M3.500 18.500L2 7l5.500 4.500L12 4l4.500 7.500L22 7l-1.500 11.500zM3.500 21.500h17"],
  spark: ["반짝임", "M10 4q1 7 7.500 8.500Q11 14 10 21 9 14 2.500 12.500 9 11 10 4M18.500 2.500q.4 2.700 3 3.300-2.600.6-3 3.300-.4-2.700-3-3.300 2.600-.6 3-3.300"],
  lock: ["안전", "M5 10.500h14v10.500H5zM8 10.500V7.500a4 4 0 0 1 8 0v3M12 14.500v2.500"],
  info: ["안내", "M12 2.500a9.500 9.500 0 1 0 .01 0M12 11v6M12 7.200v.6"],
  factory: ["공장", "M2.500 20.500V9l6 4V9l6 4V4h5l1.500 16.500zM6.500 16.500h2M11 16.500h2M15.500 16.500h2"],
  hands: ["거래", "M2 7l4-1.500 5 1.500 3-1 4 .5 4 1.500v8l-3 .5-5.500 4q-1.500.8-2.500-.5L5.500 15.500 2 15.500M11 7L8.500 11q2 1.500 4-.5l1-1 6 6.500"],
  store: ["매장", "M3 9.500L5 3.500h14l2 6M3 9.500a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M4.500 12v9h15v-9M9.500 21v-5.500h5V21"],
  camera: ["카메라", "M2.500 7.500H7l2-3h6l2 3h4.500v12h-19zM12 9.500a4 4 0 1 0 .01 0"],
  card: ["카드", "M2.500 5h19v14h-19zM2.500 9.500h19M6 15h4"],
  coin: ["금액", "M12 2.500a9.500 9.500 0 1 0 .01 0M7 8.500l2.500 7.500L12 9l2.500 7 2.500-7.500M6.500 11.800h11"],
  percent: ["할인", "M19 5L5 19M7 4.500a2.800 2.800 0 1 0 .01 0M17 13.800a2.800 2.800 0 1 0 .01 0"],
  swap: ["교환", "M3 8.500h16M15 4.500l4 4-4 4M21 16H5M9 12l-4 4 4 4"],
  search: ["찾기", "M10.500 3a7.500 7.500 0 1 0 .01 0M16 16l5.500 5.500"],
  link: ["링크", "M10 14a4.500 4.500 0 0 0 6.500 0l3.500-3.500a4.500 4.500 0 0 0-6.500-6.500L12 5.500M14 10a4.500 4.500 0 0 0-6.500 0L4 13.500A4.500 4.500 0 0 0 10.500 20L12 18.500"],
  down: ["내려받기", "M12 3v12.500M7 10.500l5 5 5-5M3.500 20.500h17"],
  play: ["재생", "M12 2.500a9.500 9.500 0 1 0 .01 0M9.800 8l6.200 4-6.200 4z"],
  headset: ["상담", "M4 14.500V12a8 8 0 0 1 16 0v2.500M2.800 13.500h4v6h-4zM17.200 13.500h4v6h-4zM19.200 19.500q0 2.500-5 2.500"],
  front: ["정면 그림", "M2 7.6h8.6q.6 0 .6.8c0 3.4-1 6-4.6 6S2 11.600 2 7.600M13.400 7.600H22c0 4-1 6.800-4.600 6.800s-4.600-2.600-4.600-6q0-.800.600-.800M11.200 9.200q.800-.700 1.600 0"],
};
const LINES = { // 100×100 칸에 선으로 그린 모양: [이름, 선, 점선]
  dash: ["점선", "M0 50H100", "8 6"], dot: ["작은 점선", "M0 50H100", "2 5"], double: ["두 줄", "M0 35H100M0 65H100"],
  toward: ["화살표 선", "M0 50H99M94 15L99 50L94 85"], both: ["양쪽 화살표", "M1 50H99M6 15L1 50L6 85M94 15L99 50L94 85"], size: ["치수 선", "M1 50H99M1 5V95M99 5V95"],
  wave: ["물결", "M0 50Q6 0 12.500 50T25 50T37.500 50T50 50T62.500 50T75 50T87.500 50T100 50"], slash: ["빗금", "M1 99L99 1"], curve: ["굽은 화살표", "M2 10Q80 0 92 92M78 74L92 94L99 70"], bracket: ["괄호", "M0 5V50H100V5"],
  zigzag: ["지그재그", "M0 90L10 10L20 90L30 10L40 90L50 10L60 90L70 10L80 90L90 10L100 90"], dashdot: ["점과 선", "M0 50H100", "14 5 2 5"], triple: ["세 줄", "M0 15H100M0 50H100M0 85H100"],
  dots: ["끝점 선", "M2 50H98M2 30V70M98 30V70M1 50H4M96 50H99"], loop: ["고리 화살표", "M2 80C30 95 62 70 56 36C52 12 34 18 38 42C44 72 74 70 97 40M84 36L98 39L94 62"], swoosh: ["밑줄 긋기", "M2 60C30 30 70 24 98 34C64 34 40 48 30 70C50 60 72 58 88 62"],
  circle: ["손 동그라미", "M70 8C34 -4 3 20 3 50C3 82 34 97 60 94C88 90 99 66 96 44C92 18 66 6 34 14"], corner: ["모서리 표시", "M0 22V1H14M86 1H100V22M100 78V99H86M14 99H0V78"], step: ["계단", "M0 98H25V66H50V34H75V2H100"], cross: ["가위표", "M4 4L96 96M96 4L4 96"],
};
const ring = (n, f) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2, r = f(i); return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`; });
Object.assign(PATHS, {
  diamond: "M50 2L98 50L50 98L2 50Z", penta: "M" + ring(5, () => 48).join("L") + "Z", hexa: "M" + ring(6, () => 48).join("L") + "Z",
  burst: "M" + ring(32, (i) => (i % 2 ? 41 : 49)).join("L") + "Z", spark: "M50 2Q54 46 98 50Q54 54 50 98Q46 54 2 50Q46 46 50 2Z",
  half: "M2 75A48 48 0 0 1 98 75Z", arch: "M2 98V50A48 48 0 0 1 98 50V98Z", ribbon: "M0 10H100L86 50L100 90H0L14 50Z", tagshape: "M2 50L28 8H98V92H28Z",
  flower: "M50 30C40 -8 10 10 30 35C-8 30 -8 70 30 65C10 90 40 108 50 70C60 108 90 90 70 65C108 70 108 30 70 35C90 10 60 -8 50 30Z", plus: "M36 2H64V36H98V64H64V98H36V64H2V36H36Z", para: "M22 5H100L78 95H0Z", octa: "M" + ring(8, () => 48).join("L") + "Z",
  star4: "M" + ring(8, (i) => (i % 2 ? 20 : 48)).join("L") + "Z", sun12: "M" + ring(24, (i) => (i % 2 ? 34 : 48)).join("L") + "Z", scallop: "M" + ring(12, () => 42).map((p) => p + " A11.500 11.500 0 0 1 ").join("") + ring(12, () => 42)[0] + "Z",
  moon: "M64 4A47 47 0 1 0 96 66A40 40 0 0 1 64 4Z", cloud: "M24 84A20 20 0 0 1 20 44A25 25 0 0 1 64 30A21 21 0 0 1 82 46A19 19 0 0 1 80 84Z", droplet: "M50 2C72 34 86 48 86 66A36 33 0 0 1 14 66C14 48 28 34 50 2Z", leaf: "M2 98C-4 40 34 2 98 2C98 66 60 104 2 98Z",
  blob: "M54 4C80 2 98 22 94 46C92 62 100 72 86 86C70 102 44 96 28 90C8 82 0 62 6 40C12 18 28 6 54 4Z", chevron: "M2 2H64L98 50L64 98H2L36 50Z", tri2: "M2 2H98L50 98Z", trap: "M22 4H78L98 96H2Z", ticket: "M2 14H98V38A12 12 0 0 0 98 62V86H2V62A12 12 0 0 0 2 38Z",
  flag: "M2 4H98V96L50 76L2 96Z", shieldshape: "M50 2L94 16V48C94 74 74 90 50 98C26 90 6 74 6 48V16Z", bubble2: "M50 4C78 4 98 20 98 42S78 80 50 80Q44 80 38 79L16 97L20 72Q2 60 2 42C2 20 22 4 50 4Z", donut: "M50 2A48 48 0 1 1 49.900 2ZM50 26A24 24 0 1 0 50.100 26Z", glassshape: "M4 30H44Q50 22 56 30H96V50Q96 74 76 74T56 48H44Q44 74 24 74T4 50Z", brush: "M2 40Q20 22 48 30T98 22Q92 45 99 60Q70 72 46 70T4 80Q10 60 2 40Z",
});
SHAPE_KINDS.push(["diamond", "마름모"], ["penta", "오각형"], ["hexa", "육각형"], ["burst", "톱니 배지"], ["spark", "반짝임"], ["half", "반원"], ["arch", "아치"], ["ribbon", "리본"], ["tagshape", "가격표"], ["flower", "꽃"], ["plus", "더하기"], ["para", "기운 네모"], ["brush", "붓 자국"], ["octa", "팔각형"], ["star4", "네 갈래 별"], ["sun12", "해"], ["scallop", "물결 원"], ["moon", "초승달"], ["cloud", "구름"], ["droplet", "물방울"], ["leaf", "나뭇잎"], ["blob", "물방울 무늬"], ["chevron", "꺾쇠"], ["tri2", "뒤집은 세모"], ["trap", "사다리꼴"], ["ticket", "티켓"], ["flag", "깃발"], ["shieldshape", "방패"], ["bubble2", "둥근 말풍선"], ["donut", "고리"], ["glassshape", "안경 모양"]);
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
const spec = (name) => facts("specs").find((x) => x[0] === name)?.[1] || ""; // 사양표에 있는 값만 씁니다. 없으면 안내 글이 들어갑니다
const colorsOf = (max) => { const cs = (S.a.colors || []).slice(0, max); return cs.length ? cs.map((c) => [COLORS.find((x) => x[0] === c)[2], HUES[c] || "@line"]) : Array.from({ length: Math.min(3, max) }, () => ["", "@line"]); };
const HUES = { black: "#1a1a1a", silver: "#c4c7cb", brown: "#6b4226", gold: "#c9a24e", navy: "#22305c" };

/* 4. 블록: 페이지를 이루는 큰 덩어리 */
const item = (name, h, els, more) => ({ name, h, els, ...more });
const three = (f) => [0, 1, 2].flatMap((i) => f(i, 60 + i * 270));
const BLOCKS = [
  ["제목", [
    item("빈 블록", 300, () => []),
    item("큰 제목", 240, () => [PH("제목을 적어 주세요", 90, 60, 720, 50, { ...mid, ...bold, lh: 1.25 }), PH("짧은 설명을 적어 주세요", 150, 146, 600, 21, { ...mid, c: "@sub" })]),
    item("번호 제목", 280, () => [T("01", 60, 50, 300, 72, { ...bold, c: "@accent", font: "play", lh: 1.2 }), PH("제목을 적어 주세요", 60, 146, 780, 36, bold), PH("내용을 적어 주세요", 60, 206, 780, 19, { c: "@sub" })]),
    item("양쪽으로 나눈 제목", 260, () => [PH("제목을\n두 줄로 적어 주세요", 60, 64, 380, 36, { ...bold, lh: 1.35, h: 98 }), R(450, 70, 1, 120, "@line"), PH("제목을 풀어 주는 설명을 적어 주세요. 두세 줄이 읽기 좋습니다.", 490, 72, 350, 19, { c: "@sub" })]),
    item("차례", 320, () => [T("Contents", 60, 46, 780, 32, bold), ...["Design", "Size", "Colors", "Order"].flatMap((t, i) => [T("0" + (i + 1), 60, 116 + i * 46, 60, 20, { ...bold, c: "@accent" }), T(t, 130, 116 + i * 46, 600, 20), R(60, 154 + i * 46, 780, 1, "@line")])]),
    item("작은 제목과 글", 260, () => [R(60, 56, 48, 4, "@accent"), PH("제목을 적어 주세요", 60, 72, 780, 36, bold), PH("내용을 적어 주세요. 두세 줄이 읽기 좋습니다.", 60, 144, 780, 20, { c: "@sub" })]),
  ]],
  ["사진", [
    item("사진 크게", 600, () => [IMG("@front", 0, 0, 900, 600)]),
    item("사진 위에 글", 480, () => [IMG("@front", 0, 0, 900, 480), R(0, 0, 900, 480, "#000000", { o: 0.45 }), PH("사진 위의 제목", 90, 180, 720, 48, { ...mid, ...bold, c: "#ffffff", lh: 1.25 }), PH("짧은 설명을 적어 주세요", 150, 258, 600, 20, { ...mid, c: "#ffffff" })]),
    item("사진 왼쪽, 글 오른쪽", 460, () => [IMG("@front", 0, 0, 450, 460), PH("제목을 적어 주세요", 500, 130, 350, 34, { ...bold, lh: 1.3 }), PH("사진에서 눈여겨볼 점을 적어 주세요.", 500, 206, 350, 19, { c: "@sub" })]),
    item("글 왼쪽, 사진 오른쪽", 460, () => [IMG("@front", 450, 0, 450, 460), PH("제목을 적어 주세요", 50, 130, 350, 34, { ...bold, lh: 1.3 }), PH("사진에서 눈여겨볼 점을 적어 주세요.", 50, 206, 350, 19, { c: "@sub" })]),
    item("사진 2장", 420, () => [IMG("@front", 60, 50, 380, 300), IMG(extraSrc(0), 460, 50, 380, 300), PH("사진 설명", 60, 358, 380, 17, { ...mid, c: "@sub" }), PH("사진 설명", 460, 358, 380, 17, { ...mid, c: "@sub" })]),
    item("큰 사진과 작은 사진 2장", 560, () => [IMG("@front", 60, 50, 510, 460), IMG(extraSrc(0), 590, 50, 250, 220), IMG(extraSrc(1), 590, 290, 250, 220)]),
    item("사진 4장", 700, () => [0, 1, 2, 3].map((i) => IMG(i ? extraSrc(i - 1) : "@front", 60 + (i % 2) * 400, 50 + (i >> 1) * 310, 380, 290))),
    item("사진 옆으로 길게", 300, () => [0, 1, 2, 3].map((i) => IMG(i ? extraSrc(i - 1) : "@front", i * 226, 0, 222, 300))),
    item("겹친 사진", 560, () => [R(0, 120, 900, 320, "@tint"), IMG("@front", 60, 50, 500, 380), IMG(extraSrc(0), 480, 240, 360, 270, { rad: 4 }), PH("사진 설명을 적어 주세요", 600, 140, 240, 18, { c: "@sub" })]),
    item("확대 사진과 설명", 480, () => [IMG("@front", 60, 50, 380, 380, { mk: "circle" }), { t: "shape", k: "l:dots", x: 430, y: 150, w: 90, h: 12, fill: "@accent", sw: 2 }, PH("눈여겨볼 곳", 540, 132, 300, 26, bold), PH("가까이에서 보이는 점을 적어 주세요", 540, 176, 300, 18, { c: "@sub" }), { t: "shape", k: "l:dots", x: 430, y: 310, w: 90, h: 12, fill: "@accent", sw: 2 }, PH("눈여겨볼 곳", 540, 292, 300, 26, bold), PH("가까이에서 보이는 점을 적어 주세요", 540, 336, 300, 18, { c: "@sub" })]),
    item("둥근 사진 3장", 400, () => three((i, x) => [IMG(i ? extraSrc(i - 1) : "@front", x + 20, 50, 200, 200, { mk: "circle" }), PH("이름", x, 268, 240, 21, { ...mid, ...bold }), PH("짧은 설명", x, 304, 240, 17, { ...mid, c: "@sub" })])),
  ]],
  ["제품 소개", [
    item("POINT 01", 720, () => [BADGE("POINT 01", 375, 60, 150), PH("가장 자랑하고 싶은 점", 90, 124, 720, 42, { ...mid, ...bold, lh: 1.3 }), PH("왜 좋은지 한두 줄로 적어 주세요", 150, 192, 600, 20, { ...mid, c: "@sub" }), IMG("@front", 90, 260, 720, 400, { rad: 16 })]),
    item("아이콘 특징 3개", 330, () => three((i, x) => [IC(["feather", "shield", "face"][i], x + 90, 60, 60), PH(["가벼움", "튼튼함", "편안함"][i], x, 140, 240, 23, { ...mid, ...bold }), PH("한 줄 설명", x, 182, 240, 17, { ...mid, c: "@sub" })]), { fill: "@tint" }),
    item("카드 3개", 380, () => three((i, x) => [R(x, 60, 240, 260, "@bg", { k: "round", rad: 18, sw: 1, sc: "@line" }), T("0" + (i + 1), x + 24, 84, 190, 30, { ...bold, c: "@accent" }), PH("특징 이름", x + 24, 142, 190, 23, bold), PH("특징을 두 줄로 적어 주세요", x + 24, 188, 190, 17, { c: "@sub" })]), { fill: "@tint" }),
    item("큰 숫자 3개", 280, () => [["Weight", "무게"], ["Lens width", "렌즈 폭"], ["Temple length", "다리 길이"]].flatMap(([k, ko], i) => { const x = 60 + i * 270, v = spec(k).match(/^[\d.]+ ?(g|mm)/)?.[0]; return [v ? T(v, x, 70, 240, 46, { ...mid, ...bold, c: "@accent", lh: 1.2 }) : PH("00", x, 70, 240, 46, { ...mid, ...bold, c: "@accent", lh: 1.2 }), R(x + 100, 142, 40, 2, "@line"), T(k, x, 160, 240, 20, mid), ...(/without lenses/.test(spec(k)) ? [T("without lenses", x, 190, 240, 16, { ...mid, c: "@sub" })] : [])]; })),
    item("체크 2줄", 330, () => [PH("이런 점이 좋습니다", 60, 50, 780, 32, { ...mid, ...bold }), ...[0, 1, 2, 3, 4, 5].flatMap((i) => { const x = 70 + (i % 2) * 400, y = 130 + Math.floor(i / 2) * 56; return [IC("checkc", x, y, 28), PH("좋은 점을 적어 주세요", x + 44, y - 1, 330, 20)]; })]),
    item("사진과 특징 4개", 560, () => [IMG("@front", 250, 130, 400, 300), ...[["feather", 40, 110], ["bend", 670, 110], ["nosepad", 40, 330], ["shield", 670, 330]].flatMap(([k, x, y]) => [IC(k, x + 75, y, 44), PH("특징 이름", x, y + 58, 190, 21, { ...mid, ...bold }), PH("한 줄 설명", x, y + 94, 190, 16, { ...mid, c: "@sub" })])]),
    item("부분별 소재", 420, () => [T("Materials", 60, 46, 780, 32, bold), ...[["front", "Front"], ["temple", "Temples"], ["nosepad", "Nose pads"], ["hinge", "Hinges"]].flatMap(([k, t], i) => { const x = 60 + (i % 2) * 400, y = 120 + (i >> 1) * 135; return [R(x, y, 380, 115, "@tint", { k: "round", rad: 4 }), IC(k, x + 22, y + 30, 54, "@ink"), T(t, x + 100, y + 24, 260, 21, bold), PH("소재를 적어 주세요", x + 100, y + 60, 260, 17, { c: "@sub" })]; })]),
    item("어울리는 얼굴형", 340, () => [PH("이런 얼굴형에 어울립니다", 60, 46, 780, 30, { ...mid, ...bold }), ...three((i, x) => [{ t: "shape", k: ["ellipse", "round", "shieldshape"][i], x: x + 70, y: 116, w: 100, h: 124, fill: "@tint", sw: 2, sc: "@ink", ...(i === 1 ? { rad: 34 } : {}) }, IC("boston", x + 80, 138, 80, "@ink"), PH(["갸름한 얼굴", "각진 얼굴", "세모난 얼굴"][i], x, 264, 240, 19, mid)])], { fill: "@bg" }),
    item("색상별 사진", 420, () => { const cs = colorsOf(4), w = 780 / cs.length; return [T("Colors", 60, 40, 780, 32, { ...mid, ...bold }), ...cs.flatMap(([n, c], i) => [IMG("", 60 + w * i + 8, 106, w - 16, 220), R(60 + w * i + w / 2 - 12, 344, 24, 24, c, { k: "ellipse", sw: 1, sc: "@line" }), (n ? T : PH)(n || "색 이름", 60 + w * i, 374, w, 17, mid)])]; }),
    item("번호 목록", 420, () => [0, 1, 2].flatMap((i) => [R(60, 60 + i * 105, 54, 54, "@accent", { k: "ellipse" }), T(String(i + 1), 60, 70 + i * 105, 54, 23, { ...mid, ...bold, c: "@onac" }), PH("제목", 140, 56 + i * 105, 700, 23, bold), PH("설명을 적어 주세요", 140, 92 + i * 105, 700, 18, { c: "@sub" })])),
    item("색상 종류", 320, () => { const cs = (S.a.colors || []).slice(0, 5), n = cs.length || 3, w = 780 / n; return [T("Colors", 60, 46, 780, 32, { ...mid, ...bold }), ...Array.from({ length: n }, (_, i) => [R(60 + w * i + w / 2 - 45, 120, 90, 90, HUES[cs[i]] || "@line", { k: "ellipse", sw: 1, sc: "@line" }), (cs[i] ? T : PH)(cs[i] ? COLORS.find((c) => c[0] === cs[i])[2] : "색 이름", 60 + w * i, 226, w, 19, mid)]).flat()]; }),
  ]],
  ["사양과 거래", [
    item("사양표", () => 190 + factRowsH("specs", 19), () => [T("Key specs", 60, 50, 780, 34, bold), TB(factRows("specs"), 60, 120, 780, 19)]),
    item("사이즈 그림", 440, () => { const [l, b, t] = S.a.size ? size() : ["00", "00", "000"], f = S.a.size ? T : PH; return [T("Size", 60, 40, 780, 34, { ...mid, ...bold }), { t: "shape", k: "i:front", x: 260, y: 30, w: 380, h: 380, fill: "@ink", sw: 4 }, { t: "shape", k: "l:size", x: 292, y: 280, w: 138, h: 20, fill: "@accent", sw: 2 }, f(`Lens ${l} mm`, 252, 308, 218, 18, mid), { t: "shape", k: "l:size", x: 436, y: 136, w: 28, h: 18, fill: "@accent", sw: 2 }, f(`Bridge ${b} mm`, 350, 102, 200, 18, mid), f(`Temple ${t} mm`, 600, 190, 218, 18, mid)]; }, { fill: "@tint" }),
    item("거래 조건표", () => 190 + factRowsH("terms", 19), () => [T("Wholesale terms", 60, 50, 780, 34, bold), TB(factRows("terms"), 60, 120, 780, 19)]),
    item("주문 순서 4단계", 300, () => [0, 1, 2, 3].flatMap((i) => { const x = 45 + i * 205; return [R(x + 60, 60, 76, 76, "@accent", { k: "ellipse" }), IC(["mail", "glasses", "doc", "truck"][i], x + 80, 80, 36, "@onac"), T(["Inquiry", "Sample", "Order", "Delivery"][i], x, 156, 196, 21, { ...mid, ...bold }), ...(i < 3 ? [{ t: "shape", k: "l:toward", x: x + 152, y: 88, w: 36, h: 18, fill: "@sub", sw: 2 }] : [])]; })),
    item("사이즈 비교표", 290, () => [T("Size guide", 60, 46, 780, 32, bold), TB(`Size|Lens|Bridge|Temple\n${S.a.size ? ["This model", ...size().map((x) => x + " mm")].join("|") : "이 제품|00 mm|00 mm|000 mm"}\n다른 크기|00 mm|00 mm|000 mm`, 60, 112, 780, 18, "head", { ph: 1 })]),
    item("색상별 주문표", 190 + 5 * 44, () => [T("Order sheet", 60, 46, 780, 32, bold), TB("Color|Code|Quantity\n" + colorsOf(4).map(([n]) => `${n || "색 이름"}|-|-`).join("\n"), 60, 112, 780, 18, "box", { ph: 1 })]),
    item("제품 구성", 340, () => [T("What's included", 60, 46, 780, 32, { ...mid, ...bold }), ...three((i, x) => [R(x + 50, 116, 140, 140, "@tint", { k: "ellipse" }), IC(["glasses", "case", "cloth"][i], x + 86, 152, 68, "@ink"), PH(["안경", "케이스", "안경닦이"][i] + " (들어 있으면 남기기)", x, 270, 240, 17, mid)])]),
    item("포장과 배송", 300, () => three((i, x) => [IC(["box", "truck", "globe"][i], x + 92, 56, 56), T(["Packing", "Delivery", "Shipping to"][i], x, 130, 240, 22, { ...mid, ...bold }), PH("내용을 적어 주세요", x, 170, 240, 17, { ...mid, c: "@sub" })]), { fill: "@tint" }),
    item("관리 방법", 380, () => [T("Care guide", 60, 46, 780, 32, bold), ...["cloth", "drop", "case", "warn"].flatMap((k, i) => { const x = 60 + (i % 2) * 400, y = 124 + (i >> 1) * 110; return [IC(k, x, y, 48), PH("관리 방법", x + 70, y - 4, 300, 20, bold), PH("한 줄로 적어 주세요", x + 70, y + 28, 300, 17, { c: "@sub" })]; })]),
    item("자주 묻는 질문", 400, () => [T("FAQ", 60, 46, 780, 34, bold), ...[0, 1].flatMap((i) => [R(60, 120 + i * 120, 780, 100, "@tint", { k: "round", rad: 12 }), PH("Q. 질문을 적어 주세요", 88, 134 + i * 120, 720, 20, bold), PH("A. 답을 적어 주세요", 88, 170 + i * 120, 720, 18, { c: "@sub" })])]),
    item("숫자 비교", 480, () => [PH("비교 제목과 숫자를 실제 값으로 바꿔 주세요", 60, 50, 780, 30, { ...mid, ...bold }), { t: "chart", k: "bar", rows: "우리 제품,14\n비교 대상,25", x: 200, y: 120, w: 500, h: 310, fill: "@accent", c: "@ink" }]),
  ]],
  ["브랜드와 문의", [
    item("브랜드 소개", 320, () => [PH("우리 브랜드를 한 문장으로", 90, 90, 720, 38, { ...mid, ...bold, c: "@on", lh: 1.3 }), PH("언제부터, 왜 안경을 만드는지 적어 주세요", 150, 166, 600, 20, { ...mid, c: "@on" })], { fill: "@dark" }),
    item("걸어온 길", 420, () => [T("Our story", 60, 46, 780, 32, bold), R(148, 130, 2, 240, "@line"), ...[0, 1, 2].flatMap((i) => [R(142, 136 + i * 84, 14, 14, "@accent", { k: "ellipse" }), i === 0 && S.a.year ? T(String(S.a.year), 50, 128 + i * 84, 80, 20, bold) : PH("연도", 50, 128 + i * 84, 80, 20, bold), PH("있었던 일을 적어 주세요", 184, 128 + i * 84, 650, 20)])]),
    item("공장 소개", 460, () => [IMG("", 0, 0, 450, 460), IC("factory", 500, 90, 48), PH("어디에서 어떻게 만드는지", 500, 156, 350, 30, { ...bold, lh: 1.3 }), PH("공장 위치, 만드는 과정, 맡아서 하는 공정을 적어 주세요.", 500, 246, 350, 18, { c: "@sub" })]),
    item("인증마크 4칸", 260, () => [PH("받은 인증만 남겨 주세요", 60, 40, 780, 24, { ...mid, ...bold }), ...[0, 1, 2, 3].map((i) => IMG("", 105 + i * 180, 100, 130, 110, { fit: "contain", mk: "mark" }))]),
    item("받은 평가", 300, () => [T("“", 420, 40, 60, 70, { ...mid, ...bold, c: "@accent", lh: 1 }), PH("실제로 받은 말을 그대로 적어 주세요", 120, 110, 660, 26, { ...mid, font: "serif" }), PH("말한 곳 (허락받은 이름만)", 250, 190, 400, 17, { ...mid, c: "@sub" })], { fill: "@tint" }),
    item("연락처", 280, () => [T("Contact", 60, 46, 780, 32, { ...mid, ...bold }), ...three((i, x) => [IC(["mail", "phone", "pin"][i], x + 98, 116, 44), i === 0 && S.a.email ? T(S.a.email, x, 176, 240, 17, mid) : PH(["이메일", "전화번호", "주소"][i], x, 176, 240, 17, mid)])]),
    item("사진 위 문의 배너", 360, () => [IMG("@front", 0, 0, 900, 360), R(0, 0, 900, 360, "#000000", { o: 0.5 }), T("Let's work together", 90, 100, 720, 42, { ...mid, ...bold, c: "#ffffff", lh: 1.25 }), BADGE("Request a sample", 330, 200, 240, 20, { rad: 4, py: 12 })]),
    item("샘플 문의 배너", 260, () => [T("Request a sample", 90, 70, 720, 40, { ...mid, ...bold, c: "@onac" }), S.a.email ? T(S.a.email, 150, 142, 600, 22, { ...mid, c: "@onac" }) : PH("이메일을 적어 주세요", 150, 142, 600, 22, { ...mid, c: "@onac" })], { fill: "@accent" }),
  ]],
];

/* 5. 미니블록: 블록 안에 들어가는 작은 덩어리. 넣으면 아래 내용이 밀려납니다. */
const MINIS = [
  ["글", [
    item("제목", 60, () => [PH("제목을 적어 주세요", 60, 0, 780, 36, bold)]),
    item("본문", 70, () => [PH("본문을 적어 주세요", 60, 0, 780, 20, { c: "@sub" })]),
    item("두 칸 글", 120, () => [0, 1].flatMap((i) => [PH("작은 제목", 60 + i * 405, 0, 375, 22, bold), PH("내용을 적어 주세요", 60 + i * 405, 40, 375, 18, { c: "@sub" })])),
    item("번호와 제목", 80, () => [T("01", 60, 0, 90, 44, { ...bold, c: "@accent", font: "play", lh: 1.3 }), PH("제목을 적어 주세요", 160, 10, 680, 28, bold)]),
    item("제목과 본문", 110, () => [PH("제목을 적어 주세요", 60, 0, 780, 32, bold), PH("본문을 적어 주세요", 60, 60, 780, 19, { c: "@sub" })]),
  ]],
  ["이미지", [
    item("이미지 1장", 400, () => [IMG("@front", 60, 0, 780, 400)]),
    item("이미지 2장", 280, () => [0, 1].map((i) => IMG(i ? extraSrc(0) : "@front", 60 + i * 395, 0, 385, 280))),
    item("이미지 왼쪽, 글 오른쪽", 220, () => [IMG("@front", 60, 0, 300, 220), PH("제목을 적어 주세요", 390, 40, 450, 26, bold), PH("설명을 적어 주세요", 390, 88, 450, 18, { c: "@sub" })]),
    item("이미지 3장", 220, () => [0, 1, 2].map((i) => IMG(i ? extraSrc(i - 1) : "@front", 60 + i * 265, 0, 250, 220))),
    item("이미지와 설명", 440, () => [IMG("@front", 150, 0, 600, 380), PH("사진 설명을 적어 주세요", 150, 392, 600, 18, { ...mid, c: "@sub" })]),
  ]],
  ["강조태그", [
    item("채운 태그", 48, () => [BADGE("POINT 01", 375, 0, 150, 18, { fill: "@dark", c: "@on" })]),
    item("선 태그", 48, () => [R(375, 0, 150, 43, "transparent", { k: "round", rad: 99, sw: 2, sc: "@ink" }), T("POINT 01", 375, 8, 150, 18, { ...mid, ...bold })]),
    item("양쪽 선 태그", 40, () => [R(60, 19, 290, 1, "@line"), T("POINT 01", 360, 4, 180, 20, { ...mid, ...bold, c: "@accent" }), R(550, 19, 290, 1, "@line")]),
    item("태그 3개", 48, () => three((i, x) => [BADGE(["Light", "Flexible", "Made to order"][i], x + 20, 0, 200, 17, { ph: 1, rad: 4, fill: "@tint", c: "@ink" })])),
    item("손글씨 태그", 56, () => [T("point 01", 350, 0, 200, 36, { ...mid, font: "hand", c: "@accent" })]),
  ]],
  ["설명", [
    item("줄 아래 설명", 120, () => [PH("핵심 가치", 60, 0, 780, 26, bold), R(60, 46, 780, 2, "@ink"), PH("설명을 적어 주세요", 60, 62, 780, 18, { c: "@sub" })]),
    item("짧은 줄 설명", 110, () => [R(60, 0, 44, 3, "@accent"), PH("핵심 가치", 60, 14, 780, 26, bold), PH("설명을 적어 주세요", 60, 60, 780, 18, { c: "@sub" })]),
    item("상자 설명", 110, () => [R(60, 0, 780, 110, "@tint", { k: "round", rad: 14 }), PH("강조할 설명을 적어 주세요", 90, 38, 720, 21, { ...mid, ...bold })]),
    item("주의 상자", 90, () => [R(60, 0, 780, 90, "@bg", { k: "round", rad: 4, sw: 2, sc: "@accent" }), IC("warn", 84, 27, 36), PH("알아 두어야 할 점을 적어 주세요", 140, 31, 680, 19)]),
    item("안내 상자", 90, () => [R(60, 0, 780, 90, "@tint", { k: "round", rad: 4 }), IC("info", 84, 27, 36), PH("안내할 내용을 적어 주세요", 140, 31, 680, 19)]),
    item("왼쪽 줄 설명", 90, () => [R(60, 0, 4, 90, "@accent"), PH("핵심 가치", 88, 4, 750, 24, bold), PH("설명을 적어 주세요", 88, 48, 750, 18, { c: "@sub" })]),
    item("따옴표", 110, () => [T("“", 420, 0, 60, 60, { ...mid, ...bold, c: "@accent", lh: 1 }), PH("기억에 남을 한마디", 120, 56, 660, 25, { ...mid, font: "serif" })]),
  ]],
  ["목록", [
    item("체크 목록", 130, () => [0, 1, 2].flatMap((i) => [IC("checkc", 60, 2 + i * 44, 26), PH("내용을 적어 주세요", 100, i * 44, 740, 20)])),
    item("점 목록", 120, () => [0, 1, 2].flatMap((i) => [R(64, 12 + i * 40, 8, 8, "@accent", { k: "ellipse" }), PH("내용을 적어 주세요", 88, i * 40, 750, 19)])),
    item("번호 목록", 140, () => [0, 1, 2].flatMap((i) => [T(i + 1 + ".", 60, i * 46, 36, 21, { ...bold, c: "@accent" }), PH("내용을 적어 주세요", 100, i * 46, 740, 20)])),
    item("아이콘 한 줄", 90, () => ["feather", "shield", "bend", "sun", "leaf"].flatMap((k, i) => [IC(k, 60 + i * 156 + 58, 0, 40), PH("특징", 60 + i * 156, 52, 156, 17, mid)])),
    item("색상 한 줄", 80, () => { const cs = colorsOf(5), w = 780 / cs.length; return cs.flatMap(([n, c], i) => [R(60 + w * i + w / 2 - 20, 0, 40, 40, c, { k: "ellipse", sw: 1, sc: "@line" }), (n ? T : PH)(n || "색 이름", 60 + w * i, 48, w, 16, mid)]); }),
    item("순서 3단계", 110, () => three((i, x) => [R(x, 0, 240, 4, "@accent"), T("STEP " + (i + 1), x, 16, 240, 16, { ...bold, c: "@accent" }), PH("할 일을 적어 주세요", x, 46, 240, 20, bold)])),
    item("표 목록", 140, () => [TB("항목|설명을 적어 주세요\n항목|설명을 적어 주세요\n항목|설명을 적어 주세요", 60, 0, 780, 18, "line", { ph: 1 })]),
    item("아이콘 카드 4개", 190, () => [0, 1, 2, 3].flatMap((i) => { const x = 60 + i * 198; return [R(x, 0, 186, 190, "@tint", { k: "round", rad: 14 }), IC(["feather", "shield", "face", "star"][i], x + 69, 26, 48), PH("핵심 가치", x, 90, 186, 20, { ...mid, ...bold }), PH("짧은 설명", x, 126, 186, 16, { ...mid, c: "@sub" })]; })),
  ]],
  ["구분", [
    item("가는 선", 24, () => [R(60, 11, 780, 2, "@line")]),
    item("점선", 24, () => [{ t: "shape", k: "l:dash", x: 60, y: 6, w: 780, h: 12, fill: "@line", sw: 2 }]),
    item("두 줄", 24, () => [{ t: "shape", k: "l:double", x: 60, y: 2, w: 780, h: 20, fill: "@line", sw: 1 }]),
    item("안경 구분선", 50, () => [R(60, 24, 340, 1, "@line"), IC("glasses", 425, 0, 50), R(500, 24, 340, 1, "@line")]),
    item("점 세 개", 30, () => [0, 1, 2].map((i) => R(425 + i * 20, 10, 10, 10, "@accent", { k: "ellipse" }))),
    item("빈 자리", 60, () => [R(60, 0, 780, 60, "transparent")]),
  ]],
  ["버튼", [
    item("버튼 1개", 54, () => [BADGE("Request a sample", 330, 0, 240, 20, { rad: 4, py: 12 })]),
    item("버튼 2개", 54, () => [BADGE("Request a sample", 200, 0, 240, 19, { rad: 4, py: 12 }), R(460, 0, 240, 52, "transparent", { k: "round", rad: 4, sw: 2, sc: "@ink" }), T("View catalog", 460, 12, 240, 19, { ...mid, ...bold })]),
    item("이메일 한 줄", 44, () => [IC("mail", 250, 6, 30), S.a.email ? T(S.a.email, 296, 4, 400, 22, bold) : PH("이메일을 적어 주세요", 296, 4, 400, 22, bold)]),
  ]],
];

/* 6. 요소와 텍스트: 아무 데나 놓고 옮기는 것 */
const solo = (name, el) => item(name, el.h, () => [{ x: 0, y: 0, ...el }], { w: el.w });
const frame = (name, more) => solo(name, IMG("", 0, 0, 260, 260, more));
const linePick = (k) => solo(LINES[k][0], { t: "shape", k: "l:" + k, w: 320, h: ["slash", "curve", "loop", "circle", "corner", "step", "cross"].includes(k) ? 200 : ["dash", "dot", "double", "dashdot"].includes(k) ? 12 : k === "swoosh" ? 50 : 30, fill: "@ink", sw: 2 });
const iconPick = (k) => solo(ICONS[k][0], { t: "shape", k: "i:" + k, w: 90, h: 90, fill: "@ink" });
const sticker = (name, k, text, w, h, fs, more) => item(name, h, () => [{ t: "shape", k, x: 0, y: 0, w, h, fill: "@accent", ...more }, T(text, 0, h / 2 - fs * 0.65, w, fs, { ...mid, ...bold, lh: 1.3, c: "@onac" })], { w });
const chart = (name, k, rows) => solo(name, { t: "chart", k, rows, w: 380, h: 250, fill: "@accent", c: "@ink" });
const ELEMENTS = [
  ["이미지 프레임", [frame("네모 프레임", {}), frame("둥근 프레임", { rad: 28 }), frame("원 프레임", { mk: "circle" }), frame("아치 프레임", { mk: "arch" }), frame("육각 프레임", { mk: "hexa" }), frame("마름모 프레임", { mk: "diamond" }), frame("나뭇잎 프레임", { mk: "leaf" }), frame("기운 프레임", { mk: "para" }), frame("물방울 프레임", { mk: "blob" }), frame("리본 프레임", { mk: "flag" }), item("폴라로이드", 300, () => [R(0, 0, 260, 300, "#ffffff", { sw: 1, sc: "@line" }), IMG("", 16, 16, 228, 220), PH("한 줄 메모", 16, 248, 228, 24, { ...mid, font: "hand", c: "#111111" })], { w: 260 }), item("테두리 프레임", 280, () => [R(20, 20, 260, 260, "transparent", { sw: 3, sc: "@accent" }), IMG("", 0, 0, 260, 260)], { w: 280 }), frame("인증마크 자리", { fit: "contain", mk: "mark" })]],
  ["안경 그림", ["glasses", "square", "cat", "boston", "aviator", "half", "rimless", "shade", "side", "temple", "hinge", "nosepad", "screw", "lens", "face", "case", "cloth"].map(iconPick)],
  ["심볼", ["check", "checkc", "star", "heart", "medal", "shield", "warn", "feather", "sun", "drop", "ruler", "user", "eye", "bend", "leaf", "recycle", "bolt", "spark", "crown", "thumb", "smile", "lock", "info"].map(iconPick)],
  ["아이콘", ["truck", "box", "globe", "clock", "calendar", "mail", "phone", "chat", "pin", "cart", "doc", "gift", "factory", "store", "hands", "coin", "card", "percent", "swap", "camera", "play", "search", "link", "down", "headset"].map(iconPick)],
  ["선", [solo("선", R(0, 0, 320, 3, "@ink", { k: "line" })), ...Object.keys(LINES).map(linePick)]],
  ["도형", SHAPE_KINDS.filter(([k]) => k !== "line").map(([k, t]) => solo(t, { t: "shape", k, w: 160, h: 160, fill: "@accent", sc: "#111111", sw: 0 }))],
  ["스티커", [sticker("NEW 배지", "burst", "NEW", 140, 140, 30), sticker("BEST 리본", "ribbon", "BEST", 220, 70, 28), sticker("가격표", "tagshape", "SALE", 190, 90, 28), sticker("말풍선", "bubble", "Hello!", 200, 130, 26, {}), sticker("둥근 배지", "ellipse", "TOP", 120, 120, 30), sticker("붓 자국", "brush", "POINT", 260, 90, 30), sticker("HOT 별", "sun12", "HOT", 140, 140, 28), sticker("물결 배지", "scallop", "PICK", 140, 140, 28), sticker("티켓", "ticket", "SAMPLE", 220, 96, 28), sticker("깃발", "flag", "NEW", 110, 140, 26), sticker("둥근 말풍선", "bubble2", "Look!", 180, 130, 26), sticker("꺾쇠 표", "chevron", "NEXT", 190, 80, 24),
    item("선 도장", 150, () => [R(0, 0, 150, 150, "transparent", { k: "ellipse", sw: 4, sc: "@accent" }), R(10, 10, 130, 130, "transparent", { k: "ellipse", sw: 1, sc: "@accent" }), T("SAMPLE", 10, 58, 130, 24, { ...mid, ...bold, c: "@accent", lh: 1.3 })], { w: 150 }),
    item("번호 표시", 64, () => [R(0, 0, 64, 64, "@accent", { k: "ellipse" }), T("1", 0, 14, 64, 28, { ...mid, ...bold, lh: 1.3, c: "@onac" })], { w: 64 }),
    item("무게 배지", 150, () => [R(0, 0, 150, 150, "@dark", { k: "ellipse" }), IC("feather", 57, 22, 36, "@on"), (spec("Weight").match(/^[\d.]+ ?g/) ? T : PH)(spec("Weight").match(/^[\d.]+ ?g/)?.[0] || "00 g", 0, 62, 150, 32, { ...mid, ...bold, lh: 1.3, c: "@on" }), ...(/without lenses/.test(spec("Weight")) ? [T("without lenses", 0, 106, 150, 13, { ...mid, c: "@on" })] : [])], { w: 150 })]],
  ["안내선", [
    item("가리키는 글", 70, () => [R(0, 28, 14, 14, "@accent", { k: "ellipse" }), R(14, 34, 110, 2, "@accent"), PH("여기를 설명해 주세요", 136, 20, 220, 18)], { w: 356 }),
    item("위로 가리키는 글", 130, () => [R(93, 0, 14, 14, "@accent", { k: "ellipse" }), R(99, 14, 2, 70, "@accent"), PH("여기를 설명", 0, 92, 200, 18, mid)], { w: 200 }),
    item("가로 치수", 60, () => [{ t: "shape", k: "l:size", x: 0, y: 34, w: 300, h: 20, fill: "@accent", sw: 2 }, PH("00 mm", 0, 0, 300, 19, { ...mid, ...bold })], { w: 300 }),
    item("동그라미 강조", 150, () => [{ t: "shape", k: "l:circle", x: 0, y: 0, w: 220, h: 150, fill: "@accent", sw: 4 }], { w: 220 }),
    item("확대 동그라미", 240, () => [IMG("@front", 0, 0, 240, 240, { mk: "circle" }), R(0, 0, 240, 240, "transparent", { k: "ellipse", sw: 4, sc: "@accent" })], { w: 240 }),
  ]],
  ["차트", [chart("막대", "bar", "A,30\nB,50\nC,80"), chart("가로 막대", "hbar", "A,30\nB,50\nC,80"), chart("선", "line", "1월,20\n2월,45\n3월,40\n4월,80"), chart("원", "pie", "A,50\nB,30\nC,20"), chart("고리", "donut", "A,50\nB,30\nC,20"), chart("면", "area", "1월,20\n2월,45\n3월,40\n4월,80"), chart("한 줄 비율", "stack", "A,50\nB,30\nC,20")].map((x) => ({ ...x, els: () => x.els().map((y) => ({ ...y, ph: 1 })) }))],
  ["표", [...[["선 표", "line"], ["칸 표", "box"], ["머리글 표", "head"]].map(([n, k]) => solo(n, TB("항목|내용 1|내용 2\n구분 1|-|-\n구분 2|-|-", 0, 0, 420, 17, k))), solo("2칸 표", TB("항목|내용\n항목|내용\n항목|내용\n항목|내용", 0, 0, 420, 17, "head", { ph: 1 })), solo("수량별 가격표", TB("Quantity|Unit price\n30+|-\n100+|-\n300+|-", 0, 0, 420, 17, "head", { ph: 1 })), item("이 제품 사양표", 260, () => [TB(facts("specs").slice(0, 6).map((r) => r.map((x) => x.replace(/\|/g, "/")).join("|")).join("\n") || "항목|내용", 0, 0, 420, 16, "line")], { w: 420 })]],
  ["그라데이션", [["위에서 어둡게", "gv", "#000000", "transparent"], ["아래로 어둡게", "gv", "transparent", "#000000"], ["하늘", "gv", "#3fa0bd", "#9adcee"], ["노을", "gv", "#ff6a2f", "#ffb764"], ["분홍", "gv", "#efc7e6", "#f8f0dc"], ["보라", "gh", "#3023ae", "#c86dd7"], ["금색", "gh", "#c2a163", "#f1e3c2"], ["먹색", "gh", "#111111", "#55524c"], ["모래", "gv", "#f8f8f6", "#e4d7bd"], ["은색", "gh", "#b9bec5", "#eef0f2"], ["숲", "gv", "#1f3d2e", "#7fa286"], ["바다", "gh", "#12284f", "#3f7fb8"], ["복숭아", "gv", "#ffd9c7", "#fff5ee"], ["갈색테", "gh", "#3b2314", "#a8703f"]].map(([n, k, a, b]) => solo(n, { t: "shape", k, w: 300, h: 180, fill: a, sc: b }))],
];
const label1 = (name, w, h, els) => item(name, h, () => els, { w });
const TEXTS = [
  ["일반 텍스트", [label1("큰 제목 텍스트", 560, 64, [PH("큰 제목을 적어 주세요", 0, 0, 560, 42, bold)]), label1("부제목 텍스트", 460, 44, [PH("부제목을 적어 주세요", 0, 0, 460, 28, { fw: 600 })]), label1("본문 텍스트", 440, 34, [PH("본문을 적어 주세요", 0, 0, 440, 19)]), label1("작은 설명", 400, 28, [PH("* 작은 설명을 적어 주세요", 0, 0, 400, 14, { c: "@sub" })]), label1("제목과 설명", 480, 110, [PH("제목을 적어 주세요", 0, 0, 480, 32, bold), PH("설명을 적어 주세요", 0, 60, 480, 18, { c: "@sub" })]), label1("영문 제목", 520, 66, [T("New collection", 0, 0, 520, 44, { font: "play", ...mid })])]],
  ["글꼴별", FONTS.map(([v, name]) => label1(name, 400, 60, [PH(name + " 글꼴", 0, 0, 400, 34, { font: v, al: "center" })]))],
  ["꾸민 글자", [
    label1("형광펜", 300, 50, [PH("강조할 글", 0, 0, 300, 28, { ...mid, ...bold, fill: "#fff0a3", c: "#111111", py: 4, px: 12 })]),
    label1("검은 상자", 300, 56, [PH("강조할 글", 0, 0, 300, 26, { ...mid, ...bold, fill: "#111111", c: "#ffffff", py: 8, px: 14 })]),
    label1("둥근 태그", 200, 46, [BADGE("NEW", 0, 0, 200, 20)]),
    label1("버튼", 240, 52, [BADGE("Contact us", 0, 0, 240, 20, { rad: 0, fill: "@dark", c: "@on", py: 11 })]),
    label1("밑줄 글", 320, 56, [PH("밑줄 있는 글", 0, 0, 320, 30, { ...mid, ...bold }), R(40, 50, 240, 4, "@accent")]),
    label1("큰 숫자", 260, 110, [PH("00", 0, 0, 260, 72, { ...mid, ...bold, lh: 1.2, c: "@accent" }), PH("숫자 설명", 0, 84, 260, 17, { ...mid, c: "@sub" })]),
    label1("양쪽 선 글", 420, 40, [R(0, 19, 110, 1, "@ink"), PH("작은 제목", 120, 2, 180, 22, { ...mid, ...bold }), R(310, 19, 110, 1, "@ink")]),
    label1("손글씨 메모", 340, 60, [PH("한마디를 적어 주세요", 0, 0, 340, 34, { ...mid, font: "hand", r: -4, c: "@accent" })]),
    label1("왼쪽 줄 글", 400, 60, [R(0, 0, 4, 56, "@accent"), PH("강조할 말을 적어 주세요", 22, 12, 378, 22, bold)]),
    label1("따옴표 글", 420, 96, [T("“", 0, 0, 420, 50, { ...mid, ...bold, c: "@accent", lh: 1 }), PH("기억에 남을 한마디", 0, 46, 420, 26, { ...mid, font: "serif" })]),
    label1("그림자 상자", 310, 66, [R(8, 8, 300, 56, "@accent"), PH("강조할 글", 0, 0, 300, 26, { ...mid, ...bold, fill: "#ffffff", c: "#111111", py: 8, px: 14 })]),
    label1("넓은 자간", 420, 44, [T("EYEWEAR", 0, 0, 420, 26, { ...mid, fw: 500, ls: 12 })]),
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
  else if (el.k === "stack") { const sum = rows.reduce((a, x) => a + x[1], 0) || 1; let at = 10; rows.forEach(([t, v], i) => { const w = (v / sum) * 380, o = Math.max(0.25, 1 - i * 0.25); g += `<rect x="${at}" y="80" width="${w}" height="56" fill="${f}" fill-opacity="${o}"/><rect x="${14 + (i % 3) * 126}" y="${164 + Math.floor(i / 3) * 26}" width="14" height="14" fill="${f}" fill-opacity="${o}"/>` + text(34 + (i % 3) * 126, 176 + Math.floor(i / 3) * 26, `${t} ${v}`, "start"); at += w; }); }
  else if (el.k === "pie" || el.k === "donut") { const sum = rows.reduce((a, x) => a + x[1], 0) || 1; let at = 0; rows.forEach(([t, v], i) => { const a = (at / sum) * 6.2832 - 1.5708, b = ((at + v) / sum) * 6.2832 - 1.5708, p = (r, q) => `${(130 + r * Math.cos(q)).toFixed(1)} ${(130 + r * Math.sin(q)).toFixed(1)}`; at += v; const o = Math.max(0.25, 1 - i * 0.25); const big = b - a > 3.1416 ? 1 : 0; g += (el.k === "donut" ? (v >= sum ? `<circle cx="130" cy="130" r="86" fill="none" stroke="${f}" stroke-width="48"/>` : `<path d="M${p(110, a)}A110 110 0 ${big} 1 ${p(110, b)}L${p(62, b)}A62 62 0 ${big} 0 ${p(62, a)}Z" fill="${f}" fill-opacity="${o}"/>`) : v >= sum ? `<circle cx="130" cy="130" r="110" fill="${f}"/>` : `<path d="M130 130L${p(110, a)}A110 110 0 ${big} 1 ${p(110, b)}Z" fill="${f}" fill-opacity="${o}"/>`) + `<rect x="262" y="${40 + i * 30}" width="15" height="15" fill="${f}" fill-opacity="${o}"/>` + text(284, 53 + i * 30, `${t} ${v}`, "start"); }); }
  else { const w = 380 / n, pt = rows.map(([, v], i) => [10 + w * i + w / 2, 218 - (v / max) * 180]); rows.forEach(([t, v], i) => { const [x, y] = pt[i]; if (el.k === "bar") g += `<rect x="${x - w * 0.28}" y="${y}" width="${w * 0.56}" height="${218 - y}" rx="4" fill="${f}"/>`; g += text(x, y - 8, v) + text(x, 244, t); }); g += `<path d="M6 218H394" stroke="${ink}" stroke-opacity=".3"/>`; if (el.k === "area" && pt.length) g = `<path d="M${pt[0][0]} 218L${pt.map((x) => x.join(" ")).join("L")}L${pt[pt.length - 1][0]} 218Z" fill="${f}" fill-opacity=".3"/>` + g; if (el.k === "line" || el.k === "area") g += `<polyline points="${pt.map((x) => x.join(",")).join(" ")}" fill="none" stroke="${f}" stroke-width="4"/>` + pt.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${f}"/>`).join(""); }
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
    const els = [...(it.fill ? [R(0, 0, w, h, it.fill)] : []), ...it.els()].map((x) => ({ ...x, x: x.x + (W - w) / 2, y: x.y + (H - h) / 2 }));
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
