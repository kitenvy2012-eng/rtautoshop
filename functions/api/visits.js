// ตัวนับผู้เข้าชมเว็บไซต์ RT Autoshop สถานีบางพลี (Cloudflare Pages Function + D1)
// เก็บเฉพาะ "ตัวเลขรวมรายวัน" และ "ยอดรวมทั้งหมด" — ไม่ใช้คุกกี้ ไม่บันทึก IP หรือข้อมูลที่ระบุตัวตน
//   GET  /api/visits  -> อ่านตัวเลข { today, total }
//   POST /api/visits  -> นับเพิ่ม 1 (เรียกครั้งเดียวต่อแท็บ) แล้วคืนตัวเลขล่าสุด
// ต้องผูกฐานข้อมูล D1 ชื่อ binding "STATS" ใน Cloudflare Pages > Settings > Bindings

const BOT_RE = /bot|crawl|spider|slurp|bingpreview|headless|lighthouse|pagespeed|facebookexternalhit|embedly|monitor|curl|wget|python|httpclient|node-fetch|axios|go-http/i;
const ALLOWED_HOSTS = ['rtautoshopthailand.com', 'www.rtautoshopthailand.com', 'rtautoshop.pages.dev', 'localhost', '127.0.0.1'];

function bangkokDay() {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10); // วันที่ตามเวลาไทย
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}

function isAllowedOrigin(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return false;
  try {
    const host = new URL(origin).hostname;
    return ALLOWED_HOSTS.includes(host) || host.endsWith('.rtautoshop.pages.dev');
  } catch (e) {
    return false;
  }
}

async function ensureTable(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS visits (day TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0)').run();
}

async function withTable(db, fn) {
  try {
    return await fn();
  } catch (e) {
    if (/no such table/i.test(String(e && e.message))) {
      await ensureTable(db);
      return fn();
    }
    throw e;
  }
}

async function readCounts(db, day) {
  const { results } = await db
    .prepare("SELECT day, count FROM visits WHERE day IN (?1, 'total')")
    .bind(day)
    .all();
  let today = 0;
  let total = 0;
  for (const row of results || []) {
    if (row.day === 'total') total = Number(row.count) || 0;
    else today = Number(row.count) || 0;
  }
  return { today, total };
}

export async function onRequestGet({ env }) {
  if (!env.STATS) return json({ error: 'not_configured' }, 503);
  try {
    const counts = await withTable(env.STATS, () => readCounts(env.STATS, bangkokDay()));
    return json(counts);
  } catch (e) {
    return json({ error: 'unavailable' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.STATS) return json({ error: 'not_configured' }, 503);
  const db = env.STATS;
  const day = bangkokDay();
  const ua = request.headers.get('User-Agent') || '';
  const countable = Boolean(ua) && !BOT_RE.test(ua) && isAllowedOrigin(request);
  try {
    const counts = await withTable(db, async () => {
      if (countable) {
        await db.batch([
          db.prepare('INSERT INTO visits (day, count) VALUES (?1, 1) ON CONFLICT(day) DO UPDATE SET count = count + 1').bind(day),
          db.prepare("INSERT INTO visits (day, count) VALUES ('total', 1) ON CONFLICT(day) DO UPDATE SET count = count + 1"),
        ]);
      }
      return readCounts(db, day);
    });
    return json({ ...counts, counted: countable });
  } catch (e) {
    return json({ error: 'unavailable' }, 500);
  }
}
