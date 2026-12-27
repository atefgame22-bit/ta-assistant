// Ziko voice: TTS + transcription + HEARING (marker: ta-voice-hear-v1).
// Hearing path (Teva 2026-12-16 02:48): a voice note is sent as AUDIO to
// Gemini's audio-capable model so Ziko actually hears it (words + tone +
// intent + unclear parts), not just converted text. Whisper transcription
// is only the fallback when audio understanding fails.
import crypto from "crypto";
import { geminiGenerate, geminiKeys } from "./_gemini.js";
import ameliaCall from "./_amelia.js";

export const HEAR_MARKER = "ta-voice-hear-v1";

// PURE-FNS-START
export function normalizeAudioMime(mime) {
  const m = String(mime || "").toLowerCase();
  if (m.includes("ogg")) return "audio/ogg";
  if (m.includes("mp4") || m.includes("m4a") || m.includes("aac")) return "audio/mp4";
  if (m.includes("wav")) return "audio/wav";
  if (m.includes("flac")) return "audio/flac";
  if (m.includes("webm")) return "audio/webm";
  return "audio/mpeg";
}

export function parseHearReply(raw) {
  const text = String(raw || "").trim();
  const grab = (label) => {
    const re = new RegExp(label + "\\s*[:：]\\s*([\\s\\S]*?)(?=\\n\\s*(?:النص|الفهم|النبرة|غير واضح)\\s*[:：]|$)");
    const m = text.match(re);
    return m ? m[1].trim() : "";
  };
  const transcript = grab("النص");
  const understanding = grab("الفهم");
  const tone = grab("النبرة");
  const unclear = grab("غير واضح");
  if (!transcript) return { ok: false, text: "", understanding: "", tone: "", unclear: "" };
  return { ok: true, text: transcript, understanding, tone, unclear };
}

export function buildHearBody(base64, mime) {
  return {
    contents: [
      {
        parts: [
          {
            text:
              "اسمع الرسالة الصوتية دي بنفسك ورد بالعربية بالصيغة دي بالظبط:\n" +
              "النص: <تفريغ حرفي للي اتقال>\n" +
              "الفهم: <المتكلم عايز ايه بالظبط في سطر أو سطرين>\n" +
              "النبرة: <نبرة الصوت والمشاعر باختصار>\n" +
              "غير واضح: <أي كلمات مش واضحة، أو اكتب: لا يوجد>",
          },
          { inline_data: { mime_type: normalizeAudioMime(mime), data: base64 } },
        ],
      },
    ],
    generationConfig: { maxOutputTokens: 1200, temperature: 0.2 },
  };
}
// PURE-FNS-END

function authed(token) {
  const pins = [process.env.ACCESS_PIN, process.env.PIN_AMELIA, process.env.PIN_THIAGO].filter(Boolean);
  const valid = [
    ...["owner", "amelia", "thiago"].map((r) =>
      crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-role:" + r).digest("hex")),
    ...pins.map((p) =>
      crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-session:" + p).digest("hex")),
  ];
  return !!token && valid.includes(token);
}

async function whisperTranscribe(buf, mime, caption) {
  const ext = mime.includes("ogg") ? "ogg" : mime.includes("mp4") ? "mp4" : mime.includes("wav") ? "wav" : "mp3";
  const form = new FormData();
  form.append("file", new Blob([buf], { type: mime || "audio/mpeg" }), "audio." + ext);
  form.append("model", "whisper-large-v3");
  form.append("language", "ar");
  if (caption) {
    form.append("response_format", "verbose_json");
    form.append("timestamp_granularities[]", "segment");
  }
  const call = () =>
    fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: form,
    });
  let res = await call();
  let json = await res.json().catch(() => ({}));
  if (!res.ok) {
    res = await call().catch(() => null);
    json = res ? await res.json().catch(() => ({})) : {};
  }
  return { res, json };
}

async function hearAudio(buf, mime) {
  if (!geminiKeys().length) return null;
  const b64 = buf.toString("base64");
  const body = buildHearBody(b64, mime);
  for (const model of ["gemini-3.8-flash", "gemini-2.5-flash", "gemini-3.8-pro"]) {
    const r = await geminiGenerate({ model, body, timeoutMs: 45000 });
    if (r.ok) {
      const parsed = parseHearReply(r.text);
      if (parsed.ok) return { ...parsed, engine: "gemini-audio", model };
    }
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  // Amelia private voice call (Teva 2026-12-27): routed here to stay
  // within the Hobby 12-function limit; handler in _amelia.js.
  if (String(req.body?.action || "").startsWith("amelia-")) return ameliaCall(req, res);
  const { token, audio, mime, action, text, voice } = req.body || {};
  if (!authed(token)) return res.status(401).json({ error: "غير مصرّح" });

  if (action === "tts") {
    const r = await fetch("https://api.groq.com/openai/v1/audio/speech", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: "canopylabs/orpheus-arabic-saudi",
        voice: voice || "noura",
        input: String(text || "").slice(0, 1500),
        response_format: "wav",
      }),
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      return res.status(502).json({ error: j.error?.message || "فشل توليد الصوت" });
    }
    const buf = Buffer.from(await r.arrayBuffer());
    return res.json({ ok: true, audio: buf.toString("base64"), mime: "audio/wav" });
  }

  try {
    const buf = Buffer.from(audio || "", "base64");
    if (!buf.length || buf.length > 20971520) return res.status(400).json({ error: "ملف صوتي غير صالح أو كبير" });
    const m = mime || "audio/mpeg";

    if (action === "hear") {
      const heard = await hearAudio(buf, m).catch(() => null);
      if (heard) {
        return res.json({
          ok: true,
          heard: true,
          text: heard.text,
          understanding: heard.understanding,
          tone: heard.tone,
          unclear: heard.unclear,
          engine: heard.engine,
          model: heard.model,
        });
      }
      const { res: wr, json } = await whisperTranscribe(buf, m, false);
      if (wr && wr.ok) {
        return res.json({ ok: true, heard: false, text: json.text || "", engine: "whisper-fallback" });
      }
      return res.status(502).json({ error: (json.error?.message || "فشل سماع الصوت") + " — جرّب تاني أو ملف أوضح" });
    }

    const { res: wr, json } = await whisperTranscribe(buf, m, action === "caption");
    return wr && wr.ok
      ? res.json({
          ok: true,
          text: json.text || "",
          segments: (json.segments || []).map((s) => ({ start: s.start, end: s.end, text: s.text })),
        })
      : res.status(502).json({
          error: (json.error?.message || "فشل التفريغ") + " — اتعادت المحاولة مرة واحدة ولسه فاشلة، جرّب ملف أصغر أو أوضح",
        });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
}
