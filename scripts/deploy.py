#!/usr/bin/env python3
"""Deploy เว็บ RT Autoshop สถานีบางพลี ขึ้น Cloudflare Pages แล้วแจ้ง search engine

Cloudflare Pages (โปรเจกต์ "rtautoshop") เชื่อมกับ GitHub ไว้แล้ว — push ขึ้น main = deploy
สคริปต์นี้ทำต่อให้ครบ:
  1. ตรวจว่า commit ครบแล้ว และอยู่ branch main
  2. git push origin main
  3. รอผล check "Cloudflare Pages" ของ commit นั้นบน GitHub (สำเร็จ/ล้มเหลว + ลิงก์ preview)
  4. เช็คว่า rtautoshopthailand.com เสิร์ฟไฟล์ที่เปลี่ยนเป็นเวอร์ชันใหม่แล้วจริง (เทียบ sha256)
  5. ส่ง URL หน้าที่เปลี่ยนไป IndexNow → Bing, Yandex, Naver, Seznam ฯลฯ
     (Google เลิกรับ ping แล้ว — ใช้ <lastmod> ใน sitemap.xml ที่ scripts/build_pages.py ตั้งให้)

วิธีใช้:
  python3 scripts/deploy.py                 # push + รอ deploy + verify + IndexNow
  python3 scripts/deploy.py --dry-run       # ดูว่าจะทำอะไร โดยยังไม่ push/ส่งอะไร
  python3 scripts/deploy.py --no-indexnow   # deploy อย่างเดียว
  python3 scripts/deploy.py --indexnow / /ford/   # แจ้ง IndexNow อย่างเดียวสำหรับ path ที่ระบุ
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = 'kitenvy2012-eng/rtautoshop'
BRANCH = 'main'
SITE = 'https://rtautoshopthailand.com'
HOST = 'rtautoshopthailand.com'
INDEXNOW_KEY = '25ebce47582feaf9bfd7ead3edb3a539'  # ไฟล์ /<key>.txt ต้องอยู่ที่ root ของเว็บเสมอ
CHECK_NAME = 'Cloudflare Pages'
UA = 'Mozilla/5.0 (compatible; rtautoshop-deploy/1.0)'
# Cloudflare Web Analytics แทรกสคริปต์ beacon ท้ายหน้า HTML เอง — ตัดออกก่อนเทียบกับไฟล์ในเครื่อง
CF_BEACON = re.compile(rb'<script[^>]*static\.cloudflareinsights\.com/beacon[^>]*>\s*</script>\n?')

# ไฟล์ที่ไม่ใช่หน้าเว็บ/ไฟล์ที่ไม่ต้องเทียบกับเว็บจริง
NOT_SERVED = ('functions/', '.claude/', '.netlify/', '.github/')
NOT_SERVED_FILES = {'_headers', '_redirects', 'netlify.toml', '.gitignore'}


def run(*cmd, check=True):
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    if check and r.returncode != 0:
        sys.exit(f'✗ {" ".join(cmd)}\n{r.stderr.strip() or r.stdout.strip()}')
    return r.stdout.strip()


def git(*args, check=True):
    return run('git', *args, check=check)


def url_path(path):
    """แปลงพาธไฟล์ในรีโป → พาธบนเว็บ (Cloudflare Pages ตัด index.html และ .html ออก)"""
    if path == 'index.html':
        return '/'
    if path.endswith('/index.html'):
        return '/' + path[:-len('index.html')]
    if path.endswith('.html'):
        return '/' + path[:-len('.html')]
    return '/' + path


def fetch(url, data=None, headers=None):
    req = urllib.request.Request(url, data=data, headers={'User-Agent': UA, **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def check_run(sha):
    out = run('gh', 'api', f'repos/{REPO}/commits/{sha}/check-runs', check=False)
    try:
        runs = json.loads(out).get('check_runs', [])
    except json.JSONDecodeError:
        return None
    return next((r for r in runs if r.get('name') == CHECK_NAME), None)


def wait_for_deploy(sha, timeout=600):
    print(f'… รอ Cloudflare Pages build commit {sha[:7]}', flush=True)
    start, last = time.time(), None
    while time.time() - start < timeout:
        cr = check_run(sha)
        if cr:
            state = cr['status'] if cr['status'] != 'completed' else cr['conclusion']
            if state != last:
                print(f'  Cloudflare Pages: {state}', flush=True)
                last = state
            if cr['status'] == 'completed':
                summary = (cr.get('output') or {}).get('summary') or ''
                preview = re.search(r'https://[\w-]+\.rtautoshop\.pages\.dev', summary)
                if preview:
                    print(f'  preview: {preview.group(0)}')
                print(f'  logs: {cr.get("details_url")}')
                return cr['conclusion'] == 'success'
        time.sleep(10)
    print(f'✗ รอเกิน {timeout // 60} นาที ยังไม่มีผล check "{CHECK_NAME}"')
    return False


def verify_live(files, sha):
    """เทียบ sha256 ของไฟล์บนเว็บจริงกับไฟล์ในเครื่อง (สุ่มเช็คสูงสุด 15 ไฟล์ หน้า .html มาก่อน)"""
    files = sorted(files, key=lambda f: (not f.endswith('.html'), f))[:15] or ['index.html']
    pending = list(files)
    for attempt in range(8):
        still = []
        for f in pending:
            with open(os.path.join(ROOT, f), 'rb') as fh:
                want = hashlib.sha256(fh.read()).hexdigest()
            status, body = fetch(f'{SITE}{url_path(f)}?v={sha[:7]}')
            body = CF_BEACON.sub(b'', body)
            if status != 200 or hashlib.sha256(body).hexdigest() != want:
                still.append((f, status))
        if not still:
            print(f'✓ เว็บจริงเสิร์ฟเวอร์ชันใหม่แล้ว ({len(files)} ไฟล์ตรงกัน)')
            return True
        pending = [f for f, _ in still]
        time.sleep(5)
    for f, status in still:
        print(f'✗ {SITE}{url_path(f)} ยังไม่ตรงกับไฟล์ในเครื่อง (HTTP {status})')
    return False


def indexnow(paths):
    urls = [SITE + p for p in dict.fromkeys(paths)]
    if not urls:
        print('IndexNow: ไม่มีหน้าเว็บที่เปลี่ยน — ข้าม')
        return True
    payload = json.dumps({
        'host': HOST,
        'key': INDEXNOW_KEY,
        'keyLocation': f'{SITE}/{INDEXNOW_KEY}.txt',
        'urlList': urls,
    }).encode()
    status, body = fetch('https://api.indexnow.org/indexnow', data=payload,
                         headers={'Content-Type': 'application/json; charset=utf-8'})
    ok = status in (200, 202)
    print(f'{"✓" if ok else "✗"} IndexNow HTTP {status}: ส่ง {len(urls)} URL')
    for u in urls:
        print(f'    {u}')
    if not ok:
        print(f'    {body.decode(errors="replace")[:300]}')
    return ok


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--dry-run', action='store_true', help='แสดงแผน ไม่ push/ไม่ส่ง IndexNow')
    ap.add_argument('--no-indexnow', action='store_true', help='ไม่แจ้ง IndexNow')
    ap.add_argument('--indexnow', nargs='+', metavar='PATH', help='แจ้ง IndexNow อย่างเดียว เช่น / /ford/')
    args = ap.parse_args()

    if args.indexnow:
        paths = [p if p.startswith('/') else '/' + p for p in args.indexnow]
        if args.dry_run:
            print('dry-run: จะส่ง IndexNow:', ', '.join(paths))
            return
        sys.exit(0 if indexnow(paths) else 1)

    if git('rev-parse', '--abbrev-ref', 'HEAD') != BRANCH:
        sys.exit(f'✗ ต้องอยู่ branch {BRANCH} ก่อน deploy')
    dirty = git('status', '--porcelain')
    if dirty:
        sys.exit('✗ ยังมีไฟล์ที่ไม่ได้ commit:\n' + dirty)

    git('fetch', '-q', 'origin', BRANCH)
    base, head = git('rev-parse', f'origin/{BRANCH}'), git('rev-parse', 'HEAD')
    if subprocess.run(['git', 'merge-base', '--is-ancestor', base, head], cwd=ROOT).returncode != 0:
        sys.exit(f'✗ origin/{BRANCH} มี commit ที่เครื่องนี้ยังไม่มี — git pull --rebase ก่อน')

    changed = [f for f in git('diff', '--name-only', base, head).splitlines()
               if os.path.exists(os.path.join(ROOT, f))]
    served = [f for f in changed if not f.startswith(NOT_SERVED) and f not in NOT_SERVED_FILES]
    pages = [url_path(f) for f in served if f.endswith('.html')]

    commits = git('log', '--oneline', f'{base}..{head}')
    print(f'commit ที่จะ deploy ({head[:7]}):\n' + (commits or '  (ไม่มี commit ใหม่ — เช็ค deploy ล่าสุดอย่างเดียว)'))
    if pages:
        print('หน้าที่เปลี่ยน:', ', '.join(pages))
    if args.dry_run:
        print('dry-run: ยังไม่ push')
        return

    if base != head:
        git('push', 'origin', f'HEAD:{BRANCH}')
        print(f'✓ push ขึ้น github.com/{REPO} แล้ว')

    if not wait_for_deploy(head):
        sys.exit('✗ Cloudflare Pages deploy ไม่สำเร็จ — ดู logs ที่ลิงก์ด้านบน')
    if not verify_live(served, head):
        sys.exit(1)
    if not args.no_indexnow and not indexnow(pages):
        sys.exit(1)
    print(f'✓ เสร็จ: {SITE}/')


if __name__ == '__main__':
    main()
