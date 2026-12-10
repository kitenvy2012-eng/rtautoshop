# RT Autoshop สถานีบางพลี — เว็บไซต์

เว็บ static (HTML/CSS/JS ล้วน ไม่มีขั้นตอน build) ของร้านประดับยนต์ RT Autoshop สถานีบางพลี

## ระบบที่เชื่อมกันอยู่

| ส่วน | รายละเอียด |
|---|---|
| โค้ด | GitHub `kitenvy2012-eng/rtautoshop` (public) branch `main` — `gh` CLI login ไว้แล้ว |
| โฮสต์ | Cloudflare Pages โปรเจกต์ `rtautoshop` เชื่อม GitHub: **push ขึ้น `main` = deploy production** (~1 นาที) |
| โดเมน | https://rtautoshopthailand.com (www → 301 ไปโดเมนหลัก), สำรอง `rtautoshop.pages.dev` (noindex ผ่าน `_headers`) |
| Functions | `functions/api/visits.js` = ตัวนับผู้เข้าชม (Pages Function + D1 binding ตั้งในแดชบอร์ด Cloudflare) |
| Analytics | Cloudflare Web Analytics (Cloudflare แทรกสคริปต์ beacon ให้เองตอนเสิร์ฟ ไม่ต้องใส่ในโค้ด) |
| Google | Search Console property แบบโดเมน `sc-domain:rtautoshopthailand.com` (ยืนยันนอกรีโป ไม่มี meta tag ในโค้ด) ส่ง `sitemap.xml` แล้ว Google เลิกรับ sitemap ping จึงพึ่ง `<lastmod>` |
| Bing ฯลฯ | IndexNow — ไฟล์คีย์ `25ebce47582feaf9bfd7ead3edb3a539.txt` ที่ root **ห้ามลบ/ย้าย** `scripts/deploy.py` ส่ง URL ที่เปลี่ยนให้อัตโนมัติ |
| Netlify | มิเรอร์เก่า (noindex ผ่าน `netlify.toml`) ไม่ได้ deploy อัตโนมัติ |

root ของรีโป = โฟลเดอร์ที่เว็บเสิร์ฟ ไฟล์ทุกไฟล์ที่ commit จะเปิดดูได้บนเว็บ — ห้าม commit ความลับ (token, รหัสผ่าน, ข้อมูลลูกค้า)

## ขั้นตอนแก้เว็บ → deploy

1. แก้ไฟล์ (`index.html`, `assets/…`, `content/news.json` ฯลฯ)
2. สร้างไฟล์ที่ได้จากสคริปต์ใหม่ตามที่แก้:
   - เพิ่ม/เปลี่ยนรูปผลงาน (`assets/img/work-*.webp`) → รัน `python3 scripts/watermark.py` เพื่อสร้างรูปติดลายน้ำ `assets/img/wm/rtautoshop-work-*.jpg` (ดูบนเว็บใสไม่มีลายน้ำ แต่คัดลอก/ดาวน์โหลดออกจะติดลายน้ำชื่อเว็บ)
   - แก้ `index.html` (เมนู/ฟุตเตอร์/CTA/รูปผลงาน) หรือ `PAGES` → `python3 scripts/build_pages.py` (สร้าง 6 หน้าบริการ/รุ่นรถ + `sitemap.xml`; lastmod = วันที่ไฟล์เปลี่ยนจริงตาม git)
   - ข่าวจากเพจ Facebook → แก้ `content/news.json` แล้ว `python3 scripts/news.py render` (เบลอป้ายทะเบียนในรูปก่อนเสมอ)
   - แก้ไฟล์ใน `assets/` ที่มีอยู่แล้ว → เพิ่มเลข `?v=` ที่ลิงก์ใน `index.html` (เช่น `style.css?v=12`, `main.js?v=10`) เพราะ `/assets/*` ถูก cache แบบ immutable 1 ปี แล้วรัน `build_pages.py` ให้หน้าย่อยได้เลขใหม่ด้วย
3. ดูตัวอย่างในเครื่อง: preview server `rtautoshop` ใน `.claude/launch.json` (http://127.0.0.1:8765 — `/api/visits` ใช้ไม่ได้ในเครื่อง)
4. commit แล้ว deploy:
   ```bash
   python3 scripts/deploy.py
   ```
   push → รอ check "Cloudflare Pages" บน GitHub → เทียบไฟล์บนเว็บจริงกับในเครื่อง → ส่ง IndexNow
   - `--dry-run` ดูก่อนว่าจะ deploy อะไร, `--no-indexnow` ไม่แจ้ง search engine
   - `--indexnow / /ford/` แจ้ง IndexNow อย่างเดียว
   - ถ้า deploy ล้มเหลว สคริปต์จะพิมพ์ลิงก์ logs ของ Cloudflare
5. ย้อนเวอร์ชัน: `git revert <commit>` แล้ว `python3 scripts/deploy.py`

## ดูรายงาน SEO

เปิดผ่าน Claude in Chrome (Chrome ของเจ้าของ login ไว้แล้ว ไม่มี API key ในเครื่อง):

- Search Console: `https://search.google.com/search-console/<หน้า>?resource_id=sc-domain:rtautoshopthailand.com`
  โดย `<หน้า>` = (ว่าง = ภาพรวม), `performance/search-analytics`, `index`, `sitemaps`
  ตรวจ URL ทีละหน้า: พิมพ์ URL ในช่อง "ตรวจสอบ URL" ด้านบน (ลิงก์ตรง `inspect?id=` ใช้ไม่ได้)
- รายงาน "การจัดทำดัชนี" ช้ากว่าความจริงหลายวัน — ถ้าจะรู้สถานะจริงของหน้าไหน ให้ใช้ ตรวจสอบ URL หรือค้น `site:rtautoshopthailand.com`
- Google Maps ของร้าน: `https://www.google.com/maps?cid=4143600604885393985` ("RT Auto shop สถานีบางพลี")
  JSON-LD `hasMap`/`sameAs` ใน `index.html` ชี้ไปที่ลิงก์นี้ — ณ 30 พ.ย. 2569 ยังไม่มีใครอ้างสิทธิ์ (claim) listing นี้ และช่องเว็บไซต์ยังเป็น facebook.com

## ข้อควรระวัง

- `ford/`, `isuzu-d-max/`, `offroad-hamer/`, `riddara-rd6-ev/`, `toyota-hilux-travo/`, `truck-bed-covers/` สร้างจาก `scripts/build_pages.py` — แก้ที่สคริปต์ ไม่ใช่แก้ HTML ตรง
- canonical / Open Graph / JSON-LD ใช้โดเมน `https://rtautoshopthailand.com` เสมอ
