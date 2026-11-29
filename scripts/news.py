#!/usr/bin/env python3
"""สไลด์ "อัปเดตจากเพจ Facebook" บนหน้าแรก RT Autoshop สถานีบางพลี

ข้อมูลข่าวอยู่ที่ content/news.json (ใหม่สุดอยู่บนสุด แสดงสูงสุด 3 ข่าว)

  # เตรียมรูปข่าว (เบลอป้ายทะเบียนก่อนเสมอ ถ้ามี) — ต้องใช้ Python ที่มี Pillow
  python scripts/news.py prepare <รูปต้นฉบับ> <news-id> [--blur x,y,w,h ...]
  # สร้างสไลด์ข่าวใน index.html จาก content/news.json
  python3 scripts/news.py render
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NEWS_JSON = os.path.join(ROOT, 'content', 'news.json')
INDEX = os.path.join(ROOT, 'index.html')
MAX_ITEMS = 3
TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
FB_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v7h4v-7h3l1-4h-4V8z"/></svg>'


def esc(t):
    return html.escape(t, quote=True)


def thai_date(iso):
    y, m, d = (int(x) for x in iso.split('-'))
    return f'{d} {TH_MONTHS[m - 1]} {y + 543}'


def prepare(src, news_id, boxes):
    from PIL import Image  # ต้องใช้ venv ที่ติดตั้ง Pillow
    im = Image.open(src).convert('RGB')
    for box in boxes:
        x, y, w, h = (int(float(v)) for v in box.split(','))
        region = im.crop((x, y, x + w, y + h))
        small = region.resize((max(1, w // 14), max(1, h // 14)), Image.BILINEAR)
        im.paste(small.resize((w, h), Image.NEAREST), (x, y))
    if im.width > 540:
        im = im.resize((540, round(im.height * 540 / im.width)), Image.LANCZOS)
    out = os.path.join(ROOT, 'assets', 'img', 'news', f'{news_id}.webp')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.save(out, 'WEBP', quality=80, method=6)
    print('saved', os.path.relpath(out, ROOT), im.size)


def render():
    items = json.load(open(NEWS_JSON, encoding='utf-8'))[:MAX_ITEMS]
    s = open(INDEX, encoding='utf-8').read()

    slides, dots = [], []
    for it in items:
        img = it['image']
        slides.append(f'''                <figure class="hero-slider__slide hero-slider__slide--news" aria-hidden="true">
                  <div class="hero-news__media"><img src="assets/img/{esc(img)}.webp" alt="{esc(it['alt'])}" loading="lazy" decoding="async" style="object-position: {esc(it.get('focus', '50% 50%'))}"></div>
                  <figcaption class="hero-news__body">
                    <span class="hero-news__tag">{FB_ICON}อัปเดตจากเพจ · {thai_date(it['date'])}</span>
                    <strong class="hero-news__title">{esc(it['title'])}</strong>
                    <span class="hero-news__text">{esc(it['text'])}</span>
                    <a class="hero-news__link" href="{esc(it['url'])}" target="_blank" rel="noopener">ดูโพสต์บน Facebook →</a>
                  </figcaption>
                </figure>''')
        dots.append(f'''                <button class="hero-slider__dot" type="button" role="tab" aria-selected="false" aria-label="ข่าวจากเพจ: {esc(it['title'])}" data-slide-to="0"></button>''')

    def put(text, name, body):
        pat = re.compile(r'(<!-- %s:START -->\n).*?(\s*<!-- %s:END -->)' % (name, name), re.S)
        if not pat.search(text):
            sys.exit(f'ไม่พบตัวคั่น {name} ใน index.html')
        return pat.sub(lambda m: m.group(1) + body + m.group(2), text, count=1)

    s = put(s, 'NEWS-SLIDES', '\n'.join(slides))
    s = put(s, 'NEWS-DOTS', '\n'.join(dots))

    # เรียงเลข data-slide-to ของจุดทั้งหมดใหม่ให้ตรงลำดับสไลด์
    counter = iter(range(1000))
    s = re.sub(r'(class="hero-slider__dot[^"]*"[^>]*data-slide-to=")\d+(")', lambda m: m.group(1) + str(next(counter)) + m.group(2), s)
    open(INDEX, 'w', encoding='utf-8').write(s)
    print(f'rendered {len(items)} news slides')


if __name__ == '__main__':
    if len(sys.argv) >= 2 and sys.argv[1] == 'render':
        render()
    elif len(sys.argv) >= 4 and sys.argv[1] == 'prepare':
        boxes = [sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == '--blur']
        prepare(sys.argv[2], sys.argv[3], boxes)
    else:
        print(__doc__)
        sys.exit(1)
