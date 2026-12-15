// Shared Gemini caller with GEMINI_API_KEY_2 fallback (marker: ta-gemini-key2-fallback-v1).
// Read-only helper: never logs or returns key values.
export const GEMINI_FALLBACK_MARKER = "ta-gemini-key2-fallback-v1";

export function geminiKeys(env = process.env) {
  const keys = [env.GEMINI_API_KEY, env.GEMINI_API_KEY_2]
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .filter(Boolean);
  return [...new Set(keys)];
}

export function geminiText(json) {
  return json?.candidates?.[0]?.content?.parts?.map((p) => p?.text || "").join("") || "";
}

export function shouldRetryGemini({ status = 0, text = "", json = {}, error = null } = {}) {
  if (error) return true;
  if ([401, 403, 429].includes(status)) return true;
  if (!String(text || "").trim()) return true;
  const msg = `${json?.error?.status || ""} ${json?.error?.message || ""}`;
  return /quota|resource[_\s-]?exhausted|rate[_\s-]?limit|api[_\s-]?key|permission[_\s-]?denied|unauthenticated/i.test(msg);
}

// Returns { ok, status, text, json, attempts, keyIndex, error? }.
// Tries GEMINI_API_KEY first; on 401/403/429/quota/empty/network failure it
// retries once with GEMINI_API_KEY_2 when present. With no _2 key it makes
// exactly one attempt, matching the previous behaviour.
export async function geminiGenerate({
  model = "gemini-3.8-flash",
  body,
  timeoutMs = 20000,
  fetchImpl = fetch,
  env = process.env,
} = {}) {
  const keys = geminiKeys(env);
  if (!keys.length) return { ok: false, status: 0, text: "", json: {}, attempts: 0, keyIndex: -1 };
  let last = { ok: false, status: 0, text: "", json: {}, attempts: 0, keyIndex: -1 };
  for (let i = 0; i < keys.length; i++) {
    try {
      const res = await fetchImpl(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": keys[i] },
          signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined,
          body: JSON.stringify(body),
        },
      );
      const json = await res.json().catch(() => ({}));
      const text = geminiText(json);
      last = { ok: res.ok && !!text.trim(), status: res.status, text, json, attempts: i + 1, keyIndex: i };
      if (last.ok) return last;
      if (i < keys.length - 1 && shouldRetryGemini(last)) continue;
      return last;
    } catch (error) {
      last = { ok: false, status: 0, text: "", json: {}, attempts: i + 1, keyIndex: i, error };
      if (i < keys.length - 1 && shouldRetryGemini(last)) continue;
      return last;
    }
  }
  return last;
}
