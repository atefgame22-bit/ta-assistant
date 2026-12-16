// ta-work-v1 — translation studio, AI work runner, survey co-pilot helpers
// (Teva extension 2026-12-15 23:35 Cairo). Underscore file: no extra Vercel function.
// Survey boundary is FIXED: co-pilot only — translate/explain/prepare drafts.
// Judgment and submission stay Teva's; nothing here auto-answers or auto-submits.

export const WORK_MARK = "ta-work-v1";
export const TRANSLATE_MARK = "ta-translate-v1";
export const SURVEY_MARK = "ta-survey-copilot-v1";
export const GOOGLE_MARK = "ta-google-link-v1";

// ---------- pure: translation ----------
export const LANGS = {
  ar: "العربية الفصحى", "ar-eg": "العامية المصرية", en: "English",
  fr: "Français", de: "Deutsch", es: "Español", tr: "Türkçe",
};
export function glossaryBlock(glossary) {
  const pairs = (glossary || []).filter(g => g && g.from && g.to).slice(0, 60);
  if (!pairs.length) return "";
  return "\nمصطلحات ثابتة لازم تستخدمها بالحرف:\n" + pairs.map(g => "- " + g.from + " = " + g.to).join("\n");
}
export function translatePrompt(text, from, to, glossary) {
  return "ترجم النص التالي من " + (LANGS[from] || from) + " إلى " + (LANGS[to] || to) +
    ". حافظ على المعنى والأسلوب والفقرات، وما تضيفش شرح ولا مقدمات — الترجمة بس." +
    glossaryBlock(glossary) + "\n\nالنص:\n" + String(text || "").slice(0, 6000);
}
export function splitBatch(text) {
  return String(text || "").split(/\n\s*\n/).map(s => s.trim()).filter(Boolean).slice(0, 20);
}
export function mergeGlossary(existing, add) {
  const out = [...(existing || [])];
  for (const g of add || []) {
    if (!g || !g.from || !g.to) continue;
    const i = out.findIndex(x => String(x.from).toLowerCase() === String(g.from).toLowerCase());
    const item = { from: String(g.from).slice(0, 80), to: String(g.to).slice(0, 80), at: new Date().toISOString() };
    if (i >= 0) out[i] = item; else out.push(item);
  }
  return out.slice(0, 300);
}

// ---------- pure: work runner planning ----------
export const STEP_KINDS = ["translate", "summarize_url", "draft", "cleanup", "web_read"];
export function planPrompt(task) {
  return "إنت مخطط شغل. حوّل المهمة دي لخطة JSON بس، من غير أي كلام بره الـJSON:\n" +
    '{"title":"عنوان قصير","steps":[{"kind":"translate|summarize_url|draft|cleanup|web_read","input":"النص أو الرابط أو التعليمات","note":"ملحوظة قصيرة"}]}\n' +
    "الأنواع المسموحة بس: translate (ترجمة نص)، summarize_url (تلخيص رابط)، draft (كتابة نص/محتوى)، cleanup (تنضيف/تنسيق بيانات)، web_read (قراءة صفحة واستخراج).\n" +
    "أقصى 6 خطوات. لو المهمة استبيان أو اختبار تأهيل، رجّع خطوة واحدة kind=draft محتواها شرح وترجمة بس (مساعد، مش حل).\n\nالمهمة: " + String(task || "").slice(0, 1500);
}
export function parsePlan(text) {
  const m = String(text || "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    if (!Array.isArray(j.steps)) return null;
    j.steps = j.steps.filter(s => s && STEP_KINDS.includes(s.kind)).slice(0, 6)
      .map(s => ({ kind: s.kind, input: String(s.input || "").slice(0, 3000), note: String(s.note || "").slice(0, 200) }));
    j.title = String(j.title || "مهمة").slice(0, 120);
    return j.steps.length ? j : null;
  } catch { return null; }
}
export function stepPrompt(step, task) {
  if (step.kind === "draft") return "نفّذ خطوة الكتابة دي من مهمة أكبر («" + String(task || "").slice(0, 200) + "»). اكتب الناتج النهائي بس، من غير مقدمات:\n" + step.input;
  if (step.kind === "cleanup") return "نضّف ونظّم البيانات دي (شيل التكرار والفراغات، وحّد التنسيق) ورجّع الناتج النهائي بس:\n" + step.input;
  return step.input;
}
export function workReportMd(task, plan, results) {
  const lines = ["# تقرير شغل زيكو", "", "**المهمة:** " + task, "**الخطة:** " + (plan.title || ""), ""];
  results.forEach((r, i) => {
    lines.push("## خطوة " + (i + 1) + " — " + r.kind + (r.ok ? " ✅" : " ❌"), "", String(r.output || r.error || "").slice(0, 4000), "");
  });
  return lines.join("\n");
}

// ---------- pure: survey co-pilot (boundary fixed) ----------
export function surveyPrompt(question, options) {
  return "إنت مساعد فهم استبيانات، مش حلّال. دورك: تترجم وتشرح بس. ممنوع تختار إجابة نهائية أو تدّعي إنك هتبعت حاجة.\n" +
    "اعمل الآتي بالعربي:\n1) ترجمة السؤال ترجمة دقيقة.\n2) شرح بسيط: السؤال بيقيس إيه وبيسأل عن إيه بالظبط.\n3) شرح كل اختيار: معناه وإمتى يبقى مناسب — من غير ما تقول «اختار كذا» كأمر؛ قدّم تحليل يساعد صاحب القرار يختار بنفسه.\n4) لو السؤال محتاج معلومة شخصية، نبّه إن الإجابة لازم تبقى حقيقية من صاحب الحساب.\n" +
    "\nالسؤال:\n" + String(question || "").slice(0, 3000) +
    (options ? "\n\nالاختيارات:\n" + String(options).slice(0, 2000) : "");
}
export const SURVEY_BOUNDARY = "مساعد بس: الترجمة والشرح والتحليل مني، والحكم والضغط على إرسال عليك إنت يا تيفا. مفيش إجابة تلقائية ولا إرسال تلقائي في الاستبيانات واختبارات التأهيل.";
