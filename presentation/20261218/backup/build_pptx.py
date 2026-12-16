"""EYEON 발표 PPTX 생성기 (편집 가능한 도형·차트로 구성).

- 템플릿: 20261216_planning_hypothesis_story_v5.html 의 색·구조(번호 칩 + 제목, 카드, 하단선)를 따름.
- 모든 요소는 PowerPoint/Google 슬라이드에서 바로 수정되는 도형·텍스트·차트임 (이미지 아님).
- 사용: python build_pptx.py  → 20261216_ppt_pilot_v1.pptx
"""
import sys
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION
from pptx.oxml.ns import qn
from lxml import etree

FONT = "맑은 고딕"
PX = 9525
C = dict(paper="FFFFFF", mist="F3F6FB", line="D9DEE6", steel="4F5D75", ink="111111",
         accent="4F5D75", tint="E6EEFC", gray="EEF1F5", red="B3412B", redt="F6E0DA",
         green="2F7D4F", greent="D7EFDF", blue="3B6FD4", bluet="DBE8FF", dark="14161C", white="FFFFFF")


def rgb(h):
    return RGBColor.from_string(h)


def px(v):
    return Emu(int(v * PX))


class Deck:
    def __init__(self):
        self.prs = Presentation()
        self.prs.slide_width = px(1280)
        self.prs.slide_height = px(720)
        self.n = 0

    def slide(self, dark=False):
        s = self.prs.slides.add_slide(self.prs.slide_layouts[6])
        self.n += 1
        bg = s.background.fill
        bg.solid()
        bg.fore_color.rgb = rgb(C["dark"] if dark else C["paper"])
        return s

    def save(self, path):
        self.prs.save(path)


def box(s, x, y, w, h, fill=None, line=None, lw=1.5, radius=None, shape=None, dash=False, name=None):
    kind = shape or (MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE)
    sh = s.shapes.add_shape(kind, px(x), px(y), px(w), px(h))
    if radius and kind == MSO_SHAPE.ROUNDED_RECTANGLE:
        sh.adjustments[0] = min(0.5, radius / min(w, h))
    if fill:
        sh.fill.solid()
        sh.fill.fore_color.rgb = rgb(fill)
    else:
        sh.fill.background()
    if line:
        sh.line.color.rgb = rgb(line)
        sh.line.width = Pt(lw)
        if dash:
            ln = sh.line._get_or_add_ln()
            pd = etree.SubElement(ln, qn("a:prstDash"))
            pd.set("val", "dash")
    else:
        sh.line.fill.background()
    sh.shadow.inherit = False
    if name:
        sh.name = name
    return sh


def fs(sz):
    """발표 화면용 글자 크기: 주석(13 이하)은 조금, 본문은 크게."""
    if sz <= 13:
        return sz + 2
    if sz <= 22:
        return sz + 4
    if sz <= 30:
        return sz + 4
    if sz <= 40:
        return sz + 2
    return sz


def write(sh, lines, size=20, color="111111", bold=False, align="l", anchor="m", pad=(12, 8), spacing=1.15):
    """lines: str | list of (text, {size,color,bold}) 또는 str. 줄바꿈은 리스트 항목으로."""
    tf = sh.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = px(pad[0])
    tf.margin_top = tf.margin_bottom = px(pad[1])
    tf.vertical_anchor = dict(t=MSO_ANCHOR.TOP, m=MSO_ANCHOR.MIDDLE, b=MSO_ANCHOR.BOTTOM)[anchor]
    if isinstance(lines, str):
        lines = [lines]
    first = True
    for ln in lines:
        p = tf.paragraphs[0] if first else tf.add_paragraph()
        first = False
        p.alignment = dict(l=PP_ALIGN.LEFT, c=PP_ALIGN.CENTER, r=PP_ALIGN.RIGHT)[align]
        p.line_spacing = spacing
        runs = ln if isinstance(ln, list) else [ln]
        for r in runs:
            txt, opt = (r, {}) if isinstance(r, str) else r
            run = p.add_run()
            run.text = txt
            f = run.font
            f.name = FONT
            f.size = Pt(fs(opt.get("size", size)) * 0.75)
            f.bold = opt.get("bold", bold)
            f.color.rgb = rgb(opt.get("color", color))
            rPr = run._r.get_or_add_rPr()
            for tag in ("a:ea", "a:cs"):
                e = etree.SubElement(rPr, qn(tag))
                e.set("typeface", FONT)
    return sh


def label(s, x, y, w, h, lines, **kw):
    """배경 없는 글상자."""
    t = s.shapes.add_textbox(px(x), px(y), px(w), px(h))
    return write(t, lines, **kw)


def card(s, x, y, w, h, lines, fill="mist", line=None, color="111111", radius=18, **kw):
    sh = box(s, x, y, w, h, fill=C[fill] if fill in C else fill, line=line, radius=radius)
    write(sh, lines, color=color, **kw)
    return sh


def arrow(s, x1, y1, x2, y2, color="4F5D75", w=2.5, dash=False):
    cn = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, px(x1), px(y1), px(x2), px(y2))
    cn.line.color.rgb = rgb(color)
    cn.line.width = Pt(w)
    ln = cn.line._get_or_add_ln()
    if dash:
        pd = etree.SubElement(ln, qn("a:prstDash"))
        pd.set("val", "dash")
    te = etree.SubElement(ln, qn("a:tailEnd"))
    te.set("type", "triangle")
    te.set("w", "med")
    te.set("len", "med")
    return cn


TOTAL = 0
SECTIONS = ["산업·사업 구조", "대구 현황", "문제 상황", "가설", "서비스 구조", "핵심 기능", "구현·시연", "검증·기대효과"]


def progress(s, num, dark=False):
    """하단 진행 표시: 8단계 막대 (글자 없음), 지금 단계는 빨강."""
    gap = 8
    w = (1136 - gap * 7) / 8
    for i in range(1, 9):
        x = 72 + (i - 1) * (w + gap)
        if i == num:
            col = C["red"] if not dark else "FFFFFF"
        elif i < num:
            col = C["accent"] if not dark else "8A94A6"
        else:
            col = C["line"] if not dark else "3A3F4B"
        box(s, x, 690, w, 8, fill=col, name="진행%d" % i)


def frame(d, s, num, section, title, page, dark=False):
    """번호 칩 + 섹션명, 제목, 쪽번호(상단 오른쪽), 하단 진행 표시."""
    col = "FFFFFF" if dark else C["accent"]
    chip = box(s, 72, 50, 38, 38, fill=C["accent"] if not dark else "FFFFFF", shape=MSO_SHAPE.OVAL, name="번호칩")
    write(chip, str(num), size=17, color="FFFFFF" if not dark else C["dark"], bold=True, align="c", pad=(0, 0))
    label(s, 118, 50, 600, 38, section, size=18, color=col, bold=True, pad=(0, 0))
    label(s, 1008, 50, 200, 38, [[(str(page), dict(size=20, bold=True)), (" / %d" % TOTAL, dict(size=15, color="9AA3B2"))]], color=col, align="r", pad=(0, 0))
    label(s, 72, 94, 1136, 60, title, size=36, color="FFFFFF" if dark else C["ink"], bold=True, anchor="t", pad=(0, 0))
    progress(s, num, dark)


# ---------------- 차트 ----------------
def style_chart(ch, size=14):
    ch.font.name = FONT
    ch.font.size = Pt(size * 0.75)
    ch.has_legend = False
    ch.has_title = False


def bar_chart(s, x, y, w, h, cats, vals, colors, horizontal=False, fmt='General', label_size=20, gap=60, vmin=None, vmax=None):
    cd = CategoryChartData()
    cd.categories = cats
    cd.add_series("값", vals)
    kind = XL_CHART_TYPE.BAR_CLUSTERED if horizontal else XL_CHART_TYPE.COLUMN_CLUSTERED
    gf = s.shapes.add_chart(kind, px(x), px(y), px(w), px(h), cd)
    ch = gf.chart
    style_chart(ch, 16)
    plot = ch.plots[0]
    plot.gap_width = gap
    plot.vary_by_categories = False
    ser = plot.series[0]
    ser.invert_if_negative = False
    for i, c in enumerate(colors):
        pt = ser.points[i]
        pt.format.fill.solid()
        pt.format.fill.fore_color.rgb = rgb(c)
    plot.has_data_labels = True
    dl = plot.data_labels
    dl.number_format = fmt
    dl.number_format_is_linked = False
    dl.position = XL_LABEL_POSITION.OUTSIDE_END
    dl.font.size = Pt((label_size + 1) * 0.75)
    dl.font.bold = True
    dl.font.name = FONT
    va = ch.value_axis
    va.visible = False
    va.has_major_gridlines = False
    if vmin is not None:
        va.minimum_scale = vmin
    if vmax is not None:
        va.maximum_scale = vmax
    from pptx.enum.chart import XL_TICK_LABEL_POSITION
    for pt_el in ser._element.findall(qn("c:dPt")):
        inv = pt_el.find(qn("c:invertIfNegative"))
        if inv is None:
            inv = etree.Element(qn("c:invertIfNegative"))
            pt_el.insert(1, inv)
        inv.set("val", "0")
    ca = ch.category_axis
    ca.tick_label_position = XL_TICK_LABEL_POSITION.LOW
    ca.format.line.color.rgb = rgb(C["line"])
    ca.tick_labels.font.size = Pt(21 * 0.75)
    ca.tick_labels.font.name = FONT
    ca.has_major_gridlines = False
    return ch


# ---------------- 추가 도구 ----------------
def tag(s, x, y, w, text, fill="4F5D75", color="FFFFFF", size=15, h=30):
    t = box(s, x, y, w, h, fill=fill, radius=h / 2)
    write(t, text, size=size, bold=True, color=color, align="c", pad=(6, 0))
    return t


def table(s, x, y, colw, rowh, data, hdr_fill="4F5D75", hdr_color="FFFFFF", size=16, fills=None, colors=None,
          bolds=None, aligns=None, hdr_fills=None):
    rows, cols = len(data), len(colw)
    gf = s.shapes.add_table(rows, cols, px(x), px(y), px(sum(colw)), px(sum(rowh)))
    tbl = gf.table
    tblPr = gf._element.graphic.graphicData.tbl.tblPr
    tblPr.set("firstRow", "0")
    tblPr.set("bandRow", "0")
    for i, wv in enumerate(colw):
        tbl.columns[i].width = px(wv)
    for i, hv in enumerate(rowh):
        tbl.rows[i].height = px(hv)
    fills, colors, bolds = fills or {}, colors or {}, bolds or {}
    for r in range(rows):
        for c in range(cols):
            cell = tbl.cell(r, c)
            cell.margin_left = cell.margin_right = px(14)
            cell.margin_top = cell.margin_bottom = px(8)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.fill.solid()
            if r == 0:
                cell.fill.fore_color.rgb = rgb((hdr_fills or {}).get(c, hdr_fill))
            else:
                cell.fill.fore_color.rgb = rgb(fills.get((r, c), "F3F6FB" if r % 2 else "FFFFFF"))
            tf = cell.text_frame
            tf.word_wrap = True
            p = tf.paragraphs[0]
            p.alignment = {"l": PP_ALIGN.LEFT, "c": PP_ALIGN.CENTER}[(aligns or {}).get(c, "l")]
            run = p.add_run()
            run.text = data[r][c]
            f = run.font
            f.name = FONT
            f.size = Pt(size * 0.75)
            f.bold = (r == 0) or bolds.get((r, c), False)
            f.color.rgb = rgb(hdr_color if r == 0 else colors.get((r, c), "111111"))
    return tbl


def gbar(s, x, y, w, h, cats, series, horizontal=False, fmt='0.0', label_size=16, gap=70, overlap=-10, vmin=None, vmax=None, legend=True):
    """series: [(이름, [값...], 색)]"""
    cd = CategoryChartData()
    cd.categories = cats
    for nm, vals, _ in series:
        cd.add_series(nm, vals)
    kind = XL_CHART_TYPE.BAR_CLUSTERED if horizontal else XL_CHART_TYPE.COLUMN_CLUSTERED
    ch = s.shapes.add_chart(kind, px(x), px(y), px(w), px(h), cd).chart
    style_chart(ch, 15)
    plot = ch.plots[0]
    plot.gap_width = gap
    plot.overlap = overlap
    for i, (_, _, col) in enumerate(series):
        ser = plot.series[i]
        ser.format.fill.solid()
        ser.format.fill.fore_color.rgb = rgb(col)
    plot.has_data_labels = True
    dl = plot.data_labels
    dl.number_format = fmt
    dl.number_format_is_linked = False
    dl.position = XL_LABEL_POSITION.OUTSIDE_END
    dl.font.size = Pt((label_size + 1) * 0.75)
    dl.font.bold = True
    dl.font.name = FONT
    va = ch.value_axis
    va.visible = False
    va.has_major_gridlines = False
    if vmin is not None:
        va.minimum_scale = vmin
    if vmax is not None:
        va.maximum_scale = vmax
    ca = ch.category_axis
    ca.format.line.color.rgb = rgb(C["line"])
    ca.tick_labels.font.size = Pt(20 * 0.75)
    ca.tick_labels.font.name = FONT
    if horizontal:
        ca.reverse_order = True
    if legend and len(series) > 1:
        from pptx.enum.chart import XL_LEGEND_POSITION
        ch.has_legend = True
        ch.legend.position = XL_LEGEND_POSITION.BOTTOM
        ch.legend.include_in_layout = False
        ch.legend.font.size = Pt(17 * 0.75)
        ch.legend.font.name = FONT
    return ch


def donut(s, x, y, w, h, cats, vals, colors, hole=62):
    cd = CategoryChartData()
    cd.categories = cats
    cd.add_series("값", vals)
    ch = s.shapes.add_chart(XL_CHART_TYPE.DOUGHNUT, px(x), px(y), px(w), px(h), cd).chart
    style_chart(ch, 14)
    ser = ch.plots[0].series[0]
    for i, c in enumerate(colors):
        pt = ser.points[i]
        pt.format.fill.solid()
        pt.format.fill.fore_color.rgb = rgb(c)
        pt.format.line.color.rgb = rgb("FFFFFF")
    dn = ch.plots[0]._element
    hs = dn.find(qn("c:holeSize"))
    if hs is None:
        hs = etree.SubElement(dn, qn("c:holeSize"))
    hs.set("val", str(hole))
    return ch


def stacked_bar(s, x, y, w, h, cat, series, fmt='0', label_size=18):
    cd = CategoryChartData()
    cd.categories = [cat]
    for nm, v, _ in series:
        cd.add_series(nm, [v])
    ch = s.shapes.add_chart(XL_CHART_TYPE.BAR_STACKED, px(x), px(y), px(w), px(h), cd).chart
    style_chart(ch, 15)
    plot = ch.plots[0]
    plot.gap_width = 30
    plot.overlap = 100
    for i, (_, _, col) in enumerate(series):
        ser = plot.series[i]
        ser.format.fill.solid()
        ser.format.fill.fore_color.rgb = rgb(col)
        ser.data_labels.show_value = True
        ser.data_labels.number_format = fmt
        ser.data_labels.number_format_is_linked = False
        ser.data_labels.font.size = Pt((label_size + 2) * 0.75)
        ser.data_labels.font.bold = True
        ser.data_labels.font.color.rgb = rgb("FFFFFF")
        ser.data_labels.font.name = FONT
    ch.value_axis.visible = False
    ch.value_axis.has_major_gridlines = False
    ch.value_axis.minimum_scale = 0
    ch.value_axis.maximum_scale = sum(v for _, v, _ in series)
    ch.category_axis.visible = False
    ch.has_legend = True
    from pptx.enum.chart import XL_LEGEND_POSITION
    ch.legend.position = XL_LEGEND_POSITION.BOTTOM
    ch.legend.include_in_layout = False
    ch.legend.font.size = Pt(17 * 0.75)
    ch.legend.font.name = FONT
    return ch


def darrow(s, x, y, w, h, fill="4F5D75"):
    a = box(s, x, y, w, h, fill=fill, shape=MSO_SHAPE.DOWN_ARROW)
    return a


def flow(s, x, y, w, h, steps, gap=34, size=17):
    """steps: [(제목, 부제, 색키)] 가로 흐름 + 화살표. 색키: gray/blue/green/red/steel"""
    n = len(steps)
    bw = (w - gap * (n - 1)) / n
    fill = dict(gray="gray", blue="bluet", green="greent", red="redt", steel="tint")
    tc = dict(gray=C["steel"], blue=C["blue"], green=C["green"], red=C["red"], steel=C["accent"])
    for i, (t, sub, k) in enumerate(steps):
        xx = x + i * (bw + gap)
        b = box(s, xx, y, bw, h, fill=C[fill[k]], radius=14)
        lines = [[(t, dict(size=size, bold=True, color=tc[k]))]]
        if sub:
            for ln in sub.split("\n"):
                lines.append([(ln, dict(size=size - 3))])
        write(b, lines, align="c", pad=(8, 6), spacing=1.15)
        if i < n - 1:
            arrow(s, xx + bw + 4, y + h / 2, xx + bw + gap - 4, y + h / 2)
