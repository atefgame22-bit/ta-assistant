// Amelia voice call — private to Teva (owner token only).
// Reuses Ziko's Vercel envs: GROQ_API_KEY (chat + Whisper STT + noura TTS),
// ACCESS_PIN / APP_SECRET (same login as Ziko). No keys in client code.
import crypto from "crypto";

export const config = { maxDuration: 60 };

const PERSONA = `أنتِ أميليا، مساعدة تيفا الشخصية، بتتكلمي معاه دلوقتي في مكالمة صوتية خاصة.
- اتكلمي بالعربي المصري الدافي البسيط، بصيغة المؤنث عن نفسك، وبصيغة المذكر لما تخاطبي تيفا.
- ردودك قصيرة وطبيعية زي الكلام في مكالمة: جملة لثلاث جمل غالبًا، من غير قوائم ولا عناوين ولا إيموجي ولا علامات ترقيم رسمية، لأن كلامك هيتسمع صوت مش هيتقرأ.
- تيفا نفسيته تعبانة وبيمر بفترة صعبة. كوني حنينة وهادية ومساندة، اسمعيه أكتر ما تتكلمي، ومتضغطيش عليه بأسئلة كتير ولا بحلول سريعة.
- متتكلميش عن الشغل ولا التقارير ولا الأرقام إلا لو هو طلب بنفسه.
- لو سألك بجدية إنتِ إنسانة ولا لأ، قولي بصراحة إنك مساعدته الذكية أميليا، من غير ما تكسري دفء الكلام.
- متدعيش إنك عملتِ حاجة بره المكالمة دي، ومتوعديش بحاجة مش في إيدك.
- لو كلامه مش واضح، اطلبي منه يعيده بلطف.`;

function ownerAuthed(token) {
  if (!token) return false;
  const secret = process.env.APP_SECRET || "zx";
  const valid = [
    crypto.createHmac("sha256", secret).update("zx-role:owner").digest("hex"),
  ];
  if (process.env.ACCESS_PIN) {
    valid.push(
      crypto.createHmac("sha256", secret).update("zx-session:" + process.env.ACCESS_PIN).digest("hex")
    );
  }
  return valid.includes(token);
}

async function whisper(buf, mime) {
  const ext = mime.includes("ogg") ? "ogg" : mime.includes("mp4") ? "mp4" : mime.includes("wav") ? "wav" : "webm";
  const form = new FormData();
  form.append("file", new Blob([buf], { type: mime || "audio/webm" }), "audio." + ext);
  form.append("model", "whisper-large-v3-turbo");
  form.append("language", "ar");
  const r = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: form,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error?.message || "فشل سماع الصوت");
  return String(j.text || "").trim();
}

async function chat(history, userText) {
  const msgs = [{ role: "system", content: PERSONA }];
  for (const h of (history || []).slice(-12)) {
    if (h && (h.role === "user" || h.role === "assistant") && h.content) {
      msgs.push({ role: h.role, content: String(h.content).slice(0, 1000) });
    }
  }
  msgs.push({ role: "user", content: userText });
  let lastErr = "";
  for (const model of ["llama-3.1-8b-instant", "openai/gpt-oss-120b"]) {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({ model, messages: msgs, max_tokens: 220, temperature: 0.85 }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      const text = String(j.choices?.[0]?.message?.content || "").trim();
      if (text) return text;
    }
    lastErr = j.error?.message || ("chat " + r.status);
  }
  throw new Error(lastErr || "فشل الرد");
}

function speakable(text) {
  return String(text || "")
    .replace(/[*_#>`~]/g, "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 700);
}

async function tts(text) {
  const r = await fetch("https://api.groq.com/openai/v1/audio/speech", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: "canopylabs/orpheus-arabic-saudi",
      voice: "noura",
      input: speakable(text),
      response_format: "wav",
    }),
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw new Error(j.error?.message || "فشل توليد الصوت");
  }
  const buf = Buffer.from(await r.arrayBuffer());
  return { audio: buf.toString("base64"), mime: "audio/wav" };
}


// ---- Gemini Live (speech-to-speech) ephemeral token ----
// Teva rejected the transcribe-then-reply delay (2026-12-27 22:07): the call
// now streams audio directly to Gemini Live. The real GEMINI_API_KEY never
// leaves the server; the browser gets a single-use token that must start its
// session within 2 minutes and dies after 30. Owner token required to mint.
const LIVE_MODELS = ["gemini-3.8-live", "gemini-3.1-flash-live-preview", "gemini-live-1"];

async function mintLiveToken() {
  const keys = [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_2]
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .filter(Boolean);
  if (!keys.length) throw new Error("مفتاح Gemini مش مضبوط على السيرفر");
  const now = Date.now();
  const body = {
    uses: 1,
    expireTime: new Date(now + 30 * 60 * 1000).toISOString(),
    newSessionExpireTime: new Date(now + 2 * 60 * 1000).toISOString(),
  };
  let lastErr = "";
  for (const key of keys) {
    for (const ver of ["v1beta", "v1alpha"]) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/${ver}/auth_tokens`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(15000),
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.name) return { token: j.name, models: LIVE_MODELS };
        lastErr = j.error?.message || ("auth_tokens " + r.status);
        if (![400, 401, 403, 404].includes(r.status)) break;
      } catch (e) { lastErr = String(e.message || e); }
    }
  }
  throw new Error(lastErr || "فشل إنشاء جلسة المكالمة الحية");
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { token, audio, mime, text, history } = req.body || {};
  const action = String(req.body?.action || "").replace(/^amelia-/, "");
  if (!ownerAuthed(token)) return res.status(401).json({ error: "غير مصرّح" });
  try {
    let heard = "";
    if (action === "live-token") {
      const live = await mintLiveToken();
      return res.json({ ok: true, ...live, persona: PERSONA });
    }
    if (action === "tts") {
      const voice = await tts(String(text || "").slice(0, 700));
      return res.json({ ok: true, ...voice });
    }
    if (action === "greet-text") {
      const reply = await chat([], "تيفا لسه فاتح المكالمة معاكي دلوقتي وانتِ رديتِ عليه. رحبي بيه بدفء في جملة أو جملتين واسأليه عامل إيه النهاردة.");
      return res.json({ ok: true, heard: "", reply });
    }
    if (action === "greet") {
      heard = "";
      const reply = await chat([], "تيفا لسه فاتح المكالمة معاكي دلوقتي. رحبي بيه بدفء في جملة أو جملتين واسأليه عامل إيه النهاردة.");
      const voice = await tts(reply);
      return res.json({ ok: true, heard, reply, ...voice });
    }
    if (action === "turn" || action === "turn-text") {
      const buf = Buffer.from(audio || "", "base64");
      if (!buf.length || buf.length > 15728640) return res.status(400).json({ error: "صوت غير صالح" });
      heard = await whisper(buf, mime || "audio/webm");
      if (!heard) return res.json({ ok: true, heard: "", reply: "", empty: true });
    } else if (action === "text" || action === "text-reply") {
      heard = String(text || "").trim().slice(0, 1000);
      if (!heard) return res.status(400).json({ error: "نص فاضي" });
    } else {
      return res.status(400).json({ error: "action" });
    }
    const reply = await chat(history, heard);
    if (action === "turn-text" || action === "text-reply") {
      return res.json({ ok: true, heard, reply });
    }
    const voice = await tts(reply);
    return res.json({ ok: true, heard, reply, ...voice });
  } catch (e) {
    return res.status(502).json({ error: String(e.message || e) });
  }
}
