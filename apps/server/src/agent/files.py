"""대표님이 올린 파일을 글로 바꿉니다."""

import io
import re
import zipfile

from PIL import Image
from pypdf import PdfReader

from src.agent import files_3d

MAX_TEXT = 40_000
MAX_UNZIP = 10_000_000
# 압축 형식 문서에서 글이 들어 있는 곳
INSIDE = {
    "docx": r"word/document\.xml", "pptx": r"ppt/slides/slide\d+\.xml", "hwpx": r"Contents/section\d+\.xml",
    "xlsx": r"xl/(sharedStrings|worksheets/sheet\d+)\.xml",
    "odt": r"content\.xml", "ods": r"content\.xml", "odp": r"content\.xml",
}
TEXTY = ("txt", "md", "markdown", "csv", "tsv", "json", "xml", "yaml", "yml", "log", "html", "htm", "rtf")
PHOTOS = ("jpg", "jpeg", "png", "webp", "gif", "bmp", "tif", "tiff")


class FileError(Exception):
    pass


def _strip(xml: str) -> str:
    xml = re.sub(r"</(?:w:p|a:p|hp:p|w:tr|a:tr)>", "\n", xml)
    xml = re.sub(r"</(?:w:tc|a:tc|hp:tc)>", " | ", xml)
    text = re.sub(r"<[^<>]+>", "", xml)
    for a, b in (("&lt;", "<"), ("&gt;", ">"), ("&quot;", '"'), ("&apos;", "'"), ("&amp;", "&")):
        text = text.replace(a, b)
    return re.sub(r"\n\s*\n+", "\n", text).strip()


def _parts(xml: str, tag: str) -> list[str]:
    """<tag ...>...</tag>의 속성과 속. 닫는 짝이 없는 파일에도 느려지지 않게 정규식 대신 잘라서 찾습니다."""
    return [x.split(f"</{tag}>", 1)[0] for x in re.split(rf"<{tag}(?=[\s>])", xml)[1:]]


def _xlsx(pages: dict[str, str]) -> str:
    strings = [_strip("<si" + s) for s in _parts(pages.get("xl/sharedStrings.xml", ""), "si")]
    rows = []
    for name in sorted(n for n in pages if "worksheets" in n):
        for row in _parts(pages[name], "row"):
            cells = []
            for cell in _parts(row, "c"):
                attrs, _, body = cell.partition(">")
                if attrs.endswith("/"):
                    body = ""  # 빈 칸
                value = (_parts(body, "v") or [""])[0].partition(">")[2]
                shared = 't="s"' in attrs and value.isdigit() and int(value) < len(strings)
                cells.append(strings[int(value)] if shared else _strip(value or body))
            rows.append(" | ".join(cells))
    return "\n".join(rows)


def _unzip(ext: str, data: bytes) -> str:
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        wanted = [i for i in z.infolist() if re.fullmatch(INSIDE[ext], i.filename)]
        if sum(i.file_size for i in wanted) > MAX_UNZIP:
            raise FileError("파일 안의 글이 너무 많습니다.")
        wanted.sort(key=lambda i: (len(i.filename), i.filename))
        pages = {i.filename: z.read(i).decode("utf-8", "replace") for i in wanted}
    return _xlsx(pages) if ext == "xlsx" else "\n".join(map(_strip, pages.values()))


MAX_PIXELS = 25_000_000  # 압축을 푼 사진 크기


def small_jpeg(data: bytes, side: int) -> bytes:
    """크기를 줄이고 위치 정보(EXIF)를 뺍니다."""
    try:
        im = Image.open(io.BytesIO(data))
        im.draft(None, (side, side))  # JPEG는 작게 풀어 메모리를 아낌 (휴대폰 큰 사진도 통과)
        if im.width * im.height > MAX_PIXELS:
            raise FileError("사진이 너무 큽니다.")
        im = im.convert("RGBA")
        im.thumbnail((side, side))
    except FileError:
        raise
    except Exception:
        raise FileError("사진을 열지 못했습니다. JPG나 PNG를 올려 주세요.") from None
    flat = Image.new("RGB", im.size, "white")
    flat.paste(im, mask=im.getchannel("A"))
    out = io.BytesIO()
    flat.save(out, "JPEG", quality=92)
    return out.getvalue()


# AI가 파일 그대로 읽게 보내는 형식 (v2: 코드가 글로 바꾸지 않고 AI가 직접 읽음). 표·배치·사진 속 글자까지 보게 하려는 것.
# [확인 필요] Gemini가 이 형식을 직접 받는지는 공식 문서로 확인하지 못했습니다. 받지 못하면 read_files가 글 변환본으로 다시 읽습니다 (tasks._read_one).
NATIVE_MIME = {
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}


def native(name: str, data: bytes) -> tuple[str, bytes] | None:
    """AI에게 그대로 보여 줄 파일 (mime, 원본). 해당 없으면 None."""
    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
    return (NATIVE_MIME[ext], data) if ext in NATIVE_MIME else None


def read(name: str, data: bytes) -> tuple[str, str, bytes | None]:
    """(종류, 글, AI에 그림으로 보여 줄 원본). 종류는 photo, scan, doc."""
    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
    if ext in PHOTOS:
        return "photo", "", small_jpeg(data, 1400)
    try:
        if ext == "pdf":
            reader = PdfReader(io.BytesIO(data))
            text = "\n".join((p.extract_text() or "") for p in reader.pages[:40])
            if len(text.strip()) >= 40:
                return "doc", text[:MAX_TEXT], None
            if len(reader.pages) > 20:
                raise FileError("스캔한 PDF는 20쪽까지 읽을 수 있습니다.")
            return "scan", "", data
        if ext in INSIDE:
            return "doc", _unzip(ext, data)[:MAX_TEXT], None
        if ext in TEXTY:
            try:
                text = data.decode("utf-8-sig")
            except UnicodeDecodeError:
                text = data.decode("cp949", "replace")
            if ext in ("html", "htm"):
                text = _strip(re.sub(r"(?is)<(script|style).*?</\1>", "", text).replace("<br>", "\n"))
            elif ext == "rtf":
                text = re.sub(r"\\[a-z]+-?\d* ?|[{}]", "", text)
            return "doc", text[:MAX_TEXT], None
        if ext in files_3d.EXT:
            return "doc", files_3d.EXT[ext](data)[:MAX_TEXT], None
    except FileError:
        raise
    except Exception:
        raise FileError("파일을 열지 못했습니다. 암호가 걸렸거나 깨진 파일일 수 있습니다.") from None
    if ext == "hwp":
        raise FileError("HWP는 아직 읽지 못합니다. 한글에서 PDF나 HWPX로 저장해 올려 주세요.")
    if ext in ("dwg", "skp", "3dm", "fbx", "blend", "ai", "psd"):
        raise FileError(f"{ext.upper()}는 아직 읽지 못합니다. PDF나 DXF(도면), STL·OBJ(3D)로 내보내 올려 주세요.")
    raise FileError("읽을 수 없는 종류입니다. PDF, 워드, 엑셀, PPT, HWPX, 한글 대체 형식, 마크다운·텍스트, 웹 문서, 사진, 도면(DXF·SVG), 3D(STL·OBJ·STEP)를 올려 주세요.")
