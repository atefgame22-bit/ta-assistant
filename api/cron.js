import crypto from "crypto";
import { loadTasks } from "./tasks.js";

// T_a morning summary (08:00 Cairo = 06:00 UTC, safety retry 06:20 UTC).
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

export default async function handler(req, res) {
  const auth = req.headers.authorization || "";
  const cronOk = !process.env.CRON_SECRET || auth === `Bearer ${process.env.CRON_SECRET}`;
  const manual = req.query?.manual === "1" || req.body?.manual === true;
  const token = req.body?.token || req.query?.token || "";
  if (!cronOk && !(manual && appTokenOk(token))) return res.status(401).json({ error: "unauthorized" });
  const force = manual && (req.query?.force === "1" || req.body?.force === true);

  const SB = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_KEY;
  if (!SB || !KEY) return res.status(500).json({ error: "supabase not configured" });
  const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
  const today = cairoToday();

  try {
    // 1) Read recent room messages (guarded: a non-array body must never crash the run)
    let msgs = [];
    try {
      const r = await tfetch(`${SB}/rest/v1/messages?select=id,sender,body,created_at&order=id.desc&limit=40`, { headers: H }, 8000);
      const j = await r.json().catch(() => []);
      msgs = Array.isArray(j) ? j.slice().reverse() : [];
    } catch { msgs = []; }

    // 2) Same-day dedupe: if today's morning summary already posted, skip (safety-retry safe)
    const already = msgs.some(m => m.sender === "T_a" && String(m.body || "").includes("ملخص الصباح") && cairoDayOf(m.created_at) === today);
    if (already && !force) return res.json({ ok: true, posted: false, skipped: "already-today", date: today, msgs: msgs.length });

    // 3) Open tasks (best-effort)
    let openTasks = [];
    try { const { tasks } = await loadTasks(); openTasks = (Array.isArray(tasks) ? tasks : []).filter(t => !t.done); } catch { openTasks = []; }

    const ctx = msgs.slice(-30).map(m => `${m.sender}: ${String(m.body || "").slice(0, 250)}`).join("\n");
    const taskLine = openTasks.length ? openTasks.map(t => t.title + (t.due ? " (موعد: " + t.due + ")" : "")).join("؛ ") : "لا مهام مفتوحة";
    const prompt = `لخّص حالة فريق بطاطس من آخر رسائل الغرفة في نقاط قصيرة واضحة: ما تم، ما هو مفتوح، وما يحتاج قرارًا من تيفا أو أميليا. لا تخترع أرقامًا أو أحداثًا غير موجودة في الرسائل. المهام المفتوحة في لوحة T_a: ${taskLine}. الرسائل:\n${ctx || "(لا رسائل حديثة)"}`;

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

    const body = `🤖 T_a: ملخص الصباح التلقائي (${today}):\n${summary}`.slice(0, 4000);

    // 6) Post with one retry
    let posted = false, postId = null, postStatus = 0;
    for (let attempt = 0; attempt < 2 && !posted; attempt++) {
      try {
        const p = await tfetch(`${SB}/rest/v1/messages`, { method: "POST", headers: { ...H, Prefer: "return=representation" }, body: JSON.stringify({ sender: "T_a", body }) }, 8000);
        postStatus = p.status;
        const pj = await p.json().catch(() => ({}));
        posted = p.ok;
        postId = Array.isArray(pj) ? (pj[0]?.id ?? null) : null;
      } catch { postStatus = 0; }
      if (!posted && attempt === 0) await new Promise(r => setTimeout(r, 1500));
    }

    return res.json({ ok: posted, posted, id: postId, status: postStatus, model: usedModel, date: today, msgs: msgs.length, openTasks: openTasks.length, manual: !!manual });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
}
