#!/usr/bin/env python3
"""สร้างหน้าแยกตามบริการ/รุ่นรถ ของเว็บ RT Autoshop สถานีบางพลี

ดึงส่วนหัว/ท้าย/แบนเนอร์คุกกี้ และรูปผลงานจริงจาก index.html แล้วสร้างไฟล์
  /<slug>/index.html  สำหรับแต่ละหน้า
พร้อมอัปเดต sitemap.xml ให้ตรงกัน

วิธีใช้ (หลังแก้ index.html หรือเพิ่มรูปผลงาน):  python3 scripts/build_pages.py
"""
import html
import json
import os
import re
import subprocess
from urllib.parse import quote
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://rtautoshopthailand.com/'
LINE = 'https://line.me/ti/p/~rtauto2511'
TEL = 'tel:0800643030'
REVIEW = 'https://search.google.com/local/writereview?placeid=ChIJjywNC-hdHTERQaJJ4csGgTk'
TODAY = date.today().isoformat()

PAGES = [
    {
        'slug': 'truck-bed-covers',
        'short': 'ฝาปิดกระบะ & หลังคาแครี่บอย',
        'h1': 'ฝาปิดกระบะ & หลังคาแครี่บอย บางพลี',
        'title': 'ฝาปิดกระบะ บางพลี - RealTruck, Mountain Top, MAXLINER, Top Up | RT Autoshop สถานีบางพลี',
        'desc': 'ติดตั้งฝาปิดกระบะ บางพลี สมุทรปราการ แบบม้วน RealTruck, Mountain Top แบบยกเปิด Top Up, MAXLINER และหลังคาแครี่บอย มีของสต็อกที่ร้าน ดูรูปผลงานจริง {n} ภาพ โทร 080-064-3030',
        'lead': 'รับติดตั้งฝาปิดกระบะทั้งแบบม้วนและแบบยกเปิด รวมถึงหลังคาแครี่บอย สำหรับกระบะทุกยี่ห้อ ร้านเป็นตัวแทนจำหน่าย MAXLINER อย่างเป็นทางการ และมีฝาปิดกระบะ RealTruck กับ Mountain Top สต็อกไว้ที่ร้านจำนวนมาก ไม่ต้องรอนาน',
        'points': [
            'ฝาปิดแบบม้วน RealTruck และ Mountain Top',
            'ฝาปิดแบบยกเปิด Top Up',
            'MAXLINER — ร้านเป็นตัวแทนจำหน่ายอย่างเป็นทางการ',
            'หลังคาแครี่บอย (CARRYBOY)',
            'ติดตั้งและเก็บงานโดยทีมช่างประสบการณ์กว่า 10 ปี',
        ],
        'service': 'ติดตั้งฝาปิดกระบะและหลังคาแครี่บอย',
        'gallery_title': 'ผลงานติดตั้งฝาปิดกระบะจริงจากหน้าร้าน',
        'hero': 'work-24',
        'cats': ['cover'],
        'builds': [],
    },
    {
        'slug': 'offroad-hamer',
        'short': 'กันชนเหล็ก HAMER & ออฟโรด',
        'h1': 'กันชนเหล็ก HAMER & ชุดแต่งออฟโรด บางพลี',
        'title': 'กันชนเหล็ก HAMER บางพลี - แต่งออฟโรด วินช์ แร็คหลังคา สน็อร์เกิล | RT Autoshop สถานีบางพลี',
        'desc': 'ติดตั้งกันชนเหล็ก HAMER บางพลี สมุทรปราการ พร้อมวินช์ Hamer Force 12 แร็คหลังคา Flatrack สน็อร์เกิล และไฟ STEDI แต่งออฟโรดครบในร้านเดียว ดูผลงานจริง โทร 080-064-3030',
        'lead': 'จัดชุดแต่งสายลุยครบในร้านเดียว ตั้งแต่กันชนหน้า-หลังเหล็ก HAMER วินช์ แร็คหลังคา สน็อร์เกิล ไปจนถึงไฟสปอตไลท์ สำหรับสายแคมป์ปิ้ง สายป่า สายเขา ติดตั้งโดยทีมช่างประสบการณ์กว่า 10 ปี',
        'points': [
            'กันชนหน้า-หลังเหล็ก HAMER พร้อมแผ่นกันแคร้งสีแดงและห่วงลาก เลือกทรงตรงรุ่นรถ',
            'วินช์หน้า Hamer Force 12 หัวบอลลากจูง ห่วงโอเมก้า',
            'แร็คหลังคา Flatrack และโรลบาร์',
            'สน็อร์เกิลและแผ่นกันกระแทกใต้ท้อง',
            'ไฟสปอตไลท์ Stedi Type-X Spot และไฟ Hamer RUBY บนหลังคา',
        ],
        'service': 'ติดตั้งกันชนเหล็กและชุดแต่งออฟโรด HAMER',
        'gallery_title': 'ผลงานแต่งสายลุยจริงจากหน้าร้าน',
        'hero': 'work-04',
        'match': r'HAMER|กันชน|โรลบาร์|วินช์|แร็ค',
        'builds': ['build-raptor', 'build-dmax'],
    },
    {
        'slug': 'ford',
        'short': 'Ford Ranger / Raptor / Everest',
        'h1': 'แต่งรถ Ford Ranger, Ranger Raptor & Everest บางพลี',
        'title': 'แต่งรถ Ford Ranger Raptor, Everest บางพลี - ชุดแต่ง HAMER หน้ามัสแตง | RT Autoshop สถานีบางพลี',
        'desc': 'รวมผลงานแต่ง Ford Ranger Raptor, Ranger Next-Gen และ Everest ที่ RT Autoshop สถานีบางพลี ชุดแต่ง HAMER เต็มลำ หน้ามัสแตง ชุดแปลง Raptor (XL+ ไม่ต้องเปลี่ยนไฟหน้า) โทร 080-064-3030',
        'lead': 'รวมผลงานแต่ง Ford จากหน้าร้าน ทั้ง Ranger Raptor V6 สาย Overland ชุดแต่ง HAMER เต็มลำ, Ranger Next-Gen แปลงหน้ามัสแตงลุคแร็พเตอร์ และ Everest แต่งสปอร์ตหน้ามัสแตงโทนเหลือง-ดำ',
        'points': [
            'ชุดแต่ง Raptor สำหรับ Ford Ranger Next-Gen XL+ แบบไม่ต้องเปลี่ยนไฟหน้า',
            'กระจังหน้ามัสแตงไฟสี และกระจังหน้า FORD ตัวใหญ่',
            'กันชนเหล็ก HAMER วินช์ แร็คหลังคา และไฟ STEDI สำหรับสายลุย',
            'ชุดสเกิร์ตรอบคัน โป่งล้อ และบันไดข้าง',
            'หลังคาแครี่บอยทรงสูงและฝาปิดกระบะ',
        ],
        'service': 'แต่งรถ Ford Ranger, Ranger Raptor และ Everest',
        'gallery_title': 'ผลงานแต่ง Ford จริงจากหน้าร้าน',
        'hero': 'work-03',
        'cats': ['ford'],
        'builds': ['build-raptor', 'build-everest', 'build-ranger'],
    },
    {
        'slug': 'toyota-hilux-travo',
        'short': 'Toyota Hilux Travo',
        'h1': 'แต่ง Toyota Hilux Travo บางพลี — ฝาปิดกระบะ & โรลบาร์',
        'title': 'แต่ง Toyota Hilux Travo บางพลี - ฝาปิดกระบะม้วน โรลบาร์ HAMER | RT Autoshop สถานีบางพลี',
        'desc': 'รวมผลงานแต่ง Toyota Hilux Travo ที่ RT Autoshop สถานีบางพลี ฝาปิดกระบะม้วนหลายสีตัวรถ โรลบาร์ HAMER ติดตั้งโดยทีมช่างประสบการณ์กว่า 10 ปี ดูรูปผลงานจริง {n} ภาพ โทร 080-064-3030',
        'lead': 'รวมผลงานแต่ง Toyota Hilux Travo จากหน้าร้าน ส่วนใหญ่เป็นงานฝาปิดกระบะแบบม้วนบนรถหลายสี และโรลบาร์เหล็ก HAMER ดูรูปจริงก่อนตัดสินใจ แล้วส่งรุ่นรถมาเช็คราคาทาง LINE ได้เลย',
        'points': [
            'ฝาปิดกระบะแบบม้วน RealTruck และ Mountain Top',
            'เลือกได้ทั้ง MAXLINER, ฝาปิดแบบยกเปิด Top Up และหลังคาแครี่บอย',
            'โรลบาร์เหล็ก HAMER',
            'กันชนเหล็ก ไฟสปอตไลท์ และชุดแต่งอื่นตามสไตล์ที่ต้องการ',
        ],
        'service': 'แต่งรถ Toyota Hilux Travo',
        'gallery_title': 'ผลงานแต่ง Hilux Travo จริงจากหน้าร้าน',
        'hero': 'work-64',
        'cats': ['travo'],
        'builds': [],
    },
    {
        'slug': 'riddara-rd6-ev',
        'short': 'Riddara RD6 EV & SUV',
        'h1': 'แต่งกระบะไฟฟ้า Riddara RD6 EV & SUV บางพลี',
        'title': 'แต่ง Riddara RD6 EV บางพลี - ฝาปิดกระบะ โรลบาร์ บันไดข้างไฟฟ้า | RT Autoshop สถานีบางพลี',
        'desc': 'รับแต่งกระบะไฟฟ้า Riddara RD6 EV และ SUV อย่าง GWM Tank 300, Toyota FJ ที่ RT Autoshop สถานีบางพลี ฝาปิดกระบะ โรลบาร์ ชุดแต่งรอบคัน บันไดข้างไฟฟ้า กันชน HAMER โทร 080-064-3030',
        'lead': 'รับแต่งกระบะไฟฟ้ารุ่นใหม่อย่าง Riddara RD6 EV รวมถึง SUV อย่าง GWM Tank 300 และ Toyota FJ ด้วยอุปกรณ์ตรงรุ่น ทั้งฝาปิดกระบะ โรลบาร์ ชุดแต่งรอบคัน บันไดข้างไฟฟ้า และกันชนเหล็ก HAMER',
        'points': [
            'Riddara RD6 EV: ฝาปิดกระบะม้วน โรลบาร์ และชุดสเกิร์ตรอบคัน',
            'GWM Tank 300: บันไดข้างไฟฟ้าพร้อมไฟ LED ใต้ท้อง',
            'Toyota FJ: กันชนเหล็ก HAMER แผ่นกันแคร้งสีแดง และแร็คหลังคา',
            'มีลูกค้านำรถป้ายแดงเข้ามาติดตั้งตั้งแต่ออกรถ',
        ],
        'service': 'แต่งกระบะไฟฟ้า Riddara RD6 EV และ SUV',
        'gallery_title': 'ผลงานแต่ง EV & SUV จริงจากหน้าร้าน',
        'hero': 'work-66',
        'cats': ['ev'],
        'builds': [],
    },
    {
        'slug': 'isuzu-d-max',
        'short': 'Isuzu D-Max 4x4',
        'h1': 'แต่ง Isuzu D-Max 4x4 บางพลี — กันชนเหล็ก HAMER หน้า-หลัง',
        'title': 'แต่ง Isuzu D-Max 4x4 บางพลี - กันชนเหล็ก HAMER หน้า-หลัง | RT Autoshop สถานีบางพลี',
        'desc': 'ผลงานแต่ง Isuzu D-Max 4x4 ป้ายแดงสายลุยที่ RT Autoshop สถานีบางพลี กันชนหน้า-หลังเหล็ก HAMER แผ่นกันแคร้งสีแดง ห่วงลาก โป่งล้อ ล้อ-ยางออฟโรด โทร 080-064-3030',
        'lead': 'ออกรถป้ายแดงมาปุ๊บ เข้าสถานีบางพลีจับแต่งออฟโรดเต็มระบบทันที เก็บระยะเนี๊ยบ แข็งแรง ใช้งานลุยได้จริง',
        'points': [
            'กันชนหน้าเหล็ก HAMER พร้อมแผ่นกันแคร้งสีแดงและห่วงลากแดงคู่หน้า',
            'กันชนท้ายเหล็ก HAMER พร้อมจุดลากจูง',
            'โป่งล้อดำด้าน และล้อ-ยางออฟโรด',
            'ฝาปิดกระบะ แร็คหลังคา และไฟสปอตไลท์เพิ่มได้ตามการใช้งาน',
        ],
        'service': 'แต่งรถ Isuzu D-Max 4x4',
        'gallery_title': 'รูปผลงานแต่ง D-Max เพิ่มเติม',
        'hero': 'work-53',
        'cats': ['dmax'],
        'builds': ['build-dmax'],
    },
]


def read(path):
    with open(os.path.join(ROOT, path), encoding='utf-8') as f:
        return f.read()


def write(path, text):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, 'w', encoding='utf-8') as f:
        f.write(text)


def lastmod(path):
    """วันที่ไฟล์เปลี่ยนจริง (Google เชื่อ <lastmod> เฉพาะเมื่อแม่นยำ):
    ยังไม่ commit = วันนี้, ไม่งั้นใช้วันที่ commit ล่าสุดของไฟล์นั้น"""
    def git(*args):
        return subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    if git('status', '--porcelain', '--', path):
        return TODAY
    return git('log', '-1', '--format=%cs', '--', path) or TODAY


def esc(text):
    return html.escape(text, quote=True)


def abs_assets(text):
    """แปลงลิงก์ assets/... ให้เป็น /assets/... เพื่อใช้ในโฟลเดอร์ย่อย"""
    return re.sub(r'(["\s,(])assets/', r'\1/assets/', text)


def abs_hash_links(text):
    text = text.replace('href="#top"', 'href="/"')
    return re.sub(r'href="#([\w-]+)"', r'href="/#\1"', text)


def block(src, start, end, include_end=True):
    i = src.index(start)
    j = src.index(end, i)
    return src[i:j + (len(end) if include_end else 0)]


def img_url(name, size=''):
    return f'/assets/img/{name}{size}.webp'


def has(name, size):
    return os.path.exists(os.path.join(ROOT, 'assets/img', f'{name}{size}.webp'))


def og_image(slug, hero):
    """ทำรูปปก .jpg สำหรับแชร์ลง LINE/Facebook (บางแอปไม่รองรับ .webp)"""
    out = f'assets/img/og/{slug}.jpg'
    full = os.path.join(ROOT, out)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    if not os.path.exists(full):
        subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '82', '--resampleWidth', '1200',
                        os.path.join(ROOT, f'assets/img/{hero}.webp'), '--out', full],
                       check=True, capture_output=True)
    return BASE + out


def main():
    src = read('index.html')

    css_ver = re.search(r'assets/css/style\.css\?v=(\d+)', src).group(1)
    fonts = re.search(r'<link href="https://fonts\.googleapis\.com/css2[^>]+>', src).group(0)
    # แถบประกาศวันหยุด (ถ้ามีใน index.html) ให้ขึ้นทุกหน้าเหมือนกัน
    notice = block(src, '<aside class="holiday"', '<!-- /HOLIDAY NOTICE -->') if '<aside class="holiday"' in src else ''
    nav = abs_hash_links(abs_assets(block(src, '<header class="nav"', '</header>')))
    cta = abs_hash_links(abs_assets(block(src, '<!-- FINAL CTA', '</section>')))
    footer = abs_assets(block(src, '<footer class="footer">', '</footer>'))
    tail = abs_hash_links(abs_assets(block(src, '<!-- BRAND & MODEL TICKER -->', '</html>')))

    tiles = re.findall(r'(<li class="tile" data-cats="([^"]+)">(.*?)</li>)', src, re.S)
    builds = {m.group(1): m.group(0) for m in re.finditer(r'<article class="build[^"]*" id="([\w-]+)">.*?</article>', src, re.S)}

    def tile_text(body):
        return html.unescape(re.sub(r'<[^>]+>', ' ', body)) + ' ' + ' '.join(re.findall(r'(?:alt|data-caption)="([^"]*)"', body))

    m = re.search(r'<span class="holiday-note"[^>]*>[^<]*</span>', src)
    holiday_note = ' ' + m.group(0) if m else ''

    links = [(p['slug'], p['short']) for p in PAGES]
    sitemap_pages = []

    for p in PAGES:
        slug, url = p['slug'], f"{BASE}{p['slug']}/"
        cta_page = cta.replace(quote(BASE, safe=''), quote(url, safe=''))
        build_html = [builds[b] for b in p['builds']]
        build_imgs = set(re.findall(r'href="assets/img/(?:wm/rtautoshop-)?(work-\d+)\.(?:webp|jpg)', ''.join(build_html)))

        chosen = []
        for full, cats, body in tiles:
            name = re.search(r'href="assets/img/(?:wm/rtautoshop-)?(work-\d+)\.(?:webp|jpg)', body).group(1)
            if name in build_imgs:
                continue
            ok = any(c in cats.split() for c in p.get('cats', []))
            if p.get('match') and re.search(p['match'], tile_text(body)):
                ok = True
            if ok:
                chosen.append((name, full))

        tiles_html = '\n'.join(
            '            ' + abs_assets(full.replace('<h4 class="tile__title">', '<h3 class="tile__title">').replace('</h4>', '</h3>'))
            for _, full in chosen)
        builds_html = '\n\n'.join(abs_assets(b) for b in build_html)
        photo_names = [n for n, _ in chosen] + sorted(build_imgs)
        n_photos = len(photo_names)

        hero = p['hero']
        hero_src = img_url(hero, '-960') if has(hero, '-960') else img_url(hero)
        srcset = ', '.join(f'{img_url(hero, s)} {w}w' for s, w in (('-480', 480), ('-960', 960)) if has(hero, s))
        og = og_image(slug, hero)
        desc = p['desc'].replace('{n}', str(n_photos))
        title = p['title']

        points = '\n'.join(f'            <li>{esc(t)}</li>' for t in p['points'])
        related = '\n'.join(
            f'            <li><a href="/{s}/">{esc(label)}</a></li>' for s, label in links if s != slug)

        ld = {
            '@context': 'https://schema.org',
            '@graph': [
                {
                    '@type': 'CollectionPage', '@id': url + '#webpage', 'url': url, 'name': title,
                    'description': desc, 'inLanguage': 'th-TH',
                    'isPartOf': {'@id': BASE + '#website'}, 'about': {'@id': BASE + '#store'},
                    'primaryImageOfPage': {'@type': 'ImageObject', 'url': og},
                    'breadcrumb': {'@id': url + '#breadcrumb'},
                },
                {
                    '@type': 'BreadcrumbList', '@id': url + '#breadcrumb',
                    'itemListElement': [
                        {'@type': 'ListItem', 'position': 1, 'name': 'หน้าแรก', 'item': BASE},
                        {'@type': 'ListItem', 'position': 2, 'name': p['short'], 'item': url},
                    ],
                },
                {
                    '@type': 'Service', 'name': p['service'], 'url': url,
                    'image': [f'{BASE}assets/img/wm/rtautoshop-{n}.jpg' for n in photo_names[:6]],
                    'areaServed': ['บางพลี', 'สมุทรปราการ', 'กรุงเทพมหานคร'],
                    'provider': {
                        '@type': 'AutoPartsStore', '@id': BASE + '#store', 'name': 'RT Autoshop สถานีบางพลี',
                        'url': BASE, 'telephone': '+66800643030',
                        'image': BASE + 'assets/img/cover-storefront.jpg',
                        'address': {
                            '@type': 'PostalAddress', 'streetAddress': '55/11 ตึกนายโจ หมู่ 7 ซอยอยู่ดี ต.บางโฉลง',
                            'addressLocality': 'บางพลี', 'addressRegion': 'สมุทรปราการ', 'postalCode': '10540',
                            'addressCountry': 'TH',
                        },
                    },
                },
            ],
        }
        ld_json = '\n'.join('  ' + line for line in json.dumps(ld, ensure_ascii=False, indent=2).split('\n'))

        builds_section = ''
        if build_html:
            builds_section = f'''
    <section class="section section--asphalt" aria-labelledby="builds-title">
      <div class="wrap">
        <div class="section__head">
          <h2 class="section__title" id="builds-title">ผลงานเด่น</h2>
        </div>

{builds_html}
      </div>
    </section>
'''
        gallery_section = ''
        if chosen:
            gallery_section = f'''
    <section class="section section--dark" aria-labelledby="gallery-title">
      <div class="wrap">
        <div class="section__head section__head--row">
          <div>
            <h2 class="section__title" id="gallery-title">{esc(p['gallery_title'])}</h2>
          </div>
          <p class="section__intro section__intro--dark">ทุกคันติดตั้งและส่งมอบจริงที่สถานีบางพลี แตะที่รูปเพื่อขยายดูรายละเอียด</p>
        </div>
        <ul class="more__grid">
{tiles_html}
        </ul>
      </div>
    </section>
'''

        page = f'''<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(desc)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <meta name="theme-color" content="#0b0d11">
  <link rel="canonical" href="{url}">
  <link rel="alternate" hreflang="th" href="{url}">

  <meta property="og:type" content="website">
  <meta property="og:url" content="{url}">
  <meta property="og:title" content="{esc(title)}">
  <meta property="og:description" content="{esc(desc)}">
  <meta property="og:image" content="{og}">
  <meta property="og:site_name" content="RT Autoshop สถานีบางพลี">
  <meta property="og:locale" content="th_TH">
  <meta name="twitter:card" content="summary_large_image">

  <link rel="icon" href="/assets/img/favicon.svg?v=2" type="image/svg+xml">
  <link rel="icon" href="/assets/img/favicon-48.png" type="image/png" sizes="48x48">
  <link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  {fonts}
  <link rel="stylesheet" href="/assets/css/style.css?v={css_ver}">

  <script type="application/ld+json">
{ld_json}
  </script>
</head>
<body class="subpage">
  <a class="skip-link" href="#main">ข้ามไปเนื้อหาหลัก</a>

  <!-- สร้างอัตโนมัติจาก scripts/build_pages.py — แก้ข้อความที่ไฟล์นั้น แล้วรันใหม่ -->
  {notice}
  {nav}

  <main id="main">
    <nav class="crumbs" aria-label="ตำแหน่งหน้า">
      <ol class="wrap crumbs__list">
        <li><a href="/">หน้าแรก</a></li>
        <li aria-current="page">{esc(p['short'])}</li>
      </ol>
    </nav>

    <section class="section section--dark page-hero" aria-labelledby="page-title">
      <div class="wrap page-hero__grid">
        <div class="page-hero__copy">
          <h1 class="page-hero__title" id="page-title">{esc(p['h1'])}</h1>
          <p class="page-hero__lead">{esc(p['lead'])}</p>
          <ul class="page-hero__points">
{points}
          </ul>
          <div class="page-hero__actions">
            <a class="btn btn--sign" href="{LINE}" target="_blank" rel="noopener"><span>เช็คราคาทาง LINE</span></a>
            <a class="btn btn--ghost" href="{TEL}"><span>โทร 080-064-3030</span></a>
          </div>
        </div>
        <figure class="page-hero__media">
          <img src="{hero_src}" srcset="{srcset}" sizes="(max-width: 960px) 100vw, 560px" alt="{esc(p['h1'])} ผลงานจริงที่ RT Autoshop สถานีบางพลี" width="960" height="640" fetchpriority="high" decoding="async">
        </figure>
      </div>
    </section>
{builds_section}{gallery_section}
    <section class="section section--concrete" aria-labelledby="visit-title">
      <div class="wrap page-visit">
        <div>
          <h2 class="section__title" id="visit-title">แวะมาที่ร้าน</h2>
          <dl class="details">
            <div class="detail"><dt>ที่อยู่</dt><dd>55/11 ตึกนายโจ หมู่ 7 ซอยอยู่ดี ต.บางโฉลง อ.บางพลี จ.สมุทรปราการ 10540 (ซอยสุขแก้ว/มัณฑนา ถนนเทพรัตน ใกล้ ม.หัวเฉียว)</dd></div>
            <div class="detail"><dt>เวลาทำการ</dt><dd>เปิดทุกวัน 09:00–18:00 น.{holiday_note}</dd></div>
            <div class="detail"><dt>โทร</dt><dd><a href="tel:0800643030">080-064-3030</a> (ป๋าไพโรจน์) · <a href="tel:0808258336">080-825-8336</a></dd></div>
            <div class="detail"><dt>LINE</dt><dd><a href="{LINE}" target="_blank" rel="noopener">rtauto2511</a></dd></div>
          </dl>
          <div class="contact__actions">
            <a class="btn btn--sign" href="https://www.google.com/maps/dir/?api=1&amp;destination=13.627017%2C100.7596392" target="_blank" rel="noopener"><span>นำทางด้วย Google Maps</span></a>
            <a class="btn btn--ghost" href="{REVIEW}" target="_blank" rel="noopener"><span>เขียนรีวิวให้ร้านบน Google</span></a>
          </div>
        </div>
        <nav class="topic-links" aria-label="ดูผลงานหมวดอื่น">
          <p class="topic-links__label">ดูผลงานหมวดอื่น</p>
          <ul class="topic-links__list">
{related}
            <li><a href="/#gallery">ผลงานทั้งหมด</a></li>
          </ul>
        </nav>
      </div>
    </section>

    {cta_page}
  </main>

  {footer}

{tail}
'''
        write(f'{slug}/index.html', page)
        sitemap_pages.append((url, photo_names, lastmod(f'{slug}/index.html')))
        print(f'{slug}: {len(chosen)} tiles + {len(build_html)} builds ({n_photos} photos)')

    # ---------- sitemap.xml ----------
    home_imgs = []
    for m in re.finditer(r'(?:src|href)="(assets/img/[^"?]+\.(?:webp|jpg))', src):
        u = re.sub(r'-(480|960)\.webp$', '.webp', m.group(1))
        wm_m = re.match(r'^assets/img/(?:wm/rtautoshop-)?(work-\d+)\.(?:webp|jpg)$', u)
        if wm_m:
            wm_candidate = f'assets/img/wm/rtautoshop-{wm_m.group(1)}.jpg'
            if os.path.exists(os.path.join(ROOT, wm_candidate)):
                u = wm_candidate
        if 'brands/' not in u and u not in home_imgs and os.path.exists(os.path.join(ROOT, u)):
            home_imgs.append(u)
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
           '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
           '  <url>', f'    <loc>{BASE}</loc>', f'    <lastmod>{lastmod("index.html")}</lastmod>', '    <priority>1.0</priority>']
    out += [f'    <image:image><image:loc>{BASE}{u}</image:loc></image:image>' for u in home_imgs]
    out.append('  </url>')
    for url, names, mod in sitemap_pages:
        out += ['  <url>', f'    <loc>{url}</loc>', f'    <lastmod>{mod}</lastmod>', '    <priority>0.8</priority>']
        out += [f'    <image:image><image:loc>{BASE}assets/img/wm/rtautoshop-{n}.jpg</image:loc></image:image>' for n in names]
        out.append('  </url>')
    out += ['</urlset>', '']
    write('sitemap.xml', '\n'.join(out))
    print('sitemap.xml:', 1 + len(sitemap_pages), 'urls')


if __name__ == '__main__':
    main()
