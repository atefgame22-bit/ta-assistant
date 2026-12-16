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
export function shipHealth(liveText, expectedMd5) {
  if (liveText == null) return { healthy: false, why: "الملف الحي مش بيرد" };
  const m = md5hex(liveText);
  return m === expectedMd5 ? { healthy: true, md5: m } : { healthy: false, why: "بصمة الحي مختلفة عن المشحون", md5: m };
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
export function bundleText(bundle, manifest) {
  const lines = [
    "🌐 حزمة موقع جاهزة لقياس أميليا — " + s(bundle?.name, 80),
    "الملفات: " + manifest.length + " | الحجم الكلي: " + manifest.reduce((a, x) => a + x.bytes, 0) + " بايت",
    "مانيفست MD5:",
    ...manifest.map(x => "• " + x.name + " — " + x.bytes + "B — " + x.md5),
    "إثبات الرندر المطلوب قبل النشر: 390/768/1440 + diff ضد الحي + فحص روابط المساعد العام وصفر روابط خاصة.",
    "النشر عند أميليا بعد قياسها وكلمة تيفا — زيكو بيجهّز الحزمة بس.",
    "— زيكو",
  ];
  return lines.join("\n");
}
