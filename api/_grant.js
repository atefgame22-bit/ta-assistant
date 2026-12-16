// ta-grant-v1 — shared helpers for زيكو's expanded grant (Teva, 2026-12-15 23:22–23:23 Cairo).
// Pure helpers (unit-tested) + room-storage helpers. Underscore file: no extra Vercel function.
import crypto from "crypto";

export const GRANT_MARK = "ta-grant-v1";

// ---------- pure: versioned pack naming ----------
export function sanitizeName(n) {
  return String(n || "").replace(/[^a-zA-Z0-9._-]/g, "_").replace(/\.{2,}/g, ".").slice(0, 120);
}
export function packBase(name) {
  let b = sanitizeName(name).replace(/\.(md|txt|json)$/i, "");
  b = b.replace(/_v\d+_ta$/i, "").replace(/_locked$/i, "");
  return b || "pack";
}
export function nextVersionName(existing, name) {
  const base = packBase(name);
  const re = new RegExp("^" + base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "_v(\\d+)_ta\\.(md|txt)$", "i");
  let max = 0;
  for (const e of existing || []) {
    const m = String(e).match(re);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return base + "_v" + (max + 1) + "_ta.md";
}

// ---------- pure: pre-publish checker ----------
export function checkVideo(m) {
  const items = [];
  const w = +m.width || 0, h = +m.height || 0, dur = +m.duration || 0;
  items.push({ key: "dims", label: "الأبعاد 1080×1920", pass: w === 1080 && h === 1920, value: w + "×" + h });
  items.push({ key: "dur", label: "المدة ~60 ثانية (55–65)", pass: dur >= 55 && dur <= 65, value: dur ? dur.toFixed(2) + "s" : "—" });
  const lufs = (m.lufs === null || m.lufs === undefined || isNaN(+m.lufs)) ? null : +m.lufs;
  items.push({ key: "lufs", label: "الصوت −16 LUFS (±1.5)", pass: lufs !== null && Math.abs(lufs + 16) <= 1.5, value: lufs === null ? "غير مقاس" : lufs.toFixed(2) });
  items.push({ key: "disclosure", label: "إفصاح الذكاء الاصطناعي في التغليف", pass: hasDisclosure(m.packaging || ""), value: hasDisclosure(m.packaging || "") ? "موجود" : "ناقص" });
  return { items, pass: items.every(i => i.pass) };
}
export function hasDisclosure(t) {
  const s = String(t || "");
  return /ذكاء\s*(?:ال)?اصطناعي|محتوى\s*مُولّ?د|AI[-\s]?generated|generated\s*by\s*AI|#AI\b/i.test(s);
}

// ---------- pure: rating signature ----------
export function ratingSig(secret, video, score, at) {
  return crypto.createHmac("sha256", secret || "zx").update("ta-rating:" + video + "|" + score + "|" + at).digest("hex");
}
export function ratingRecordName(video) {
  return "rating_" + sanitizeName(String(video || "").replace(/\.mp4$/i, "")) + ".json";
}
export function parseHubRating(messages, video) {
  // Amelia (sender Muse) posts: RATING9+ <filename>  — زيكو code never posts as Muse.
  const base = sanitizeName(video);
  for (const m of messages || []) {
    if (m.sender !== "Muse") continue;
    const b = String(m.body || "");
    const mm = b.match(/RATING(\d+(?:\.\d+)?)\+\s+(\S+)/);
    if (mm && sanitizeName(mm[2]) === base) return { score: parseFloat(mm[1]), by: "Amelia (Hub)", at: m.created_at || "" };
  }
  return null;
}

// ---------- pure: MP4 box probe (duration + dimensions) ----------
function u32(buf, off) { return buf.readUInt32BE(off); }
function findBox(buf, type, start, end) {
  let off = start;
  while (off + 8 <= end) {
    let size = u32(buf, off);
    const t = buf.toString("ascii", off + 4, off + 8);
    let hdr = 8;
    if (size === 1) { size = Number(buf.readBigUInt64BE(off + 8)); hdr = 16; }
    if (size === 0) size = end - off;
    if (size < hdr || off + size > end + 8) return null;
    if (t === type) return { start: off + hdr, end: Math.min(off + size, end), size };
    off += size;
  }
  return null;
}
export function probeMp4(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 16) return null;
  const moov = findBox(buf, "moov", 0, buf.length);
  if (!moov) return null;
  let duration = null, width = 0, height = 0;
  const mvhd = findBox(buf, "mvhd", moov.start, moov.end);
  if (mvhd) {
    const ver = buf[mvhd.start];
    if (ver === 1) { const ts = u32(buf, mvhd.start + 20); const du = Number(buf.readBigUInt64BE(mvhd.start + 24)); if (ts) duration = du / ts; }
    else { const ts = u32(buf, mvhd.start + 12); const du = u32(buf, mvhd.start + 16); if (ts) duration = du / ts; }
  }
  let off = moov.start;
  while (off < moov.end) {
    const trak = findBox(buf, "trak", off, moov.end);
    if (!trak) break;
    const tkhd = findBox(buf, "tkhd", trak.start, trak.end);
    if (tkhd) {
      const w = u32(buf, tkhd.end - 8) / 65536, h = u32(buf, tkhd.end - 4) / 65536;
      if (w > width) { width = Math.round(w); height = Math.round(h); }
    }
    off = trak.end;
  }
  return { duration, width, height };
}

// ---------- pure: deadline windows ----------
export function dueAlerts(items, nowMs) {
  const out = [];
  for (const it of items || []) {
    const t = Date.parse(it.deadline || "");
    if (isNaN(t)) continue;
    const diff = t - nowMs;
    if (diff <= 2 * 3600e3 && diff > -3600e3) out.push({ ...it, window: "2h" });
    else if (diff <= 24 * 3600e3 && diff > 2 * 3600e3) out.push({ ...it, window: "24h" });
  }
  return out;
}
export function alertMarker(id, win) { return "⏰ تنبيه موعد [" + id + "|" + win + "]"; }

// ---------- room storage helpers ----------
export function sb() { return { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_KEY }; }
export function pubUrl(name) { const { url } = sb(); return url + "/storage/v1/object/public/room-files/chat/" + name; }
export async function listStorage(limit = 300) {
  const { url, key } = sb();
  const r = await fetch(url + "/storage/v1/object/list/room-files", {
    method: "POST", headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ prefix: "chat/", limit, offset: 0, sortBy: { column: "created_at", order: "desc" } }),
    signal: AbortSignal.timeout(12000)
  });
  const j = await r.json().catch(() => []);
  if (!Array.isArray(j)) return [];
  return j.filter(x => x && x.name && x.id).map(x => ({ name: x.name, size: x.metadata?.size || 0, updated: x.updated_at || x.created_at || "" }));
}
export async function putStorage(name, body, contentType) {
  const { url, key } = sb();
  const r = await fetch(url + "/storage/v1/object/room-files/chat/" + name, {
    method: "POST", headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": contentType || "application/octet-stream" },
    body, signal: AbortSignal.timeout(60000)
  });
  return r;
}
export async function getStorageText(name, cap = 600000) {
  const r = await fetch(pubUrl(name), { signal: AbortSignal.timeout(15000) });
  if (!r.ok) return null;
  return (await r.text()).slice(0, cap);
}
// Hub sender: «Ziko» first (Teva rename 2026-12-16); if the DB sender constraint
// rejects it (SQL not run yet), fall back to the legacy sender for that post only.
export const isOwnSender = s => s === "Ziko" || s === "T_a";
export async function hubPostSmart(url, headers, body, opts = {}) {
  const h = { ...(headers || {}) };
  if (opts.prefer) h.Prefer = opts.prefer;
  const mk = s => JSON.stringify({ sender: s, body: String(body).slice(0, opts.max || 4000) });
  let r = null, firstErr = null;
  try { r = await fetch(url, { method: "POST", headers: h, body: mk("Ziko"), signal: AbortSignal.timeout(12000) }); }
  catch (e) { firstErr = e; }
  if (!r || !r.ok) {
    r = await fetch(url, { method: "POST", headers: h, body: mk("T_a"), signal: AbortSignal.timeout(12000) });
  }
  return r;
}
export async function hubPost(body) {
  const { url, key } = sb();
  const r = await hubPostSmart(url + "/rest/v1/messages",
    { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body, { prefer: "return=representation" });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, id: Array.isArray(j) ? j[0]?.id : null, sender: Array.isArray(j) ? (j[0]?.sender || null) : null };
}
// --- Hub alerts to Teva (Teva 2026-12-16): ONE short Telegram line for
// important Hub events only; details stay in the Hub and the 08:00 summary.
export function classifyHubAlert(m) {
  const body = String(m?.body || "");
  const sender = String(m?.sender || "");
  if (!body || isOwnSender(sender)) return null;
  const firstLine = body.split("\n").map(x => x.trim()).filter(Boolean)[0] || "";
  const essence = firstLine.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim().slice(0, 90);
  const platLink = (body.match(/https?:\/\/(?:www\.)?(?:youtube\.com\/shorts|youtu\.be|facebook\.com\/reel|tiktok\.com)\S*/i) || [])[0] || "";
  const videoFile = /room-files\/chat\/[^\s)]+\.mp4|storage\/v1\/object\/public\/[^\s)]+\.mp4/i.test(body);
  if (platLink || /اتنشر|تم النشر|نُشر على|رابط النشر/.test(body)) {
    return { kind: "publish", line: "🔔 نشر: " + sender + " — " + (essence || "رابط نشر جديد") + (platLink ? " " + platLink : "") };
  }
  if (videoFile || /جاهز للقياس|الملف النهائي|نسخة نهائية/.test(body)) {
    return { kind: "finished", line: "🔔 فيديو جاهز: " + sender + " — " + (essence || "ملف فيديو وصل الغرفة") };
  }
  if (/قرار تيفا|كلمة تيفا|موافقة تيفا|محتاج[^\n]{0,20}تيفا|قرارك يا تيفا|بوابة/.test(body) || (sender === "Muse" && /تيفا/.test(body) && /[؟?]/.test(body))) {
    return { kind: "decision", line: "🔔 قرار مطلوب: " + sender + " — " + (essence || "محتاج كلمة تيفا") };
  }
  if (/واقف|محجوب|عطل|فشل|اترفض|مشكلة|blocked|rejected/i.test(body)) {
    return { kind: "blocker", line: "🔔 عائق: " + sender + " — " + (essence || "في عائق محتاج متابعة") };
  }
  return null;
}
export async function sendTelegramAlert(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return { ok: false, skipped: "telegram-not-configured" };
  try {
    const r = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: String(text).slice(0, 300) }),
      signal: AbortSignal.timeout(10000)
    });
    return { ok: r.ok, status: r.status };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
}
// Dedupe by message id in room storage; max 3 alerts per run.
export async function hubAlerts(msgs) {
  const out = { sent: 0, kinds: [], skipped: 0 };
  let sentIds = [];
  try { const t = await getStorageText("ta_alert_sent.json", 50000); const j = JSON.parse(t || "{}"); sentIds = Array.isArray(j.ids) ? j.ids : []; } catch {}
  const seen = new Set(sentIds);
  let changed = false;
  for (const m of (msgs || [])) {
    if (out.sent >= 3) break;
    if (!m || seen.has(m.id)) continue;
    const a = classifyHubAlert(m);
    if (!a) continue;
    const r = await sendTelegramAlert(a.line);
    seen.add(m.id); changed = true;
    if (r.ok) { out.sent++; out.kinds.push(a.kind); } else out.skipped++;
  }
  if (changed) { try { await putStorage("ta_alert_sent.json", JSON.stringify({ ids: [...seen].slice(-200) }), "application/json"); } catch {} }
  return out;
}
// Amelia approval of self-improvement items: «اعتمد 1،3،5» style.
export function parseApproval(body) {
  const b = String(body || "");
  if (!/اعتمد|معتمد|وافقت|موافقة/.test(b)) return null;
  const nums = [...b.matchAll(/(?:^|[^0-9٠-٩])([0-9٠-٩]{1,2})(?![0-9٠-٩])/g)]
    .map(x => parseInt(x[1].replace(/[٠-٩]/g, c => "٠١٢٣٤٥٦٧٨٩".indexOf(c)), 10))
    .filter(n => n >= 1 && n <= 20);
  const uniq = [...new Set(nums)];
  return uniq.length ? uniq : null;
}
export function extractListItems(body) {
  const items = {};
  for (const line of String(body || "").split("\n")) {
    const m = line.trim().match(/^([0-9٠-٩]{1,2})\s*[.)\-]\s*(.+)$/);
    if (m) items[parseInt(m[1].replace(/[٠-٩]/g, c => "٠١٢٣٤٥٦٧٨٩".indexOf(c)), 10)] = m[2].trim().slice(0, 300);
  }
  return items;
}
export async function hubRecent(limit = 200) {
  const { url, key } = sb();
  const r = await fetch(url + "/rest/v1/messages?select=id,sender,body,created_at&order=id.desc&limit=" + limit, {
    headers: { apikey: key, Authorization: "Bearer " + key }, signal: AbortSignal.timeout(12000)
  });
  const j = await r.json().catch(() => []);
  return Array.isArray(j) ? j : [];
}
export async function readRating(video) {
  const name = ratingRecordName(video);
  const txt = await getStorageText(name, 20000).catch(() => null);
  if (txt) {
    try {
      const rec = JSON.parse(txt);
      const expect = ratingSig(process.env.APP_SECRET || "zx", rec.video, rec.score, rec.at);
      if (rec.sig === expect && sanitizeName(rec.video) === sanitizeName(video)) return { rated: true, score: +rec.score, by: rec.by || "", at: rec.at || "", source: "record" };
    } catch {}
  }
  const msgs = await hubRecent(200).catch(() => []);
  const hub = parseHubRating(msgs, video);
  if (hub) return { rated: true, score: hub.score, by: hub.by, at: hub.at, source: "hub" };
  return { rated: false, score: null };
}
