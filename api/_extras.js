// ta-translate-fallback-v1 + ta-content-mgr-v1 + ta-automation-v1 + ta-scripts-v1
// (Teva 2026-12-15 23:46 Cairo — worthwhile free parts of زيكو's proposal list).
// Underscore file: no extra Vercel function. No paid APIs, no keys: Gemini/Groq
// already cover LLM work; LibreTranslate public endpoints are the free fallback.
// Survey boundary unchanged: nothing here solves tests or auto-submits anything.

import { sb, pubUrl } from "./_grant.js";

export const TRANSLATE_FALLBACK_MARK = "ta-translate-fallback-v1";
export const CONTENT_MGR_MARK = "ta-content-mgr-v1";
export const AUTOMATION_MARK = "ta-automation-v1";
export const SCRIPTS_MARK = "ta-scripts-v1";

// ---------- pure: translation fallback chain ----------
// LibreTranslate public instances (no key). Order: main public endpoint first,
// then community mirrors. All may rate-limit; the chain tries each in turn.
export const LT_ENDPOINTS = [
  "https://libretranslate.com/translate",
  "https://translate.argosopentech.com/translate",
  "https://libretranslate.de/translate",
];
export const LT_LANG = { ar: "ar", "ar-eg": "ar", en: "en", fr: "fr", de: "de", es: "es", tr: "tr" };
export function ltLang(code) { return LT_LANG[String(code || "").toLowerCase()] || null; }

export async function libreTranslate(text, from, to, fetchFn) {
  const src = ltLang(from), dst = ltLang(to);
  if (!src || !dst) return { ok: false, error: "لغة مش مدعومة في البديل المجاني" };
  const f = fetchFn || fetch;
  const errors = [];
  for (const ep of LT_ENDPOINTS) {
    try {
      const r = await f(ep, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: String(text || "").slice(0, 4000), source: src, target: dst, format: "text" }),
        signal: AbortSignal.timeout(12000),
      });
      const j = await r.json().catch(() => ({}));
      const out = String(j.translatedText || "").trim();
      if (r.ok && out) return { ok: true, text: out, engine: "libretranslate", endpoint: ep };
      errors.push(ep + " (" + (r.status || "?") + ")");
    } catch (e) { errors.push(ep + " (" + String(e.message || e).slice(0, 40) + ")"); }
  }
  return { ok: false, error: "البديل المجاني ما ردش: " + errors.join("، ") };
}

// Gemini first (glossary-aware), LibreTranslate fallback, honest failure last.
export async function translateWithFallback(text, from, to, deps) {
  const { gemini } = deps || {};
  if (typeof gemini === "function") {
    try {
      const out = String(await gemini() || "").trim();
      if (out) return { ok: true, text: out, engine: "gemini" };
    } catch {}
  }
  const lt = await libreTranslate(text, from, to, deps && deps.fetchFn);
  if (lt.ok) return lt;
  return { ok: false, text: "", engine: "none", error: "الترجمة فشلت على المحركين — Gemini والبديل المجاني. " + (lt.error || "") };
}

// ---------- pure: content manager ----------
const FOLDER_LABELS = { ta: "ملفات زيكو", ranking: "الترتيب", shortb: "Short B", shorta: "Short A", story: "قصص", chat: "الغرفة", hub: "الغرفة", batatas: "بطاطس", horror: "رعب", voice: "أصوات", img: "صور", image: "صور" };
export function folderOf(name) {
  const n = String(name || "");
  if (n.includes("/")) return n.split("/")[0] || "عام";
  const tok = n.split(/[_\-.]/)[0].toLowerCase();
  return FOLDER_LABELS[tok] || tok || "عام";
}
export function fileKind(name) {
  const n = String(name || "").toLowerCase();
  if (/\.(png|jpe?g|gif|webp|svg)$/.test(n)) return "image";
  if (/\.(mp4|webm|mov)$/.test(n)) return "video";
  if (/\.(mp3|wav|ogg|m4a)$/.test(n)) return "audio";
  if (/\.(md|txt|json|csv|srt|js|py|html)$/.test(n)) return "text";
  return "file";
}
// Only زيكو's own outputs may be deleted/renamed away; everything else is read-only here.
export function isOwnTaFile(name) { return /^ta[_-]/.test(String(name || "")); }
export function searchFiles(files, q) {
  const s = String(q || "").trim().toLowerCase();
  const list = (files || []).map(f => ({ ...f, folder: folderOf(f.name), kind: fileKind(f.name), own: isOwnTaFile(f.name), url: pubUrl(f.name) }));
  if (!s) return list;
  return list.filter(f => f.name.toLowerCase().includes(s) || f.folder.toLowerCase().includes(s));
}
export function sanitizeContentName(n) {
  const s = String(n || "").replace(/[^\w.\-؀-ۿ ]+/g, "_").replace(/\s+/g, "_").slice(0, 120);
  return s && !s.startsWith(".") ? s : "";
}

export async function copyStorage(src, dst) {
  const { url, key } = sb();
  const r = await fetch(url + "/storage/v1/object/copy", {
    method: "POST",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ bucketId: "room-files", sourceKey: "chat/" + src, destinationKey: "chat/" + dst }),
    signal: AbortSignal.timeout(20000),
  });
  return r.ok;
}
export async function deleteStorage(name) {
  const { url, key } = sb();
  const r = await fetch(url + "/storage/v1/object/room-files", {
    method: "DELETE",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: ["chat/" + name] }),
    signal: AbortSignal.timeout(20000),
  });
  return r.ok;
}

// ---------- pure: automation schedules ----------
export const AUTO_TYPES = ["hub_summary", "translate_batch", "content_pack", "competitor_scan"];
export function normalizeSchedule(s) {
  if (!s || !AUTO_TYPES.includes(s.type)) return null;
  const hour = Math.max(0, Math.min(23, parseInt(s.hour, 10) || 8));
  return {
    id: String(s.id || ("auto_" + Date.now().toString(36))).slice(0, 40),
    type: s.type,
    title: String(s.title || s.type).slice(0, 80),
    hour,
    enabled: s.enabled !== false,
    input: String(s.input || "").slice(0, 3000),
    from: String(s.from || "en").slice(0, 8),
    to: String(s.to || "ar").slice(0, 8),
  };
}
export function cairoParts(nowMs) {
  try {
    const d = new Date(new Date(nowMs).toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
    const p2 = n => String(n).padStart(2, "0");
    return { day: d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()), hour: d.getHours() };
  } catch { const d = new Date(nowMs); return { day: d.toISOString().slice(0, 10), hour: d.getUTCHours() }; }
}
// Due = enabled, Cairo hour reached, not already run today (state.lastRun[id] === day).
export function dueSchedules(schedules, state, nowMs) {
  const { day, hour } = cairoParts(nowMs);
  const last = (state && state.lastRun) || {};
  return (schedules || []).filter(s => s && s.enabled && hour >= s.hour && last[s.id] !== day)
    .map(s => ({ ...s, _day: day }));
}
export function markRan(state, id, day) {
  const st = state && typeof state === "object" ? { ...state } : {};
  st.lastRun = { ...(st.lastRun || {}), [id]: day };
  return st;
}

// ---------- pure: saved scripts ----------
export function normalizeScript(s) {
  if (!s) return null;
  const lang = s.lang === "python" ? "python" : "javascript";
  const code = String(s.code || "").slice(0, 20000);
  if (!code.trim()) return null;
  return {
    id: String(s.id || ("scr_" + Date.now().toString(36))).slice(0, 40),
    name: String(s.name || "سكربت").slice(0, 80),
    lang, code,
    updatedAt: new Date().toISOString(),
  };
}
export function scriptLogEntry(script, output, ok) {
  return {
    at: new Date().toISOString(),
    scriptId: String(script && script.id || ""),
    name: String(script && script.name || "").slice(0, 80),
    lang: script && script.lang === "python" ? "python" : "javascript",
    ok: !!ok,
    output: String(output || "").slice(0, 4000),
  };
}
