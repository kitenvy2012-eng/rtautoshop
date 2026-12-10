#!/usr/bin/env python3
"""สร้างรูปผลงานเวอร์ชันติดลายน้ำ rtautoshopthailand.com ไว้ใน assets/img/wm/

ใช้สำหรับส่งให้ผู้ใช้เมื่อคัดลอก บันทึก ลาก หรือเปิดลิงก์รูปผลงานออกไป
ขณะที่หน้าเว็บยังคงแสดงรูปต้นฉบับแบบใสไม่มีลายน้ำ

วิธีใช้:
  python3 scripts/watermark.py                  # สร้าง/อัปเดตรูปผลงานทั้งหมด (work-01 .. work-NN)
  python3 scripts/watermark.py --force          # สร้างทับทุกรูปใหม่ทั้งหมด
  python3 scripts/watermark.py work-05 work-24  # สร้างเฉพาะรูปที่ระบุ
"""
import argparse
import glob
import math
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(ROOT, 'assets', 'img')
WM_DIR = os.path.join(IMG_DIR, 'wm')
WATERMARK_TEXT = 'rtautoshopthailand.com'

FONT_CANDIDATES = [
    '/System/Library/Fonts/Supplemental/DIN Alternate Bold.ttf',
    '/System/Library/Fonts/Supplemental/Arial Bold.ttf',
    '/System/Library/Fonts/Helvetica.ttc',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
]


def load_font(size):
    for path in FONT_CANDIDATES:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default()


def apply_watermark(img):
    """ใส่ลายน้ำชื่อเว็บแบบทแยงโปร่งบางทั่วภาพ + แถบมุมขวาล่าง"""
    base = img.convert('RGBA')
    w, h = base.size
    short_side = min(w, h)

    # 1) ลายน้ำทแยงโปร่งบางทั่วภาพ (กันครอปมุมทิ้ง แต่ยังเห็นรายละเอียดรถชัด)
    diag_size = max(18, int(short_side * 0.036))
    diag_font = load_font(diag_size)

    # สร้างผ้าใบใหญ่กว่าภาพเพื่อหมุนแล้วครอบคลุมทุกมุม
    diag_len = int(math.hypot(w, h)) + 200
    tile_layer = Image.new('RGBA', (diag_len, diag_len), (0, 0, 0, 0))
    draw = ImageDraw.Draw(tile_layer)

    bbox = draw.textbbox((0, 0), WATERMARK_TEXT, font=diag_font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]

    step_x = int(tw * 1.55)
    step_y = int(max(th * 5.2, short_side * 0.24))

    row = 0
    for y in range(0, diag_len, step_y):
        x_offset = (step_x // 2) if (row % 2 == 1) else 0
        for x in range(-step_x + x_offset, diag_len + step_x, step_x):
            # เงาเข้มจางๆ ให้ยังอ่านออกบนตัวรถสีขาว/สว่าง
            draw.text(
                (x + 1, y + 1),
                WATERMARK_TEXT,
                font=diag_font,
                fill=(0, 0, 0, 62),
            )
            # ตัวอักษรสีขาวโปร่งบาง ให้เห็นชัดบนรถสีดำ/มืด
            draw.text(
                (x, y),
                WATERMARK_TEXT,
                font=diag_font,
                fill=(255, 255, 255, 64),
            )
        row += 1

    rotated = tile_layer.rotate(26, resample=Image.Resampling.BICUBIC, expand=False)
    cx = (rotated.width - w) // 2
    cy = (rotated.height - h) // 2
    overlay = rotated.crop((cx, cy, cx + w, cy + h))

    # 2) แถบชื่อเว็บคมชัดมุมขวาล่าง (สไตล์ดาร์ก-ไทเทเนียมของร้าน)
    badge_size = max(16, int(short_side * 0.030))
    badge_font = load_font(badge_size)
    badge_draw = ImageDraw.Draw(overlay)

    bb = badge_draw.textbbox((0, 0), WATERMARK_TEXT, font=badge_font)
    bw = bb[2] - bb[0]
    bh = bb[3] - bb[1]
    pad_x = max(12, int(badge_size * 0.72))
    pad_y = max(7, int(badge_size * 0.42))
    margin = max(14, int(short_side * 0.024))

    box_w = bw + pad_x * 2
    box_h = bh + pad_y * 2
    x1 = w - margin - box_w
    y1 = h - margin - box_h
    x2 = w - margin
    y2 = h - margin
    radius = max(5, int(box_h * 0.22))

    # ลบลายน้ำทแยงที่ซ้อนอยู่หลังแถบมุมขวาล่างให้แถบคมเนี๊ยบ
    clear_pad = max(4, int(short_side * 0.005))
    badge_draw.rounded_rectangle(
        [x1 - clear_pad, y1 - clear_pad, x2 + clear_pad, y2 + clear_pad],
        radius=radius + 2,
        fill=(0, 0, 0, 0),
    )

    badge_draw.rounded_rectangle(
        [x1, y1, x2, y2],
        radius=radius,
        fill=(12, 14, 18, 178),
        outline=(255, 255, 255, 88),
        width=max(1, int(short_side * 0.0015)),
    )
    # เส้นเน้นสีแดง RT เล็กๆ ด้านซ้ายของแถบ
    accent_w = max(3, int(badge_size * 0.14))
    badge_draw.rounded_rectangle(
        [x1 + 3, y1 + 4, x1 + 3 + accent_w, y2 - 4],
        radius=2,
        fill=(220, 38, 38, 235),
    )

    tx = x1 + pad_x + 2 - bb[0]
    ty = y1 + (box_h - bh) / 2 - bb[1]
    badge_draw.text((tx, ty), WATERMARK_TEXT, font=badge_font, fill=(248, 250, 252, 238))

    out = Image.alpha_composite(base, overlay).convert('RGB')
    return out


def list_work_sources(targets=None):
    all_files = sorted(glob.glob(os.path.join(IMG_DIR, 'work-[0-9][0-9].webp')))
    if not targets:
        return all_files
    wanted = set(targets)
    matched = []
    for f in all_files:
        stem = os.path.splitext(os.path.basename(f))[0]
        if stem in wanted or os.path.basename(f) in wanted:
            matched.append(f)
    return matched


def main():
    parser = argparse.ArgumentParser(description='Generate watermarked portfolio images')
    parser.add_argument('names', nargs='*', help='Optional work image stems e.g. work-05 work-24')
    parser.add_argument('--force', action='store_true', help='Regenerate even if output is newer')
    parser.add_argument('--quality', type=int, default=82, help='JPEG quality (default: 82)')
    args = parser.parse_args()

    os.makedirs(WM_DIR, exist_ok=True)
    sources = list_work_sources(args.names)
    if not sources:
        sys.exit('ไม่พบไฟล์ work-*.webp ที่ตรงเงื่อนไข')

    done = 0
    skipped = 0
    total_bytes = 0
    for src in sources:
        stem = os.path.splitext(os.path.basename(src))[0]
        dst = os.path.join(WM_DIR, f'rtautoshop-{stem}.jpg')
        if not args.force and os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
            skipped += 1
            total_bytes += os.path.getsize(dst)
            continue
        with Image.open(src) as im:
            wm = apply_watermark(im)
            wm.save(dst, format='JPEG', quality=args.quality, optimize=True, progressive=True)
        size = os.path.getsize(dst)
        total_bytes += size
        done += 1

    print(f'watermark: generated={done}, skipped={skipped}, total={total_bytes / 1024 / 1024:.2f} MB')


if __name__ == '__main__':
    main()
