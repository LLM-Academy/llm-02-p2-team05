"""3D 모델·도면 파일에서 AI가 읽을 글을 뽑습니다 (STL, OBJ, DXF, STEP, SVG).
치수는 파일 안의 숫자 그대로입니다. 단위가 파일에 없으면 "mm로 보이는 값"이라고 적고 확인을 요청합니다."""

import re
import struct

MAX_LINES = 3_000_000
UNIT_NOTE = "단위는 파일에 적혀 있지 않아 mm로 보이는 값입니다 [확인 필요]"


def _box(points) -> str:
    lo, hi, n = [1e30] * 3, [-1e30] * 3, 0
    for p in points:
        n += 1
        for i in range(3):
            lo[i], hi[i] = min(lo[i], p[i]), max(hi[i], p[i])
    if not n:
        return ""
    w, h, d = (round(hi[i] - lo[i], 2) for i in range(3))
    return f"바깥 크기(가로 X {w} x 세로 Y {h} x 깊이 Z {d}). {UNIT_NOTE}. 점 {n}개."


def stl(data: bytes) -> str:
    if len(data) >= 84 and len(data) == 84 + 50 * struct.unpack_from("<I", data, 80)[0]:
        n = struct.unpack_from("<I", data, 80)[0]
        pts = (struct.unpack_from("<3f", data, 84 + 50 * i + 12 + 12 * k) for i in range(n) for k in range(3))
        return "3D 모델(STL, 이진). " + _box(pts)
    nums = re.findall(rb"vertex\s+(\S+)\s+(\S+)\s+(\S+)", data[: MAX_LINES * 40])
    return "3D 모델(STL, 글). " + _box((float(a), float(b), float(c)) for a, b, c in nums)


def obj(data: bytes) -> str:
    pts, names = [], []
    for line in data.decode("utf-8", "replace").splitlines()[:MAX_LINES]:
        if line.startswith("v "):
            try:
                x, y, z = line.split()[1:4]
                pts.append((float(x), float(y), float(z)))
            except ValueError:
                continue
        elif line[:2] in ("o ", "g "):
            names.append(line[2:].strip())
    return f"3D 모델(OBJ). 부품 이름: {', '.join(dict.fromkeys(names))[:300] or '없음'}. " + _box(pts)


def dxf(data: bytes) -> str:
    """도면의 글자(TEXT/MTEXT)와 치수 값(DIMENSION)을 뽑습니다. 이진 DXF는 지원하지 않습니다."""
    lines = data.decode("utf-8", "replace").splitlines()
    if lines and lines[0].startswith("AutoCAD Binary DXF"):
        raise ValueError("이진 DXF")
    pairs = [(lines[i].strip(), lines[i + 1].strip()) for i in range(0, len(lines) - 1, 2)]
    out, kind, units = [], "", {1: "인치", 2: "피트", 4: "mm", 5: "cm", 6: "m"}
    for i, (c, v) in enumerate(pairs):
        if c == "0":
            kind = v
        elif c == "$INSUNITS" or (c == "9" and v == "$INSUNITS"):
            try:
                out.append(f"도면 단위: {units.get(int(pairs[i + 1][1]), '정해지지 않음')}")
            except (ValueError, IndexError):
                pass
        elif kind in ("TEXT", "MTEXT", "ATTRIB") and c in ("1", "3") and v:
            out.append(re.sub(r"\\[A-Za-z][^;]*;|[{}]", "", v).replace("\\P", " "))
        elif kind == "DIMENSION" and c == "42":
            out.append(f"치수 {round(float(v), 2)}")
    return "도면(DXF).\n" + "\n".join(dict.fromkeys(out))


def step(data: bytes) -> str:
    """STEP은 모양을 계산하지 않고 머리말(이름·설명·프로그램)과 부품 이름만 읽습니다."""
    t = data.decode("utf-8", "replace")
    head = re.search(r"FILE_NAME\s*\((.*?)\);", t, re.S)
    prods = re.findall(r"PRODUCT\s*\(\s*'([^']*)'\s*,\s*'([^']*)'", t)
    names = ", ".join(dict.fromkeys(f"{a} {b}".strip() for a, b in prods))[:400]
    title = re.sub(r"\s+", " ", head.group(1))[:300] if head else "없음"
    return f"3D 모델(STEP). 머리말: {title}. 부품: {names or '없음'}. 모양과 치수는 계산하지 않았습니다. STL이나 도면(DXF, PDF)도 함께 올려 주세요."


def svg(data: bytes) -> str:
    t = data.decode("utf-8", "replace")
    size = re.search(r'viewBox="([^"]+)"', t)
    texts = re.findall(r"<(?:text|title|desc|tspan)[^>]*>([^<]+)<", t)
    return f"그림(SVG). 화면 영역 {size.group(1) if size else '없음'}.\n" + "\n".join(dict.fromkeys(x.strip() for x in texts if x.strip()))

EXT = {"stl": stl, "obj": obj, "dxf": dxf, "step": step, "stp": step, "svg": svg}
