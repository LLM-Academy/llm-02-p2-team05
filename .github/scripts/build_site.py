#!/usr/bin/env python3
"""저장소의 HTML을 GitHub Pages용 폴더(_site)로 모읍니다.

TREAGENT(k-1026/TREAGENT)의 .github/scripts/build_site.py를 이 저장소에 맞게 고친 것입니다.

- 저장소의 모든 .html을 같은 경로로 복사합니다.
- 항상 빼는 폴더: backup/(어느 위치든, 만드는 과정), apps/(웹앱 코드), .git, node_modules, _site.
  .github/site/exclude.txt에 적은 경로도 뺍니다.
- docs/ 아래 .md는 같은 경로의 .html로 바꿔 올립니다 (markdown 패키지 필요: pip install markdown).
  같은 이름의 .html이 이미 있으면 html을 씁니다. md끼리 링크한 곳은 .html로 고쳐 연결합니다.
- html이 상대경로로 참조하는 파일(이미지, 다른 문서 등)도 같은 경로로 함께 복사합니다.
  단, 빼는 폴더 안의 파일은 참조해도 복사하지 않습니다 (backup이 새지 않게).
- 모든 html의 <title>을 읽어 목차(index.html)를 만듭니다.
  .github/site/results.txt에 적은 html은 첫 화면 "결과물"에 적은 순서대로 보이고, 첫 줄이 "여기서 시작" 카드가 됩니다.
  presentation/ 아래 html은 "발표 자료" 탭에 따로 모입니다 (발표 자료는 presentation 브랜치에서 가져옴, deploy-pages.yml).
  나머지 html은 토글의 "작업 과정·근거 자료" 쪽에 폴더별로 들어갑니다 (배포는 되므로 결과물 속 링크가 깨지지 않음).
- 사용: python3 .github/scripts/build_site.py [--out _site]
"""
import argparse
import fnmatch
import html
import os
import posixpath
import re
import shutil
from urllib.parse import quote, unquote, urlsplit

try:
    import markdown
except ImportError:  # main()에서 md가 있을 때만 막습니다.
    markdown = None

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SKIP_DIRS = {".git", "node_modules", "_site", "apps", "backup"}
EXCLUDE_FILE = os.path.join(ROOT, ".github", "site", "exclude.txt")
RESULTS_FILE = os.path.join(ROOT, ".github", "site", "results.txt")
REF_RE = re.compile(r"""(?:src|href|poster|data-src)\s*=\s*["']([^"']+)["']""", re.I)
TITLE_RE = re.compile(r"<title[^>]*>(.*?)</title>", re.I | re.S)
DESC_RE = re.compile(r"""<meta\s+name=["']description["']\s+content=["']([^"']*)["']""", re.I)

# 목차에서 보여 줄 분류 (경로 앞부분, 이름). 위에서부터 먼저 맞는 것을 씁니다. CLAUDE.md 폴더 구조 기준과 맞춥니다.
GROUPS = [
    ("presentation/", "발표"),
    ("docs/plan/", "기획"),
    ("docs/research/", "리서치"),
    ("docs/agent/", "에이전트 설계"),
    ("docs/daily/", "데일리"),
    ("docs/", "문서"),
    ("archive/", "보관"),
]


def read_list(path):
    items = []
    if os.path.exists(path):
        for line in open(path, encoding="utf-8"):
            line = line.strip()
            if line and not line.startswith("#"):
                items.append(line)
    return items


def load_excludes():
    return read_list(EXCLUDE_FILE)


def is_excluded(rel, pats):
    if any(part in SKIP_DIRS for part in rel.split("/")[:-1]):
        return True
    return any(fnmatch.fnmatch(rel, p) or rel.startswith(p.rstrip("/") + "/") for p in pats)


PRESENTATION_FILE_EXT = (".pptx", ".pdf")


def find_presentation_files(pats):
    """presentation/ 아래의 내보낸 PPT·PDF를 찾습니다 (backup/은 SKIP_DIRS로 뺌). 발표 자료 탭에 다운로드 링크로 올립니다."""
    found = []
    base = os.path.join(ROOT, "presentation")
    if not os.path.isdir(base):
        return found
    for b, dirs, files in os.walk(base):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
        for f in sorted(files):
            if f.lower().endswith(PRESENTATION_FILE_EXT):
                rel = os.path.relpath(os.path.join(b, f), ROOT).replace(os.sep, "/")
                if not is_excluded(rel, pats):
                    found.append(rel)
    return found


def find_html(pats):
    found = []
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
        for f in sorted(files):
            if f.lower().endswith(".html"):
                rel = os.path.relpath(os.path.join(base, f), ROOT).replace(os.sep, "/")
                if not is_excluded(rel, pats):
                    found.append(rel)
    return found


def find_md(pats):
    """docs/ 아래 md를 찾습니다. 같은 이름의 html이 있으면 html이 원본이므로 뺍니다 (CLAUDE.md: 같은 내용은 같은 폴더)."""
    found = []
    base = os.path.join(ROOT, "docs")
    for b, dirs, files in os.walk(base):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
        for f in sorted(files):
            if not f.lower().endswith(".md"):
                continue
            full = os.path.join(b, f)
            rel = os.path.relpath(full, ROOT).replace(os.sep, "/")
            if is_excluded(rel, pats) or os.path.exists(os.path.splitext(full)[0] + ".html"):
                continue
            found.append(rel)
    return found


def md_title(text, rel):
    m = re.search(r"^#[ \t]+(.+?)[ \t]*$", text, re.M)
    return m.group(1).strip() if m else os.path.splitext(os.path.basename(rel))[0]


MD_LINK_RE = re.compile(r'href="([^"]+?)\.md(#[^"]*)?"', re.I)
MERMAID_RE = re.compile(r'<pre><code class="language-mermaid">(.*?)</code></pre>', re.S)
MERMAID_SCRIPT = (
    '<script type="module">\n'
    '  import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";\n'
    '  mermaid.initialize({ startOnLoad: true, theme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "default" });\n'
    '</script>'
)
HREF_ANY_RE = re.compile(r'href="([^"]+)"')
REPO_BLOB = (
    os.environ.get("GITHUB_SERVER_URL", "https://github.com") + "/"
    + os.environ.get("GITHUB_REPOSITORY", "LLM-Academy/llm-02-p2-team05") + "/blob/main/"
)
MD_PAGE = """<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>__TITLE__</title>
<style>
  :root { --bg:#f7f7f5; --card:#ffffff; --text:#1f2328; --muted:#6b7077; --line:#e2e2de; --accent:#1f6feb; }
  @media (prefers-color-scheme: dark) {
    :root { --bg:#16181b; --card:#1f2226; --text:#e8eaed; --muted:#9aa0a6; --line:#33373c; --accent:#6ea8fe; }
  }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--bg); color:var(--text);
         font:16px/1.8 -apple-system,BlinkMacSystemFont,"Noto Sans KR","Apple SD Gothic Neo",sans-serif;
         -webkit-font-smoothing:antialiased; }
  a { color:var(--accent); text-underline-offset:3px; }
  .bar { position:sticky; top:0; z-index:5; background:color-mix(in srgb, var(--bg) 88%, transparent);
         backdrop-filter:blur(8px); border-bottom:1px solid var(--line); }
  .bar-in { max-width:820px; margin:0 auto; padding:10px 20px; display:flex; gap:12px; align-items:center;
            font-size:.88rem; color:var(--muted); overflow:hidden; }
  .bar-in a.pill { text-decoration:none; background:var(--card); border:1px solid var(--line);
                   padding:4px 12px; border-radius:999px; color:var(--text); font-weight:600; white-space:nowrap; }
  .bar-in a.pill:hover { border-color:var(--accent); color:var(--accent); }
  .bar-in code { background:none; padding:0; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  main { max-width:820px; margin:0 auto; padding:36px 20px 96px; overflow-wrap:anywhere; }
  article > h1:first-child { font-size:2rem; line-height:1.3; margin:0 0 .4em; padding-bottom:.35em;
                             border-bottom:2px solid var(--accent); }
  h1, h2, h3, h4 { line-height:1.35; font-weight:700; scroll-margin-top:72px; }
  h2 { font-size:1.4rem; margin:2.2em 0 .6em; padding-left:12px; border-left:4px solid var(--accent); }
  h3 { font-size:1.12rem; margin:1.8em 0 .4em; }
  h4 { font-size:1rem; margin:1.4em 0 .3em; color:var(--muted); }
  p, li { margin:.6em 0; }
  ul, ol { padding-left:1.4em; }
  li { margin:.3em 0; }
  hr { border:0; height:1px; background:var(--line); margin:2.4em 0; }
  table { border-collapse:separate; border-spacing:0; width:100%; margin:18px 0; display:block; overflow-x:auto;
          font-size:.92rem; border:1px solid var(--line); border-radius:10px; }
  th, td { padding:8px 12px; vertical-align:top; text-align:left; border-bottom:1px solid var(--line); }
  th { background:var(--card); font-weight:700; white-space:nowrap; }
  tr:last-child td { border-bottom:0; }
  tbody tr:nth-child(even) td { background:color-mix(in srgb, var(--card) 60%, transparent); }
  code { background:var(--card); border:1px solid var(--line); padding:1px 6px; border-radius:6px;
         font:.88em ui-monospace,SFMono-Regular,Consolas,"Noto Sans Mono CJK KR",monospace; }
  pre { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:14px 16px; overflow-x:auto;
        line-height:1.55; font-size:.88rem; }
  pre code { padding:0; border:0; background:none; font-size:inherit; }
  blockquote { margin:16px 0; padding:10px 16px; border-left:4px solid var(--accent);
               background:color-mix(in srgb, var(--accent) 8%, transparent); border-radius:0 8px 8px 0;
               color:var(--text); }
  blockquote p { margin:.3em 0; }
  img { max-width:100%; height:auto; border-radius:8px; border:1px solid var(--line); }
  pre.mermaid { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:18px; text-align:center; overflow-x:auto; }
  pre.mermaid svg { max-width:100%; height:auto; }
  @media (max-width:600px) {
    main { padding:24px 16px 72px; }
    article > h1:first-child { font-size:1.6rem; }
    .bar-in { padding:8px 14px; }
  }
  @media print { .bar { display:none; } body { background:#fff; color:#000; } }
</style>
</head>
<body>
<header class="bar"><div class="bar-in"><a class="pill" href="__UP__index.html">← 목차</a><code>__SRC__</code></div></header>
<main>
<article>
__BODY__
</article>
</main>
__SCRIPT__
</body>
</html>
"""


def render_md(text, rel, is_published):
    """md 본문을 html 조각으로 바꿉니다. 배포하는 문서(is_published)로 가는 md 링크는 .html로 고치고, 나머지 md 링크는 목록으로 돌려줍니다."""
    body = markdown.markdown(text, extensions=["tables", "fenced_code", "sane_lists", "toc"])
    base = os.path.dirname(rel)
    unpublished = []

    def fix(m):
        raw, frag = m.group(1), m.group(2) or ""
        if urlsplit(raw).scheme or raw.startswith("//"):
            return m.group(0)
        target = os.path.normpath(os.path.join(base, unquote(raw) + ".md")).replace(os.sep, "/")
        if is_published(target):
            return f'href="{raw}.html{frag}"'
        # 배포하지 않는 md(예: archive/, 저장소 루트 문서)는 GitHub 원본 화면으로 연결합니다.
        unpublished.append(target)
        return f'href="{REPO_BLOB}{target}{frag}"'

    body = MD_LINK_RE.sub(fix, body)
    # ```mermaid 블록은 브라우저에서 도식으로 그립니다 (mermaid.js는 md 페이지에만 붙음).
    body = MERMAID_RE.sub(lambda m: '<pre class="mermaid">' + m.group(1) + '</pre>', body)
    return body, unpublished


def local_refs(rel):
    """html 하나가 참조하는 저장소 안의 파일 경로(루트 기준)를 돌려줍니다. 없는 파일은 missing에 모읍니다."""
    text = open(os.path.join(ROOT, rel), encoding="utf-8", errors="replace").read()
    return refs_in(text, rel)


def refs_in(text, rel, skip=frozenset(), no_md=False):
    """text(html)가 rel 위치에서 참조하는 저장소 안의 파일을 찾습니다.
    skip: 이미 다른 페이지로 옮긴 경로(렌더된 md의 html)는 확인하지 않습니다.
    no_md: md 파일을 복사하지 않습니다 (배포하지 않는 md를 가리키면 missing으로 모읍니다)."""
    found, missing = set(), set()
    for raw in REF_RE.findall(text):
        parts = urlsplit(raw.strip())
        if parts.scheme or parts.netloc or raw.startswith(("#", "//", "data:", "mailto:", "javascript:")):
            continue
        if not parts.path:
            continue
        target = os.path.normpath(os.path.join(os.path.dirname(rel), unquote(parts.path)))
        if target.startswith(".."):
            missing.add(raw)
            continue
        target = target.replace(os.sep, "/")
        if target in skip:
            continue
        if no_md and target.lower().endswith(".md"):
            missing.add(raw)
            continue
        if os.path.isfile(os.path.join(ROOT, target)):
            found.add(target)
        else:
            missing.add(raw)
    return found, missing


def page_info(rel):
    text = open(os.path.join(ROOT, rel), encoding="utf-8", errors="replace").read()
    m = TITLE_RE.search(text)
    title = html.unescape(re.sub(r"\s+", " ", m.group(1)).strip()) if m else ""
    d = DESC_RE.search(text)
    return title or os.path.basename(rel), html.unescape(d.group(1)) if d else "", bool(m)


def group_of(rel):
    for prefix, label in GROUPS:
        if rel.startswith(prefix):
            return label
    return "기타"


def row(p):
    href = href_of(p)
    desc = f'<span class="desc">{html.escape(p["desc"])}</span>' if p["desc"] else ""
    return (
        f'<li data-q="{html.escape((p["title"] + " " + p["path"]).lower())}">'
        f'<a href="{href}">{html.escape(p["title"])}</a>{desc}'
        f'<code>{html.escape(p["path"])}</code></li>'
    )


def folder_sections(pages):
    order = []
    for _, label in GROUPS + [("", "기타")]:
        if label not in order:
            order.append(label)
    by_group = {}
    for p in pages:
        by_group.setdefault(group_of(p["path"]), []).append(p)
    sections = []
    for label in order:
        items = by_group.get(label)
        if items:
            sections.append(
                f'<section><h2>{html.escape(label)} <small>{len(items)}</small></h2>'
                f'<ul>{"".join(row(p) for p in items)}</ul></section>'
            )
    return sections


def talk_block(p, pdf_stems):
    """발표 파일 한 건. PDF는 페이지에서 바로 보이고, PPTX는 같은 이름의 PDF가 없을 때만 다운로드 링크를 씁니다."""
    lower = p["path"].lower()
    if p.get("file") and lower.endswith(".pdf"):
        return (
            f'<section><h2>{html.escape(p["title"])}</h2>'
            f'<iframe src="{quote(p["path"])}" title="{html.escape(p["title"])}" '
            'style="width:100%;height:82vh;border:0;border-radius:8px"></iframe></section>'
        )
    if p.get("file") and lower.endswith(".pptx") and os.path.splitext(p["path"])[0] in pdf_stems:
        return ""
    return f'<section><ul>{row(p)}</ul></section>'


def talks_pane(talks, hidden):
    """발표 자료 탭. 발표 자료는 presentation 브랜치에서 가져옵니다 (deploy-pages.yml)."""
    pdf_stems = {os.path.splitext(p["path"])[0] for p in talks if p.get("file") and p["path"].lower().endswith(".pdf")}
    body = (
        "".join(talk_block(p, pdf_stems) for p in talks)
        if talks
        else '<p class="sub">아직 발표 자료가 없습니다. <code style="display:inline">presentation</code> 브랜치에 올리면 여기에 나옵니다.</p>'
    )
    return f'<div class="pane{" hide" if hidden else ""}" data-pane="talks">{body}</div>'


def is_url(line):
    return line.startswith(("http://", "https://"))


def parse_results(lines):
    """results.txt 줄을 항목으로 바꿉니다. 'https://...' 줄은 '주소 | 제목 | 설명'으로 쓰는 바깥 링크입니다 (html이 아님)."""
    items = []
    for line in lines:
        if is_url(line):
            parts = [x.strip() for x in line.split("|")]
            items.append({
                "path": parts[0],
                "title": parts[1] if len(parts) > 1 else parts[0],
                "desc": parts[2] if len(parts) > 2 else "",
                "external": True,
            })
        else:
            items.append(line)
    return items


def href_of(p):
    return p["path"] if p.get("external") else quote(p["path"])


def rebase(body, base):
    """데일리 탭은 사이트 맨 위에 붙이므로, 날짜 README 안의 상대 링크를 사이트 루트 기준으로 고칩니다."""
    def fix(m):
        raw = m.group(1)
        if raw.startswith(("#", "/")) or urlsplit(raw).scheme or raw.startswith("//"):
            return m.group(0)
        path, sep, frag = raw.partition("#")
        return f'href="{quote(posixpath.normpath(posixpath.join(base, path)))}{sep}{frag}"'
    return HREF_ANY_RE.sub(fix, body)


def drop_todo(body):
    """'아직 없는 것' 절과 안내 줄('기준', '제출 파일의 원래 자리')은 탭에 넣지 않습니다."""
    body = re.sub(r"<(p|li)>(기준:|제출 파일의 원래 자리).*?</\1>\s*", "", body, flags=re.S)
    start = body.find(">아직 없는 것<")
    if start < 0:
        return body
    start = body.rfind("<h2", 0, start)
    nxt = body.find("<h2", start + 3)
    return body[:start] + (body[nxt:] if nxt >= 0 else "")


def split_day(body):
    """날짜 README를 '설명 줄'과 '표'로 나눕니다. 표는 따로 접을 수 있게 합니다."""
    i = body.find("<table")
    if i < 0:
        return body, ""
    return body[:i], '<div class="tw">' + style_status(body[i:]) + "</div>"


STATUS_CHIP = {"✅": ("ok", "있음"), "🟡": ("part", "일부"), "⬜": ("none", "없음")}


def style_status(table):
    """표의 상태 칸 이모지(✅ 🟡 ⬜)를 글자가 든 칩으로 바꿉니다. 뒤에 붙은 설명은 그대로 둡니다."""
    def chip(m):
        emoji, rest = m.group(1), m.group(2)
        cls, word = STATUS_CHIP[emoji]
        tail = f' <span class="note">{rest.strip()}</span>' if rest.strip() else ""
        return f'<td><span class="st {cls}">{word}</span>{tail}</td>'
    return re.sub(r"<td>(✅|🟡|⬜)(.*?)</td>", chip, table, flags=re.S)


def planned_lists(schedule):
    """일정 아래 '예정 산출물 (이슈 기준)'의 날짜별 체크리스트를 {날짜: html}로 돌려줍니다."""
    out = {}
    for m in re.finditer(r"<h3[^>]*>(.*?)</h3>(.*?)(?=<h[23]|\Z)", schedule, re.S):
        d = re.search(r"\d{4}-\d{2}-\d{2}", m.group(1))
        if not d:
            continue
        lst = m.group(2).replace("<li>[x] ", '<li><span class="cb on">☑</span> ').replace("<li>[X] ", '<li><span class="cb on">☑</span> ')
        lst = lst.replace("<li>[ ] ", '<li><span class="cb">☐</span> ')
        out[d.group(0)] = lst
    return out


def upload_map(schedule):
    """일정 아래 '제출 원본 (올린 파일)' 표를 {2026-12-07: 파일 링크 html}로 읽습니다."""
    out = {}
    m = re.search(r"<h2[^>]*>제출 원본.*?(?=<h2|\Z)", schedule, re.S)
    if not m:
        return out
    for row in re.findall(r"<tr>(.*?)</tr>", m.group(0), re.S):
        cells = [c.strip() for c in re.findall(r"<td>(.*?)</td>", row, re.S)]
        if len(cells) < 3:
            continue
        mo, dd = re.match(r"(\d+)/(\d+)", cells[0]).groups()
        out[f"2026-{int(mo):02d}-{int(dd):02d}"] = cells[2]
    return out


def strip_upload(text):
    return re.sub(r"<h2[^>]*>제출 원본.*?(?=<h2|\Z)", "", text, flags=re.S)


def day_body(body):
    """펼친 날짜 카드: 제목줄과 LMS 요구를 빼고, 산출물 표를 바로 보여 줍니다."""
    body = re.sub(r"<h1[^>]*>.*?</h1>\s*", "", body, flags=re.S)
    body = re.sub(r"<(p|li)>LMS 요구.*?</\1>\s*", "", body, flags=re.S)
    m = re.search(r"<table>.*?</table>", body, re.S)
    if not m:
        return body
    intro = body[:m.start()]
    tbl = style_status(m.group(0)).replace("<th>담을 것</th>", "<th>산출물</th>")
    return intro + '<details class="tbl"><summary>산출물 목록 펼치기</summary><div class="tw">' + tbl + '</div></details>'


def schedule_list(schedule, days):
    """일정 표를 날짜별 카드 목록으로 바꿉니다. 카드를 누르면 그날 제출한 산출물(폴더가 있으면 표, 없으면 이슈 기준 체크리스트)이 밑에 펼쳐집니다. 가장 최근 제출일은 처음부터 펼쳐 둡니다."""
    m = re.search(r"<table>(.*?)</table>", schedule, re.S)
    if not m:
        return schedule
    by_folder = dict(days)
    plans = planned_lists(schedule)
    uploads = upload_map(schedule)
    items, last_open = [], None
    for row in re.findall(r"<tr>(.*?)</tr>", m.group(1), re.S):
        cells = [c.strip() for c in re.findall(r"<td>(.*?)</td>", row, re.S)]
        if len(cells) < 4:
            continue
        date, day, need, folder = cells[:4]
        fm = re.search(r'href="docs/daily/(\d{8})/', folder)
        body = by_folder.get(fm.group(1)) if fm else None
        head = f'<div><strong>{date} · {day}</strong><span class="desc">{need}</span></div>'
        if body:
            ok, part, none = body.count("✅"), body.count("🟡"), body.count("⬜")
            count = f'<span class="cnt">✅ {ok} · 🟡 {part} · ⬜ {none}</span>'
            up = uploads.get(date)
            upl = ('<div class="upload"><p class="upl-label">제출 원본 (올린 파일)</p>'
                   + f'<div class="upl-file">{up}</div></div>') if up else ""
            table = upl + day_body(drop_todo(body))
            last_open = len(items)
            items.append(
                f'<details class="sched-item"><summary>{head}<div class="end">{count}</div></summary>'
                f'<div class="sched-body">{table}</div></details>'
            )
        elif date in plans:
            lst = plans[date]
            total, done = lst.count("<li>"), lst.count('cb on')
            count = f'<span class="cnt">산출물 {done} / {total}</span>'
            items.append(
                f'<details class="sched-item plan"><summary>{head}<div class="end">{count}</div></summary>'
                f'<div class="sched-body"><ul class="plan-list">{lst}</ul></div></details>'
            )
        else:
            items.append(f'<div class="sched-item plain">{head}<div class="end"><span class="st none">예정</span></div></div>')
    if last_open is not None:
        items[last_open] = items[last_open].replace('<details class="sched-item">', '<details class="sched-item" open>', 1)
    tail = strip_upload(schedule[m.end():])
    cut = tail.find(">예정 산출물")
    if cut >= 0:
        tail = tail[:tail.rfind("<h2", 0, cut)]
    return schedule[:m.start()] + '<div class="sched-list">' + "".join(items) + "</div>" + tail


def daily_pane(schedule, days, hidden):
    """데일리 탭. 일정 카드를 누르면 그날 제출한 산출물 표가 바로 밑에 펼쳐집니다."""
    secs = []
    if schedule:
        secs.append(f'<section class="day sched">{schedule_list(schedule, days)}</section>')
    if not days and not schedule:
        secs.append('<p class="sub">아직 날짜별 산출물 폴더가 없습니다.</p>')
    return f'<div class="pane{" hide" if hidden else ""}" data-pane="daily">{"".join(secs)}</div>'



def schedule_part(body):
    """docs/daily/README 본문에서 '일정' 절만 잘라 냅니다 (제목줄과 '규칙' 절은 탭에 넣지 않음)."""
    body = re.sub(r"<(p|li)>기준:.*?</\1>\s*", "", body, flags=re.S)
    start = body.find("<h2")
    if start < 0:
        return ""
    mark = body.find(">규칙<")
    end = body.rfind("<h2", 0, mark) if mark > start else len(body)
    return body[start:end] if end > start else body[start:]


def make_index(pages, results, daily_docs):
    by_path = {p["path"]: p for p in pages}
    featured = [r if isinstance(r, dict) else by_path[r] for r in results if isinstance(r, dict) or r in by_path]
    feat_paths = {p["path"] for p in featured}
    others = [p for p in pages if p["path"] not in feat_paths]
    # 발표 자료(presentation/)는 맨 앞 탭, 하루 산출물(docs/daily/)은 두 번째 탭. 둘 다 결과물·작업 과정과 섞지 않습니다.
    talks = [p for p in others if p["path"].startswith("presentation/")]
    daily = [p for p in others if p["path"].startswith("docs/daily/")]
    rest = [p for p in others if p not in talks and p not in daily]

    tabs = [
        ("talks", "발표 자료", len(talks)),
        ("daily", "데일리", len(daily)),
        ("main", "결과물", len(featured)),
        ("backup", "작업 과정·근거 자료", len(rest)),
    ]
    first = tabs[0][0]
    tab_buttons = "".join(
        f'<button role="tab" data-tab="{key}" aria-selected="{"true" if key == first else "false"}">'
        f'{html.escape(label)} <small>{count}</small></button>'
        for key, label, count in tabs
    )
    if featured:
        start = featured[0]
        sdesc = f'<span class="desc">{html.escape(start["desc"])}</span>' if start["desc"] else ""
        start_card = (
            f'<a class="start" href="{href_of(start)}"><small>여기서 시작 · 결과물</small>'
            f'<b>{html.escape(start["title"])}</b>{sdesc}</a>'
        )
        main_body = f'<section><ul>{"".join(row(p) for p in featured)}</ul></section>'
    else:
        start_card = ""
        main_body = '<p class="sub">아직 결과물 목록이 없습니다.</p>'
    panes = [
        talks_pane(talks, hidden=(first != "talks")),
        daily_pane(
            schedule_part(rebase(daily_docs.get("docs/daily/README.html", ""), "docs/daily")),
            [
                (k.split("/")[2], rebase(v, posixpath.dirname(k)))
                for k, v in sorted(daily_docs.items())
                if re.fullmatch(r"docs/daily/\d{8}/README\.html", k)
            ],
            hidden=(first != "daily"),
        ),
        f'<div class="pane{" hide" if first != "main" else ""}" data-pane="main">{main_body}</div>',
        f'<div class="pane{" hide" if first != "backup" else ""}" data-pane="backup">'
        + ("".join(folder_sections(rest)) or '<p class="sub">아직 없습니다.</p>')
        + "</div>",
    ]
    sections = [start_card, f'<div class="tabs" role="tablist">{tab_buttons}</div>', *panes]
    return (
        INDEX_TEMPLATE.replace("__SECTIONS__", "\n".join(sections))
        .replace("__COUNT__", str(len(pages)))
        .replace("__FIRST__", first)
    )


INDEX_TEMPLATE = """<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>실전프로젝트 5조 자료 모음</title>
<meta name="description" content="llm-02-p2-team05 저장소의 자료 목차">
<style>
  :root {
    --bg:#f5f6f8; --card:#ffffff; --text:#1b1f24; --muted:#67707a; --line:#e3e6ea;
    --accent:#2b59ff; --accent-2:#7c4dff; --soft:#eef2ff; --shadow:0 1px 2px rgba(16,24,40,.06), 0 4px 14px rgba(16,24,40,.05);
  }
  @media (prefers-color-scheme: dark) {
    :root { --bg:#0f1114; --card:#171a1f; --text:#e9ecf1; --muted:#9aa3ae; --line:#2a2f36; --accent:#7c9bff; --accent-2:#b18cff; --soft:#1c2233; --shadow:none; }
  }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--bg); color:var(--text);
         font:15px/1.6 -apple-system,BlinkMacSystemFont,"Noto Sans KR","Apple SD Gothic Neo",sans-serif;
         -webkit-font-smoothing:antialiased; }
  main { max-width:880px; margin:0 auto; padding:48px 20px 72px; }
  .eyebrow { margin:0 0 8px; font-size:.8rem; letter-spacing:.08em; text-transform:uppercase; color:var(--accent); font-weight:700; }
  h1 { margin:0; font-size:2.1rem; line-height:1.25; letter-spacing:-.01em; }
  .sub { margin:10px 0 0; color:var(--muted); }
  .sub code { font-size:.85em; }
  code { font:.82em ui-monospace,SFMono-Regular,Consolas,monospace; background:var(--soft); color:var(--accent);
         padding:1px 6px; border-radius:6px; }
  input[type=search] { width:100%; margin-top:24px; padding:12px 16px 12px 42px; font-size:1rem; color:var(--text);
         background:var(--card) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%2367707a' stroke-width='2'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-3.5-3.5'/%3E%3C/svg%3E") 14px center no-repeat;
         border:1px solid var(--line); border-radius:14px; box-shadow:var(--shadow); outline:none; }
  input[type=search]:focus { border-color:var(--accent); box-shadow:0 0 0 4px var(--soft); }
  .start { display:block; margin-top:24px; padding:24px 26px; border-radius:18px; text-decoration:none; color:#fff;
           background:linear-gradient(135deg, var(--accent), var(--accent-2)); box-shadow:var(--shadow); }
  .start small { display:block; font-size:.78rem; letter-spacing:.06em; opacity:.85; text-transform:uppercase; }
  .start b { display:block; font-size:1.3rem; margin-top:4px; }
  .start .desc { color:#fff; opacity:.88; }
  .tabs { display:flex; gap:6px; margin-top:28px; padding:5px; background:var(--card); border:1px solid var(--line);
          border-radius:14px; box-shadow:var(--shadow); overflow-x:auto; }
  .tabs button { flex:1 0 auto; border:0; background:transparent; color:var(--muted); font:inherit; font-weight:600;
                 padding:9px 14px; border-radius:10px; cursor:pointer; white-space:nowrap; transition:background .15s, color .15s; }
  .tabs button:hover { color:var(--text); }
  .tabs button small { display:inline-block; min-width:1.5em; padding:0 6px; margin-left:4px; border-radius:999px;
                       background:var(--line); color:var(--muted); font-weight:600; font-size:.78rem; line-height:1.5; text-align:center; }
  .tabs button[aria-selected="true"] { background:var(--accent); color:#fff; }
  .tabs button[aria-selected="true"] small { background:rgba(255,255,255,.25); color:#fff; }
  .pane { margin-top:8px; }
  .pane > section:first-child { margin-top:16px; }
  section { margin-top:28px; }
  h2 { font-size:1rem; margin:0 0 10px; color:var(--text); display:flex; align-items:center; gap:8px; }
  h2 small { color:var(--muted); font-weight:500; font-size:.85rem; }
  ul { list-style:none; margin:0; padding:0; display:grid; gap:10px; }
  li { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:14px 18px;
       box-shadow:var(--shadow); transition:transform .12s, border-color .12s; }
  li:hover { transform:translateY(-1px); border-color:var(--accent); }
  li a { color:var(--text); font-weight:650; text-decoration:none; font-size:1.02rem; }
  li a:hover { color:var(--accent); }
  .desc { display:block; color:var(--muted); font-size:.9rem; margin-top:2px; }
  li code { display:block; margin-top:8px; background:none; color:var(--muted); padding:0; font-size:.76rem; word-break:break-all; }
  .hide { display:none; }
  details.day > summary { cursor:pointer; list-style:none; }
  details.day > summary::-webkit-details-marker { display:none; }
  section.sched table { font-size:.92rem; }
  details.tbl { margin:12px 0 6px; }
  .sched-list { display:grid; gap:10px; margin-top:4px; }
  .sched-item { background:var(--card); border:1px solid var(--line); border-radius:14px; box-shadow:var(--shadow); padding:0; }
  .sched-item > summary, .sched-item.plain { display:flex; justify-content:space-between; align-items:center; gap:14px; padding:14px 18px; list-style:none; }
  .sched-item > summary { cursor:pointer; }
  .sched-item > summary::-webkit-details-marker { display:none; }
  .sched-item > summary:hover strong { color:var(--accent); }
  .sched-item[open] > summary { border-bottom:1px solid var(--line); }
  .sched-item strong { display:block; font-size:1rem; }
  .sched-item .desc { display:block; color:var(--muted); font-size:.9rem; margin-top:4px; }
  .sched-item .end { flex:none; }
  .sched-item .cnt { color:var(--muted); font-size:.85rem; white-space:nowrap; }
  .sched-body { padding:14px 16px; }
  .upload { margin:0 0 14px; }
  .upl-label { font-size:.82rem; color:var(--muted); font-weight:600; margin:0 0 6px; }
  .upl-file { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:10px 14px; }
  .plan-list { list-style:none; display:block; margin:0; padding:0; }
  .plan-list li { background:none; border:none; box-shadow:none; padding:6px 0; transform:none; }
  .cb { display:inline-block; width:1.2em; color:var(--muted); }
  .cb.on { color:#17703a; }
  .sched-body .tw { border:none; border-radius:0; background:transparent; overflow-x:auto; }
  details.tbl > summary { cursor:pointer; list-style:none; display:block; color:var(--text); font-size:.92rem; font-weight:600;
                          background:var(--card); border:1px solid var(--line); border-radius:12px; padding:12px 16px; }
  details.tbl > summary::-webkit-details-marker { display:none; }
  details.tbl > summary::before { content:"▸ "; color:var(--accent); }
  details.tbl[open] > summary::before { content:"▾ "; }
  details.tbl[open] > summary { border-bottom-left-radius:0; border-bottom-right-radius:0; border-bottom-color:transparent; }
  details.tbl[open] > .tw { border-top-left-radius:0; border-top-right-radius:0; margin-top:-1px; }
  .tw { overflow-x:auto; border:1px solid var(--line); border-radius:12px; background:var(--card); }
  .sched-body table { width:100%; border-collapse:separate; border-spacing:0; font-size:.92rem; min-width:520px; }
  .sched-body th { text-align:left; font-weight:600; color:var(--muted); font-size:.82rem; letter-spacing:.02em;
                   background:var(--bg); padding:10px 14px; border-bottom:1px solid var(--line); }
  .sched-body td { padding:11px 14px; border-bottom:1px solid var(--line); vertical-align:top; line-height:1.55; }
  .sched-body tr:last-child td { border-bottom:none; }
  .sched-body tbody tr:hover td { background:var(--bg); }
  .sched-body td:first-child { font-weight:600; width:24%; }
  .sched-body th:last-child, .sched-body td:last-child { width:9em; white-space:nowrap; }
  .sched-body td a { word-break:keep-all; }
  .st { display:inline-block; padding:2px 10px; border-radius:999px; font-size:.8rem; font-weight:600; line-height:1.5; }
  .st.ok { background:#dff5e6; color:#17703a; }
  .st.part { background:#fff1cc; color:#7a5200; }
  .st.none { background:#eceef0; color:#5b6168; }
  .note { display:block; color:var(--muted); font-size:.8rem; margin-top:4px; white-space:normal; }
  @media (prefers-color-scheme: dark) {
    .st.ok { background:#16382a; color:#7fe0a5; }
    .st.part { background:#3d3015; color:#ffd77a; }
    .st.none { background:#2a2e33; color:#aab0b6; }
  }
  .sub-h { font-size:.9rem; color:var(--muted); margin:18px 0 8px; font-weight:600; }
  footer { margin-top:48px; color:var(--muted); font-size:.85rem; text-align:center; }
  @media (max-width:600px) {
    main { padding:32px 16px 56px; }
    h1 { font-size:1.6rem; }
    .start { padding:20px; }
  }
</style>
</head>
<body>
<main>
  <p class="eyebrow">llm-02-p2-team05 · 대구 안경 에이전트</p>
  <h1>실전프로젝트 5조 자료 모음</h1>
  <p class="sub">발표 자료, 데일리 산출물, 결과물, 작업 과정 자료를 탭으로 나눠 두었습니다 (HTML·문서 __COUNT__개). 발표 자료는 <code>presentation</code> 브랜치, 나머지는 <code>main</code> 배포 기준입니다. 만드는 과정(<code>backup/</code>)은 넣지 않습니다.</p>
  <input id="q" type="search" placeholder="제목이나 경로로 찾기" aria-label="검색">
__SECTIONS__
  <footer>프로젝트 설명과 문서 안내는 저장소 README를 봐 주세요.</footer>
</main>
<script>
  var q = document.getElementById('q');
  var tab = '__FIRST__';
  function showTab() {
    var v = q.value.trim();
    document.querySelectorAll('.tabs button').forEach(function (b) {
      b.setAttribute('aria-selected', !v && b.dataset.tab === tab ? 'true' : 'false');
    });
    // 검색 중에는 모든 탭을 보여 줍니다.
    document.querySelectorAll('.pane').forEach(function (p) {
      p.classList.toggle('hide', !v && p.dataset.pane !== tab);
    });
  }
  document.querySelectorAll('.tabs button').forEach(function (b) {
    b.addEventListener('click', function () { tab = b.dataset.tab; q.value = ''; q.dispatchEvent(new Event('input')); });
  });
  q.addEventListener('input', function () {
    var v = q.value.trim().toLowerCase();
    showTab();
    document.querySelectorAll('li[data-q]').forEach(function (li) {
      li.classList.toggle('hide', v && li.getAttribute('data-q').indexOf(v) < 0);
    });
    document.querySelectorAll('section').forEach(function (s) {
      if (!s.querySelector('li[data-q]')) return;
      s.classList.toggle('hide', !s.querySelector('li:not(.hide)'));
    });
  });
</script>
</body>
</html>
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="_site")
    out = os.path.abspath(ap.parse_args().out)
    pats = load_excludes()
    if os.path.exists(out):
        shutil.rmtree(out)
    os.makedirs(out)

    pages = find_html(pats)
    if not pages:
        print("아직 배포할 HTML이 없습니다. 빈 목차만 만듭니다.")

    copy, warnings, info, no_title = set(pages), [], [], []
    for rel in find_presentation_files(pats):
        copy.add(rel)
        info.append({"path": rel, "title": os.path.basename(rel), "desc": "내보낸 발표 파일 (다운로드)", "file": True})
    for rel in pages:
        refs, missing = local_refs(rel)
        for r in refs:
            if is_excluded(r, pats):
                warnings.append(f"{rel}: 배포에서 빼는 파일 참조 '{r}' (사이트에서 깨짐)")
            else:
                copy.add(r)
        for m in missing:
            warnings.append(f"{rel}: 없는 파일 참조 '{m}'")
        title, desc, has_title = page_info(rel)
        if not has_title:
            no_title.append(rel)
        info.append({"path": rel, "title": title, "desc": desc})

    md_rels = find_md(pats)
    if md_rels and markdown is None:
        raise SystemExit("docs/ 아래 md를 html로 바꾸려면 `pip install markdown`이 필요합니다.")
    md_set = set(md_rels)
    md_skip = frozenset(r[:-3] + ".html" for r in md_rels)

    def is_published(md_target):
        # md로 바꿔 올리는 문서이거나, 같은 이름의 html이 배포되는 경우 (html 쪽이 원본)
        if md_target in md_set:
            return True
        html_target = md_target[:-3] + ".html"
        return os.path.isfile(os.path.join(ROOT, html_target)) and not is_excluded(html_target, pats)

    md_pages = {}
    daily_bodies = {}
    for rel in md_rels:
        text = open(os.path.join(ROOT, rel), encoding="utf-8", errors="replace").read()
        body, unpublished = render_md(text, rel, is_published)
        for raw in unpublished:
            warnings.append(f"{rel}: 배포하지 않는 md를 가리킴 '{raw}' (GitHub 원본 링크로 바꿈)")
        refs, missing = refs_in(body, rel, skip=md_skip, no_md=True)
        for r in refs:
            if is_excluded(r, pats):
                warnings.append(f"{rel}: 배포에서 빼는 파일 참조 '{r}' (사이트에서 깨짐)")
            else:
                copy.add(r)
        for m in missing:
            warnings.append(f"{rel}: 없는 파일 참조 '{m}'")
        out_rel = rel[:-3] + ".html"
        title = md_title(text, rel)
        page = (
            MD_PAGE.replace("__TITLE__", html.escape(title))
            .replace("__UP__", "../" * rel.count("/"))
            .replace("__SRC__", html.escape(rel))
            .replace("__BODY__", body)
            .replace("__SCRIPT__", MERMAID_SCRIPT if 'class="mermaid"' in body else "")
        )
        md_pages[out_rel] = page
        info.append({"path": out_rel, "title": title, "desc": ""})
        if rel.startswith("docs/daily/"):
            daily_bodies[out_rel] = body

    for rel in sorted(copy):
        dst = os.path.join(out, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(os.path.join(ROOT, rel), dst)

    for out_rel, page in md_pages.items():
        dst = os.path.join(out, out_rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        open(dst, "w", encoding="utf-8").write(page)

    results = read_list(RESULTS_FILE)
    for r in results:
        if not is_url(r) and r not in pages and r not in md_pages:
            warnings.append(f"results.txt: 배포할 html에 없는 경로 '{r}' (목차에서 뺌)")
    open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(make_index(info, parse_results(results), daily_bodies))
    open(os.path.join(out, ".nojekyll"), "w").close()

    size = sum(os.path.getsize(os.path.join(b, f)) for b, _, fs in os.walk(out) for f in fs)
    print(f"html {len(pages)}개, md를 html로 바꾼 것 {len(md_pages)}개, 함께 복사한 참조 파일 {len(copy) - len(pages)}개, 합계 {size / 1024 / 1024:.1f}MB -> {out}")
    for w in warnings:
        print("경고:", w)
    for n in no_title:
        print("경고: <title> 없음 (파일명을 제목으로 씀):", n)


if __name__ == "__main__":
    main()
