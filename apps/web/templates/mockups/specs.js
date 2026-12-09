// 핵심 사양 블록 (세 시안 공통): 치수 설명 그림 + 사양을 항목별로 나눈 카드
// 값은 모두 data.js(= demo_data.js, page_structure.md)에서 가져옴. 새 값 없음.
// 치수 그림은 실제 제품 모양이 아니라 세 숫자의 뜻을 보여 주는 도식 (page_structure 3-1, ISO 8624 정의)
// 색은 시안마다 CSS 변수로 바꿈: --sx-line(선) --sx-text(글자) --sx-sub(작은 글자) --sx-card(카드 바탕) --sx-border(카드 테두리) --sx-acc(강조)
(function () {
  var css = document.createElement("style");
  css.textContent =
    ".sx{display:grid;grid-template-columns:1.05fr 1fr;gap:36px;align-items:start;color:var(--sx-text)}" +
    ".sx-fig{background:var(--sx-card);border:1px solid var(--sx-border);border-radius:var(--sx-radius,10px);padding:26px 26px 18px}" +
    ".sx-fig svg{width:100%;height:auto;display:block;color:var(--sx-line)}" +
    ".sx-fig text{fill:var(--sx-text);font-size:24px;font-weight:600;font-family:inherit}" +
    ".sx-fig .cap{margin-top:12px;font-size:13px;color:var(--sx-sub)}" +
    ".sx-groups{display:grid;grid-template-columns:1fr 1fr;gap:14px}" +
    ".sx-g{background:var(--sx-card);border:1px solid var(--sx-border);border-radius:var(--sx-radius,10px);padding:20px 22px;transition:transform .3s,border-color .3s}" +
    ".sx-g:hover{transform:translateY(-3px);border-color:var(--sx-acc)}" +
    ".sx-g.wide{grid-column:1/3}" +
    ".sx-g h3{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--sx-acc);font-weight:700;margin-bottom:10px}" +
    ".sx-big{font-size:34px;font-weight:700;letter-spacing:-.5px;line-height:1.15;margin-bottom:8px}" +
    ".sx-big small{font-size:15px;font-weight:500;color:var(--sx-sub);margin-left:4px}" +
    ".sx-row{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--sx-border);font-size:15px}" +
    ".sx-row:first-of-type{border-top:0}" +
    ".sx-row .k{color:var(--sx-sub)}" +
    ".sx-cols{display:flex;gap:10px;flex-wrap:wrap}" +
    ".sx-cols button{font:inherit;font-size:14px;background:transparent;color:var(--sx-text);border:1px solid var(--sx-border);border-radius:999px;padding:7px 14px;display:flex;align-items:center;gap:8px;cursor:pointer;transition:all .25s}" +
    ".sx-cols button i{width:14px;height:14px;border-radius:50%;display:inline-block;border:1px solid rgba(128,128,128,.4)}" +
    ".sx-cols button.on{border-color:var(--sx-acc);box-shadow:0 0 0 1px var(--sx-acc) inset}" +
    ".sxs-fig{max-width:820px;margin:0 auto 50px;color:var(--sx-line)}.sxs-fig svg{width:100%;height:auto;display:block}.sxs-fig text{fill:var(--sx-text);font-size:22px;font-weight:600}" +
    ".sxs-row{display:grid;grid-template-columns:1.3fr 1.2fr 1fr 1.2fr 1fr;border-top:1px solid var(--sx-text);color:var(--sx-text)}" +
    ".sxs-row > div{padding:24px 22px 10px 0;border-right:1px solid var(--sx-border)}.sxs-row > div+div{padding-left:22px}.sxs-row > div:last-child{border-right:0}" +
    ".sxs-row h3{font-size:11px;letter-spacing:.25em;text-transform:uppercase;color:var(--sx-sub);font-weight:600;margin-bottom:14px}" +
    ".sxs-row p{font-size:15px;line-height:1.8}.sxs-row p b{font-weight:600;margin-right:6px}.sxs-big{font-size:30px!important;font-weight:300;letter-spacing:-1px;line-height:1.2!important;margin-bottom:8px}.sxs-big small{font-size:14px;color:var(--sx-sub);margin-left:4px}" +
    ".sxt{display:grid;grid-template-columns:1fr 1fr;gap:30px;align-items:start}" +
    ".sxt-tab{width:100%;border-collapse:collapse;background:var(--sx-card);border:1px solid var(--sx-border);border-radius:var(--sx-radius,10px);overflow:hidden;color:var(--sx-text)}" +
    ".sxt-tab th{width:38%;text-align:left;font-weight:600;font-size:13px;color:var(--sx-sub);padding:14px 18px;border-bottom:1px solid var(--sx-border);background:rgba(127,127,127,.05);font-family:Consolas,Menlo,monospace}" +
    ".sxt-tab td{padding:14px 18px;border-bottom:1px solid var(--sx-border);font-size:15px}.sxt-tab tr:last-child th,.sxt-tab tr:last-child td{border-bottom:0}" +
    "@media (max-width:860px){.sx,.sx-groups,.sxt,.sxs-row{grid-template-columns:1fr}.sx-g.wide{grid-column:auto}.sxs-row > div{border-right:0;border-bottom:1px solid var(--sx-border);padding-left:0!important}}";
  document.head.appendChild(css);

  window.specBlock = function (layout) {
    var D = window.MOCK, T = window.T, s = D.size, L = T.lab, PK = { C1: "black", C2: "silver", C3: "brown" };
    var svg =
      '<svg data-draw viewBox="0 0 640 400" fill="none" stroke="currentColor" stroke-width="2.2">' +
      // 정면: 렌즈 둘 + 브릿지 + 다리 시작
      '<rect x="70" y="70" width="190" height="130" rx="44"/><rect x="380" y="70" width="190" height="130" rx="44"/>' +
      '<path d="M260 108 Q320 80 380 108"/><path d="M70 98 L28 92"/><path d="M570 98 L612 92"/>' +
      // 치수선: 렌즈폭, 브릿지
      '<g stroke-width="1.2" opacity=".75"><line x1="70" y1="228" x2="260" y2="228"/><line x1="70" y1="220" x2="70" y2="236"/><line x1="260" y1="220" x2="260" y2="236"/>' +
      '<line x1="260" y1="42" x2="380" y2="42"/><line x1="260" y1="34" x2="260" y2="50"/><line x1="380" y1="34" x2="380" y2="50"/></g>' +
      // 옆모습: 다리 길이 (힌지 축에서 다리 끝까지)
      '<path d="M70 310 H470 Q520 310 548 330 L578 352"/><rect x="62" y="303" width="14" height="14" rx="2"/>' +
      '<g stroke-width="1.2" opacity=".75"><line x1="69" y1="372" x2="578" y2="372"/><line x1="69" y1="364" x2="69" y2="380"/><line x1="578" y1="364" x2="578" y2="380"/></g>' +
      '<g stroke="none" text-anchor="middle">' +
      '<text x="165" y="262">' + L.lens + " " + s.lens + " " + L.mm + "</text>" +
      '<text x="320" y="24">' + L.bridge + " " + s.bridge + " " + L.mm + "</text>" +
      '<text x="323" y="398">' + L.temple + " " + s.temple + " " + L.mm + "</text></g></svg>";
    var mats = T.materials.map(function (m) { return '<p class="sx-row"><span class="k">' + m[0] + "</span><span>" + m[1] + "</span></p>"; }).join("");
    var cols = T.colors.map(function (c) { return '<button data-pick="' + PK[c[0]] + '"><i style="background:' + D.swatch[c[0]] + '"></i>' + c[0] + " " + c[1] + "</button>"; }).join("");
    var fin = T.points[2];
    var sz = s.lens + "-" + s.bridge + "-" + s.temple;
    // A안: 치수 그림을 가운데 크게, 아래에 5칸 띠 (카드 없이 선으로만 나눔)
    if (layout === "strip") {
      return '<div class="sxs"><div class="sxs-fig" data-reveal="zoom">' + svg + "</div>" +
        '<div class="sxs-row">' +
        '<div data-reveal="up"><h3>' + L.size + '</h3><p class="sxs-big">' + sz + "<small>" + L.mm + "</small></p>" +
        "<p>" + L.lens + " " + s.lens + "</p><p>" + L.bridge + " " + s.bridge + "</p><p>" + L.temple + " " + s.temple + "</p></div>" +
        '<div data-reveal="up" data-delay="80"><h3>' + L.material + "</h3>" + T.materials.map(function (m) { return "<p><b>" + m[0] + "</b> " + m[1] + "</p>"; }).join("") + "</div>" +
        '<div data-reveal="up" data-delay="160"><h3>' + L.weight + '</h3><p class="sxs-big"><span data-count="' + D.weight + '">' + D.weight + "</span><small>g</small></p><p>" + T.weightText + "</p></div>" +
        '<div data-reveal="up" data-delay="240"><h3>' + L.colors + '</h3><div class="sx-cols">' + cols + "</div></div>" +
        '<div data-reveal="up" data-delay="320"><h3>' + fin.k + "</h3><p>" + fin.v + "</p></div>" +
        "</div></div>";
    }
    // B안: 왼쪽 치수 그림, 오른쪽 사양서 표 (항목 / 값)
    if (layout === "sheet") {
      var r = function (k, v) { return "<tr><th>" + k + "</th><td>" + v + "</td></tr>"; };
      return '<div class="sxt"><div class="sx-fig" data-reveal="left">' + svg + '<p class="cap">' + L.size + " " + sz + " " + L.mm + "</p></div>" +
        '<table class="sxt-tab" data-reveal="right"><tbody>' +
        r(L.size, "<b>" + sz + "</b> " + L.mm) + r(L.lens, s.lens + " " + L.mm) + r(L.bridge, s.bridge + " " + L.mm) + r(L.temple, s.temple + " " + L.mm) +
        r(L.weight, T.weightText) +
        T.materials.map(function (m) { return r(L.material + " · " + m[0], m[1]); }).join("") +
        r(L.colors, '<div class="sx-cols">' + cols + "</div>") + r(fin.k, fin.v) +
        "</tbody></table></div>";
    }
    return '<div class="sx">' +
      '<div class="sx-fig" data-reveal="left">' + svg + '<p class="cap">' + L.size + " " + s.lens + "-" + s.bridge + "-" + s.temple + " " + L.mm + "</p></div>" +
      '<div class="sx-groups">' +
      '<div class="sx-g wide" data-reveal="up"><h3>' + L.size + '</h3><p class="sx-big">' + s.lens + "-" + s.bridge + "-" + s.temple + "<small>" + L.mm + "</small></p>" +
      '<p class="sx-row"><span class="k">' + L.lens + '</span><span><b data-count="' + s.lens + '">' + s.lens + "</b> " + L.mm + "</span></p>" +
      '<p class="sx-row"><span class="k">' + L.bridge + '</span><span><b data-count="' + s.bridge + '">' + s.bridge + "</b> " + L.mm + "</span></p>" +
      '<p class="sx-row"><span class="k">' + L.temple + '</span><span><b data-count="' + s.temple + '">' + s.temple + "</b> " + L.mm + "</span></p></div>" +
      '<div class="sx-g" data-reveal="up" data-delay="80"><h3>' + L.material + "</h3>" + mats + "</div>" +
      '<div class="sx-g" data-reveal="up" data-delay="160"><h3>' + L.weight + '</h3><p class="sx-big"><span data-count="' + D.weight + '">' + D.weight + "</span><small>g</small></p><p class=\"sx-row\"><span class=\"k\">" + T.weightText + "</span></p></div>" +
      '<div class="sx-g" data-reveal="up" data-delay="240"><h3>' + L.colors + '</h3><div class="sx-cols">' + cols + "</div></div>" +
      '<div class="sx-g" data-reveal="up" data-delay="320"><h3>' + fin.k + '</h3><p style="font-size:16px;line-height:1.5">' + fin.v + "</p></div>" +
      "</div></div>";
  };
})();
