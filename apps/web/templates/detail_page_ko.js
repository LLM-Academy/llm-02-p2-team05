// 한국어 시연 화면 그리기. 데이터: demo_data_ko.js (window.EYEON_DEMO_KO)
// 명세: docs/plan/20261210_data_spec_v2.md. 영어판 틀(detail_page.js)과 분리해 둠.
(function () {
  "use strict";
  var d = window.EYEON_DEMO_KO;
  if (!d) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function row(k, v) { return "<tr><th>" + esc(k) + "</th><td>" + v + "</td></tr>"; }
  function list(items) { return "<ul>" + items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; }
  function ph(label) { return '<div class="ph" role="img" aria-label="' + esc(label) + '"><span>' + esc(label) + "</span></div>"; }

  var p = d.product, c = d.copy, f = d.factory;
  var sizes = p.size_mm.lens_width + "-" + p.size_mm.bridge + "-" + p.size_mm.temple_length + " mm";
  var weight = p.weight_g.value + " g" + (p.weight_g.with_lenses ? " (렌즈 포함)" : " (렌즈 제외)");
  var materials = p.materials.map(function (m) {
    var part = { front: "앞테", temple: "다리", nose_pad: "코받침", tip: "끝", bridge: "브릿지", hinge: "경첩" }[m.part] || m.part;
    return part + " · " + m.material;
  }).join("<br>");
  var colors = p.colors.map(function (x) { return x.name; }).join(", ");
  var origin = p.origin.status === "confirmed" ? (p.origin.note || "확인됨") : "업체 확인 필요 (원산지 문구는 쓰지 않음)";

  var head = '<p class="note"><b>시연용 가상 데이터입니다. 실제 업체, 제품, 수치, 원산지가 아닙니다.</b></p><h1>' + esc(p.name) + '</h1>' +
    '<p class="note">' + esc(f.name) + " · " + esc(f.area) + " · " + esc(f.brand.name) + " 브랜드 · 시연용 지어낸 값</p>" +
    ph("제품 대표 사진 자리");

  var sec1 = "<h2>1. 소개</h2><p><b>" + esc(c.hero.headline) + "</b></p><p>" + esc(c.hero.sub) + "</p>" +
    "<p>" + esc(c.about) + "</p>" + list(c.features);

  var sec2 = "<h2>2. 핵심 사양</h2><table>" +
    row("크기 (렌즈 폭-브릿지-다리)", sizes) +
    row("무게", weight) +
    row("소재", materials) +
    row("색상", colors) +
    row("생산지", origin) +
    "</table>";

  var sec3 = "<h2>3. 착용감</h2><p>" + esc(c.fit) + "</p>";

  var sec4 = "<h2>4. 만드는 과정</h2>" + list(c.craft_steps);

  var sec5 = "<h2>5. 공급 조건</h2><table>" +
    row("최소 주문", esc(c.terms.moq)) +
    row("납기", esc(c.terms.lead_time)) +
    row("샘플", esc(c.terms.sample)) +
    row("도매가", esc(c.terms.wholesale)) +
    "</table>";

  var stores = "<h2>6. 안경원 목록 (가상 5곳)</h2>" + d.stores.map(function (s) {
    return '<div class="card"><b>' + esc(s.name) + "</b> " + '<span class="tag">' + esc(s.type) + "</span>" +
      '<span class="tag">' + esc(s.price_range) + "</span>" +
      '<div class="note">' + esc(s.area) + " · 주 손님 " + esc(s.customer_age) + " · " + esc(s.style.join(", ")) + "</div></div>";
  }).join("");

  var retailers = "<h2>7. 판매처 추천 (가상, 안경원과 온라인몰)</h2>" + d.retailers.map(function (r) {
    return '<div class="card"><b>' + esc(r.name) + "</b> " + '<span class="tag">' + esc(r.kind) + "</span>" +
      '<span class="tag">' + esc(r.type) + "</span>" +
      '<div>' + esc(r.fit_reason) + '</div><div class="note">가격대 ' + esc(r.price_range) + " · 주 고객 " + esc(r.customer) + "</div></div>";
  }).join("");

  var productRows = "<h2>8. 제품 목록 (가상 6개, 시험 경로)</h2><table><tr><th>안경</th><th>브랜드·공장</th><th>무게·렌즈 폭·브릿지·다리</th><th>색상</th><th>최소 주문</th><th>납기(영업일)</th><th>샘플</th><th>인증</th><th>원산지</th><th>시험 경로</th></tr>" +
    (d.products || []).map(function (x) {
      return "<tr><td>" + esc(x.id) + " " + esc(x.name) + "</td><td>" + esc(x.brand) + " · " + esc(x.factory) + "</td><td>" + x.weight_g + "g · " + x.lens_width_mm + "mm · " + x.bridge_mm + "mm · " + x.temple_mm + "mm</td><td>" + x.colors + "색</td><td>" + x.moq + "장</td><td>" +
        (x.lead_time_days == null ? "빈 칸" : x.lead_time_days) + "</td><td>" + esc(x.sample) + "</td><td>" + esc(x.certification) + "</td><td>" + (x.origin_status === "virtual" ? "시연용 가상 값 · " + esc(x.origin_note) : "미확인 (문구 없음)") + "</td><td>" + esc(x.path) + "</td></tr>";
    }).join("") + "</table>";

  var contact = "<h2>9. 문의</h2>" + '<p>' + c.contact.buttons.map(function (b) { return '<span class="tag">' + esc(b) + "</span>"; }).join(" ") + "</p>" +
    '<p class="note">이메일: ' + esc(c.contact.email) + " (시연용 예시 주소)</p>";

  document.title = p.name + " · 한국어 시연";
  document.getElementById("page").innerHTML = head + sec1 + sec2 + sec3 + sec4 + sec5 + stores + retailers + productRows + contact +
    '<p class="note">' + esc(d._demo ? "시연용 데이터입니다. 실제 업체 정보가 아닙니다." : "") + "</p>";
})();
