// 끌어다 놓기: 업로드 칸이 따로 없는 곳에 파일을 놓아도 알맞게 받습니다.
// 칸이 있는 곳(자료 읽기 [data-drop-read], 착용샷 [data-drop-wear], 카탈로그 [data-catdrop], 편집기 무대)은 각자의 처리를 그대로 씁니다.
// 그 밖: 사진은 제품 사진으로, 문서·도면·3D 파일은 AI 읽기(readFiles)로 보냅니다.
(() => {
  const OWN = "[data-drop-read], [data-drop-wear], [data-catdrop], #stage, .stage";
  const isImg = (f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(f.name);
  const hasFiles = (e) => e.dataTransfer?.types.includes("Files");
  let n = 0;
  addEventListener("dragenter", (e) => { if (hasFiles(e)) { n++; document.body.classList.add("dropping"); } });
  addEventListener("dragleave", (e) => { if (hasFiles(e) && --n <= 0) { n = 0; document.body.classList.remove("dropping"); } });
  addEventListener("dragover", (e) => { if (hasFiles(e)) e.preventDefault(); }); // 브라우저가 파일을 열어 버리지 않게
  addEventListener("drop", (e) => {
    n = 0; document.body.classList.remove("dropping");
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (e.target.closest?.(OWN) || demo || shared || !USER && authOn) return;
    const files = [...e.dataTransfer.files], imgs = files.filter(isImg), docs = files.filter((f) => !isImg(f));
    if (docs.length && typeof AI !== "undefined" && AI.text) return readFiles(docs);
    if (imgs.length && !view && S.step === "form") { const dt = new DataTransfer(); imgs.forEach((f) => dt.items.add(f)); $("#file").files = dt.files; $("#file").dispatchEvent(new Event("change")); }
  });
})();
