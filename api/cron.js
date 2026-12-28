
let _ytKeyCache=null,_ytKeyAt=0;
async function ytKey(){
  if(process.env.YT_INNERTUBE_KEY) return process.env.YT_INNERTUBE_KEY;
  if(_ytKeyCache && Date.now()-_ytKeyAt<3600000) return _ytKeyCache;
  try{ const r=await tfetch("https://www.youtube.com/",{headers:{"User-Agent":"Mozilla/5.0"}},8000); const t=await r.text(); const m=t.match(/"INNERTUBE_API_KEY":"([^"]+)"/); if(m){_ytKeyCache=m[1];_ytKeyAt=Date.now(); return _ytKeyCache;} }catch(e){}
  return "";
}
import crypto from "crypto";
import { loadTasks } from "./tasks.js";
import { shipHealth } from "./_max.js";
import { getStorageText as _gstMax, putStorage as _pstMax } from "./_grant.js";

// زيكو morning summary (08:00 Cairo = 06:00 UTC, safety retry 06:20 UTC).
// Hardened 2026-12-15 after the 08:00 summary missed: array guards on every
// Supabase response, timeouts on all fetches, model fallback chain,
// deterministic digest if every model fails, same-day dedupe, post retry,
// and an authenticated manual trigger (?manual=1 with app token) for testing.
const tfetch = (u, o = {}, ms = 8000) => fetch(u, { ...o, signal: AbortSignal.timeout(ms) });

function cairoToday() {
  try {
    const d = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
    const p2 = n => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  } catch { return new Date().toISOString().slice(0, 10); }
}
function cairoDayOf(iso) {
  try {
    const d = new Date(new Date(iso).toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
    const p2 = n => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  } catch { return ""; }
}
function appTokenOk(token) {
  if (!token) return false;
  const pins = [process.env.ACCESS_PIN, process.env.PIN_AMELIA, process.env.PIN_THIAGO].filter(Boolean);
  const valid = [
    ...["owner", "amelia", "thiago"].map(r => crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-role:" + r).digest("hex")),
    ...pins.map(p => crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-session:" + p).digest("hex"))
  ];
  return valid.includes(token);
}

// --- Self-improvement cycle (Teva 2026-12-16): numbered list ~10 items at
// 08:00 (inside morning summary) and 20:00 Cairo; Amelia approves before any
// implementation. Deterministic fallback pool guarantees the list lands.
const SELFDEV_POOL = [
  "جودة: أتحقق من كل رقم في ردي بمصدر أو أعلنه تقديرًا قبل الإرسال",
  "جودة: أراجع آخر رسالة في الغرفة قبل أي رد عشان ما أكررش كلام قديم",
  "سرعة: أختصر زمن أول رد بتقليل السياق المرسل للنموذج في الرسائل القصيرة",
  "سرعة: أخزن نتائج البحث المتكررة مؤقتًا بدل إعادة جلبها",
  "أدوات: أضيف فحص LUFS/TP تلقائي من ملف الصوت نفسه بدل الإدخال اليدوي",
  "أدوات: أبني مولّد حزم تغليف (عنوان/وصف/سؤال مثبت) من سكريبت واحد",
  "إنتاج: أفحص أول فريم بصريًا (حادثة واضحة؟) قبل تقرير الجودة الرقمي",
  "إنتاج: أراجع توقيت الترجمة سطرًا سطرًا ضد سرعة القراءة قبل التجميع",
  "إنتاج: أمسح مكتبة لحظات الرانكينج أسبوعيًا وأرتبها الأضعف للأقوى",
  "تنبيه: أختصر تنبيهات تيليجرام لسطر واحد دائمًا وأتحقق من عدم التكرار",
  "تنبيه: أصنف رسائل الغرفة (نشر/جاهز/قرار/عائق) بدقة أعلى قبل التنبيه",
  "جودة: أذكر حدود معرفتي صراحة لما المعلومة مش مؤكدة بدل التخمين",
  "أدوات: أضيف مدقق برومبتات Gate 3 (مرجع/توقيت/استمرارية) لشورت الميكانيكي",
  "إنتاج: أجهز قائمة فحص ما قبل النشر تلقائيًا لكل مسودة جاهزة",
  "سرعة: أعيد محاولة النموذج الاحتياطي فورًا عند أي بطء بدل انتظار المهلة",
  "جودة: ألخص قرارات الغرفة في نقاط مرقمة قابلة للتنفيذ بدل نص طويل",
  "أدوات: أبني محول لهجة مصرية لفصحى للترجمة المحروقة بمراجعة يدوية",
  "إنتاج: أقيس إيقاع القص (3–6 ثواني) من السكريبت قبل طلب اللقطات",
  "تنبيه: أجمع التنبيهات المتقاربة زمنيًا في سطر واحد بدل رسائل متتابعة",
  "جودة: أتحقق من حسابات المدد والكلمات بمعادلة ظاهرة قبل عرض النتيجة"
];
function selfDevFallback(today, slot) {
  const dayN = Math.floor(Date.parse(today + "T00:00:00Z") / 86400000) || 0;
  const off = (dayN * 2 + (slot === "evening" ? 1 : 0)) * 10;
  const items = [];
  for (let i = 0; i < 10; i++) items.push(SELFDEV_POOL[(off + i) % SELFDEV_POOL.length]);
  return items.map((t, i) => (i + 1) + ". " + t + " — ليه: يرفع جودة شغلي اليومي؛ إزاي: " + (i % 2 ? "يحتاج اعتماد أميليا وتنفيذها في التحديث الساعي" : "أقدر أبدأه سيرفريًا بعد اعتماد أميليا")).join("\n");
}
async function appliedCyclesNote() {
  try {
    const { getStorageText } = await import("./_grant.js");
    const j = JSON.parse((await getStorageText("ta_selfdev_log.json", 200000)) || "{}");
    const cycles = Array.isArray(j.cycles) ? j.cycles.slice(0, 6) : [];
    if (!cycles.length) return "";
    return "\n✅ اتطبق تلقائيًا في دورات التطوير الأخيرة:\n" + cycles.map(c => "- [" + c.category + "] " + String(c.after || "").slice(0, 110)).join("\n");
  } catch { return ""; }
}
// ta-projmem-v1: project-status block for morning/evening summaries.
// Reads the server copy synced from the app (ta_projects.json). Honest by
// construction: only recorded fields are printed; empty store -> no block.
async function projectsBlock() {
  try {
    const { memReadJson } = await import("./_vault.js");
    const doc = await memReadJson("ta_projects.json", { projects: [] });
    const ps = Array.isArray(doc.projects) ? doc.projects : [];
    if (!ps.length) return "";
    const lines = ps.slice(0, 10).map(p => {
      const open = Array.isArray(p.open) ? p.open : [];
      const done = Array.isArray(p.done) ? p.done : [];
      return `- ${String(p.name || "").slice(0, 80)}: الحالة «${String(p.status || "لسه ما اتسجلش").slice(0, 140)}» | اتعمل ${done.length} | فاضل ${open.length}${open.length ? " (" + open.slice(0, 2).join("؛ ").slice(0, 160) + ")" : ""} | الخطوة الجاية: ${String(p.nextStep || "—").slice(0, 140)}`;
    });
    return `\n\n📂 حالة المشاريع (من ذاكرة زيكو المسجلة):\n${lines.join("\n")}`;
  } catch { return ""; }
}

// ta-charter-v1: charter section-5 daily report (one page) built only from
// recorded registry/task data — done today / waiting on Teva (platform +
// link + exact ask) / decisions needed / obstacles / evidence. Fridays add
// the weekly review block (what worked/failed + plan change within
// section 2; section 3 never self-changes). Empty registry -> no block.
async function charterReportBlock(today) {
  try {
    const { memReadJson } = await import("./_vault.js");
    const doc = await memReadJson("ta_platforms.json", { platforms: [] });
    const ps = Array.isArray(doc.platforms) ? doc.platforms : [];
    if (!ps.length) return "";
    const webtasks = await memReadJson("webtasks.json", []).catch(() => []);
    const todayTasks = (Array.isArray(webtasks) ? webtasks : []).filter(t => String(t.at || "").slice(0, 10) === today);
    const touched = ps.filter(p => String(p.lastActivity || "").slice(0, 10) === today || String(p.updatedAt || "").slice(0, 10) === today);
    const doneLines = [];
    touched.forEach(p => doneLines.push(`- ${String(p.name).slice(0, 60)}: الحالة «${String(p.status).slice(0, 60)}»${p.nextStep ? " | الجاية: " + String(p.nextStep).slice(0, 120) : ""}`));
    todayTasks.slice(0, 5).forEach(t => doneLines.push(`- مهمة موقع: ${String(t.task || t.url || "").slice(0, 120)} — ${t.ok ? "تمت" : "وقفت"}${t.result ? ": " + String(t.result).slice(0, 140) : ""}`));
    const waiting = ps.filter(p => /مستني توثيق|مستني رد/.test(String(p.status || "")));
    const obstacles = ps.filter(p => String(p.status || "") === "مقفول");
    const decisions = ps.filter(p => String(p.status || "") === "لسه ما اتسجلش");
    const ev = touched.filter(p => p.link).map(p => `- ${String(p.name).slice(0, 60)}: ${String(p.link).slice(0, 160)}`);
    let out = `\n\n🧭 تقرير الوكيل التنفيذي (ميثاق تيفا — قسم ٥، ${today}):`;
    out += `\nاللي اتعمل النهاردة:\n${doneLines.length ? doneLines.slice(0, 8).join("\n") : "- لا حركة مسجلة النهاردة في سجل المنصات"}`;
    out += `\nاللي مستني تيفا:\n${waiting.length ? waiting.map(p => `- ${String(p.name).slice(0, 60)} (${String(p.link || "—").slice(0, 120)}): الحالة «${String(p.status).slice(0, 40)}» — المطلوب من تيفا: ${String(p.nextStep || "مراجعة الحالة").slice(0, 160)}`).join("\n") : "- لا وقفات قسم ٣ مفتوحة"}`;
    out += `\nاللي محتاج قرار تيفا:\n${decisions.length ? decisions.slice(0, 6).map(p => `- ${String(p.name).slice(0, 60)}: لسه ما اتسجلش — يبدأ التسجيل ولا يستنى؟`).join("\n") : "- لا قرارات معلّقة"}`;
    out += `\nالعوائق:\n${obstacles.length ? obstacles.map(p => `- ${String(p.name).slice(0, 60)}: مقفول${p.note ? " — " + String(p.note).slice(0, 140) : ""}`).join("\n") : "- لا عوائق مسجلة"}`;
    out += `\nالدليل:\n${ev.length ? ev.slice(0, 6).join("\n") : "- لا روابط جديدة النهاردة"}`;
    const dow = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" })).getDay();
    if (dow === 5) {
      const active = ps.filter(p => ["اتسجل", "بروفايل كامل", "مستني رد"].includes(String(p.status || "")));
      out += `\n\n📅 مراجعة الأسبوع (قسم ٥): منصات نشطة ${active.length} من ${ps.length}؛ مقفولة ${obstacles.length}؛ لسه ما اتسجلتش ${decisions.length}. اللي نجح: ${active.length ? active.map(p => String(p.name).slice(0, 40)).join("، ") : "—"}. اللي فشل/وقف: ${obstacles.length ? obstacles.map(p => String(p.name).slice(0, 40)).join("، ") : "—"}. تعديل واحد مقترح للأسبوع الجاي (جملة واحدة): تركيز الشغل على المنصات النشطة وتحويل «مستني رد» لمتابعة يومية — يتنفذ داخل حدود القسم ٢ ويتقاس الأسبوع الجاي بنفس أرقام السجل؛ القسم ٣ و٦ ما بيتمسوش (أي اقتراح عليهم يروح لتيفا بس).`;
    }
    return out.slice(0, 3500);
  } catch { return ""; }
}

async function selfDevList(ctx, today, slot) {
  const label = slot === "evening" ? "مساء" : "صباح";
  const prompt = "أنت زيكو، مساعد تيفا ومنفذ مساعد تحت أميليا قائدة الإنتاج. اكتب قائمة تطوير ذاتي مرقمة من 10 بنود بالضبط لما تحتاج تطويره في نفسك، موزعة على: الجودة، السرعة، الأدوات، مهارات الإنتاج، أسلوب التنبيه. كل بند في سطر واحد بصيغة: رقم. المجال: البند — ليه: سبب عملي — إزاي: سيرفريًا عندي أو يحتاج أميليا. البنود لازم تكون ملموسة وقابلة للتنفيذ، ومبنية على سياق الغرفة التالي لو فيه إشارات، وداخل البوابات: صفر نشر، صفر صرف، صفر مفاتيح، والتنفيذ بعد موافقة أميليا بس. لا مقدمات ولا خاتمة — القائمة المرقمة بس.\nسياق الغرفة:\n" + String(ctx || "").slice(0, 3000);
  for (const model of ["openai/gpt-oss-120b", "openai/gpt-oss-20b"]) {
    try {
      const g = await tfetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], max_tokens: 1000, temperature: 0.5 })
      }, 20000);
      const gj = await g.json().catch(() => ({}));
      const txt = (gj.choices?.[0]?.message?.content || "").trim();
      const lines = txt.split("\n").filter(l => /^\s*[0-9٠-٩]{1,2}\s*[.)\-]/.test(l));
      if (g.ok && lines.length >= 8) return lines.slice(0, 10).join("\n") + (await appliedCyclesNote());
    } catch { /* fallback below */ }
  }
  return selfDevFallback(today, slot) + (await appliedCyclesNote());
}

export default async function handler(req, res) {
  const auth = req.headers.authorization || "";
  const cronOk = !process.env.CRON_SECRET || auth === `Bearer ${process.env.CRON_SECRET}`;
  const manual = req.query?.manual === "1" || req.body?.manual === true;
  const token = req.body?.token || req.query?.token || "";
  if (!cronOk && !(manual && appTokenOk(token))) return res.status(401).json({ error: "unauthorized" });
  // Hub watch tick (Teva 2026-12-16 08:26, ta-hub-watch-v1): continuous room
  // following. Reached via Vercel Schedules (*/15, path target carries the
  // CRON_SECRET bearer + x-vercel-cron-schedule header), the app's 2-minute
  // poll (manual + app token), and any slot below. State-gated in _grant.js.
  const _schedHdr = String(req.headers["x-vercel-cron-schedule"] || "");
  const slot = req.query?.slot || req.body?.slot || (req.headers["ce-vssscheduledat"] || _schedHdr.includes("*/15") ? "hubfollow" : "");
  if (slot === "hubfollow") {
    const { hubFollowTick } = await import("./_grant.js");
    const r = await hubFollowTick({ source: manual ? "app-poll" : "schedule" }).catch(e => ({ ok: false, error: String(e.message || e) }));
    // Amelia scheduled-ring tick (v6): piggybacks this */15 schedule because
    // the project is at the Hobby 12-function limit. Never blocks hub watch.
    let ring = null;
    try { const { ameliaRingTick } = await import("./_amelia.js"); ring = await ameliaRingTick(); } catch (e) { ring = { ok: false }; }
    return res.json({ ok: true, slot: "hubfollow", ...r, ameliaRing: ring });
  }
  const force = manual && (req.query?.force === "1" || req.body?.force === true);

  const SB = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_KEY;
  if (!SB || !KEY) return res.status(500).json({ error: "supabase not configured" });
  const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
  const hubSend = async (body) => {
    const mk = s => JSON.stringify({ sender: s, body: String(body).slice(0, 4000) });
    let r = null;
    try { r = await fetch(`${SB}/rest/v1/messages`, { method: "POST", headers: { ...H, Prefer: "return=representation" }, body: mk("Ziko") }); } catch (e) { r = null; }
    if (!r || !r.ok) r = await fetch(`${SB}/rest/v1/messages`, { method: "POST", headers: { ...H, Prefer: "return=representation" }, body: mk("T_a") });
    return r;
  };
  const today = cairoToday();

  // Every cron slot also ticks the hub watch (state-gated; never blocks).
  try { const { hubFollowTick } = await import("./_grant.js"); await hubFollowTick({ source: "cron-slot" }); } catch {}

  try {
    // 1) Read recent room messages (guarded: a non-array body must never crash the run)
    let msgs = [];
    try {
      const r = await tfetch(`${SB}/rest/v1/messages?select=id,sender,body,created_at&order=id.desc&limit=40`, { headers: H }, 8000);
      const j = await r.json().catch(() => []);
      msgs = Array.isArray(j) ? j.slice().reverse() : [];
    } catch { msgs = []; }

    // 2) Same-day dedupe: if today's morning summary already posted, skip (safety-retry safe)
    const already = msgs.some(m => (m.sender === "Ziko" || m.sender === "T_a") && String(m.body || "").includes("ملخص الصباح") && cairoDayOf(m.created_at) === today);
    if (already && !force) return res.json({ ok: true, posted: false, skipped: "already-today", date: today, msgs: msgs.length });

    // 3) Open tasks (best-effort)
    let openTasks = [];
    try { const { tasks } = await loadTasks(); openTasks = (Array.isArray(tasks) ? tasks : []).filter(t => !t.done); } catch { openTasks = []; }

    const ctx = msgs.slice(-30).map(m => `${m.sender}: ${String(m.body || "").slice(0, 250)}`).join("\n");
    const taskLine = openTasks.length ? openTasks.map(t => t.title + (t.due ? " (موعد: " + t.due + ")" : "")).join("؛ ") : "لا مهام مفتوحة";
    const prompt = `لخّص حالة فريق بطاطس من آخر رسائل الغرفة في نقاط قصيرة واضحة: ما تم، ما هو مفتوح، وما يحتاج قرارًا من تيفا أو أميليا. لا تخترع أرقامًا أو أحداثًا غير موجودة في الرسائل. المهام المفتوحة في لوحة زيكو: ${taskLine}. الرسائل:\n${ctx || "(لا رسائل حديثة)"}`;

    // 4) Model fallback chain with timeouts
    let summary = "", usedModel = "";
    for (const model of ["openai/gpt-oss-120b", "llama-3.3-70b-versatile", "openai/gpt-oss-20b"]) {
      try {
        const g = await tfetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
          body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], max_tokens: 900, temperature: 0.4 })
        }, 20000);
        const gj = await g.json().catch(() => ({}));
        const txt = gj.choices?.[0]?.message?.content || "";
        if (g.ok && txt.trim().length >= 40) { summary = txt.trim(); usedModel = model; break; }
      } catch { /* try next model */ }
    }

    // 5) Deterministic fallback digest: the summary still lands even if every model is down
    if (!summary) {
      const senders = [...new Set(msgs.map(m => m.sender))].join("، ") || "لا أحد";
      const last = msgs.slice(-5).map(m => `- ${m.sender}: ${String(m.body || "").slice(0, 120)}`).join("\n");
      summary = `آخر ${msgs.length} رسالة في الغرفة من: ${senders}.\nالمهام المفتوحة (${openTasks.length}): ${taskLine}.\nآخر الرسائل:\n${last || "- لا رسائل"}\n(ملخص احتياطي تلقائي — النماذج لم ترد وقت التشغيل)`;
      usedModel = "fallback-digest";
    }

    const selfDevMorning = await selfDevList(ctx, today, "morning").catch(() => selfDevFallback(today, "morning"));
    const projBlock = await projectsBlock();
    const body = (`🤖 زيكو: ملخص الصباح التلقائي (${today}):\n${String(summary).slice(0, 2000)}${projBlock}\n\n🛠️ قائمة تطويري الذاتي (صباح ${today}) — لمراجعة أميليا، والتنفيذ بعد موافقتها بس:\n${selfDevMorning}\nالمعتمد من أميليا: اللي أقدر أنفذه سيرفريًا أنفذه، والباقي يدخل تحديث أميليا الساعي. صيغة الاعتماد: «اعتمد من قائمة <رقم رسالة القائمة> بنود 1،3» — الاعتماد من غير مرجع رقم القائمة ما بيتحسبش.`).slice(0, 4000);

    // 6) Post with one retry
    let posted = false, postId = null, postStatus = 0;
    for (let attempt = 0; attempt < 2 && !posted; attempt++) {
      try {
        const p = await hubSend(body);
        postStatus = p.status;
        const pj = await p.json().catch(() => ({}));
        posted = p.ok;
        postId = Array.isArray(pj) ? (pj[0]?.id ?? null) : null;
      } catch { postStatus = 0; }
      if (!posted && attempt === 0) await new Promise(r => setTimeout(r, 1500));
    }

    // 7) ta-grant-v1: deadline alerts (24h/2h) + daily competitor digest — best-effort, never blocks the summary
    let alertsPosted = 0, digestOk = false;
    try {
      const { getStorageText, hubRecent, dueAlerts, alertMarker } = await import("./_grant.js");
      const slateTxt = await getStorageText("ta_slate.json", 100000).catch(() => null);
      let items = []; try { items = JSON.parse(slateTxt || "{}").items || []; } catch {}
      const due = dueAlerts(items, Date.now());
      if (due.length) {
        const recent = await hubRecent(120).catch(() => []);
        for (const it of due) {
          const mk = alertMarker(it.id, it.window);
          if (recent.some(m => String(m.body || "").includes(mk))) continue;
          const p = await hubSend(mk + " الموعد قرب (" + (it.window === "24h" ? "باقي أقل من 24 ساعة" : "باقي أقل من ساعتين") + "): " + it.title + (it.owner ? " — المسؤول: " + it.owner : "") + " — الموعد: " + it.deadline);
          if (p.ok) alertsPosted++;
        }
      }
    } catch {}
    try {
      const dig = await tfetch(`${SB}/storage/v1/object/public/room-files/chat/ta_digest_${today}.json`, {}, 6000).then(r => r.ok).catch(() => false);
      if (!dig) {
        const { pubUrl } = await import("./_grant.js");
        const queries = ["قصص عربية قصيرة شورتس", "حكايات مصرية قصيرة", "قصص رعب قصيرة شورتس", "قصص واقعية مؤثرة قصيرة"];
        const scan = [];
        for (const q of queries) {
          try {
            const r = await tfetch("https://www.youtube.com/youtubei/v1/search?key="+encodeURIComponent(await ytKey()), { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0" }, body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: "2.20250101.00.00", hl: "ar", gl: "EG" } }, query: q }) }, 9000);
            const j = await r.json().catch(() => ({})); const items = []; const seen = new Set();
            const walk = x => { if (!x || typeof x !== "object" || items.length >= 5) return; const v = x.videoRenderer; if (v && v.videoId && !seen.has(v.videoId)) { seen.add(v.videoId); const run = o2 => ((o2 && o2.runs) || []).map(y => y.text).join(""); items.push({ id: v.videoId, title: run(v.title).slice(0, 140), channel: run(v.ownerText || v.longBylineText).slice(0, 60), views: run(v.viewCountText).slice(0, 30), url: "https://www.youtube.com/watch?v=" + v.videoId }); } for (const k in x) walk(x[k]); };
            walk(j); scan.push({ query: q, results: items });
          } catch { scan.push({ query: q, results: [] }); }
        }
        const up = await tfetch(`${SB}/storage/v1/object/room-files/chat/ta_digest_${today}.json`, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", "x-upsert": "true" }, body: JSON.stringify({ day: today, generated: new Date().toISOString(), scan }, null, 2) }, 15000);
        digestOk = up.ok;
        if (digestOk) {
          const top = scan.flatMap(x => x.results).slice(0, 3).map(x => "• " + x.title + " (" + x.views + ")").join("\n");
          await hubSend("🔭 مسح المنافسين اليومي (" + today + ") اتحفظ في تخزين الغرفة: ta_digest_" + today + ".json\nأقوى العناوين دلوقتي:\n" + top).catch(() => {});
        }
      } else digestOk = true;
    } catch {}

    // 8) ta-automation-v1 + publish-calendar reminder (18:30 Cairo) — best-effort
    let autoRan = 0, reminderPosted = false;
    try {
      const { memReadJson, memWriteJson } = await import("./_vault.js");
      const { dueSchedules, markRan, cairoParts } = await import("./_extras.js");
      const { publishTargets, storiesReminderText } = await import("./_extras2.js");
      const { getStorageText } = await import("./_grant.js");
      const schedules = await memReadJson("automations.json", []);
      let state = await memReadJson("automation-state.json", {});
      const due = dueSchedules(schedules, state, Date.now());
      for (const sc of due) {
        try {
          if (sc.type === "hub_summary") {
            await hubSend("🤖 ملخص أتمتة (" + today + "): آخر " + msgs.length + " رسالة في الغرفة، مهام مفتوحة: " + openTasks.length + ".");
          } else if (sc.type === "competitor_scan") {
            await hubSend("🔭 مسح منافسين مجدول (" + today + ") — التفاصيل في مسح الصباح ta_digest_" + today + ".json");
          } else {
            await hubSend("⏰ أتمتة مستحقة: " + sc.title + " — افتح زيكو ودوس «شغّل المستحق» في لوحة الأتمتة للتنفيذ الكامل.");
          }
          state = markRan(state, sc.id, sc._day); autoRan++;
        } catch {}
      }
      if (autoRan) await memWriteJson("automation-state.json", state, "زيكو automation state");
      // Self-ship health sweep (ta-max-v1): verify pending Ziko code ships;
      // auto-rollback after 10 unhealthy minutes.
      try {
        const ship = await memReadJson("ta_selfship.json", { pending: null, log: [] });
        const p = ship && ship.pending;
        if (p) {
          const live = await tfetch("https://zx-assistant-thigo3.vercel.app/" + p.file, { cache: "no-store" }, 15000).then(r => r.ok ? r.text() : null).catch(() => null);
          const liveVer = await tfetch("https://zx-assistant-thigo3.vercel.app/version.json", { cache: "no-store" }, 8000).then(r => r.json()).then(j => j.version || "").catch(() => "");
          const h = shipHealth(live, p.md5, liveVer, p.versionAtShip || "");
          const ageMin = (Date.now() - p.at) / 60000;
          if (h.healthy) {
            ship.log.unshift({ at: new Date().toISOString(), file: p.file, result: "live-ok", md5: p.md5, note: p.note || "" });
            ship.pending = null;
            await memWriteJson("ta_selfship.json", ship, "زيكو selfship");
            await hubSend("✅ شحن ذاتي لزيكو سليم حي: " + p.file + " (md5 " + p.md5.slice(0, 8) + ") — " + (p.note || "")).catch(() => {});
          } else if (ageMin > 10) {
            const prev = await _gstMax("ta_selfship_prev_" + p.file, 200000).catch(() => null);
            let rolled = false;
            if (prev != null && process.env.GITHUB_TOKEN) {
              const ghH = { Authorization: "Bearer " + process.env.GITHUB_TOKEN, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "Ziko" };
              const cur = await tfetch("https://api.github.com/repos/atefgame22-bit/ta-assistant/contents/vercel/" + p.file, { headers: ghH }, 20000).then(r => r.json()).catch(() => ({}));
              const put = await tfetch("https://api.github.com/repos/atefgame22-bit/ta-assistant/contents/vercel/" + p.file, { method: "PUT", headers: ghH, body: JSON.stringify({ message: "زيكو selfship rollback " + p.file + " (health: " + h.why + ")", content: Buffer.from(prev, "utf8").toString("base64"), sha: cur && cur.sha }) }, 20000).catch(() => null);
              rolled = !!(put && put.ok);
            }
            ship.log.unshift({ at: new Date().toISOString(), file: p.file, result: rolled ? "rolled-back" : "rollback-failed", why: h.why });
            ship.pending = null;
            await memWriteJson("ta_selfship.json", ship, "زيكو selfship");
            await hubSend("⛔ شحن ذاتي لزيكو فشل فحص الصحة (" + p.file + ": " + h.why + ") — " + (rolled ? "اتعمل تراجع تلقائي للنسخة السابقة" : "التراجع فشل، أميليا تراجع فورًا")).catch(() => {});
          }
        }
      } catch {}
      try {
        const queue = await memReadJson("publish-queue.json", []);
        const nowMs = Date.now();
        const dueQ = (Array.isArray(queue) ? queue : []).filter(x => x.status === "queued" && x.at && new Date(x.at).getTime() <= nowMs + 3600000 && new Date(x.at).getTime() > nowMs - 86400000);
        for (const q of dueQ.slice(0, 3)) {
          await hubSend("🗓️ موعد نشر مجدول قرب: «" + q.title + "» على " + (q.platforms || []).join("، ") + " — الموعد: " + q.at + ". التنفيذ بعد بوابة 9+ وكلمة تيفا.").catch(() => {});
        }
      } catch {}
      try {
        const parts0 = cairoParts(Date.now());
        if (parts0.hour >= 19 && state.pipelineDaily !== false && state.pipelineDay !== today) {
          let stories = []; try { stories = JSON.parse((await getStorageText("stories.json", 900000)) || "[]"); } catch {}
          const queued = (Array.isArray(stories) ? stories : []).find(x => x.status === "idea");
          if (queued) {
            await hubSend("🏭 خط الإنتاج اليومي (19:00): الفكرة الجاية «" + queued.title + "» — افتح زيكو ودوس «خط إنتاج تلقائي» لتجهيز السكريبت والحزمة. النشر بعد 9+ وكلمة تيفا.").catch(() => {});
          }
          state.pipelineDay = today; await memWriteJson("automation-state.json", state, "زيكو pipeline day");
        }
      } catch {}
      // Self-improvement evening list (20:00 Cairo, Teva 2026-12-16)
      try {
        const partsE = cairoParts(Date.now());
        if (partsE.hour >= 20 && state.selfdevEveningDay !== today) {
          const ctxE = msgs.slice(-30).map(m => `${m.sender}: ${String(m.body || "").slice(0, 250)}`).join("\n");
          const listE = await selfDevList(ctxE, today, "evening").catch(() => selfDevFallback(today, "evening"));
          const pE = await hubSend("🛠️ زيكو: قائمة تطويري الذاتي (مساء " + today + ") — لمراجعة أميليا:\n" + listE + (await projectsBlock()) + (await charterReportBlock(today)) + "\nالمعتمد من أميليا: اللي أقدر أنفذه سيرفريًا أنفذه، والباقي يدخل تحديث أميليا الساعي. صفر تنفيذ قبل الموافقة. صيغة الاعتماد: «اعتمد من قائمة <رقم رسالة القائمة> بنود 1،3» — الاعتماد من غير مرجع رقم القائمة ما بيتحسبش.").catch(() => null);
          if (pE && pE.ok) {
            state.selfdevEveningDay = today;
            await memWriteJson("automation-state.json", state, "زيكو selfdev evening");
            try { const { sendTelegramAlert } = await import("./_grant.js"); await sendTelegramAlert("🔔 زيكو: قائمة تطويري المسائية في الغرفة لمراجعة أميليا — التفاصيل هناك."); } catch {}
          }
        }
      } catch {}
      try {
        const dow = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" })).getDay();
        if (dow === 5 && state.weeklyDay !== today) {
          await hubSend("📊 النهاردة الجمعة — تقرير الأداء الأسبوعي جاهز للتوليد من لوحة «أرقام القناة» في زيكو (مشاهدات القصص + تحليلات يوتيوب + اقتراحات استراتيجية).").catch(() => {});
          state.weeklyDay = today; await memWriteJson("automation-state.json", state, "زيكو weekly state");
        }
      } catch {}
      // Scheduled OSV vulnerability scan (ta-vulnsched-v1, Teva «افتحي» 2026-12-16):
      // daily, deduped by state.vulnDay; Hub alert only on NEW critical/high.
      try {
        if (state.vulnDay !== today) {
          const { osvScanAndStore, secLog } = await import("./_perms.js");
          const scan = await osvScanAndStore();
          if (scan.ok) {
            await secLog("vuln_scan", "فحص OSV مجدول: " + scan.total + " ثغرة (حرجة " + scan.severity.critical + "، عالية " + scan.severity.high + ")");
            if (scan.fresh && scan.fresh.length) {
              await hubSend("🛡️ فحص الثغرات المجدول: " + scan.fresh.length + " ثغرة حرجة/عالية جديدة في تبعيات زيكو:\n" + scan.fresh.map(v => "• " + v.pkg + " — " + v.id).join("\n") + "\nالتفاصيل في لوحة «سجلات النشر والأذونات».").catch(() => {});
            }
          }
          state.vulnDay = today; await memWriteJson("automation-state.json", state, "زيكو vuln scan day");
        }
      } catch {}
      const parts = cairoParts(Date.now());
// CRM follow-up reminders (ta-crm-v1)
  try {
    const crmTxt = await getStorageText("crm.json", 900000).catch(() => null);
    if (crmTxt) {
      const crm = JSON.parse(crmTxt);
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
      const due = (crm.clients || []).filter(c => c.followUp === today && c.status !== "done");
      if (due.length) await hubSend("🤝 متابعات عملاء النهاردة:\n" + due.map(c => "• " + c.name + " — " + (c.project || "")).join("\n")).catch(() => {});
    }
  } catch (e) {}
// newsletter welcome drip (ta-drip-v1)
try {
  const nlTxt = await getStorageText("newsletter.json", 900000).catch(() => null);
  const dripTxt = await getStorageText("drip.json", 900000).catch(() => null);
  if (nlTxt && dripTxt && process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    const nl = JSON.parse(nlTxt); const drip = JSON.parse(dripTxt);
    const { sendMailSmtp } = await import("./_extras2.js");
    let changed = false;
    for (const sub of (nl.subscribers || [])) {
      if (!sub.confirmed || !sub.confirmedAt) continue;
      const stage = sub.dripStage || 0;
      const msg = (drip.messages || [])[stage];
      if (!msg) continue;
      const dueAt = Date.parse(sub.confirmedAt) + (msg.delayDays || 0) * 86400000;
      if (Date.now() >= dueAt) { try { await sendMailSmtp(process.env.GMAIL_USER, process.env.GMAIL_APP_PASSWORD, sub.email, msg.subject, msg.body); sub.dripStage = stage + 1; changed = true; } catch (e) {} }
    }
    if (changed) { const { putStorage } = await import("./_grant.js"); await putStorage("newsletter.json", JSON.stringify(nl), "application/json").catch(() => {}); }
  }
} catch (e) {}
// uptime monitor (ta-uptime-v1)
try {
  const _targets = [["زيكو", "https://zx-assistant-thigo3.vercel.app/version.json"], ["المنصة العامة", "https://batatas-public-thigo3.vercel.app"]];
  const _res = [];
  for (const [_n, _u] of _targets) { const _t0 = Date.now(); try { const _r = await tfetch(_u, {}, 8000); _res.push({ name: _n, url: _u, ok: _r.ok, status: _r.status, ms: Date.now() - _t0 }); } catch (e) { _res.push({ name: _n, url: _u, ok: false, status: 0, ms: Date.now() - _t0 }); } }
  const _doc = await memReadJson("uptime.json", { checks: [] });
  const _prev = (_doc.checks || [])[0];
  _doc.checks.unshift({ at: new Date().toISOString(), results: _res }); _doc.checks = _doc.checks.slice(0, 200);
  await memWriteJson("uptime.json", _doc);
  const _down = _res.filter(x => !x.ok);
  const _wasDown = _prev && (_prev.results || []).some(x => !x.ok);
  if (_down.length) await hubSend("🚨 مراقبة التوفر: " + _down.map(x => x.name + " واقع (" + x.status + ")").join("، ")).catch(() => {});
  else if (_wasDown) await hubSend("✅ مراقبة التوفر: كل المواقع رجعت شغالة").catch(() => {});
} catch (e) {}
      const reminderOn = schedules.some(x => x.id === "publish_reminder" ? x.enabled : false) || !schedules.some(x => x.id === "publish_reminder");
      if (parts.hour >= 18 && reminderOn && (!state.reminderDay || state.reminderDay !== today)) {
        let stories = []; try { stories = JSON.parse((await getStorageText("stories.json", 900000)) || "[]"); } catch {}
        const targets = publishTargets(Array.isArray(stories) ? stories : [], today);
        const p = await hubSend(storiesReminderText(targets, today));
        if (p.ok) { reminderPosted = true; state.reminderDay = today; await memWriteJson("automation-state.json", state, "زيكو reminder state"); }
      }
    } catch {}

    return res.json({ ok: posted, posted, id: postId, status: postStatus, model: usedModel, date: today, msgs: msgs.length, openTasks: openTasks.length, manual: !!manual, alertsPosted, digestOk, autoRan, reminderPosted });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
}
