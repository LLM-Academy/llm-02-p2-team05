// 끌어다 놓기: 파일을 화면 어디에 놓아도 알맞은 곳으로 보냅니다.
// 사진 칸(매장 사진·원하는 안경 사진)이 열려 있으면 그 칸에, 아니면 매장 소개 자료 읽기(readStart)로 보냅니다.
// 브라우저가 파일을 그냥 열어 버리지 않게 막고, 끌고 오는 동안 가장자리에 안내를 보입니다 (css/drop.css).
(() => {
  const hasFiles = (e) => e.dataTransfer?.types.includes("Files");
  const isImg = (f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(f.name);
  let n = 0;
  addEventListener("dragenter", (e) => { if (hasFiles(e)) { n++; document.body.classList.add("dropping"); } });
  addEventListener("dragleave", (e) => { if (hasFiles(e) && --n <= 0) { n = 0; document.body.classList.remove("dropping"); } });
  addEventListener("dragover", (e) => { if (hasFiles(e)) e.preventDefault(); });
  addEventListener("drop", (e) => {
    n = 0; document.body.classList.remove("dropping");
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (typeof demo !== "undefined" && demo) return;
    const files = [...e.dataTransfer.files];
    const box = e.target.closest?.("form")?.querySelector('input[type="file"]') || document.querySelector('#ai-photo input[type="file"], #ai-look input[type="file"]');
    const imgs = files.filter(isImg);
    if (box && imgs.length) { const dt = new DataTransfer(); imgs.forEach((f) => dt.items.add(f)); box.files = dt.files; box.dispatchEvent(new Event("change", { bubbles: true })); return; }
    if (typeof readStart === "function" && document.querySelector("#ai-files")) readStart(files, "");
  });
})();
