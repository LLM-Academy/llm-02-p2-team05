"""시험 자료를 만드는 스크립트. 만든 파일은 저장소에 올려 두고(작은 것만), 고치려면 이 스크립트를 고쳐 다시 돌립니다.

  python make_fixtures.py              사양서·사진·정답표를 이 폴더에 다시 만듦
  python make_fixtures.py --big DIR    큰 파일(4MB 넘는 PDF, 11MB 넘는 PDF, 암호 PDF)을 DIR에 만듦 (저장소에는 올리지 않음)

모든 값은 지어낸 것입니다 (가상 브랜드 "무영", 실제 업체·사람·연락처 아님). 사진은 Pillow로 직접 그린 그림이라 저작권이 없습니다.
설명은 README.md.
"""

from __future__ import annotations

import argparse
import json
import random
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

HERE = Path(__file__).resolve().parent
FONT = [Path("C:/Windows/Fonts/malgun.ttf"), Path("C:/Windows/Fonts/NanumGothic.ttf"),
        Path("/usr/share/fonts/truetype/nanum/NanumGothic.ttf"), Path("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc")]

BRAND = {"ko": "가상 브랜드 무영 사양서 (시험용으로 지어낸 자료입니다)", "en": "Fictional brand Muyoung spec sheet (made up for tests)"}
SINCE = 2005
# 모델 3개. value는 정답표의 정규화 값, text는 파일에 적힌 글(정답표의 quote)
MODELS = [
    {"name": "M-07", "weight_g": 14, "size": "48-21-145", "moq": 30, "material": "titanium", "colors": ["black", "silver"]},
    {"name": "M-11", "weight_g": 19, "size": "50-19-140", "moq": 50, "material": "acetate", "colors": ["brown", "navy"]},
    {"name": "M-21", "weight_g": 11, "size": "52-18-142", "moq": 20, "material": "titanium", "colors": ["gold"]},
]
TEXT = {
    "ko": {"weight_g": ("무게", lambda m: f"렌즈 제외 {m['weight_g']}g"), "size": ("크기", lambda m: m["size"]),
           "moq": ("최소 주문", lambda m: f"{m['moq']}개"),
           "material": ("소재", lambda m: {"titanium": "순티타늄", "acetate": "이탈리아산 아세테이트"}[m["material"]]),
           "colors": ("색", lambda m: ", ".join({"black": "검정", "silver": "은색", "brown": "브라운", "navy": "네이비", "gold": "금색"}[c] for c in m["colors"])),
           "since": ("시작한 해", lambda m: f"{SINCE}년")},
    "en": {"weight_g": ("Weight", lambda m: f"{m['weight_g']} g without lenses"), "size": ("Size", lambda m: m["size"]),
           "moq": ("Minimum order", lambda m: f"{m['moq']} pcs"),
           "material": ("Material", lambda m: {"titanium": "Pure titanium", "acetate": "Italian acetate"}[m["material"]]),
           "colors": ("Colors", lambda m: ", ".join({"black": "Black", "silver": "Silver", "brown": "Brown", "navy": "Navy", "gold": "Gold"}[c] for c in m["colors"])),
           "since": ("Founded", lambda m: str(SINCE))},
}
FIELDS = ["weight_g", "size", "moq", "material", "colors", "since"]


def rows(lang: str, models: list[dict]) -> list[tuple[str, list[tuple[str, str, str]]]]:
    """[(모델 이름, [(칸, 라벨, 글)])]"""
    return [(f"{'무영' if lang == 'ko' else 'Muyoung'} {m['name']}", [(f, TEXT[lang][f][0], TEXT[lang][f][1](m)) for f in FIELDS]) for m in models]


def lines(lang: str, models: list[dict]) -> list[str]:
    out = [BRAND[lang], ""]
    for name, fields in rows(lang, models):
        out += [f"[{name}]"] + [f"{label}: {text}" for _, label, text in fields] + [""]
    return out


def answer(lang: str, models: list[dict]) -> list[dict]:
    """정답표 한 파일 분: 모델마다 값(정규화)과 파일에 적힌 글(quote). 글에 없는 칸은 정답에도 없음."""
    got = []
    for m, (name, fields) in zip(models, rows(lang, models)):
        got.append({"name": name, "values": {**{k: m[k] for k in ("weight_g", "size", "moq", "material", "colors")}, "since": SINCE},
                    "quotes": {f: text for f, _, text in fields}})
    return got


# ---- 파일 형식 ----
def write_txt(path: Path, models):
    path.write_text("\n".join(lines("ko", models)) + "\n", encoding="utf-8")


def _zip(path: Path, files: dict[str, str]):
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        for name, data in files.items():
            z.writestr(zipfile.ZipInfo(name, (2026, 12, 16, 0, 0, 0)), data.encode("utf-8"))


def write_docx(path: Path, models):
    paras = "".join(f'<w:p><w:r><w:t xml:space="preserve">{escape(t)}</w:t></w:r></w:p>' for t in lines("ko", models))
    _zip(path, {
        "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
        "_rels/.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
        "word/document.xml": f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>{paras}</w:body></w:document>',
    })


def write_xlsx(path: Path, models):
    table = [["모델", "항목", "값"]] + [[name, label, text] for name, fields in rows("ko", models) for _, label, text in fields]
    cell = lambda r, c, v: f'<c r="{"ABC"[c]}{r}" t="inlineStr"><is><t>{escape(v)}</t></is></c>'
    sheet = "".join(f'<row r="{r}">{"".join(cell(r, c, v) for c, v in enumerate(row))}</row>' for r, row in enumerate(table, 1))
    _zip(path, {
        "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
        "_rels/.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
        "xl/workbook.xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="사양" sheetId="1" r:id="rId1"/></sheets></workbook>',
        "xl/_rels/workbook.xml.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
        "xl/worksheets/sheet1.xml": f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>{sheet}</sheetData></worksheet>',
    })


def pdf_bytes(text_lines: list[str], junk: int = 0, seed: int = 7) -> bytes:
    """글자가 든 PDF 한 쪽 (표준 글꼴이라 영어·숫자만). junk > 0이면 쪽에 안 쓰이는 데이터를 junk바이트만큼 더해 크게 만듦."""
    esc = lambda s: s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    content = "BT /F1 12 Tf 14 TL 50 790 Td " + " ".join(f"({esc(t)}) Tj T*" for t in text_lines) + " ET"
    objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
            "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
            f"<< /Length {len(content)} >>\nstream\n{content}\nendstream", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    out, offs = bytearray(b"%PDF-1.4\n"), []
    for i, o in enumerate(objs, 1):
        offs.append(len(out)); out += f"{i} 0 obj\n{o}\nendobj\n".encode("latin-1")
    if junk:
        data = random.Random(seed).randbytes(junk)
        offs.append(len(out)); out += f"{len(objs) + 1} 0 obj\n<< /Length {junk} >>\nstream\n".encode() + data + b"\nendstream\nendobj\n"
    n = len(offs) + 1
    xref = len(out)
    out += f"xref\n0 {n}\n0000000000 65535 f \n".encode() + b"".join(f"{o:010d} 00000 n \n".encode() for o in offs)
    out += f"trailer\n<< /Size {n} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    return bytes(out)


def font(size: int):
    from PIL import ImageFont
    for f in FONT:
        if f.exists():
            return ImageFont.truetype(str(f), size)
    return ImageFont.load_default(size)


def write_scan_pdf(path: Path, models):
    """글자 층이 없는 스캔 PDF: 글을 그림으로 그려 PDF에 넣음. 살짝 기울이고 잡티를 넣어 스캔처럼."""
    from PIL import Image, ImageDraw
    img = Image.new("L", (1240, 1754), 250)
    d, rnd = ImageDraw.Draw(img), random.Random(3)
    y = 120
    for t in lines("ko", models):
        d.text((110, y), t, fill=25, font=font(34 if t.startswith("[") else 30))
        y += 56
    for _ in range(900):
        x, yy = rnd.randrange(1240), rnd.randrange(1754)
        d.point((x, yy), fill=rnd.randrange(150, 235))
    img = img.rotate(0.6, fillcolor=250, resample=Image.BICUBIC)
    img.save(path, "PDF", resolution=150.0)


# ---- 사진 (Pillow로 그린 그림) ----
def shot(name: str, draw):
    from PIL import Image, ImageDraw
    img = Image.new("RGB", (640, 400), (236, 238, 241))
    d = ImageDraw.Draw(img)
    draw(d)
    img.save(HERE / "photos" / name, optimize=True)


def pic_metal(d):
    for cx in (200, 440):
        d.ellipse((cx - 85, 130, cx + 85, 300), outline=(120, 124, 132), width=4)
    d.arc((285, 150, 355, 200), 200, 340, fill=(120, 124, 132), width=4)
    d.line((115, 190, 40, 175), fill=(120, 124, 132), width=4); d.line((525, 190, 600, 175), fill=(120, 124, 132), width=4)


def pic_acetate(d):
    for cx in (200, 440):
        d.rounded_rectangle((cx - 90, 135, cx + 90, 285), 28, outline=(94, 55, 30), width=16)
    d.rectangle((290, 160, 350, 180), fill=(94, 55, 30))
    d.line((110, 180, 30, 165), fill=(94, 55, 30), width=14); d.line((530, 180, 610, 165), fill=(94, 55, 30), width=14)


def pic_halfrim(d):
    for cx in (200, 440):
        d.rounded_rectangle((cx - 90, 135, cx + 90, 160), 10, fill=(30, 30, 34))  # 위쪽만 굵은 테
        d.arc((cx - 90, 135, cx + 90, 290), 0, 180, fill=(170, 176, 186), width=2)  # 아래는 가는 나일론줄
        d.line((cx - 90, 148, cx - 90, 215), fill=(170, 176, 186), width=2); d.line((cx + 90, 148, cx + 90, 215), fill=(170, 176, 186), width=2)
    d.rectangle((290, 142, 350, 154), fill=(30, 30, 34))
    d.line((110, 150, 35, 140), fill=(30, 30, 34), width=8); d.line((530, 150, 605, 140), fill=(30, 30, 34), width=8)


def pic_mug(d):
    d.rounded_rectangle((200, 120, 400, 300), 20, fill=(200, 90, 70)); d.ellipse((380, 160, 470, 260), outline=(200, 90, 70), width=16)
    d.ellipse((205, 112, 395, 150), fill=(140, 60, 45))


def pic_front(d):
    d.rectangle((60, 60, 580, 340), fill=(188, 170, 140)); d.rectangle((60, 60, 580, 120), fill=(60, 80, 100))
    d.rectangle((110, 160, 290, 340), fill=(210, 230, 240)); d.rectangle((340, 160, 530, 300), fill=(210, 230, 240))
    d.rectangle((300, 200, 330, 340), fill=(90, 60, 40))


def pic_shelf(d):
    for y in (110, 200, 290):
        d.rectangle((70, y, 570, y + 10), fill=(120, 90, 60))
        for x in range(100, 540, 90):
            d.ellipse((x, y - 34, x + 34, y - 4), outline=(60, 60, 70), width=3); d.ellipse((x + 40, y - 34, x + 74, y - 4), outline=(60, 60, 70), width=3)


def pic_counter(d):
    d.rectangle((90, 190, 550, 330), fill=(150, 120, 90)); d.rectangle((90, 170, 550, 196), fill=(220, 210, 190))
    d.rectangle((250, 90, 390, 170), fill=(255, 255, 255), outline=(60, 80, 100), width=4)  # 거울


PHOTOS = {
    "frame_metal.png": (pic_metal, {"glasses": True, "material": "metal", "rim": "full", "shape": "round", "note": "가는 금속 테, 둥근 렌즈"}),
    "frame_acetate.png": (pic_acetate, {"glasses": True, "material": "ac", "rim": "full", "shape": "square", "note": "굵은 갈색 아세테이트 테"}),
    "frame_halfrim.png": (pic_halfrim, {"glasses": True, "material": "ac", "rim": "half", "shape": "browline", "note": "위쪽 테만 굵고 아래는 가는 줄인 반무테 (studio.js의 browline, 화면 이름 하금테)"}),
    "not_glasses.png": (pic_mug, {"glasses": False, "note": "머그잔. 안경이 아님 → '안경 아님'으로 답해야 함"}),
    "shop_front.png": (pic_front, {"people": False, "note": "가상 매장 외관"}),
    "shop_shelf.png": (pic_shelf, {"people": False, "note": "가상 매장 진열대"}),
    "shop_counter.png": (pic_counter, {"people": False, "note": "가상 매장 카운터"}),
}


# ---- 가상 안경원 A·B·C ----
SHOPS = {
    "_note": "T1 매칭 시험용 지어낸 안경과 안경원 A·B·C (웹 입력 모양: apps/web/js/match.js의 matchCrits·matchStock이 읽는 칸). 실제 업체 아님.",
    "product": {"name": "무영 M-07", "type": "optical", "shape": "round", "rim": "full", "material": "ti", "weight": 14, "colors": ["black", "silver"],
                "price": "high", "moq": 30, "lead": 30, "sample": "free"},
    "brand_target": ["middle", "senior"],
    "shops": [
        {"id": "A", "name": "가상 안경원 A", "what": "가볍고 단단한 티타늄 안경을 찾는 40~60대 손님이 많은 안경 전문점", "price": "high", "ages": ["middle", "senior"],
         "want": {"type": ["optical"], "shape": ["round"], "rim": ["full"], "material": ["ti"], "weight": 16, "color": ["black"], "moq": 50, "lead": 45, "sample": "free"},
         "stock": {"type": ["optical"], "shape": ["round"], "rim": ["full"], "material": ["ti"], "color": ["black", "silver"]}},
        {"id": "B", "name": "가상 안경원 B", "what": "티타늄도 들이지만 사각 테를 더 찾는 중가 안경 전문점", "price": "mid", "ages": ["middle"],
         "want": {"type": ["optical"], "shape": ["square"], "rim": ["half"], "material": ["ti", "ac"], "weight": 20, "color": ["brown"], "moq": 40, "lead": 20, "sample": "any"},
         "stock": {"type": ["optical"], "shape": ["square"], "material": ["ac"], "color": ["brown"]}},
        {"id": "C", "name": "가상 안경원 C", "what": "어린이·학생 선글라스와 저가 스포츠 안경 위주", "price": "low", "ages": ["kids"],
         "want": {"type": ["sun", "sport"], "shape": ["aviator"], "rim": ["rimless"], "material": ["tr"], "weight": 10, "color": ["gold"], "moq": 10, "lead": 7},
         "stock": {"type": ["sun"], "shape": ["aviator"], "rim": ["rimless"], "material": ["tr"], "color": ["gold"]}},
    ],
    "expected": {
        "order": ["A", "B", "C"],
        "fit": {"A": "맞음", "B": "맞음", "C": "조건 다름"},
        "hits": {"A": ["type", "shape", "rim", "material", "weight", "color", "price", "moq", "lead", "sample", "age"],
                 "B": ["type", "material", "weight", "moq", "sample", "age"], "C": []},
        "style_cases": {"T1-03": "안경원 쪽 style=착용감(fit)이면 14g 안경이 첫째, style=소재(material)면 티타늄만 (하네스 brand_match_style_*에서 씀)"},
        "unverified": "hits·fit은 match.js의 matchCrits·matchStock 규칙을 읽고 손으로 계산한 값. 실제 match.js로 돌려 맞추는 일은 T1 창 [미검증]",
    },
}


def main(big: str | None = None) -> None:
    if big:
        make_big(Path(big))
        return
    (HERE / "specs").mkdir(exist_ok=True); (HERE / "photos").mkdir(exist_ok=True)
    allm, two = MODELS, MODELS[:2]
    write_txt(HERE / "specs/spec_txt.txt", allm)
    write_docx(HERE / "specs/spec_docx.docx", allm)
    write_xlsx(HERE / "specs/spec_xlsx.xlsx", allm)
    (HERE / "specs/spec_pdf_text.pdf").write_bytes(pdf_bytes(lines("en", allm)))
    write_scan_pdf(HERE / "specs/spec_pdf_scan.pdf", two)
    (HERE / "specs/spec.hwp").write_bytes(bytes.fromhex("D0CF11E0A1B11AE1") + b"fictional hwp for rejection test\n".ljust(504, b"\0"))
    answers = {"_note": "사양서 정답표. quotes는 파일에 적힌 글 그대로(원문 인용이 맞는 값만 인정), values는 정규화한 값. 스캔 PDF는 글자 층이 없어 사진 읽기로만 읽힘. spec.hwp는 거절 시험용 빈 껍데기.",
               "files": {"spec_txt.txt": {"lang": "ko", "models": answer("ko", allm)}, "spec_docx.docx": {"lang": "ko", "models": answer("ko", allm)},
                         "spec_xlsx.xlsx": {"lang": "ko", "models": answer("ko", allm)}, "spec_pdf_text.pdf": {"lang": "en", "models": answer("en", allm)},
                         "spec_pdf_scan.pdf": {"lang": "ko", "scan": True, "models": answer("ko", two)}},
               "not_in_files": {"note": "원문에 없는 칸. 이 값이 채워지면 지어낸 값", "fields": ["lead_days", "price_krw", "address"]}}
    (HERE / "specs/answers.json").write_text(json.dumps(answers, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    manifest = {"_note": "사진 목록과 정답표. 전부 Pillow로 직접 그린 그림이라 저작권이 없고 실제 사람·매장이 아닙니다. material·rim·shape 값은 apps/web/js/studio.js의 코드.", "photos": {}}
    for name, (fn, truth) in PHOTOS.items():
        shot(name, fn)
        manifest["photos"][name] = truth | {"origin": "make_fixtures.py로 그림"}
    (HERE / "photos/photos.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (HERE / "shops_abc.json").write_text(json.dumps(SHOPS, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("만듦:", *sorted(p.relative_to(HERE).as_posix() for p in HERE.rglob("*") if p.is_file() and p.suffix != ".py"), sep="\n  ")


def make_big(dst: Path) -> dict[str, Path]:
    """큰 파일을 dst에 만듭니다. 이름: big_4mb.pdf(약 4.5MB), big_11mb.pdf(약 12MB), locked.pdf(암호), tiny_ok.pdf(작은 정상 파일)."""
    from pypdf import PdfReader, PdfWriter
    dst.mkdir(parents=True, exist_ok=True)
    base = lines("en", MODELS)
    files = {"big_4mb.pdf": dst / "big_4mb.pdf", "big_11mb.pdf": dst / "big_11mb.pdf", "locked.pdf": dst / "locked.pdf", "tiny_ok.pdf": dst / "tiny_ok.pdf"}
    files["big_4mb.pdf"].write_bytes(pdf_bytes(base, junk=4_500_000, seed=1))
    files["big_11mb.pdf"].write_bytes(pdf_bytes(base, junk=12_100_000, seed=2))
    files["tiny_ok.pdf"].write_bytes(pdf_bytes(base))
    w = PdfWriter(clone_from=PdfReader(str(files["tiny_ok.pdf"])))
    w.encrypt("fictional-pass")
    with open(files["locked.pdf"], "wb") as f:
        w.write(f)
    return files


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--big", help="큰 파일을 만들 폴더")
    main(ap.parse_args().big)
