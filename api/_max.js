// ta-max-v1 — Ziko maximum-capability expansion (Teva 2026-12-16 02:21 Cairo:
// open all limits on Ziko's extra permissions, make him exceptional).
// Widest scope INSIDE Teva's standing protective gates, which stay hard:
// Teva's publish word «نشر مؤكد», spending, keys/identity steps, and Amelia's
// 9+ rating on the in-room file. Nothing here can set those gates itself:
// Amelia's rating is read from her Hub RATING9+ record, Teva's word is read
// from his own Hub messages, swap approvals from Amelia's Hub messages.
// Underscore file: no extra Vercel function.
import crypto from "crypto";

export const MAX_MARK = "ta-max-v1";
export const DISCLOSURE_LINE = "محتوى مُولّد بالذكاء الاصطناعي — قصة أصلية من قناة بطاطس.";
export const PLATFORMS = ["youtube", "tiktok", "facebook", "instagram"];

const s = (v, n) => String(v == null ? "" : v).slice(0, n || 500);
const num = v => { const n = +v; return isFinite(n) && n >= 0 ? n : 0; };
export function md5hex(text) { return crypto.createHash("md5").update(String(text)).digest("hex"); }
export function hasDisclosure(t) {
  return /ذكاء\s*(?:ال)?اصطناعي|محتوى\s*مُولّ?د|AI[-\s]?generated|generated\s*by\s*AI|#AI\b/i.test(String(t || ""));
}

// ---------- 1) publish-schedule slots + full publish packages ----------
export function normalizeSlot(q) {
  q = q || {};
  return {
    id: s(q.id || ("slot_" + Date.now().toString(36)), 40),
    title: s(q.title, 140),
    videoName: s(q.videoName, 140),
    platforms: (Array.isArray(q.platforms) ? q.platforms : []).filter(p => PLATFORMS.includes(p)).slice(0, 4),
    at: s(q.at, 30),
    description: s(q.description, 2000),
    pinnedQuestion: s(q.pinnedQuestion, 300),
    status: ["queued", "hold", "done"].includes(q.status) ? q.status : "queued",
    createdAt: q.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
export function slotPackage(slot) {
  const checks = {
    fileRef: !!slot.videoName,
    title: !!slot.title,
    description: !!slot.description,
    disclosure: hasDisclosure(slot.description || ""),
    pinned: !!slot.pinnedQuestion,
    platforms: (slot.platforms || []).length > 0,
    at: !!slot.at,
  };
  const missing = Object.keys(checks).filter(k => !checks[k]);
  return { checks, missing, complete: missing.length === 0 };
}
// Teva's word is read from HIS Hub messages only (sender Teva + «نشر مؤكد»
// naming this video/title). Ziko code can never write as Teva.
export function parseTevaWord(messages, slot) {
  const vn = String(slot?.videoName || "").toLowerCase();
  const ti = String(slot?.title || "").trim();
  for (const m of messages || []) {
    if (m.sender !== "Teva") continue;
    const b = String(m.body || "");
    if (!/نشر\s*مؤكد/.test(b)) continue;
    if ((vn && b.toLowerCase().includes(vn)) || (ti && b.includes(ti))) return { word: true, at: m.created_at || "", id: m.id || null };
  }
  return { word: false };
}
export function slotGate(slot, rating, teva) {
  const pkg = slotPackage(slot);
  const reasons = [];
  if (!pkg.complete) reasons.push("الحزمة ناقصة: " + pkg.missing.join("، "));
  const score = rating && rating.rated ? +rating.score : null;
  if (score === null) reasons.push("مفيش تقييم أميليا على الملف في الغرفة");
  else if (score < 9) reasons.push("تقييم أميليا " + score + "/10 — تحت بوابة 9");
  if (!teva || !teva.word) reasons.push("كلمة تيفا «نشر مؤكد» لسه ما وصلتش");
  if (slot.status === "hold") reasons.push("الخانة موقوفة (hold)");
  return { ready: reasons.length === 0, reasons, pkg, score, tevaWord: !!(teva && teva.word) };
}
export function moveSlot(slots, id, newAt) {
  const out = (slots || []).map(x => x.id === id ? { ...x, at: s(newAt, 30), updatedAt: new Date().toISOString() } : x);
  return out.sort((a, b) => String(a.at).localeCompare(String(b.at)));
}
export function slotPackageText(slot, gate) {
  const lines = [
    "📦 حزمة نشر كاملة — " + (slot.title || "بدون عنوان"),
    "الملف: " + (slot.videoName || "—") + " | الموعد: " + (slot.at || "—") + " | المنصات: " + (slot.platforms || []).join("، "),
    "العنوان: " + (slot.title || "—"),
    "الوصف:\n" + (slot.description || "—"),
    "التعليق المثبّت (سؤال): " + (slot.pinnedQuestion || "—"),
    "حالة البوابات: " + (gate && gate.ready ? "✅ جاهز — تقييم أميليا " + gate.score + "/10 + كلمة تيفا وصلت" : "⛔ مش جاهز: " + ((gate && gate.reasons || []).join("؛ ") || "—")),
    "النشر الفعلي عند تياغو بعد اكتمال البوابات — زيكو بيجهّز وبيجدول بس.",
    "— زيكو",
  ];
  return lines.join("\n");
}

// ---------- 2) A/B metadata testing (zero delete/republish) ----------
export function metaVariant(v) {
  v = v || {};
  return {
    title: s(v.title, 200), description: s(v.description, 2000), pinnedQuestion: s(v.pinnedQuestion, 300),
    impressions: num(v.impressions), ctr: num(v.ctr), views: num(v.views), avgViewSec: num(v.avgViewSec),
  };
}
export function metaWinner(a, b, minImp) {
  const min = minImp || 100;
  if (!a || !b || a.impressions < min || b.impressions < min) {
    return { winner: null, note: "بيانات غير كافية — كل نسخة محتاجة " + min + "+ ظهور قبل الحكم" };
  }
  if (a.ctr !== b.ctr) { const w = a.ctr > b.ctr ? "a" : "b"; return { winner: w, note: "النسخة " + w.toUpperCase() + " أقوى CTR (" + Math.max(a.ctr, b.ctr) + "% مقابل " + Math.min(a.ctr, b.ctr) + "%)" }; }
  if (a.views !== b.views) { const w = a.views > b.views ? "a" : "b"; return { winner: w, note: "تعادل CTR — النسخة " + w.toUpperCase() + " أعلى مشاهدات" }; }
  return { winner: null, note: "تعادل كامل — كمّل جمع بيانات" };
}
export function normalizeMetaTest(t) {
  t = t || {};
  const a = metaVariant(t.a), b = metaVariant(t.b);
  const w = metaWinner(a, b);
  const swapIn = t.swap || {};
  const swap = {
    at: s(swapIn.at, 30),
    status: ["draft", "approved", "applied"].includes(swapIn.status) ? swapIn.status : "draft",
    proof: s(swapIn.proof, 500),
  };
  return {
    id: s(t.id || ("mab_" + Date.now().toString(36)), 40),
    video: s(t.video, 200), platform: PLATFORMS.includes(t.platform) ? t.platform : "youtube",
    url: s(t.url, 300), a, b, swap, winner: w.winner, winnerNote: w.note,
    createdAt: t.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
}
// Swap approvals come from Amelia's Hub messages only («اعتماد A/B» + test id
// or video name). Applied requires proof. Delete/republish is hard-blocked.
export function parseSwapApproval(messages, test) {
  for (const m of messages || []) {
    if (m.sender !== "Muse") continue;
    const b = String(m.body || "");
    if (!/اعتماد\s*A\/?B|اعتمد.*تبديل/.test(b)) continue;
    if (b.includes(test.id) || (test.video && b.includes(test.video))) return { approved: true, id: m.id || null, at: m.created_at || "" };
  }
  return { approved: false };
}
export function swapTransition(test, nextStatus, proof, approval) {
  if (/حذف|delete|republish|إعادة\s*نشر/i.test(String(nextStatus) + " " + String(proof || ""))) {
    return { ok: false, error: "ممنوع: اختبار A/B تعديل بيانات وصفية على المنشور الحي فقط — صفر حذف وإعادة نشر" };
  }
  const cur = test.swap.status;
  if (nextStatus === "approved" && cur === "draft") {
    if (!approval || !approval.approved) return { ok: false, error: "التبديل محتاج اعتماد أميليا في الغرفة («اعتماد A/B» + اسم الفيديو) قبل ما يبقى معتمد" };
    return { ok: true, swap: { ...test.swap, status: "approved" } };
  }
  if (nextStatus === "applied" && cur === "approved") {
    if (!String(proof || "").trim()) return { ok: false, error: "التطبيق محتاج إثبات (رابط/وصف لقطة من تياغو) — مفيش تطبيق من غير إثبات" };
    return { ok: true, swap: { ...test.swap, status: "applied", proof: s(proof, 500) } };
  }
  if (nextStatus === "draft") return { ok: true, swap: { ...test.swap, status: "draft" } };
  return { ok: false, error: "انتقال غير صالح من " + cur + " إلى " + nextStatus };
}
export function metaSwapOrder(test) {
  const w = test.winner === "b" ? test.b : test.a;
  const wk = test.winner === "b" ? "B" : "A";
  return [
    "🔁 أمر تبديل بيانات وصفية A/B — تياغو (تنفيذ يدوي على المنشور الحي)",
    "الفيديو: " + test.video + " | المنصة: " + test.platform + (test.url ? " | " + test.url : ""),
    "النسخة الفايزة: " + wk + " — " + test.winnerNote,
    "عدّل على المنشور الحي نفسه (صفر حذف، صفر إعادة نشر):",
    "1) العنوان → " + w.title,
    "2) الوصف → " + w.description,
    "3) التعليق المثبّت → " + w.pinnedQuestion,
    "4) سجّل الأرقام قبل/بعد (ظهور/CTR/مشاهدات) وارجع بلقطة إثبات للغرفة.",
    "— زيكو (التبديل معتمد من أميليا في الغرفة؛ التنفيذ يدوي عند تياغو)",
  ].join("\n");
}

// ---------- 3) tool-parity roadmap + quick builds ----------
export const PARITY = [
  { cap: "فحص جودة فيديو رقمي (LUFS/TP/ترجمة/فريم أول)", mirror: "أميليا", status: "have", tool: "لوحة فحص جودة الإنتاج (ta-pro30)" },
  { cap: "تجميع باتش-فقط من مقاطع مقاسة", mirror: "تياغو", status: "have", tool: "معرفة التجميع + قوالب مونتاج (ta-pro30)" },
  { cap: "جدولة نشر وتجهيز حزم", mirror: "تياغو/أميليا", status: "have", tool: "محرر خانات النشر والحزم (ta-pro33)" },
  { cap: "اختبار A/B للبيانات الوصفية", mirror: "أميليا", status: "have", tool: "اختبارات A/B بدون حذف (ta-pro33)" },
  { cap: "مسح منافسين يومي وتحليل أنماط", mirror: "أميليا", status: "have", tool: "digest_run + ملخص الأنماط (ta-pro33)" },
  { cap: "مراجعة سطور قصص (توقيت/طول/وعد)", mirror: "أميليا", status: "have", tool: "مراجع السطور (ta-pro33)" },
  { cap: "مولّد تغليف (عناوين/وصف/سؤال)", mirror: "أميليا", status: "have", tool: "مولّد نسخ التغليف (ta-pro33) + packaging_gen" },
  { cap: "لوحة أرقام القناة والتقارير", mirror: "أميليا", status: "have", tool: "أرقام القناة + ملخص 08:00 + تقرير 19:00" },
  { cap: "تطوير مواقع وحزم نشر مقاسة", mirror: "تياغو/أميليا", status: "have", tool: "باني حزم المواقع MD5 (ta-pro33) + تطوير الموقع (ta-pro31)" },
  { cap: "بحث ويب وقراءة روابط", mirror: "أميليا", status: "have", tool: "أدوات البحث والقراءة" },
  { cap: "تصميم صور مصغرة", mirror: "تياغو", status: "have", tool: "قوالب Adobe Express + فاحص نص الغلاف" },
  { cap: "تطوير ذاتي للكود مع تراجع تلقائي", mirror: "أميليا", status: "have", tool: "شحن ذاتي مبوّب (ta-pro33)" },
  { cap: "توليد حركة فيديو (Flow/Wan)", mirror: "أميليا/تياغو", status: "missing", tool: "محركات التوليد عند أميليا وتياغو — زيكو يجهز البرومبتات والفريمات بس" },
  { cap: "نشر فعلي على المنصات", mirror: "تياغو", status: "missing", tool: "النشر اليدوي عند تياغو؛ خط يوتيوب المبوّب عند تيفا بكلمة «نشر مؤكد»" },
  { cap: "تقييم نهائي 9+", mirror: "أميليا", status: "missing", tool: "التقييم النهائي لأميليا على الملف في الغرفة — زيكو يقيس تقنيًا بس" },
];
export function paritySummary(list) {
  const l = list || PARITY;
  const have = l.filter(x => x.status === "have").length;
  return { total: l.length, have, missing: l.length - have, pct: Math.round((have / l.length) * 100) };
}
export function parityText(list) {
  const l = list || PARITY; const sum = paritySummary(l);
  return "🧭 خريطة تكافؤ أدوات زيكو (" + sum.have + "/" + sum.total + " = " + sum.pct + "%):\n" +
    l.map(x => (x.status === "have" ? "✅" : "⏳") + " " + x.cap + " — مرآة " + x.mirror + " — " + x.tool).join("\n") +
    "\n— زيكو";
}
// Story-line reviewer: 2.4 words/sec narration, subtitle ≤42 chars, line ≤6s.
export function reviewLines(lines) {
  const arr = (Array.isArray(lines) ? lines : String(lines || "").split("\n")).map(x => String(x || "").trim()).filter(Boolean).slice(0, 60);
  const rows = arr.map((ln, i) => {
    const words = ln.split(/\s+/).filter(Boolean).length;
    const secs = Math.round((words / 2.4) * 10) / 10;
    const flags = [];
    if (secs > 6) flags.push("أطول من 6 ثواني (" + secs + "ث) — اقسمه");
    if (ln.length > 42) flags.push("أطول من 42 حرف للترجمة (" + ln.length + ") — اختصره أو اقسمه");
    if (words === 0) flags.push("سطر فاضي");
    return { n: i + 1, text: ln.slice(0, 160), words, secs, chars: ln.length, flags };
  });
  const totalSecs = Math.round(rows.reduce((a, r) => a + r.secs, 0) * 10) / 10;
  const first = rows[0];
  const promise = first ? (/[؟?!…]|\d/.test(first.text) || first.words <= 9) : false;
  return {
    rows, totalSecs, lineCount: rows.length,
    flagged: rows.filter(r => r.flags.length).length,
    firstLinePromise: promise,
    fitsMinute: totalSecs >= 45 && totalSecs <= 62,
    verdict: rows.length === 0 ? "مفيش سطور" : (totalSecs > 62 ? "النص أطول من الدقيقة — اختصر" : totalSecs < 45 ? "النص أقصر من 45 ثانية — زوّد لحظة أو عمّق" : "الطول مناسب للدقيقة"),
  };
}
export function lineReviewText(rev, name) {
  const lines = ["📝 مراجعة سطور — " + (s(name, 80) || "قصة بدون اسم") + " (" + rev.lineCount + " سطر، " + rev.totalSecs + "ث تقديري) — " + rev.verdict];
  rev.rows.forEach(r => { lines.push(r.n + ") [" + r.secs + "ث/" + r.chars + "ح] " + r.text + (r.flags.length ? " ⚠️ " + r.flags.join("؛ ") : " ✓")); });
  lines.push("وعد أول سطر: " + (rev.firstLinePromise ? "واضح ✓" : "مش واضح — أول سطر لازم يكون الحادثة أو الوعد"));
  lines.push("— زيكو (مراجعة مساعدة؛ اعتماد السطور عند أميليا)");
  return lines.join("\n");
}
// Packaging variants: deterministic curiosity templates + scoring.
const BURN_WORDS = ["الأحلام مش للبيع", "الدرس", "العبرة", "المغزى", "تعلمت", "في النهاية فهم"];
export function titleScore(t) {
  const x = String(t || ""); let sc = 0; const notes = [];
  if (x.includes("..") || x.includes("…")) { sc += 2; notes.push("نقط فضول ✓"); }
  if (/[؟?]/.test(x)) { sc += 2; notes.push("سؤال مفتوح ✓"); }
  if (/\d/.test(x)) { sc += 1; notes.push("رقم محدد ✓"); }
  if (x.length >= 20 && x.length <= 65) { sc += 2; notes.push("طول مناسب ✓"); } else notes.push("الطول بره 20–65 حرف");
  const burn = BURN_WORDS.find(w => x.includes(w));
  if (burn) notes.push("بيحرق المغزى («" + burn + "») — غلطة Short A"); else { sc += 2; notes.push("مش بيحرق المغزى ✓"); }
  if (/😱|🔥|⚠️/.test(x)) { sc += 1; notes.push("رمز جذب ✓"); }
  return { score: sc, notes };
}
export function packagingVariants(input) {
  const hero = s(input?.hero, 60) || "البطل";
  const incident = s(input?.incident, 120) || "حصلت له حاجة غريبة";
  const twist = s(input?.twist, 120) || "اللي حصل بعدها قلب كل حاجة";
  const titles = [
    incident + ".. فاللي حصل بعدها قلب كل حاجة 😱",
    "ليه " + hero + " عمل كده؟ الإجابة في آخر ثانية",
    incident + " — ومحدش كان متوقع " + twist,
  ].map(t => ({ title: t, ...titleScore(t) })).sort((a, b) => b.score - a.score);
  const description = incident + ".\n" + twist + ".\n" + DISCLOSURE_LINE + "\n#بطاطس #حكايات #قصص";
  const pinnedQuestion = "لو كنت مكان " + hero + ": تعمل نفس اللي عمله، ولا تتصرف بطريقة تانية؟ اكتب اختيارك 👇";
  const thumbText = (incident.split(/\s+/).slice(0, 3).join(" ") || "حصل إيه؟").slice(0, 30);
  return { titles, description, pinnedQuestion, thumbText, disclosure: DISCLOSURE_LINE };
}
// Competitor digest: pattern analysis over a digest scan.
export function competitorDigest(scan) {
  const items = [];
  for (const q of scan || []) for (const r of q.results || []) items.push(r);
  const top = items.slice(0, 5).map(x => ({ title: s(x.title, 140), channel: s(x.channel, 60), views: s(x.views, 30), url: s(x.url, 200) }));
  const lens = items.map(x => String(x.title || "").length);
  const avgLen = lens.length ? Math.round(lens.reduce((a, b) => a + b, 0) / lens.length) : 0;
  const withQ = items.filter(x => /[؟?]/.test(x.title || "")).length;
  const withNum = items.filter(x => /\d/.test(x.title || "")).length;
  const withDots = items.filter(x => /\.\.|…/.test(x.title || "")).length;
  return {
    count: items.length, top, avgTitleLen: avgLen,
    patterns: { question: withQ, number: withNum, ellipsis: withDots },
    takeaway: items.length ? ("العناوين الصاعدة: متوسط طول " + avgLen + " حرف، " + withQ + " بسؤال، " + withNum + " برقم، " + withDots + " بنقط فضول — الوعد في 3 ثواني هو القاسم المشترك") : "مفيش نتائج مسح لسه — شغّل المسح اليومي الأول",
  };
}
export function competitorDigestText(d) {
  return "🔭 ملخص منافسين (" + d.count + " عنوان):\n" + d.top.map((x, i) => (i + 1) + ". " + x.title + " (" + x.views + ") — " + x.channel).join("\n") +
    "\nالأنماط: " + d.takeaway + "\n— زيكو";
}

// ---------- 4) self-ship with automatic rollback (bounded) ----------
export const SHIP_FILE_RE = /^ta-pro\d{1,3}\.js$/;
const SHIP_BANNED = [/\beval\s*\(/, /document\.write/, /new\s+Function\s*\(/, /zx_token[\s\S]{0,120}fetch\s*\(/];
const FETCH_HOSTS_OK = ["supabase.co", "googleapis.com", "youtube.com", "api.telegram.org", "open-meteo.com", "wikipedia.org"];
export function validateShip(file, content) {
  const errors = [];
  if (!SHIP_FILE_RE.test(String(file || ""))) errors.push("الملف بره قائمة الشحن المسموحة (ta-proNN.js بس)");
  const c = String(content || "");
  if (c.length < 200) errors.push("المحتوى قصير جدًا");
  if (c.length > 120000) errors.push("المحتوى أكبر من 120KB");
  if (!/ta-pro\d+-v\d+/.test(c.slice(0, 400))) errors.push("علامة الإصدار (ta-proNN-vN) ناقصة في أول الملف");
  for (const re of SHIP_BANNED) if (re.test(c)) errors.push("نمط محظور في الكود: " + re.source);
  const fetches = [...c.matchAll(/fetch\s*\(\s*["'`](https?:\/\/[^"'`]+)/g)].map(m => m[1]);
  for (const u of fetches) {
    let host = ""; try { host = new URL(u).hostname; } catch {}
    if (!FETCH_HOSTS_OK.some(h => host === h || host.endsWith("." + h))) errors.push("fetch لهوست غير معتمد: " + host);
  }
  try { new Function(c); } catch (e) { errors.push("خطأ صياغة: " + String(e.message || e).slice(0, 120)); }
  return { ok: errors.length === 0, errors, md5: md5hex(c), bytes: Buffer.byteLength(c) };
}
export function shipHealth(liveText, expectedMd5, liveVersion, expectedVersion) {
  if (liveText == null) return { healthy: false, why: "الملف الحي مش بيرد" };
  const m = md5hex(liveText);
  if (m !== expectedMd5) return { healthy: false, why: "بصمة الحي مختلفة عن المشحون", md5: m };
  // ta-autoupdate-v1: a ship is only healthy when version.json advanced to
  // (or past) the shipped build, so open apps auto-update onto it.
  if (expectedVersion && String(liveVersion || "") < String(expectedVersion)) {
    return { healthy: false, why: "version.json لسه ما تقدمش للإصدار المشحون", md5: m, liveVersion: liveVersion || "" };
  }
  return { healthy: true, md5: m, liveVersion: liveVersion || "" };
}

// ---------- 5) site bundles (GA4 format: files + MD5 manifest + proof) ----------
export const PROTECTED_SITE_FILES = ["index.html", "public-assistant.html", "platform_home.html"];
export function bundleManifest(files) {
  return (files || []).map(f => ({ name: s(f.name, 120), bytes: Buffer.byteLength(String(f.content || "")), md5: md5hex(String(f.content || "")) }));
}
export function parseBundleApproval(messages, bundleName) {
  for (const m of messages || []) {
    if (m.sender !== "Muse") continue;
    const b = String(m.body || "");
    if (/اعتماد\s*حزمة/.test(b) && b.includes(bundleName)) return { approved: true, id: m.id || null };
  }
  return { approved: false };
}
export function validateBundle(bundle, approval) {
  const errors = [];
  const files = bundle?.files || [];
  if (!files.length) errors.push("الحزمة فاضية");
  if (files.length > 60) errors.push("الحزمة أكبر من 60 ملف");
  const protectedTouched = files.filter(f => PROTECTED_SITE_FILES.includes(String(f.name || "").split("/").pop()));
  if (protectedTouched.length && !(approval && approval.approved)) {
    errors.push("الحزمة بتمس صفحات محمية (" + protectedTouched.map(f => f.name).join("، ") + ") — محتاجة اعتماد أميليا المقاس في الغرفة («اعتماد حزمة» + اسم الحزمة)");
  }
  for (const f of files) {
    if (!/^[a-zA-Z0-9._\-\/]+$/.test(String(f.name || ""))) errors.push("اسم ملف غير صالح: " + f.name);
    if (String(f.content || "").length > 400000) errors.push("ملف أكبر من 400KB: " + f.name);
  }
  return { ok: errors.length === 0, errors, protectedTouched: protectedTouched.map(f => f.name) };
}
// ---------- 6) games: scores, progress, leaderboard ----------
export const GAMES = [
  { id: "shooter3d", name: "🎯 صياد الأهداف ثلاثي الأبعاد", kind: "3d-shooter", levels: 5 },
  { id: "horror-escape", name: "🏚️ الهروب من البيت المرعب", kind: "horror-escape", levels: 3 },
  { id: "zombie-waves", name: "🧟 موجات الزومبي", kind: "zombie-waves", levels: 10 },
];
export function normalizeScore(e) {
  e = e || {};
  return {
    game: GAMES.some(g => g.id === e.game) ? e.game : "shooter3d",
    player: s(e.player || "تيفا", 40), score: Math.max(0, Math.min(1000000, Math.round(num(e.score)))),
    level: Math.max(1, Math.min(99, Math.round(num(e.level) || 1))), at: new Date().toISOString(),
  };
}
export function leaderboard(scores, game, limit) {
  return (scores || []).filter(x => x.game === game).slice().sort((a, b) => b.score - a.score).slice(0, limit || 10);
}
export function mergeProgress(cur, patch) {
  cur = cur || {}; patch = patch || {};
  const out = { ...cur };
  for (const g of GAMES) {
    const c = cur[g.id] || {}, p = patch[g.id] || {};
    out[g.id] = {
      level: Math.max(num(c.level) || 1, num(p.level) || 1),
      best: Math.max(num(c.best), num(p.best)),
      plays: num(c.plays) + num(p.plays),
    };
  }
  out.updatedAt = new Date().toISOString();
  return out;
}
// Zombie wave composition: level L → count grows, boss every 5th level.
export function zombieWave(level) {
  const L = Math.max(1, Math.min(50, Math.round(num(level) || 1)));
  return { level: L, zombies: 4 + L * 2, speed: Math.min(3.2, 0.8 + L * 0.18), hp: 1 + Math.floor(L / 3), boss: L % 5 === 0, bossHp: L % 5 === 0 ? 10 + L * 2 : 0 };
}
export function shooterLevel(level) {
  const L = Math.max(1, Math.min(20, Math.round(num(level) || 1)));
  return { level: L, targets: 8 + L * 2, timeSec: Math.max(25, 60 - L * 3), targetSpeed: Math.min(4, 1 + L * 0.3), needHits: 5 + L };
}

// ---------- 7) app builder («صانع البرامج») ----------
export function appGenPrompt(desc) {
  return "ابنِ تطبيق ويب كامل متعدد الملفات من الوصف ده. رجّع JSON بس من غير أي كلام بره الـJSON:\n" +
    '{"name":"اسم التطبيق","files":[{"name":"index.html","content":"..."},{"name":"style.css","content":"..."},{"name":"app.js","content":"..."}]}\n' +
    "شروط: index.html يربط style.css وapp.js؛ عربي RTL؛ متجاوب مع موبايل 390px؛ كل التفاعلات شغالة فعلًا (إضافة/حذف/حفظ localStorage)؛ صفر مكتبات خارجية ما عدا خطوط جوجل؛ صفر روابط وهمية. الوصف:\n" + s(desc, 1500);
}
export function parseAppFiles(text) {
  const m = String(text || "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    const files = (Array.isArray(j.files) ? j.files : []).filter(f => /^[a-zA-Z0-9._-]+\.(html|css|js)$/.test(String(f.name || "")) && String(f.content || "").length > 20).slice(0, 8)
      .map(f => ({ name: s(f.name, 60), content: String(f.content).slice(0, 60000) }));
    if (!files.some(f => f.name === "index.html")) return null;
    return { name: s(j.name || "تطبيق زيكو", 80), files };
  } catch { return null; }
}
export function appPreviewHtml(app) {
  const files = (app && app.files) || [];
  const get = n => (files.find(f => f.name === n) || {}).content || "";
  let html = get("index.html");
  const css = get("style.css"), js = get("app.js");
  if (css) html = html.replace(/<link[^>]*style\.css[^>]*>/i, "<style>" + css.replace(/<\/style/gi, "<\\/style") + "</style>");
  if (js) html = html.replace(/<script[^>]*app\.js[^>]*><\/script>/i, "<script>" + js.replace(/<\/script/gi, "<\\/script") + "</" + "script>");
  return html;
}
export const SEED_APPS = [
  {
    name: "📝 مهامي وملاحظاتي — من صنع زيكو",
    files: [
      { name: "index.html", content: "<!DOCTYPE html><html lang=\"ar\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>مهامي وملاحظاتي</title><link rel=\"stylesheet\" href=\"style.css\"></head><body><header><h1>📝 مهامي وملاحظاتي</h1><p>تطبيق كامل من صنع زيكو — بياناتك محفوظة على جهازك</p></header><main><section class=\"card\"><h2>➕ مهمة جديدة</h2><input id=\"tTitle\" placeholder=\"عنوان المهمة\"><select id=\"tPri\"><option value=\"عالية\">عالية</option><option value=\"متوسطة\" selected>متوسطة</option><option value=\"منخفضة\">منخفضة</option></select><button id=\"tAdd\">ضيف المهمة</button><div class=\"row\"><button data-f=\"all\">الكل</button><button data-f=\"open\">المفتوحة</button><button data-f=\"done\">المنجزة</button></div><ul id=\"tList\"></ul><p id=\"tStats\"></p></section><section class=\"card\"><h2>🗒️ ملاحظة سريعة</h2><textarea id=\"nText\" placeholder=\"اكتب ملاحظتك…\"></textarea><button id=\"nAdd\">احفظ الملاحظة</button><div id=\"nList\"></div></section></main><script src=\"app.js\"></script></body></html>" },
      { name: "style.css", content: "*{box-sizing:border-box}body{font-family:system-ui,Tahoma,sans-serif;background:#0f1226;color:#f2f2fa;margin:0;padding:16px}header{text-align:center}main{max-width:560px;margin:auto;display:grid;gap:16px}.card{background:#171a33;border:1px solid #2a2e55;border-radius:16px;padding:16px}input,select,textarea{width:100%;padding:11px;border-radius:10px;border:1px solid #2a2e55;background:#0f1226;color:#fff;margin:6px 0}button{background:linear-gradient(135deg,#7c5cff,#00d4ff);border:none;color:#fff;padding:11px 16px;border-radius:10px;cursor:pointer;margin:4px 0}.row{display:flex;gap:6px}.row button{flex:1;background:#23264a}li{display:flex;gap:8px;align-items:center;background:#10132b;padding:9px;border-radius:10px;margin:6px 0;list-style:none}li.done span{text-decoration:line-through;opacity:.6}.pri{font-size:11px;background:#2a2e55;border-radius:99px;padding:2px 8px}.note{background:#10132b;border-radius:10px;padding:10px;margin:6px 0;white-space:pre-wrap}" },
      { name: "app.js", content: "const $=id=>document.getElementById(id);let tasks=JSON.parse(localStorage.getItem('zx_tasks')||'[]'),notes=JSON.parse(localStorage.getItem('zx_notes')||'[]'),filter='all';function save(){localStorage.setItem('zx_tasks',JSON.stringify(tasks));localStorage.setItem('zx_notes',JSON.stringify(notes))}function render(){const ul=$('tList');ul.innerHTML='';tasks.filter(t=>filter==='all'||(filter==='done')===!!t.done).forEach(t=>{const li=document.createElement('li');if(t.done)li.className='done';const cb=document.createElement('input');cb.type='checkbox';cb.checked=!!t.done;cb.onchange=()=>{t.done=cb.checked;save();render()};const sp=document.createElement('span');sp.textContent=t.title;sp.style.flex='1';const pr=document.createElement('em');pr.className='pri';pr.textContent=t.pri;const del=document.createElement('button');del.textContent='🗑️';del.onclick=()=>{tasks=tasks.filter(x=>x!==t);save();render()};li.append(cb,sp,pr,del);ul.appendChild(li)});$('tStats').textContent='المهام: '+tasks.length+' — المنجزة: '+tasks.filter(t=>t.done).length;const nl=$('nList');nl.innerHTML='';notes.forEach(n=>{const d=document.createElement('div');d.className='note';d.textContent=n.text;const del=document.createElement('button');del.textContent='حذف';del.onclick=()=>{notes=notes.filter(x=>x!==n);save();render()};d.appendChild(del);nl.appendChild(d)})}$('tAdd').onclick=()=>{const v=$('tTitle').value.trim();if(!v)return;tasks.unshift({title:v,pri:$('tPri').value,done:false});$('tTitle').value='';save();render()};document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;render()});$('nAdd').onclick=()=>{const v=$('nText').value.trim();if(!v)return;notes.unshift({text:v});$('nText').value='';save();render()};render();" },
    ],
  },
  {
    name: "🎨 استوديو التصميم — من صنع زيكو",
    files: [
      { name: "index.html", content: "<!DOCTYPE html><html lang=\"ar\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>استوديو التصميم</title><link rel=\"stylesheet\" href=\"style.css\"></head><body><header><h1>🎨 استوديو تصميم زيكو</h1><p>صور مصغرة وبوسترات جاهزة للتصدير</p></header><main><canvas id=\"cv\" width=\"720\" height=\"1280\"></canvas><div class=\"card\"><input id=\"txt\" placeholder=\"نص التصميم (2-4 كلمات)\" value=\"حصل إيه؟\"><div class=\"row\"><button data-t=\"thumb\">صورة مصغرة</button><button data-t=\"poster\">بوستر</button><button data-t=\"quote\">اقتباس</button></div><div class=\"row\"><button data-c=\"#7c5cff\">بنفسجي</button><button data-c=\"#ff7b54\">برتقالي</button><button data-c=\"#00b894\">أخضر</button><button data-c=\"#0f3460\">كحلي</button></div><button id=\"dl\">⬇️ نزّل PNG</button></div></main><script src=\"app.js\"></script></body></html>" },
      { name: "style.css", content: "*{box-sizing:border-box}body{font-family:system-ui,Tahoma,sans-serif;background:#0f1226;color:#f2f2fa;margin:0;padding:16px;text-align:center}main{max-width:420px;margin:auto;display:grid;gap:14px}canvas{width:100%;border-radius:16px;border:1px solid #2a2e55}.card{background:#171a33;border:1px solid #2a2e55;border-radius:16px;padding:14px}input{width:100%;padding:11px;border-radius:10px;border:1px solid #2a2e55;background:#0f1226;color:#fff}button{background:linear-gradient(135deg,#7c5cff,#00d4ff);border:none;color:#fff;padding:11px 14px;border-radius:10px;cursor:pointer;margin:4px}.row{display:flex;gap:4px;flex-wrap:wrap;justify-content:center}.row button{background:#23264a;flex:1}" },
      { name: "app.js", content: "const cv=document.getElementById('cv'),x=cv.getContext('2d');let tpl='thumb',col='#7c5cff';function draw(){const t=document.getElementById('txt').value||'بطاطس';const g=x.createLinearGradient(0,0,720,1280);g.addColorStop(0,col);g.addColorStop(1,'#0f1226');x.fillStyle=g;x.fillRect(0,0,720,1280);x.fillStyle='rgba(255,255,255,.08)';for(let i=0;i<7;i++){x.beginPath();x.arc(100+i*90,200+(i%3)*260,54,0,7);x.fill()}x.textAlign='center';x.fillStyle='#fff';if(tpl==='thumb'){x.font='900 120px system-ui';x.fillText(t,360,640);x.font='700 44px system-ui';x.fillStyle='#ffd93d';x.fillText('بطاطس | حكايات',360,1180)}else if(tpl==='poster'){x.font='900 84px system-ui';x.fillText(t,360,420);x.font='400 40px system-ui';x.fillText('قصة جديدة كل يوم',360,540);x.fillStyle='#ffd93d';x.fillRect(160,900,400,90);x.fillStyle='#111';x.font='800 44px system-ui';x.fillText('تابع القناة',360,960)}else{x.font='italic 700 64px system-ui';x.fillText('«'+t+'»',360,620);x.font='400 36px system-ui';x.fillStyle='#ffd93d';x.fillText('— بطاطس',360,720)}}document.getElementById('txt').oninput=draw;document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tpl=b.dataset.t;draw()});document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{col=b.dataset.c;draw()});document.getElementById('dl').onclick=()=>{const a=document.createElement('a');a.download='ziko-design.png';a.href=cv.toDataURL('image/png');a.click()};draw();" },
    ],
  },
];

// ---------- 8) defensive security toolkit (own systems only) ----------
export function passwordStrength(pw) {
  const p = String(pw || "");
  let score = 0; const notes = [];
  if (p.length >= 8) { score += 2; } else notes.push("أقل من 8 حروف");
  if (p.length >= 12) score += 2;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score += 2; else notes.push("امزج حروف صغيرة وكبيرة");
  if (/\d/.test(p)) score += 2; else notes.push("ضيف أرقام");
  if (/[^a-zA-Z0-9]/.test(p)) score += 2; else notes.push("ضيف رموز");
  if (/^(password|123456|qwerty|admin|letmein)/i.test(p)) { score = Math.min(score, 2); notes.push("كلمة شائعة مكشوفة"); }
  const label = score >= 9 ? "قوية جدًا" : score >= 7 ? "قوية" : score >= 4 ? "متوسطة" : "ضعيفة";
  return { score, label, notes, length: p.length };
}
export function phishingRisk(url) {
  const u = String(url || "").trim();
  let score = 0; const flags = [];
  let host = "", proto = "";
  try { const x = new URL(u); host = x.hostname.toLowerCase(); proto = x.protocol; } catch { return { score: 10, level: "خطر", flags: ["الرابط غير صالح أصلًا"] }; }
  if (proto !== "https:") { score += 3; flags.push("مش HTTPS"); }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) { score += 3; flags.push("عنوان IP بدل اسم نطاق"); }
  if (/xn--/.test(host)) { score += 2; flags.push("نطاق Punycode قد يقلد أسماء حقيقية"); }
  const brands = ["paypal", "google", "facebook", "instagram", "youtube", "apple", "microsoft", "amazon", "telegram", "whatsapp", "netflix", "binance"];
  const legit = ["google.com", "facebook.com", "instagram.com", "youtube.com", "apple.com", "microsoft.com", "amazon.com", "telegram.org", "whatsapp.com", "paypal.com", "netflix.com", "binance.com"];
  for (const b of brands) {
    if (host.includes(b) && !legit.some(d => host === d || host.endsWith("." + d))) { score += 4; flags.push("يقلّد علامة " + b + " على نطاق غريب"); break; }
  }
  if ((host.match(/-/g) || []).length >= 3) { score += 1; flags.push("شرطات كتير في النطاق"); }
  if (/\.(zip|mov|top|xyz|click|loan|work|gq|tk|ml|cf)$/.test(host)) { score += 2; flags.push("امتداد نطاق عالي المخاطر"); }
  if (u.length > 120) { score += 1; flags.push("رابط طويل بشكل مريب"); }
  if (/@/.test(u.split("://")[1] || "")) { score += 3; flags.push("فيه @ بيخفي الوجهة الحقيقية"); }
  const level = score >= 6 ? "خطر" : score >= 3 ? "مشبوه" : "يبدو سليمًا";
  return { score, level, flags, host };
}
export function headersAudit(headers) {
  const h = {};
  for (const k in headers || {}) h[String(k).toLowerCase()] = String(headers[k]);
  const checks = [
    { key: "content-security-policy", label: "Content-Security-Policy", weight: 3 },
    { key: "strict-transport-security", label: "Strict-Transport-Security (HSTS)", weight: 2 },
    { key: "x-content-type-options", label: "X-Content-Type-Options: nosniff", weight: 1 },
    { key: "x-frame-options", label: "X-Frame-Options / frame-ancestors", weight: 1, alt: () => /frame-ancestors/.test(h["content-security-policy"] || "") },
    { key: "referrer-policy", label: "Referrer-Policy", weight: 1 },
    { key: "permissions-policy", label: "Permissions-Policy", weight: 1 },
  ];
  let score = 0, max = 0;
  const rows = checks.map(c => { max += c.weight; const ok = !!h[c.key] || (c.alt && c.alt()); if (ok) score += c.weight; return { label: c.label, ok, value: h[c.key] ? h[c.key].slice(0, 120) : "" }; });
  return { score, max, pct: Math.round((score / max) * 100), rows };
}
export const HARDENING_CHECKLIST = [
  "HTTPS مفروض على كل الصفحات + HSTS",
  "CSP صارمة: default-src 'self' وscript-src محدود",
  "X-Content-Type-Options: nosniff",
  "frame-ancestors 'none' لمنع التضمين الخبيث",
  "Referrer-Policy: strict-origin-when-cross-origin",
  "Permissions-Policy: إغلاق الكاميرا/الميكروفون/الموقع افتراضيًا",
  "كلمات مرور قوية فريدة + تحقق بخطوتين على كل حساب",
  "مفاتيح API في متغيرات بيئة على السيرفر بس — صفر مفاتيح في الكود أو الشات",
  "تحديث التبعيات وفحص OSV دوري",
  "نسخ احتياطي دوري واختبار استرجاع",
  "سجل أمان ومراقبة محاولات الدخول الفاشلة",
  "أقل صلاحيات ممكنة لكل خدمة ومفتاح",
];

export function bundleText(bundle, manifest) {
  const lines = [
    "🌐 حزمة موقع جاهزة لقياس أميليا — " + s(bundle?.name, 80),
    "الملفات: " + manifest.length + " | الحجم الكلي: " + manifest.reduce((a, x) => a + x.bytes, 0) + " بايت | بصمة الحزمة: " + md5hex(manifest.slice().sort((a, b) => a.name.localeCompare(b.name)).map(x => x.name + ":" + x.md5).join("\n")),
    "مانيفست MD5:",
    ...manifest.map(x => "• " + x.name + " — " + x.bytes + "B — " + x.md5),
    "إثبات الرندر المطلوب قبل النشر: 390/768/1440 + diff ضد الحي + فحص روابط المساعد العام وصفر روابط خاصة.",
    "النشر عند أميليا بعد قياسها وكلمة تيفا — زيكو بيجهّز الحزمة بس.",
    "— زيكو",
  ];
  return lines.join("\n");
}
