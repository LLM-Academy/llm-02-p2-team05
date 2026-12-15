"""시연 사진을 Supabase Storage 상자 product-photos의 demo/images/ 아래에 올립니다.

사용법 (PowerShell). 비밀 키는 실행할 때만 입력하고 파일에 적지 않습니다:
  $env:SUPABASE_SECRET_KEY = Read-Host "secret key"
  python apps/server/sql/demo/upload_demo_photos.py --src <demo_brand_db\\images 폴더> --dry-run
  python apps/server/sql/demo/upload_demo_photos.py --src <demo_brand_db\\images 폴더>

- --src 는 사진 폴더(images/)의 경로입니다. 저장소에는 사진이 없으므로 로컬 폴더를 가리킵니다.
- 다시 실행해도 됩니다. 이미 올린 파일은 --state 폴더의 done.txt를 보고 건너뜁니다.
- 실패한 파일은 failed.txt에 남습니다. 같은 명령을 다시 실행하면 그 파일부터 다시 올립니다.
- 5MB가 넘는 파일은 상자 제한 때문에 올리지 않고 too_big.txt에 적습니다.
- 상태 파일은 기본으로 사용자 홈의 .eyeon_upload_state 폴더에 둡니다 (저장소 밖).
"""

import argparse
import concurrent.futures as cf
import mimetypes
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BUCKET = "product-photos"
PREFIX = "demo/images"
LIMIT_BYTES = 5_000_000
DEFAULT_URL = "https://yrxcpyiyzucprbswqwnz.supabase.co"
DEFAULT_STATE = os.path.join(os.path.expanduser("~"), ".eyeon_upload_state")

MIME = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"}


def ascii_key(rel):
    """Storage는 한글이 든 경로(Invalid key)를 받지 않습니다. 한글이 든 폴더 이름은 끝의 6자리 id만 남겨
    p_<id>로 바꿉니다. 예: owm/akari-아카리-등불-f84eb4/01.jpg -> owm/p_f84eb4/01.jpg
    DB의 image_url은 owami_photos_ascii_v1.sql이 같은 규칙으로 바꿉니다."""
    parts = rel.split("/")
    out = []
    for i, seg in enumerate(parts):
        if i < len(parts) - 1 and not seg.isascii():
            m = re.search(r"-([0-9a-f]{6})$", seg)
            if not m:
                raise ValueError(f"끝에 6자리 id가 없는 한글 폴더: {seg}")
            seg = f"p_{m.group(1)}"
        out.append(seg)
    return "/".join(out)


def collect(src):
    files = []
    for root, _, names in os.walk(src):
        for n in names:
            full = os.path.join(root, n)
            rel = os.path.relpath(full, src).replace("\\", "/")
            files.append((full, f"{PREFIX}/{ascii_key(rel)}"))
    files.sort(key=lambda x: x[1])
    return files


def read_list(path):
    if not os.path.exists(path):
        return set()
    with open(path, encoding="utf-8") as f:
        return {x.strip() for x in f if x.strip()}


def append_line(path, line):
    with open(path, "a", encoding="utf-8") as f:
        f.write(line + "\n")


def upload_one(base, key, local, obj_path):
    ext = os.path.splitext(local)[1].lower()
    ctype = MIME.get(ext) or mimetypes.guess_type(local)[0] or "application/octet-stream"
    with open(local, "rb") as f:
        data = f.read()
    quoted = urllib.parse.quote(obj_path)
    url = f"{base}/storage/v1/object/{BUCKET}/{quoted}"
    last_err = None
    for attempt in range(1, 4):
        req = urllib.request.Request(url, data=data, method="POST")
        req.add_header("Authorization", f"Bearer {key}")
        req.add_header("apikey", key)
        req.add_header("Content-Type", ctype)
        req.add_header("x-upsert", "true")
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                r.read()
            return True, None
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "replace")[:200]
            last_err = f"HTTP {e.code} {body}"
            if e.code in (400, 401, 403, 404):
                break  # 다시 해도 소용없는 오류
        except Exception as e:  # 네트워크 오류는 다시 시도
            last_err = repr(e)
        time.sleep(2 * attempt)
    return False, last_err


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True, help="사진 폴더(images/) 경로")
    ap.add_argument("--url", default=os.environ.get("SUPABASE_URL", DEFAULT_URL))
    ap.add_argument("--state", default=DEFAULT_STATE, help="완료·실패 기록 폴더 (저장소 밖 권장)")
    ap.add_argument("--workers", type=int, default=6)
    ap.add_argument("--dry-run", action="store_true", help="올리지 않고 개수와 용량만 확인")
    args = ap.parse_args()

    files = collect(args.src)
    if not files:
        print("사진 파일을 찾지 못했습니다:", args.src)
        sys.exit(1)

    os.makedirs(args.state, exist_ok=True)
    done_path = os.path.join(args.state, "done.txt")
    failed_path = os.path.join(args.state, "failed.txt")
    big_path = os.path.join(args.state, "too_big.txt")
    done = read_list(done_path)

    total_bytes = sum(os.path.getsize(p) for p, _ in files)
    big = [(p, o) for p, o in files if os.path.getsize(p) > LIMIT_BYTES]
    todo = [(p, o) for p, o in files if o not in done and os.path.getsize(p) <= LIMIT_BYTES]
    print(f"파일 {len(files)}개, 용량 {total_bytes / 1e6:.1f}MB")
    print(f"이미 올린 파일 {len(done)}개, 이번에 올릴 파일 {len(todo)}개")
    if big:
        print(f"5MB 넘어서 건너뛸 파일 {len(big)}개 -> {big_path}")
        with open(big_path, "w", encoding="utf-8") as f:
            f.write("\n".join(o for _, o in big) + "\n")
    if args.dry_run:
        for _, o in todo[:5]:
            print("  예:", o)
        print("dry-run이므로 올리지 않았습니다.")
        return

    key = os.environ.get("SUPABASE_SECRET_KEY", "").strip()
    if not key:
        print("SUPABASE_SECRET_KEY가 비어 있습니다. 실행 전에 PowerShell에 넣어 주세요.")
        sys.exit(1)
    base = args.url.rstrip("/")

    ok = fail = 0
    with cf.ThreadPoolExecutor(max_workers=args.workers) as ex:
        futures = {ex.submit(upload_one, base, key, p, o): o for p, o in todo}
        for n, fut in enumerate(cf.as_completed(futures), 1):
            obj = futures[fut]
            success, err = fut.result()
            if success:
                ok += 1
                append_line(done_path, obj)
            else:
                fail += 1
                append_line(failed_path, f"{obj}\t{err}")
            if n % 100 == 0 or n == len(todo):
                print(f"진행 {n}/{len(todo)} (성공 {ok}, 실패 {fail})")
    print(f"끝. 성공 {ok}, 실패 {fail}. 실패 목록: {failed_path}")
    if fail:
        print("실패한 파일이 있으면 같은 명령을 다시 실행하세요. 성공한 파일은 건너뜁니다.")


if __name__ == "__main__":
    main()
