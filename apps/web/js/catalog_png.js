// 카탈로그 HTML을 PNG 한 장으로 바꿉니다. 화면에 안 보이는 칸에 그린 뒤 SVG(foreignObject)를 거쳐 캔버스에 옮깁니다.
// SVG 안에서는 바깥 사진과 웹 글꼴을 못 불러오므로 사진은 먼저 data URL로 바꾸고, 글꼴은 컴퓨터에 있는 것으로 보입니다.
const pngDataURL = async (src) => {
  const blob = await (await fetch(src)).blob();
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
};
async function catPNG(html, width) {
  const f = document.createElement("iframe");
  f.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:800px;border:0`;
  await new Promise((ok) => { f.onload = ok; f.srcdoc = html; document.body.append(f); });
  try {
    const doc = f.contentDocument;
    for (const img of doc.images) { // 못 불러오는 사진은 비웁니다
      if (!img.src.startsWith("data:")) img.src = await pngDataURL(img.src).catch(() => "data:image/gif;base64,R0lGODlhAQABAAAAACw=");
      await img.decode().catch(() => {});
    }
    const height = Math.ceil(doc.body.scrollHeight + 2 * parseFloat(getComputedStyle(doc.body).marginTop || 0)), k = Math.min(2, 16000 / height);
    const style = [...doc.querySelectorAll("style")].map((x) => x.textContent).join("\n");
    const body = new XMLSerializer().serializeToString(doc.body);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * k}" height="${height * k}" viewBox="0 0 ${width} ${height}"><foreignObject width="${width}" height="${height}"><html xmlns="http://www.w3.org/1999/xhtml"><head><style><![CDATA[*{margin:0}${style}]]></style></head>${body}</html></foreignObject></svg>`;
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error("이미지를 만들지 못했습니다.")); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
    const cv = Object.assign(document.createElement("canvas"), { width: Math.round(width * k), height: Math.round(height * k) }), cx = cv.getContext("2d");
    cx.fillStyle = "#ffffff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0);
    return await new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("이미지를 만들지 못했습니다."))), "image/png"));
  } finally { f.remove(); }
}
// 단추를 눌러 PNG를 받거나 복사합니다. 진행과 실패는 단추 글로 알립니다
async function catPNGButton(button, make, copy) {
  const was = button.innerHTML; // 아이콘(⌄)까지 되돌리려고 HTML로 기억
  button.disabled = true; button.textContent = "만드는 중";
  try {
    const { html, width, name } = make();
    if (copy) await navigator.clipboard.write([new ClipboardItem({ "image/png": catPNG(html, width) })]);
    else {
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(await catPNG(html, width)), download: name });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    button.textContent = copy ? "복사했습니다" : "받았습니다";
  } catch { button.textContent = copy ? "복사하지 못했습니다. 다운로드에서 PNG를 받아 주세요" : "만들지 못했습니다"; }
  button.disabled = false; setTimeout(() => (button.innerHTML = was), 2500);
}
const catFileName = (name, kind) => `${String(name || "brand").replace(/[^\w가-힣-]+/g, "_")}_${kind}`;
