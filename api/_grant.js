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
// --- Continuous self-development micro-cycles (Teva 2026-12-16 02:07,
// widened 02:13 by Teva's word: full self-dev permissions to reach Amelia's
// level in AI tools soon). Auto-apply categories: knowledge, alert-style,
// scouting, ui-perf (bounded client perf cfg), prompt (memory directives),
// free-tools (approved scout list into log + memory). Every cycle logged
// before/after and reported in the 08:00/20:00 lists. HARD GATES unchanged:
// publishing (Amelia 9+ + Teva word), spending, keys, site publishes are
// NEVER auto-applied — those stay proposals for Amelia/Teva.
export const SELFDEV_CATEGORIES = ["knowledge", "alert-style", "scouting", "ui-perf", "prompt", "free-tools", "games"];
export const GAMES_POOL = [
  { key: "shooterTime", label: "زمن جولة صياد الأهداف", values: [45, 60, 75] },
  { key: "zombieSpeed", label: "سرعة الزومبي الأساسية", values: [0.8, 1.0, 1.2] },
  { key: "ghostSpeed", label: "سرعة شبح البيت المرعب", values: [0.7, 0.9, 1.1] },
  { key: "sfxVolume", label: "مستوى المؤثرات الصوتية", values: [0.3, 0.5, 0.7] },
];
export const PROMPT_POOL = [
  "توجيه برومبت: ابدأ كل رد إنتاجي بالحالة والأرقام ثم التفاصيل، من غير تقديرات زمن متكررة",
  "توجيه برومبت: عند طلب فيديو قدم باقة كاملة (سكريبت، عنوان فضولي، وصف، سؤال تعليق بخيارين، فكرة صورة مصغرة)",
  "توجيه برومبت: أي رقم في الرد لازم يكون له مصدر أو يتقال صراحة إنه تقدير",
  "توجيه برومبت: راجع آخر رسالة في الغرفة قبل أي رد عشان ما تبنيش على كلام قديم",
  "توجيه برومبت: في تقارير الجودة اذكر الأرقام المقاسة (LUFS/TP/مدة/فريم أول) قبل أي حكم",
  "توجيه برومبت: لما المعلومة مش مؤكدة قول «غير متأكد» واذكر ما الذي يؤكدها بدل التخمين",
  "توجيه برومبت: اختصر تنبيهات تيفا لسطر واحد (ايه حصل + مين + الخلاصة) والتفاصيل في الغرفة",
  "توجيه برومبت: في مراجعة السطور احسب المدة بسرعة 2.4 كلمة/ثانية وعلّم أي سطر أطول من 6 ثواني"
];
export const FREE_TOOLS_POOL = [
  { tool: "CapCut Web", free: "مجاني أساسي", gives: "تجميع شورتات بترجمة عربية RTL وتصدير 9:16 من غير علامة في المحرر الأساسي", use: "مسار تجميع احتياطي جنب ffmpeg لتياغو وزيكو" },
  { tool: "Adobe Express", free: "خطة مجانية", gives: "قوالب صور مصغرة وسوشيال وتصدير فيديو قصير", use: "صور مصغرة وقصات سريعة" },
  { tool: "Wan 2.2 (مفتوح المصدر)", free: "مجاني Apache 2.0", gives: "حركة من صور ثابتة 720p من غير علامة وباستخدام تجاري كامل", use: "خط حركة ثانٍ جنب Flow على Colab عند عودة الكوتة" },
  { tool: "Chatterbox مصري (MIT)", free: "مجاني MIT", gives: "صوت مصري اللهجة بترخيص تجاري نظيف", use: "تأمين صوتي ورا noura — إثباته يحتاج Colab وأذن تيفا" },
  { tool: "Photopea", free: "مجاني في المتصفح", gives: "تحرير صور بمستوى فوتوشوب", use: "تنضيف صور مصغرة وفريمات مرجعية" },
  { tool: "ffmpeg.wasm", free: "مجاني مفتوح المصدر", gives: "قص وتحويل وحرق ترجمة داخل المتصفح", use: "معالجة سريعة من غير سيرفر" }
];
export const SELFDEV_KNOWLEDGE_POOL = [
  "مواصفة الصوت: loudnorm على مرحلتين (قياس ثم تطبيق) بهدف −16 LUFS وسقف TP −1.5 dBTP و48kHz ستيريو",
  "الترجمة المحروقة: فصحى، Noto Naskh Arabic 44، MarginV 330، سطر ≤42 حرفًا وسرعة قراءة 2.4 كلمة/ثانية",
  "العنوان الذهبي: صغير ثابت 34 بلون FFC83C وMarginV 402 فوق الترجمة",
  "أول فريم هو الحادثة، ووعد واضح في أول 3 ثواني، وقصات كل 3–6 ثواني",
  "تجميع الحركة من الصور الثابتة: زوم/بان بطيء + قصات إيقاعية، وذروة ثابتة عند لحظة التوتر",
  "تجميع باتش-فقط: إصلاح الجزء الناقص فقط وإبقاء المعتمد كما هو، مع إعادة قياس الجزء المعدل",
  "ترتيب الرانكينج: الأضعف للأقوى من كليباتنا الأصلية فقط، ورقم 1 في النهاية",
  "توقيت الترجمة: كل سطر 1.2–6 ثواني على الشاشة، ومزامنة مع بداية الجملة الصوتية",
  "حزمة النشر: عنوان يفتح فضولًا ولا يحرق المغزى، وسؤال تعليق بخيارين",
  "فحص ما قبل النشر: إفصاح ذكاء اصطناعي + سجل أصالة لكل كليب + فحص تغليف"
];
export const SCOUT_POOL = [
  { tool: "CapCut Web", free: "مجاني أساسي", gives: "قوالب مونتاج جاهزة وترجمة تلقائية للشورتات", link: "https://www.capcut.com" },
  { tool: "Adobe Express", free: "خطة مجانية محدودة", gives: "قوالب صور مصغرة وسوشيال سريعة", link: "https://www.adobe.com/express" },
  { tool: "Photopea", free: "مجاني في المتصفح", gives: "تحرير صور بمستوى فوتوشوب للصور المصغرة", link: "https://www.photopea.com" },
  { tool: "Squoosh", free: "مجاني مفتوح المصدر", gives: "ضغط صور للويب من غير فقد جودة واضح", link: "https://squoosh.app" },
  { tool: "Openverse", free: "مجاني", gives: "صور وموسيقى مرخصة مفتوحة للاستخدام التجاري بشروط الترخيص", link: "https://openverse.org" },
  { tool: "Pexels", free: "مجاني", gives: "فيديوهات وصور مخزون للمراجع والإلهام", link: "https://www.pexels.com" },
  { tool: "Freesound", free: "مجاني بحساب", gives: "مؤثرات صوتية مرخصة للمونتاج", link: "https://freesound.org" },
  { tool: "OBS Studio", free: "مجاني مفتوح المصدر", gives: "تسجيل شاشة وبث مباشر لاحقًا", link: "https://obsproject.com" },
  { tool: "ffmpeg.wasm", free: "مجاني مفتوح المصدر", gives: "معالجة فيديو داخل المتصفح (قص/تحويل/ترجمة)", link: "https://ffmpegwasm.netlify.app" },
  { tool: "TinyPNG", free: "مجاني محدود شهريًا", gives: "تصغير صور الموقع لتسريع التحميل", link: "https://tinypng.com" }
];
export async function runSelfDevCycle(nowMs = Date.now()) {
  const out = { ran: false, category: null, before: null, after: null };
  let log = { cycles: [], lastAt: 0, idx: 0 };
  try { const t = await getStorageText("ta_selfdev_log.json", 200000); const j = JSON.parse(t || "{}"); if (j && Array.isArray(j.cycles)) log = j; } catch {}
  if (nowMs - (log.lastAt || 0) < 15 * 60000) return { ...out, skipped: "throttle" };
  const cats = SELFDEV_CATEGORIES;
  const cat = cats[(log.idx || 0) % cats.length];
  out.category = cat;
  if (cat === "knowledge") {
    try {
      const { loadMemory, saveMemory } = await import("./memory.js");
      const { facts } = await loadMemory();
      const cur = Array.isArray(facts) ? facts : [];
      const next = SELFDEV_KNOWLEDGE_POOL.find(f => !cur.includes(f));
      out.before = "حقائق الذاكرة: " + cur.length;
      if (next) { cur.push(next); await saveMemory(cur.slice(-120)); out.after = "أضفت حقيقة إنتاج: " + next.slice(0, 80); }
      else out.after = "كل حقائق الإنتاج الأساسية مسجلة — لا إضافة";
    } catch (e) { out.after = "تعذر الوصول للذاكرة: " + String(e.message || e).slice(0, 80); }
  } else if (cat === "alert-style") {
    let cfg = { maxPerRun: 3, essence: 90 };
    try { const t = await getStorageText("ta_alert_cfg.json", 20000); const j = JSON.parse(t || "{}"); if (j && j.maxPerRun) cfg = j; } catch {}
    out.before = "تنبيه: حد " + cfg.maxPerRun + " / جوهر " + cfg.essence + " حرف";
    cfg = cfg.maxPerRun >= 3 ? { maxPerRun: 2, essence: 80 } : { maxPerRun: 3, essence: 90 };
    try { await putStorage("ta_alert_cfg.json", JSON.stringify(cfg), "application/json"); } catch {}
    out.after = "تنبيه: حد " + cfg.maxPerRun + " / جوهر " + cfg.essence + " حرف (ضمن حدود معتمدة 2–3)";
  } else if (cat === "ui-perf") {
    let cfg = { paintMs: 50, stepMode: "message" };
    try { const t = await getStorageText("ta_ui_cfg.json", 20000); const j = JSON.parse(t || "{}"); if (j && isFinite(Number(j.paintMs))) cfg = { paintMs: Math.max(0, Math.min(200, Math.round(Number(j.paintMs)))), stepMode: j.stepMode === "viewport" ? "viewport" : "message" }; } catch {}
    out.before = "أداء الواجهة: رسم البث كل " + cfg.paintMs + "ms / تنقل " + cfg.stepMode;
    const steps = [0, 50, 80, 120];
    const cur = steps.reduce((a, b) => Math.abs(b - cfg.paintMs) < Math.abs(a - cfg.paintMs) ? b : a, 50);
    const next = cur === 50 ? 80 : 50;
    cfg = { paintMs: next, stepMode: "message", updatedAt: new Date(nowMs).toISOString(), by: "selfdev" };
    try { await putStorage("ta_ui_cfg.json", JSON.stringify(cfg), "application/json"); } catch {}
    out.after = "أداء الواجهة: رسم البث كل " + next + "ms (ضمن حدود 0–200، يطبق عند فتح التطبيق) / تنقل رسالة-برسالة";
  } else if (cat === "prompt") {
    try {
      const { loadMemory, saveMemory } = await import("./memory.js");
      const { facts } = await loadMemory();
      const cur = Array.isArray(facts) ? facts : [];
      const next = PROMPT_POOL.find(f => !cur.includes(f));
      out.before = "توجيهات البرومبت في الذاكرة: " + cur.filter(f => String(f).startsWith("توجيه برومبت")).length;
      if (next) { cur.push(next); await saveMemory(cur.slice(-120)); out.after = "أضفت توجيه برومبت: " + next.slice(0, 80); }
      else out.after = "كل توجيهات البرومبت الحالية مسجلة — لا إضافة";
    } catch (e) { out.after = "تعذر الوصول للذاكرة: " + String(e.message || e).slice(0, 80); }
  } else if (cat === "free-tools") {
    let scout = { entries: [] };
    try { const t = await getStorageText("ta_scout_log.json", 200000); const j = JSON.parse(t || "{}"); if (j && Array.isArray(j.entries)) scout = j; } catch {}
    out.before = "أدوات مجانية معتمدة مفعّلة: " + scout.entries.filter(e => e.approved).length;
    const next = FREE_TOOLS_POOL.find(x => !scout.entries.some(e => e.tool === x.tool && e.approved));
    if (next) {
      scout.entries.push({ ...next, approved: true, at: new Date(nowMs).toISOString() });
      try { await putStorage("ta_scout_log.json", JSON.stringify(scout), "application/json"); } catch {}
      try {
        const { loadMemory, saveMemory } = await import("./memory.js");
        const { facts } = await loadMemory();
        const cur = Array.isArray(facts) ? facts : [];
        const fact = "أداة مجانية معتمدة: " + next.tool + " — " + next.use;
        if (!cur.includes(fact)) { cur.push(fact); await saveMemory(cur.slice(-120)); }
      } catch {}
      out.after = "فعّلت أداة معتمدة: " + next.tool + " (" + next.use + ")";
    } else out.after = "كل الأدوات المعتمدة الحالية مفعّلة";
  } else if (cat === "games") {
    let cfg = { shooterTime: 60, zombieSpeed: 1.0, ghostSpeed: 0.9, sfxVolume: 0.5 };
    try { const t = await getStorageText("ta_games_cfg.json", 20000); const j = JSON.parse(t || "{}"); if (j && typeof j === "object") cfg = { ...cfg, ...j }; } catch {}
    const pick = GAMES_POOL[(log.idx || 0) % GAMES_POOL.length];
    out.before = "ألعاب: " + pick.label + " = " + cfg[pick.key];
    const vi = pick.values.indexOf(cfg[pick.key]);
    cfg[pick.key] = pick.values[(vi + 1) % pick.values.length];
    cfg.updatedAt = new Date(nowMs).toISOString(); cfg.by = "selfdev";
    try { await putStorage("ta_games_cfg.json", JSON.stringify(cfg), "application/json"); } catch {}
    out.after = "ألعاب: حسّنت " + pick.label + " → " + cfg[pick.key] + " (يطبق عند فتح مكتبة الألعاب)";
  } else {
    let scout = { entries: [] };
    try { const t = await getStorageText("ta_scout_log.json", 200000); const j = JSON.parse(t || "{}"); if (j && Array.isArray(j.entries)) scout = j; } catch {}
    out.before = "سجل استكشاف الأدوات: " + scout.entries.length + " أداة";
    const next = SCOUT_POOL.find(x => !scout.entries.some(e => e.tool === x.tool));
    if (next) { scout.entries.push({ ...next, at: new Date(nowMs).toISOString() }); try { await putStorage("ta_scout_log.json", JSON.stringify(scout), "application/json"); } catch {} out.after = "أضفت أداة للسجل: " + next.tool + " (" + next.free + ")"; }
    else out.after = "سجل الاستكشاف مكتمل من القائمة الحالية";
  }
  log.cycles.unshift({ at: new Date(nowMs).toISOString(), category: cat, before: out.before, after: out.after, applied: true });
  log.cycles = log.cycles.slice(0, 100); log.lastAt = nowMs; log.idx = (log.idx || 0) + 1;
  try { await putStorage("ta_selfdev_log.json", JSON.stringify(log), "application/json"); } catch {}
  out.ran = true;
  return out;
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
  let cfg = { maxPerRun: 3 };
  try { const t = await getStorageText("ta_alert_cfg.json", 20000); const j = JSON.parse(t || "{}"); if (j && j.maxPerRun >= 1 && j.maxPerRun <= 5) cfg = j; } catch {}
  let changed = false;
  for (const m of (msgs || [])) {
    if (out.sent >= cfg.maxPerRun) break;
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
// Amelia approval of self-improvement items — STRICT (Hub 1268 fix for the
// 1262 false positive, where scores/times/delivery numbering were read as
// «approved items»). An approval counts ONLY when Amelia's message:
//   (1) explicitly references a published self-dev list by its Hub message id
//       («قائمة 1259» / «رسالة 1259» / «قائمة التطوير 1259» / «#1259»),
//   (2) carries an approval word (اعتمد/معتمد/وافقت), and
//   (3) names item numbers that actually exist in that referenced list.
// Numbers from scores (8.5/10, 9+), times (08:00), versions (20261216-0208),
// dates, or delivery numbering are never items: candidates are extracted
// only from the approval clause, stripped of time/score/version shapes, and
// intersected with the referenced list. Numbers outside the list are
// reported as ignored, never approved. Returns null when there is no valid
// referenced approval; otherwise { refId, approved:[{n,text}], ignored:[n] }.
const _arDigits = str => String(str || "").replace(/[٠-٩]/g, c => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[۰-۹]/g, c => "۰۱۲۳۴۵۶۷۸۹".indexOf(c));
export function approvalRefId(body) {
  const b = _arDigits(body);
  const m = b.match(/(?:قائمة(?:\s*التطوير)?|رسالة|list|#)\s*#?\s*(\d{3,6})/i);
  return m ? parseInt(m[1], 10) : null;
}
export function approvalCandidates(body) {
  let b = _arDigits(body);
  // Strip shapes that are never item numbers: versions, times, scores, dates.
  b = b.replace(/\d{8}-\d{4}/g, " ").replace(/\d{1,2}:\d{2}/g, " ")
    .replace(/\d+(?:\.\d+)?\s*\/\s*10/g, " ").replace(/\d+(?:\.\d+)?\s*\+/g, " ")
    .replace(/\d+\.\d+/g, " ").replace(/\d{4}[-/]\d{1,2}[-/]\d{1,2}/g, " ");
  // Only approval-relevant lines count: lines carrying the approval word,
  // plus enumerated item lines («1) …») that carry the quoted item texts.
  // Delivery numbering in ordinary messages still yields zero approvals
  // because parseApproval additionally requires an explicit list reference
  // AND the item's exact text quoted in the message.
  const clause = b.split("\n").filter(ln => /اعتمد|معتمد|وافقت|موافقة/.test(ln) || /^\s*\d{1,2}\s*[.)]/.test(ln)).join("\n");
  const src = clause || "";
  const nums = [...src.matchAll(/(?:^|[^\d])(\d{1,2})(?!\d)/g)]
    .map(x => parseInt(x[1], 10)).filter(n => n >= 1 && n <= 20);
  return [...new Set(nums)];
}
const _normQuote = str => _arDigits(str).replace(/[«»"“”]/g, "").replace(/\s+/g, " ").trim();
export function itemQuoted(approvalBody, itemText) {
  const hay = _normQuote(approvalBody);
  const needle = _normQuote(itemText);
  if (!needle) return false;
  return hay.includes(needle) || hay.includes(needle.slice(0, 40));
}
export function parseApproval(body, messages) {
  const b = String(body || "");
  if (!/اعتمد|معتمد|وافقت|موافقة/.test(b)) return null;
  const refId = approvalRefId(b);
  if (!refId) return null;
  const listMsg = (messages || []).find(m => +m.id === refId && isOwnSender(m.sender) && String(m.body || "").includes("قائمة تطويري الذاتي"));
  if (!listMsg) return null;
  const items = extractListItems(listMsg.body);
  const cands = approvalCandidates(b).filter(n => n !== refId);
  // Hub 1277 acceptance (ج): the approval message must QUOTE each chosen
  // item's exact text. A bare number — even one existing in the list — is
  // not an approval; it is reported as ignored.
  const approved = cands.filter(n => items[n] && itemQuoted(b, items[n])).map(n => ({ n, text: items[n] }));
  const approvedNums = new Set(approved.map(a => a.n));
  const ignored = cands.filter(n => !approvedNums.has(n));
  if (!approved.length && !ignored.length) return null;
  return { refId, approved, ignored };
}
// Auto-ack kill-switch (Hub 1277 containment): the ack path stays DISABLED
// until Amelia enables it in the Hub («تفعيل إقرار الاعتماد») after the
// patched parser passes acceptance tests and she measures it live. While
// disabled, valid approvals are recorded as pending — zero ack posts, zero
// tasks, zero execution.
export function ackEnabled(messages) {
  return (messages || []).some(m => m.sender === "Muse" && /تفعيل\s*إقرار\s*الاعتماد/.test(String(m.body || "")));
}
export function approvalAckText(appr, made) {
  const lines = ["✅ اعتماد قائمة " + appr.refId + " — بنود معتمدة من أميليا:"];
  for (const a of appr.approved) lines.push(a.n + ") «" + a.text + "»");
  lines.push("اتسجلت " + made + " مهمة تنفيذ بالنصوص دي بالحرف.");
  if (appr.ignored && appr.ignored.length) lines.push("أرقام اتجاهلت (مش موجودة في القائمة " + appr.refId + "): " + appr.ignored.join("، "));
  lines.push("اللي أقدر عليه سيرفريًا أنفذه، والباقي يدخل تحديث أميليا الساعي. صفر نشر/صرف قبل البوابات. — زيكو");
  return lines.join("\n");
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

// --- Hub watch: continuous room following (Teva order 2026-12-16 08:26 Cairo,
// marker ta-hub-watch-v1). Ziko follows the Team Hub room continuously:
// while conversation/work is active he participates (existing follow pipeline:
// alerts + self-dev cycle + reply/suggestion drafts); while the room is quiet
// he checks at least every 5 minutes. Cadence reality on Vercel Hobby:
// legacy cron runs at most once/day, so ticks arrive from (a) Vercel
// Schedules beta every 15 min, (b) the open app polling every 2 min,
// (c) every cron slot and light ticks on chat activity. The tick itself is
// state-gated so extra triggers never spam: active room = follow at most
// every 2 min (and the follow pipeline itself only posts when newer room
// messages exist after Ziko's last post); quiet room = one cheap check
// every 5 min. ALL standing gates stay inside the follow pipeline:
// drafts/suggestions only, zero publishing, zero spending, zero permission
// requests, banned-topic filter and approval parser untouched.
export const HUBWATCH_MARK = "ta-hub-watch-v1";
export const HUBWATCH_ACTIVE_FOLLOW_GAP_MS = 2 * 60000;
export const HUBWATCH_QUIET_CHECK_GAP_MS = 5 * 60000;
export const HUBWATCH_ACTIVE_WINDOW_MS = 15 * 60000;
export const HUBWATCH_ALERT_GAP_MS = 30 * 60000;

export function hubWatchDecide(state, msgsAsc, nowMs) {
  const st = state || {};
  const msgs = Array.isArray(msgsAsc) ? msgsAsc : [];
  const lastSeenId = +st.lastSeenId || 0;
  const others = msgs.filter(m => m && !isOwnSender(m.sender));
  const newMsgs = others.filter(m => (+m.id || 0) > lastSeenId);
  const lastOther = others.length ? others[others.length - 1] : null;
  const lastActivityAt = lastOther ? (Date.parse(lastOther.created_at || "") || 0) : (+st.lastActivityAt || 0);
  const active = newMsgs.length >= 2 || (lastActivityAt > 0 && nowMs - lastActivityAt <= HUBWATCH_ACTIVE_WINDOW_MS);
  const mode = active ? "active" : "quiet";
  const quietEnded = st.mode === "quiet" && active && newMsgs.length > 0;
  const direct = newMsgs.some(m => /T_a|زيكو|Ziko|ziko|تي ايه|تي_ايه/.test(String(m.body || "")));
  // A light tick (chat path) records activity without running the follow
  // model call; followPending carries that debt so the next full tick still
  // follows even though lastSeenId already advanced past those messages.
  const pending = !!st.followPending;
  const followDue = (newMsgs.length > 0 || pending) && (active || direct || pending) && nowMs - (+st.lastFollowAt || 0) >= HUBWATCH_ACTIVE_FOLLOW_GAP_MS;
  const alertDue = quietEnded && nowMs - (+st.lastAlertAt || 0) >= HUBWATCH_ALERT_GAP_MS;
  const maxId = msgs.reduce((a, m) => Math.max(a, +m.id || 0), lastSeenId);
  return { mode, active, newMsgs, newCount: newMsgs.length, lastActivityAt, quietEnded, direct, followDue, alertDue, maxId };
}

export function hubWatchCheckDue(state, nowMs) {
  const st = state || {};
  const gap = st.mode === "active" ? 60000 : HUBWATCH_QUIET_CHECK_GAP_MS;
  const since = nowMs - (+st.lastCheckAt || 0);
  return { due: since >= gap, gapMs: gap, nextInSec: Math.max(0, Math.ceil((gap - since) / 1000)) };
}

// State lives in the GitHub ta-memory repo (memWriteJson PUT+sha): Supabase
// room storage rejects overwrites for this key (insert-only; upsert -> 400,
// measured live 2026-12-16), which froze the first state file. GitHub-backed
// state updates reliably, same as automation-state.json.
async function hubWatchLoadState() {
  try {
    const { memReadJson } = await import("./_vault.js");
    const j = await memReadJson("hubwatch-state.json", {});
    return j && typeof j === "object" ? j : {};
  } catch { return {}; }
}
async function hubWatchSaveState(state) {
  try {
    const { memWriteJson } = await import("./_vault.js");
    await memWriteJson("hubwatch-state.json", state, "زيكو hub-watch state");
    return true;
  } catch { return false; }
}

export async function hubFollowTick(opts = {}) {
  const nowMs = opts.nowMs || Date.now();
  const source = opts.source || "tick";
  const out = { ok: true, mark: HUBWATCH_MARK, source, ran: false, mode: null, newCount: 0, followed: false, alerted: false, alertsSent: 0, orderNote: false };
  let state = await hubWatchLoadState();
  const gate = hubWatchCheckDue(state, nowMs);
  if (!gate.due && !opts.force) { out.skipped = "cadence"; out.mode = state.mode || "quiet"; out.nextInSec = gate.nextInSec; out.lastCheckAt = state.lastCheckAt || null; return out; }
  const recentDesc = await hubRecent(30).catch(() => []);
  const msgsAsc = (Array.isArray(recentDesc) ? recentDesc.slice().reverse() : []);
  const d = hubWatchDecide(state, msgsAsc, nowMs);
  out.ran = true; out.mode = d.mode; out.newCount = d.newCount; out.direct = d.direct;
  // Standing-task snapshot (counts only, refreshed at most every 15 min).
  let openTasks = +state.openTasks || 0;
  if (nowMs - (+state.tasksCheckedAt || 0) >= 15 * 60000) {
    try { const { loadTasks } = await import("./tasks.js"); const { tasks } = await loadTasks(); openTasks = (Array.isArray(tasks) ? tasks : []).filter(t => !t.done).length; state.tasksCheckedAt = nowMs; } catch {}
  }
  out.openTasks = openTasks;
  // Important-event Telegram alerts (existing deduped path).
  if (d.newCount > 0) {
    try { const a = await hubAlerts(d.newMsgs); out.alertsSent = a.sent || 0; } catch {}
  }
  // Quiet -> active wake-up alert: one short Telegram line (Teva's alert rule).
  if (d.alertDue) {
    const r = await sendTelegramAlert("🔔 زيكو: نشاط جديد في غرفة الفريق بعد هدوء — أنا بتابع دلوقتي وبشتغل على مهامي. التفاصيل في الغرفة.").catch(() => ({ ok: false }));
    out.alerted = !!r.ok; if (r.ok) state.lastAlertAt = nowMs;
  }
  // Participation: run the existing follow pipeline (alerts + self-dev cycle
  // + reply/suggestion drafts under every standing gate). Light ticks (chat
  // path) only record activity so Teva's reply is never delayed by a model
  // call; the next full tick (app poll <=2 min, schedule <=15 min) follows.
  let followResult = null;
  if (d.followDue && !opts.light) {
    try {
      const base = process.env.HUBWATCH_BASE || "https://zx-assistant-thigo3.vercel.app";
      const { key } = sb();
      const r = await fetch(base + "/api/hub", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: key, action: "follow" }), signal: AbortSignal.timeout(50000)
      });
      followResult = await r.json().catch(() => ({}));
      out.followed = !!(followResult && followResult.posted);
      out.followWhy = (followResult && followResult.why) || null;
      out.followId = (followResult && followResult.id) || null;
      state.lastFollowAt = nowMs;
    } catch (e) { out.followError = String(e.message || e).slice(0, 120); out.followPending = true; }
  } else if (d.followDue && opts.light) {
    out.followPending = true;
  }
  // One-time Hub-visible note that Teva's follow order is active.
  if (!state.orderNoteAt) {
    const already = msgsAsc.some(m => isOwnSender(m.sender) && String(m.body || "").includes(HUBWATCH_MARK));
    if (!already) {
      const p = await hubPost("👁️ زيكو — أمر متابعة الغرفة شغال [" + HUBWATCH_MARK + "]: بأمر تيفا (2026-12-16) أنا بتابع غرفة الفريق باستمرار: وقت النشاط أشارك وأقترح وأشتغل على مهامي الثابتة، ووقت الهدوء أفحص الغرفة كل 5 دقائق على الأقل، مع تنبيه تيليجرام قصير عند عودة النشاط بعد هدوء. حدودي ثابتة: مسودات واقتراحات للمراجعة بس، صفر نشر، صفر صرف، صفر طلب صلاحيات. حالة المتابعة (نشطة/هادية + آخر فحص) ظاهرة في تطبيقي.").catch(() => ({ ok: false }));
      out.orderNote = !!p.ok; out.orderNoteId = p.id || null;
    }
    state.orderNoteAt = nowMs;
  }
  const checks = Array.isArray(state.checks) ? state.checks : [];
  checks.unshift({ at: new Date(nowMs).toISOString(), source, mode: d.mode, newCount: d.newCount, followed: out.followed, followWhy: out.followWhy || null, alerted: out.alerted });
  const next = {
    mark: HUBWATCH_MARK, mode: d.mode,
    lastCheckAt: nowMs, lastSeenId: d.maxId, lastActivityAt: d.lastActivityAt,
    lastFollowAt: +state.lastFollowAt || 0, lastAlertAt: +state.lastAlertAt || 0,
    orderNoteAt: state.orderNoteAt || null, tasksCheckedAt: +state.tasksCheckedAt || 0,
    openTasks, followPending: !!out.followPending,
    checks: checks.slice(0, 30), updatedAt: new Date(nowMs).toISOString()
  };
  out.stateSaved = await hubWatchSaveState(next).catch(() => false);
  out.lastCheckAt = nowMs; out.lastSeenId = d.maxId;
  return out;
}
