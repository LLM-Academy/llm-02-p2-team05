// 상세페이지 틀 v0: 제품 정보 + 문구 JSON 하나를 받아 7개 섹션을 그립니다.
// 규칙 기준: docs/plan/page_structure.md (섹션 순서, 필수 항목, 글자 수, 사이즈 표기, 원산지 문구)
// 화면 두 가지
//   바이어 화면(기본): 영어만. 빈 선택 항목과 빠질 수 있는 섹션은 숨김
//   업체 확인 화면(?view=maker): 한국어 대조문, 빠진 섹션, 규칙 점검 결과를 함께 보여 줌
(function () {
  "use strict";

  // page_structure.md 2절 글자 수 (영어, 공백 포함). 모두 [팀 기준]
  var LIMITS = {
    "hero.headline": 60, "hero.sub": 140, "hero.cta": 20, "brand_model": 40,
    "spec.material": 40, "spec.color": 30,
    "design.point": 80, "design.caption": 40, "design.fit": 120, "design.size_guide": 100,
    "craft.origin_line": 60, "craft.step": 100, "craft.region": 60,
    "about.intro": 300, "about.record": 60,
    "terms.moq": 60, "terms.lead_time": 40, "terms.sample": 60, "terms.wholesale": 40,
    "terms.retail_range": 40, "terms.parts": 80, "terms.payment": 60,
    "contact.button": 20, "contact.reply_time": 60, "contact.fair": 80
  };
  // 5절 최상급·절대 표현, 근거 없는 인증 표현
  var BANNED = ["best", "finest", "unbreakable", "perfect", "100% made in korea", "fda", "world-class", "number one", "no.1"];
  var PART_NAMES = { front: "Front", temple: "Temple", nose_pad: "Nose pad", tip: "Temple tip", bridge: "Bridge", hinge: "Hinge" };

  var notes = [];   // 업체 확인 화면에 보일 점검 결과 {level: "fail"|"check"|"info", text}
  function note(level, text) { notes.push({ level: level, text: text }); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function has(v) { return v != null && v !== "" && !(Array.isArray(v) && v.length === 0); }

  // 글자 수·금지 표현 점검 후 영어 + (업체 화면) 한국어 대조문
  function txt(field, key, where) {
    if (!field || !has(field.en)) return "";
    var en = String(field.en);
    var lim = LIMITS[key];
    if (lim && en.length > lim) note("fail", where + ": 영어 " + en.length + "자 (기준 " + lim + "자 이내)");
    var low = en.toLowerCase();
    BANNED.forEach(function (w) { if (low.indexOf(w) !== -1) note("fail", where + ": 쓰면 안 되는 표현 \"" + w + "\""); });
    if (en.split(/\s+/).length > 20) note("check", where + ": 한 문장이 20단어를 넘음 (기준 20단어)");
    var ko = has(field.ko) ? '<span class="ko">' + esc(field.ko) + "</span>" : "";
    return '<span class="en">' + esc(en) + "</span>" + ko;
  }

  function photo(img, label, cls) {
    if (img && has(img.src)) return '<img class="' + (cls || "") + '" src="' + esc(img.src) + '" alt="' + esc(img.alt || label) + '">';
    return '<div class="ph ' + (cls || "") + '" role="img" aria-label="' + esc(label) + '"><span>' + esc(label) + "</span></div>";
  }

  // 섹션이 빠졌을 때: 바이어 화면에서는 아무것도, 업체 화면에서는 안내 상자
  function skipped(no, name, why) {
    note("info", "섹션 " + no + " " + name + " 빠짐: " + why);
    return '<section class="sec skipped maker-only" aria-hidden="true"><p class="sec-no">' + no + "</p><h2>" + esc(name) +
      '</h2><p class="skip-why">바이어 화면에서는 이 섹션이 빠집니다: ' + esc(why) + "</p></section>";
  }

  function sizeLine(s) { return s.lens_width + "-" + s.bridge + "-" + s.temple_length + " mm"; }

  function render(d) {
    notes = [];
    var p = d.product, c = d.copy, im = d.images || {};
    var conf = p.confirmed_by_maker || [];
    var out = [];

    // 업체가 확인하지 않은 항목 (spec.md 5-1: confirmed_by_maker에 없으면 "업체 확인 필요")
    ["size_mm", "weight_g", "materials", "colors", "craft_steps", "trade_terms", "founded_year"].forEach(function (k) {
      if (conf.indexOf(k) === -1) note("check", "업체 확인 필요: " + k);
    });

    // ── 1. Hero ──
    var bm = p.brand + " " + p.model;
    if (bm.length > LIMITS.brand_model) note("fail", "섹션 1 브랜드명·모델명: " + bm.length + "자 (기준 40자)");
    ["headline", "sub", "cta"].forEach(function (k) { if (!c.hero || !has(c.hero[k] && c.hero[k].en)) note("fail", "섹션 1 필수 항목 없음: " + k); });
    out.push('<section class="sec hero" id="hero">' +
      '<div class="hero-media">' + photo(im.hero, "Product photo (front)", "hero-img") + photo(im.wearing, "On-model photo", "hero-wear") + "</div>" +
      '<div class="hero-text"><p class="brand">' + esc(p.brand) + ' <span class="model">' + esc(p.model) + "</span></p>" +
      "<h1>" + txt(c.hero.headline, "hero.headline", "섹션 1 헤드라인") + "</h1>" +
      '<p class="sub">' + txt(c.hero.sub, "hero.sub", "섹션 1 보조 문장") + "</p>" +
      '<p class="size-mini">' + esc(sizeLine(p.size_mm)) + "</p>" +
      '<a class="btn" href="#contact">' + txt(c.hero.cta, "hero.cta", "섹션 1 문의 버튼") + "</a></div></section>");

    // ── 2. Key Specs (항상 표) ──
    var s = p.size_mm;
    if (!s || !s.lens_width || !s.bridge || !s.temple_length) note("fail", "섹션 2 사이즈 숫자 3개가 모두 있어야 함");
    if (!p.weight_g || p.weight_g.with_lenses == null) note("fail", "섹션 2 무게: 렌즈 포함 여부 없음");
    var mats = (p.materials || []).map(function (m) {
      var line = (PART_NAMES[m.part] || m.part) + ": " + m.material;
      if (line.length > LIMITS["spec.material"]) note("fail", "섹션 2 소재 \"" + line + "\" 40자 초과");
      return "<li>" + esc(line) + "</li>";
    }).join("");
    var cols = (p.colors || []).map(function (k) {
      var line = k.code + " " + k.name;
      if (!/^[\x00-\x7F]+$/.test(line)) note("fail", "섹션 2 색상 \"" + line + "\": 영문 색 이름이 필요함");
      return "<li>" + esc(line) + "</li>";
    }).join("");
    out.push('<section class="sec" id="specs"><p class="sec-no">2</p><h2>Key Specs</h2>' +
      '<p class="size-line">Size: <strong>' + esc(sizeLine(s)) + "</strong></p>" +
      '<table class="spec"><tbody>' +
      "<tr><th>Lens width</th><td>" + esc(s.lens_width) + " mm</td></tr>" +
      "<tr><th>Bridge</th><td>" + esc(s.bridge) + " mm</td></tr>" +
      "<tr><th>Temple length</th><td>" + esc(s.temple_length) + " mm</td></tr>" +
      "<tr><th>Weight</th><td>" + esc(p.weight_g.value) + " g" + (p.weight_g.with_lenses == null ? "" : " (" + (p.weight_g.with_lenses ? "with lenses" : "without lenses") + ")") + "</td></tr>" +
      "<tr><th>Material</th><td><ul>" + mats + "</ul></td></tr>" +
      "<tr><th>Colors</th><td><ul class=\"inline\">" + cols + "</ul></td></tr>" +
      "</tbody></table></section>");

    // ── 3. Design & Fit (디자인 포인트 3개가 없으면 뺄 수 있음) ──
    var pts = (c.design && c.design.points) || [];
    if (pts.length === 0) {
      out.push(skipped(3, "Design & Fit", "디자인 포인트(필수 3개)를 업체가 주지 않음"));
    } else {
      if (pts.length !== 3) note("fail", "섹션 3 디자인 포인트는 3개 (지금 " + pts.length + "개)");
      var det = (im.details || []).map(function (x, i) {
        return "<figure>" + photo(x, "Detail photo " + (i + 1), "det") + "<figcaption>" + txt(x.caption, "design.caption", "섹션 3 사진 설명 " + (i + 1)) + "</figcaption></figure>";
      }).join("");
      out.push('<section class="sec" id="design"><p class="sec-no">3</p><h2>Design &amp; Fit</h2><ul class="points">' +
        pts.map(function (x, i) { return "<li>" + txt(x, "design.point", "섹션 3 포인트 " + (i + 1)) + "</li>"; }).join("") + "</ul>" +
        '<div class="details">' + det + "</div>" +
        (has(c.design.fit) ? '<p class="fit">' + txt(c.design.fit, "design.fit", "섹션 3 착용감") + "</p>" : "") +
        (has(c.design.size_guide) ? "<p>" + txt(c.design.size_guide, "design.size_guide", "섹션 3 크기 안내") + "</p>" : "") +
        "</section>");
    }

    // ── 4. Craftsmanship & Origin (항상 둠) ──
    var ok = p.origin && p.origin.status === "confirmed";
    var originHtml;
    if (ok && has(c.craft.origin_line)) {
      originHtml = '<p class="origin">' + txt(c.craft.origin_line, "craft.origin_line", "섹션 4 원산지 문구") + "</p>";
    } else {
      if (has(c.craft.origin_line)) note("fail", "섹션 4 원산지 문구가 있는데 origin.status가 confirmed가 아님 → 쓰면 안 됨");
      note("check", "섹션 4 원산지 문구 비움: 업체 확인 필요 (테에 찍힌 표기, 부품 수입 여부)");
      originHtml = '<p class="origin-empty maker-only">원산지 문구 비움: 업체가 원산지 기준을 확인하면 들어갑니다 (page_structure.md 4절)</p>';
    }
    var steps = (c.craft && c.craft.steps) || [];
    if (steps.length < 3) note("check", "섹션 4 공정 설명 " + steps.length + "단계 (기준 3~4단계). 업체에게 직접 하는 공정을 더 물어야 함");
    out.push('<section class="sec" id="craft"><p class="sec-no">4</p><h2>Craftsmanship &amp; Origin</h2>' + originHtml +
      '<ol class="steps">' + steps.map(function (x, i) { return "<li>" + txt(x, "craft.step", "섹션 4 공정 " + (i + 1)) + "</li>"; }).join("") + "</ol>" +
      (ok && has(c.craft.region) ? '<p class="region">' + txt(c.craft.region, "craft.region", "섹션 4 생산지") + "</p>" : "") +
      ((im.craft || []).length ? '<div class="details">' + im.craft.map(function (x, i) { return photo(x, "Process photo " + (i + 1), "det"); }).join("") + "</div>" : "") +
      "</section>");

    // ── 5. About the Maker (내용 없으면 뺄 수 있음) ──
    if (!c.about || !has(c.about.intro && c.about.intro.en)) {
      out.push(skipped(5, "About the Maker", "회사 소개를 업체가 주지 않음"));
    } else {
      if (!p.founded_year) note("fail", "섹션 5 업력(창업 연도) 없음");
      out.push('<section class="sec" id="about"><p class="sec-no">5</p><h2>About the Maker</h2>' +
        (p.founded_year ? '<p class="since">Since ' + esc(p.founded_year) + "</p>" : "") +
        "<p>" + txt(c.about.intro, "about.intro", "섹션 5 회사 소개") + "</p>" +
        ((c.about.records || []).length ? '<ul class="points">' + c.about.records.map(function (x, i) { return "<li>" + txt(x, "about.record", "섹션 5 실적 " + (i + 1)) + "</li>"; }).join("") + "</ul>" : "") +
        "</section>");
    }

    // ── 6. Wholesale Terms (항상 둠. 빈 필수 항목은 "Ask us") ──
    var t = c.terms || {};
    var rows = [["moq", "Minimum order", true], ["lead_time", "Lead time", true], ["sample", "Samples", true], ["wholesale", "Wholesale price", true],
      ["retail_range", "Suggested retail", false], ["parts", "Spare parts & reorders", false], ["payment", "Payment terms", false]];
    var trs = rows.map(function (r) {
      var v = t[r[0]];
      if (!has(v)) {
        if (!r[2]) return "";
        note("check", "섹션 6 " + r[1] + " 비어서 \"Ask us\"로 씀: 업체 확인 필요");
        return "<tr><th>" + r[1] + '</th><td><span class="en">Ask us</span><span class="ko">문의 바람 (업체 확인 필요)</span></td></tr>';
      }
      return "<tr><th>" + r[1] + "</th><td>" + txt(v, "terms." + r[0], "섹션 6 " + r[1]) + "</td></tr>";
    }).join("");
    out.push('<section class="sec" id="terms"><p class="sec-no">6</p><h2>Wholesale Terms</h2><table class="spec"><tbody>' + trs + "</tbody></table></section>");

    // ── 7. Contact (항상 둠) ──
    var ct = c.contact || {};
    if (!has(ct.email)) note("fail", "섹션 7 연락처(이메일) 없음");
    var btns = (ct.buttons || []).slice(0, 2).map(function (b, i) {
      return '<a class="btn' + (i ? " ghost" : "") + '" href="mailto:' + esc(ct.email) + "?subject=" + encodeURIComponent(b.en + " - " + bm) + '">' + txt(b, "contact.button", "섹션 7 버튼 " + (i + 1)) + "</a>";
    }).join("");
    out.push('<section class="sec contact" id="contact"><p class="sec-no">7</p><h2>Contact</h2><div class="btns">' + btns + "</div>" +
      '<p class="mail"><a href="mailto:' + esc(ct.email) + '">' + esc(ct.email) + "</a></p>" +
      (has(ct.reply_time) ? "<p>" + txt(ct.reply_time, "contact.reply_time", "섹션 7 답변 시간") + "</p>" : "") +
      (has(ct.fair) ? "<p>" + txt(ct.fair, "contact.fair", "섹션 7 전시회") + "</p>" : "") +
      "</section>");

    return out.join("\n");
  }

  function renderNotes(d) {
    var lv = { fail: "규칙 위반", check: "업체 확인 필요", info: "참고" };
    var order = { fail: 0, check: 1, info: 2 };
    var list = notes.slice().sort(function (a, b) { return order[a.level] - order[b.level]; });
    var cnt = { fail: 0, check: 0, info: 0 };
    list.forEach(function (n) { cnt[n.level]++; });
    return '<aside class="review maker-only" aria-label="검수 결과"><h2>점검 결과 <small>page_structure.md 기준 자동 점검</small></h2>' +
      '<p class="count"><b class="fail">규칙 위반 ' + cnt.fail + '</b> · <b class="check">업체 확인 필요 ' + cnt.check + "</b> · 참고 " + cnt.info + "</p>" +
      (d._demo ? '<p class="demo">시연용 지어낸 업체 데이터입니다 (apps/web/templates/demo_data.js).</p>' : "") +
      "<ul>" + list.map(function (n) { return '<li class="' + n.level + '"><span>' + lv[n.level] + "</span>" + esc(n.text) + "</li>"; }).join("") + "</ul></aside>";
  }

  var data = window.EYEON_DATA || window.EYEON_DEMO;
  var maker = /[?&]view=maker\b/.test(location.search);
  document.documentElement.classList.toggle("maker", maker);
  document.title = data.product.brand + " " + data.product.model + " - Product details";
  document.getElementById("page").innerHTML = render(data);
  document.getElementById("review").innerHTML = renderNotes(data);
  var sw = document.getElementById("viewswitch");
  if (sw) { sw.href = maker ? "?" : "?view=maker"; sw.textContent = maker ? "바이어 화면 보기" : "업체 확인 화면 보기 (한국어 대조문·점검 결과)"; }
  window.EYEON_NOTES = notes;   // 시험용
})();
