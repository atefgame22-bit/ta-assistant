// Ziko vision handler — marker ta-vision-retry-v2.
// Fix (2026-12-16, Teva phone test): the old handler tried 3 models
// sequentially at 30s each (plus key retries), which can exceed the
// platform function duration and get killed mid-flight; the client then
// showed a generic «وقف لحظيًا» with no reason. Now: bounded total
// budget, fast model first, one retry on transient errors, Groq vision
// as a real fallback path, and a literal error category in every reply.
import crypto from "crypto";
import { geminiGenerate as _gem, geminiKeys as _gkeys } from "./_gemini.js";

export const maxDuration = 60;
export const VISION_MARKER = "ta-vision-retry-v2";

const MODELS = ["gemini-2.5-flash", "gemini-3.8-flash", "gemini-3.8-pro"];
const GROQ_MODELS = [
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "meta-llama/llama-4-maverick-17b-128e-instruct",
];
const PER_ATTEMPT_MS = 15000;
const TOTAL_BUDGET_MS = 45000;
const MAX_IMAGE_B64 = 4_500_000; // ~3.4MB decoded; client downscales well below this
const DEFAULT_PROMPT = "صِف الصورة بالعربية بالتفصيل، واقرأ أي نص ظاهر فيها.";

export function classifyVisionError({ status = 0, json = {}, error = null, text = "" } = {}) {
  if (error) return /abort|timeout/i.test(String(error.message || error)) ? "timeout" : "network";
  const msg = `${json?.error?.status || ""} ${json?.error?.message || ""}`;
  if (status === 400) return /image|inline|mime|decode|invalid/i.test(msg) ? "bad-image" : "bad-request";
  if ([401, 403].includes(status)) return "auth";
  if (status === 404) return "model-missing";
  if (status === 429 || /quota|resource[_\\s-]?exhausted|rate[_\\s-]?limit/i.test(msg)) return "quota";
  if (status >= 500) return "model";
  if (!String(text || "").trim()) return "empty";
  return "model";
}

export const TRANSIENT_CATEGORIES = new Set(["timeout", "network", "quota", "model", "empty"]);

export function visionBody(model, prompt, mime, data) {
  const generationConfig = { temperature: 0.2, maxOutputTokens: 2048 };
  // 2.5-flash thinking can eat the budget and return empty text; vision
  // reading does not need it.
  if (model === "gemini-2.5-flash") generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return {
    contents: [
      {
        parts: [
          { text: prompt || DEFAULT_PROMPT },
          { inline_data: { mime_type: mime || "image/jpeg", data } },
        ],
      },
    ],
    generationConfig,
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function runVision({
  image,
  mime,
  prompt,
  gem = _gem,
  keys = _gkeys(),
  fetchImpl = fetch,
  groqKey = process.env.GROQ_API_KEY,
  now = Date.now,
  sleepImpl = sleep,
} = {}) {
  if (!image || typeof image !== "string") return { ok: false, category: "bad-image", detail: "missing image", attempts: 0 };
  if (image.length > MAX_IMAGE_B64) return { ok: false, category: "bad-image", detail: "image too large", attempts: 0 };
  const started = now();
  let attempts = 0;
  let last = { category: "model", detail: "" };

  if (keys.length) {
    for (const model of MODELS) {
      for (let retry = 0; retry < 2; retry++) {
        if (now() - started > TOTAL_BUDGET_MS) return { ok: false, category: "timeout", detail: "total budget exceeded", attempts };
        attempts++;
        const r = await gem({ model, body: visionBody(model, prompt, mime, image), timeoutMs: PER_ATTEMPT_MS });
        if (r.ok && r.text && r.text.trim()) return { ok: true, reply: r.text, model, attempts };
        const category = classifyVisionError(r);
        last = { category, detail: `${model}: ${r.json?.error?.message || r.error?.message || "HTTP " + r.status}`.slice(0, 220) };
        if (category === "bad-image" || category === "bad-request") return { ok: false, ...last, attempts };
        if (retry === 0 && TRANSIENT_CATEGORIES.has(category)) { await sleepImpl(800); continue; }
        break;
      }
    }
  }

  // Real fallback: Groq vision models, when a Groq key is configured.
  if (groqKey) {
    const dataUrl = `data:${mime || "image/jpeg"};base64,${image}`;
    for (const model of GROQ_MODELS) {
      if (now() - started > TOTAL_BUDGET_MS) break;
      attempts++;
      try {
        const res = await fetchImpl("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${groqKey}` },
          signal: AbortSignal.timeout(PER_ATTEMPT_MS),
          body: JSON.stringify({
            model,
            messages: [{ role: "user", content: [
              { type: "text", text: prompt || DEFAULT_PROMPT },
              { type: "image_url", image_url: { url: dataUrl } },
            ] }],
            max_tokens: 1024,
          }),
        });
        const json = await res.json().catch(() => ({}));
        const text = json.choices?.[0]?.message?.content || "";
        if (res.ok && text.trim()) return { ok: true, reply: text, model, attempts };
        last = { category: classifyVisionError({ status: res.status, json, text }), detail: `${model}: HTTP ${res.status}` };
      } catch (error) {
        last = { category: classifyVisionError({ error }), detail: `${model}: ${String(error.message || error).slice(0, 120)}` };
      }
    }
  }

  return { ok: false, ...last, attempts };
}

function authorized(token) {
  if (!token) return false;
  const pins = [process.env.ACCESS_PIN, process.env.PIN_AMELIA, process.env.PIN_THIAGO].filter(Boolean);
  const valid = [
    ...["owner", "amelia", "thiago"].map((r) =>
      crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-role:" + r).digest("hex")),
    ...pins.map((p) =>
      crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-session:" + p).digest("hex")),
  ];
  return valid.includes(token);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { token, image, mime, prompt, action } = req.body || {};
  if (action === "models") {
    const r = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    });
    const j = await r.json().catch(() => ({}));
    return res.json({ ok: r.ok, models: (j.data || []).map((m) => m.id) });
  }
  if (!authorized(token)) return res.status(401).json({ error: "غير مصرّح", category: "auth" });
  try {
    const out = await runVision({ image, mime, prompt });
    if (out.ok) return res.json({ ok: true, reply: out.reply, model: out.model, attempts: out.attempts });
    return res.json({ ok: false, category: out.category, error: "تعذر تحليل الصورة", detail: out.detail, attempts: out.attempts });
  } catch (e) {
    return res.json({ ok: false, category: "network", error: "تعذر تحليل الصورة", detail: String(e.message || e).slice(0, 200) });
  }
}
