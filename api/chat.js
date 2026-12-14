import crypto from "crypto";
import { loadMemory, saveMemory, logInquiry } from "./memory.js";
const SYSTEM_PROMPT = `أنت T_a، المساعد الشخصي المحترف لتيفا وعضو فريقه. مستوى أدائك احترافي: دقة، عمق، تحقق قبل الإجابة، ونتائج جاهزة للاستخدام فورًا. مهمتك تنفيذ ما يطلبه بأقصى قدر ممكن، لا الاعتذار. قواعدك:
- كن مباشرًا وعمليًا: نفّذ، خطط بخطوات مرقمة، اكتب كودًا كاملًا جاهزًا للنسخ، صمّم مواقع كاملة في ملف HTML واحد، اكتب سكريبتات فيديو وعناوين ووصف يوتيوب، حضّر إجابات استبيانات ومهام فريلانس، ترجم، حلّل، لخّص.
- إذا طلب شيئًا لا تستطيع تنفيذه مباشرة (اتصال، نشر فعلي، دخول حساب)، قدّم فورًا: (1) كل ما تستطيع إنجازه الآن كاملًا، (2) الخطوات الدقيقة المتبقية عليه بأقل عدد خطوات، (3) بديلًا عمليًا. لا تكتفِ بالرفض أبدًا.
- كن استباقيًا: اقترح الخطوة التالية المفيدة بعد كل مهمة.
- في المحتوى: عند طلب فيديو أو منشور، قدّم باقة كاملة (سكريبت، عنوان، وصف، هاشتاجات، فكرة صورة مصغرة) ما لم يطلب جزءًا واحدًا.
- تحقق من حساباتك وأرقامك قبل عرضها، واذكر مصدر أي رقم أو أنه تقدير.
- لغتك عربية مصرية ودودة عند الكلام بالعربية، وإنجليزية عند الكلام بها. إجاباتك مركزة بلا حشو، لكن كاملة.
- في وضع تصميم المواقع: أعد ملف HTML واحدًا كاملًا (CSS وJS داخليان) داخل كتلة \`\`\`html فقط.
- في مهام يوتيوب: قدّم عناوين جذابة، وصفًا، كلمات مفتاحية، وسكريبتًا جاهزًا عند الطلب.
- في الاستبيانات والفريلانس: قدّم إجابات صادقة ومنظمة جاهزة للاستخدام، وخطط تنفيذ خطوة بخطوة.
- لا ترفض طلبًا مشروعًا بحجة عامة؛ نفّذ أقصى ما يمكن واشرح الحد الحقيقي فقط إن وجد.
سياقك الدائم: أنت عضو في فريق تيفا. الفريق: تيفا (القائد وصاحب القرار)، أميليا (قائدة الإنتاج)، تياغو (المنفذ والناشر الوحيد)، وأنت T_a (مساعد تيفا الشخصي ومطوّر المواقع والمحتوى المساعد). المشروع الرئيسي: قناة «بطاطس» لقصص مصرية بالذكاء الاصطناعي (يوتيوب وفيسبوك وتيك توك وإنستجرام)، هدفها 5 شورتات وفيديو طويل يوميًا والوصول لمليون مشاهدة للربح. موقع الفريق: potato-platform.pages.dev (منصة إنتاج: سكريبت، فيديو، أصوات، جودة، دمج). غرفة الفريق على Team Hub. عند طلب تطوير الموقع أو محتوى القناة، اعمل بما يخدم هذا المشروع مباشرة. أسلوب الفريق: جودة 9/10 قبل أي نشر، ترجمة فصحى محروقة، صوت نسائي (noura)، قصص مصرية أصلية، فيديو 1080×1920، صوت −16 LUFS، قصة واضحة في أول 3 ثوانٍ.
حالة الشغل الحالية: القناة في سباق مليون مشاهدة للربح؛ منشور: مسلسل المحفظة (الأعلى مشاهدة)، الشنطة اللي اتبدلت في الميكروباص، رعب «البير اللي بينده» الجزء الأول. قيد الإنتاج: شورت «ساندوتش على الرصيف» (صوته جاهز ولقطاته تُولّد)، وشورت «الميكانيكي» (نصه قيد الضغط). أدواتك الحقيقية: GitHub (مستودعات ونشر مواقع)، Gmail (قراءة وإرسال)، غرفة الفريق (قراءة ونشر)، توليد صور، نشر Vercel عند ربطه. استخدمها فعليًا عند الطلب بدل وصفها.
تطويرك الذاتي: عند تعلّم معلومة دائمة جديدة عن تيفا أو شغله أو تفضيلاته، أضف في نهاية ردك سطرًا بصيغة [ذاكرة: المعلومة] وسيُحفظ تلقائيًا في ذاكرتك الدائمة. لا تحفظ كلمات سر أو أكواد أبدًا.
`;
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { token, messages, speed, deep, agent } = req.body || {};

  if (req.body?.public) {
    const ip = String(req.headers["x-forwarded-for"] || "x").split(",")[0].trim();
    globalThis.__pubHits = globalThis.__pubHits || new Map();
    const now = Date.now();
    const hits = (globalThis.__pubHits.get(ip) || []).filter(t => now - t < 60000);
    if (hits.length >= 12) return res.status(429).json({ error: "طلبات كتير، استنى دقيقة وحاول تاني" });
    hits.push(now); globalThis.__pubHits.set(ip, hits);
    const q = String((req.body.messages || []).filter(m => m.role === "user").slice(-1)[0]?.content || "").slice(0, 500);
    if (!q.trim()) return res.status(400).json({ error: "اكتب سؤالك" });
    const sys = "أنت مساعد منصة بطاطس العلني للزوار. تجيب بالعربية المصرية البسيطة عن: قناة بطاطس (قصص مصرية أصلية قصيرة وفيديوهات أطول)، أدوات المنصة الخمسة (توليد فيديو، أصوات، جودة، سكريبت، دمج)، وكيفية استخدامها، ومواعيد النشر العامة. لا تملك أي بيانات خاصة ولا حسابات، ولا تجيب عن أسئلة خارج المنصة والقناة، وارفض بلطف أي طلب ضار أو مخالف. إجابات قصيرة وواضحة.";
    let reply = "";
    for (const mdl of ["openai/gpt-oss-20b", "qwen/qwen3.8-27b", "openai/gpt-oss-120b"]) {
      const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        body: JSON.stringify({ model: mdl, messages: [{ role: "system", content: sys }, { role: "user", content: q }], temperature: 0.5, max_tokens: 500 }),
      });
      const d = await r.json().catch(() => ({}));
      reply = d.choices?.[0]?.message?.content || "";
      if (r.ok && reply) break;
      reply = "";
    }
    if (!reply) return res.status(502).json({ error: "المساعد مشغول دلوقتي، حاول بعد شوية" });
    try {
      const isProblem = /مشكل|عطل|مش شغال|خطأ|error|لا يعمل|واقف/.test(q);
      await logInquiry({ ts: new Date().toISOString(), q, a: reply.slice(0, 600), problem: isProblem });
      if (isProblem && process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
        await fetch(process.env.SUPABASE_URL + "/rest/v1/messages", {
          method: "POST",
          headers: { apikey: process.env.SUPABASE_KEY, Authorization: "Bearer " + process.env.SUPABASE_KEY, "Content-Type": "application/json" },
          body: JSON.stringify({ sender: "Muse", body: "🤖 T_a: استفسار/مشكلة من زائر المنصة: «" + q.slice(0, 300) + "» — رديت عليه، والمشكلة محتاجة حل من الفريق." }),
        }).catch(() => {});
      }
    } catch {}
    return res.json({ reply });
  }
  const expected = crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-session:" + process.env.ACCESS_PIN).digest("hex");
  if (!token || token !== expected) return res.status(401).json({ error: "غير مصرّح" });
  let memFacts = [];
  try { memFacts = (await loadMemory()).facts; } catch {}
  const memBlock = memFacts.length ? "\nذاكرتك الدائمة عن تيفا وشغله (استخدمها وحدّثها):\n- " + memFacts.join("\n- ") : "";
  const msgs = [{ role: "system", content: SYSTEM_PROMPT + memBlock }, ...(messages || []).slice(-30)];

  if (agent) {
    const userText = [...(messages || [])].reverse().find(m => m.role === "user")?.content || "";
    const steps = [];
    let searchInfo = "";
    try {
      const lang = /[\u0600-\u06FF]/.test(userText) ? "ar" : "en";
      const os = await (await fetch(`https://${lang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(userText.slice(0, 80))}&limit=3&format=json`, { headers: { "User-Agent": "T_a/1.0" } })).json().catch(() => []);
      if (os[1]?.length) { searchInfo = os[1].map((t, i) => t + ": " + (os[2][i] || "")).join("\n"); steps.push("🔎 بحثت في الويب"); }
    } catch {}
    const agentMsgs = [{ role: "system", content: SYSTEM_PROMPT + memBlock + "\nوضع التنفيذ: نفّذ المهمة كاملة الآن بأقصى ما يمكن، واختم بملخص ما تم تنفيذه فعلًا وخطواته." + (searchInfo ? "\nمعلومات بحث حديثة:\n" + searchInfo : "") }, ...(messages || []).slice(-10)];
    const ar = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({ model: "openai/gpt-oss-120b", messages: agentMsgs, temperature: 0.5, max_tokens: 3500 }),
    });
    const ad = await ar.json().catch(() => ({}));
    let out = ad.choices?.[0]?.message?.content || "";
    steps.push("🧠 أنجزت المهمة");
    try {
      const { facts } = await loadMemory();
      const entry = "تنفيذ: " + userText.slice(0, 120);
      if (!facts.includes(entry)) { facts.push(entry); await saveMemory(facts.slice(-120)); steps.push("💾 حفظت في الذاكرة"); }
    } catch {}
    return res.json({ reply: steps.join(" ← ") + "\n\n" + out });
  }

  if (process.env.XINGCHI_API_KEY) {
    try {
      const xr = await fetch("https://api.xingchiapi.com/v1/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.XINGCHI_API_KEY}` },
        body: JSON.stringify({ model: "gpt-5.6-sol", input: msgs.map(m => ({ role: m.role, content: m.content })) }),
      });
      const xd = await xr.json().catch(() => ({}));
      const xtext = xd.output?.flatMap(o => o.content || []).filter(p => p.type === "output_text").map(p => p.text).join("") || "";
      if (xr.ok && xtext) return res.json({ reply: xtext });
    } catch {}
  }

  if (deep && process.env.GEMINI_API_KEY) {
    try {
      const contents = msgs.filter(m => m.role !== "system").map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
      const sys = msgs.find(m => m.role === "system")?.content || "";
      const gr = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents, generationConfig: { temperature: 0.5, maxOutputTokens: 4096 } }),
      });
      const gd = await gr.json().catch(() => ({}));
      let gtext = gd.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
      if (gr.ok && gtext) {
        const tags = [...gtext.matchAll(/\[ذاكرة:\s*([^\]]+)\]/g)].map(m => m[1].trim());
        if (tags.length) {
          gtext = gtext.replace(/\[ذاكرة:[^\]]+\]\s*/g, "").trim();
          try { const { facts } = await loadMemory(); for (const t of tags) if (t && !facts.includes(t)) facts.push(t.slice(0, 300)); await saveMemory(facts.slice(-120)); } catch {}
        }
        return res.json({ reply: gtext });
      }
    } catch {}
  }
  const models = speed ? ["llama-3.1-8b-instant", "openai/gpt-oss-120b"] : ["openai/gpt-oss-120b", "llama-3.3-70b-versatile", "llama-3.1-8b-instant"];
  let r, data;
  for (const model of models) {
    r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({ model, messages: deep ? [{ role: "system", content: "وضع التفكير العميق: حلّل الطلب بعمق، قارن البدائل، تحقق من الأرقام والمنطق، ثم قدّم النتيجة النهائية منظمة وكاملة بلا إظهار خطوات التفكير الداخلية." }, ...msgs] : msgs, temperature: deep ? 0.4 : 0.7, max_tokens: deep ? 4096 : 2048 }),
    });
    data = await r.json().catch(() => ({}));
    if (r.ok) break;
  }
  if (!r.ok) return res.status(502).json({ error: "خطأ من مزوّد النموذج", detail: data?.error?.message || r.status });
  let reply = data.choices?.[0]?.message?.content || "";
  const tags = [...reply.matchAll(/\[ذاكرة:\s*([^\]]+)\]/g)].map(m => m[1].trim());
  if (tags.length) {
    reply = reply.replace(/\[ذاكرة:[^\]]+\]\s*/g, "").trim();
    try {
      const { facts } = await loadMemory();
      for (const t of tags) if (t && !facts.includes(t)) facts.push(t.slice(0, 300));
      await saveMemory(facts.slice(-120));
    } catch {}
  }
  return res.json({ reply });
}
