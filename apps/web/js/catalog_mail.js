// 이메일용 카탈로그: 메일에 그림(PNG)으로 넣거나 붙이는 세로 한 장. 인쇄용(catalog_tpl.js)과 같은 정보·색·글꼴을 씁니다.
// 인사말과 상세페이지 링크는 메일 글(보내기 4단계)에 들어가고, 카탈로그에는 넣지 않습니다.
// 모양은 feat/web-pitch-mail의 보내기 메일(send_flow.js sfMailFirst)을 따랐습니다. 두 브랜치를 합칠 때 한 곳으로 모읍니다.
const MAIL_FONT = "font-family:'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;";

function catMailHTML() {
  const e = esc, c = catNow(), ps = catItems(), cover = ps.find((p) => p.id === c.cover) || ps[0];
  const biz = (typeof USER !== "undefined" && USER?.user_metadata?.biz) || {}; // 가입할 때 적은 담당자·연락처·지역
  const brand = DB.site.name || biz.shopName || "브랜드 이름", motto = catMotto(), story = catStory(), P = catLayout(), strong = catPoints().join(", ") || catShown("strengths");
  const year = (catShown("year").match(/\d{4}/) || [""])[0], email = catShown("email");
  const P0 = catLook(), L = { bg: P0.main, key: P0.accent, on: P0.onAccent, paper: P0.paper, title: P0.serif ? "font-family:'Nanum Myeongjo','Batang',serif;" : "" }; // 인쇄용과 같은 색과 글꼴
  const pic = (p) => withProduct(p, () => { const u = p.photo || sampleOf(); return !u || u.startsWith("data:") ? u : new URL(u, location.href).href; });
  const all = catWearPics(), face = P.cover === "photo" ? all[0] : null, worn = face ? all.slice(1) : all; // 표지가 착용 사진이면 첫 장은 맨 위에
  const img = (src, alt, w, round) => `<img src="${e(src)}" alt="${e(alt)}" width="${w}" style="display:block;width:100%;max-width:${w}px;height:auto;border:0;${round ? "border-radius:6px" : ""}">`;
  const kv = (rows) => `<table role="presentation" style="border-collapse:collapse;margin:0 0 14px;font-size:14px;line-height:1.6">${rows.map(([k, v]) => `<tr><td style="padding:1px 12px 1px 0;color:#7a746c;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:1px 0">${e(v)}</td></tr>`).join("")}</table>`;
  const card = (p, i) => {
    const name = p.a.name || "제품", src = pic(p), line = catLine(p);
    const specs = [...[["material", "소재"], ["weight", "무게"], ["colors", "색상"]].map(([k, t]) => [t, catFact(p, k)]), ["원산지", p.a.origin === "ok" ? "Made in Korea" : ""]].filter(([, v]) => v);
    const left = `<td width="50%" style="width:50%;padding:12px;vertical-align:middle">${src ? img(src, `${name} 사진`, 264, true) : ""}</td>`;
    const right = `<td width="50%" style="width:50%;padding:12px;vertical-align:middle;color:#1f1f1f"><p style="margin:0 0 4px;font-size:13px;color:#7a746c">제품 ${i + 1}</p><p style="margin:0 0 8px;font-size:21px;font-weight:800;line-height:1.35">${e(name)}</p>${line ? `<p style="margin:0 0 10px;font-size:15px;line-height:1.6">${e(line)}</p>` : ""}${p.a.size ? `<p style="margin:0 0 8px;font-size:22px;font-weight:700;letter-spacing:1px">${e(catBoxSize(p.a.size))}</p>` : ""}${kv(specs)}</td>`;
    return `<tr><td style="padding:10px 12px;border-top:1px solid #e6e2dc"><table role="presentation" width="100%" style="border-collapse:collapse"><tr>${i % 2 ? right + left : left + right}</tr></table></td></tr>`;
  };
  const same = (k, say) => { const v = ps.map((p) => catFact(p, k)); if (v.every((x) => !x)) return null; const t = (x) => (!x || x === "문의" ? "회신 주시면 안내해 드리겠습니다" : say(x)); return new Set(v).size === 1 ? t(v[0]) : ps.map((p, i) => `${p.a.name} ${t(v[i])}`).join(", "); };
  const terms = [["최소 주문", same("moq", (x) => x)], ["납기", same("lead", (x) => `주문 후 ${x}`)], ["샘플", same("sample", (x) => x)], ["도매가", "회신 주시면 안내해 드리겠습니다"]].filter(([, v]) => v);
  const reach = [biz.person && `담당 ${e(biz.person)}`, biz.phone && `전화 ${e(biz.phone)}`, email && `메일 <a href="mailto:${e(email)}" style="color:#ffffff">${e(email)}</a>`].filter(Boolean).join(" &nbsp;|&nbsp; ");
  const coverSrc = face ? face.src : cover && pic(cover);
  // 착용 사진은 두 장씩. 홀수면 첫 장을 넓게 씁니다
  const rows = worn.length % 2 ? [[worn[0]]] : [];
  for (let i = worn.length % 2; i < worn.length; i += 2) rows.push(worn.slice(i, i + 2));
  const grid = rows.map((r) => `<table role="presentation" width="100%" style="border-collapse:collapse"><tr>${r.map((x) => `<td width="${100 / r.length}%" style="padding:6px 12px;vertical-align:top">${img(x.src, "착용 사진", r.length > 1 ? 264 : 540, true)}</td>`).join("")}</tr></table>`).join("");
  const note = `<p style="margin:6px 12px 0;font-size:12px;color:#7a746c">${CF_AI_NOTE}</p>`;
  const part = {
    brand: story || strong ? `<tr><td style="padding:22px 28px;background:${L.paper};color:#1f1f1f;font-size:15px;line-height:1.7">${story ? `<p style="margin:0 0 8px">${e(story)}</p>` : ""}${strong ? `<p style="margin:0"><b>우리가 내세우는 점</b><br>${(catPoints().length ? catPoints() : [strong]).map((x) => `· ${e(x)}`).join("<br>")}</p>` : ""}</td></tr>` : "",
    goods: ps.map(card).join("\n"),
    wear: worn.length ? `<tr><td style="padding:22px 16px;border-top:1px solid #e6e2dc;color:#1f1f1f"><p style="margin:0 12px 10px;font-size:17px;font-weight:700">${e(c.ai?.wear || "착용 모습")}</p>${grid}${all.some((x) => x.ai) ? note : ""}</td></tr>` : face?.ai ? `<tr><td style="padding:0 16px 12px">${note}</td></tr>` : "",
    terms: `<tr><td style="padding:20px 28px;background:${L.paper};color:#1f1f1f"><p style="margin:0 0 8px;font-size:16px;font-weight:700">거래 조건</p>${kv(terms)}</td></tr>`,
  };
  const order = P.own ? P.order : ["brand", "goods", "wear", "terms"];
  return `<div style="max-width:600px;margin:0 auto;${MAIL_FONT}">
<table role="presentation" width="600" style="width:100%;max-width:600px;border-collapse:collapse;border:1px solid #e6e2dc;background:#ffffff">
${coverSrc ? `<tr><td style="padding:0">${img(coverSrc, `${brand} 카탈로그 표지`, 600)}</td></tr>` : ""}
<tr><td style="padding:26px 28px 24px;background:${L.bg};color:#ffffff"><p style="margin:0 0 6px;font-size:13px;letter-spacing:2px;color:#c9c9c9">CATALOG${year ? ` · SINCE ${year}` : ""}</p><p style="${L.title}margin:0 0 8px;font-size:34px;font-weight:800;line-height:1.2">${e(brand)}</p>${motto ? `<p style="margin:0 0 16px;font-size:17px;line-height:1.5">${e(motto)}</p>` : ""}</td></tr>
${order.map((k) => part[k]).filter(Boolean).join("\n")}
<tr><td style="padding:18px 28px;background:${L.bg};color:#ffffff;font-size:14px;line-height:1.7;text-align:center"><b>${e(brand)}</b>${biz.area ? ` · ${e(biz.area)}` : ""}${reach ? `<br>${reach}` : ""}</td></tr>
</table></div>`;
}
const catMailDoc = () => `<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(DB.site.name || "브랜드")} 이메일 카탈로그</title></head><body style="margin:0;padding:20px 12px;background:#efefef">${catMailHTML()}</body></html>`;

function catMailView() {
  queueMicrotask(() => { const f = $("#cat-mail"); if (f) f.srcdoc = catMailDoc(); });
  return `<div class="cat-mail"><div class="cat-bar"><h2>미리보기 <small>메일에 넣는 그림</small></h2><span class="acts"><button type="button" class="sub" data-cat="mail-copy">이미지 복사</button></span></div>
    <iframe title="이메일 카탈로그 미리보기" id="cat-mail" sandbox="allow-same-origin allow-popups"></iframe></div>`;
}
const catMailImage = () => ({ html: catMailDoc(), width: 640, name: catFileName(DB.site.name, "catalog.png") });
