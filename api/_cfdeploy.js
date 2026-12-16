// ta-cfdeploy-v1 — Ziko gated Cloudflare Pages deploy (Teva 2026-12-16 03:29
// Cairo: «ادّي زيكو صلاحية النشر»). The deploy runs ONLY when BOTH Hub
// records exist for the exact bundle: Amelia's 9+ measurement («RATING9+»
// + bundle md5, sender Muse) and Teva's publish word («انشر» referencing
// the bundle, sender Teva). Ziko code can never write either record.
// Token comes from server env CF_PAGES_TOKEN only (Teva pastes it himself;
// never requested in chat/Hub, never logged). Protected files need
// Amelia's explicit bundle approval naming them. No settings/domain/env
// changes are possible through this action — deployment creation only.
// Underscore file: no extra Vercel function.
import crypto from "crypto";
import { md5hex, bundleManifest, validateBundle, PROTECTED_SITE_FILES } from "./_max.js";

export const CFDEPLOY_MARK = "ta-cfdeploy-v1";
export const CF_PROJECT_DEFAULT = "potato-platform";
export const CF_SITE_URL = "https://potato-platform.pages.dev";
const s = (v, n) => String(v == null ? "" : v).slice(0, n || 500);

// Canonical bundle identity: md5 over sorted "name:filemd5" lines.
export function bundleMd5(files) {
  const man = bundleManifest(files || []).slice().sort((a, b) => a.name.localeCompare(b.name));
  return md5hex(man.map(x => x.name + ":" + x.md5).join("\n"));
}
export function protectedInBundle(files) {
  return (files || []).filter(f => PROTECTED_SITE_FILES.includes(String(f.name || "").split("/").pop())).map(f => f.name);
}
// Amelia's 9+ measurement: sender Muse + «RATING9+» + exact bundle md5.
export function parseRating9(messages, bmd5) {
  for (const m of messages || []) {
    if (m.sender !== "Muse") continue;
    const b = String(m.body || "");
    if (!/RATING9\+/.test(b)) continue;
    if (bmd5 && b.toLowerCase().includes(String(bmd5).toLowerCase())) return { ok: true, id: m.id || null, at: m.created_at || "" };
  }
  return { ok: false };
}
// Teva's publish word: sender Teva + «انشر» + bundle md5 or bundle name.
export function parseTevaPublishWord(messages, bmd5, bundleName) {
  for (const m of messages || []) {
    if (m.sender !== "Teva") continue;
    const b = String(m.body || "");
    if (!/انشر/.test(b)) continue;
    if ((bmd5 && b.toLowerCase().includes(String(bmd5).toLowerCase())) || (bundleName && b.includes(bundleName))) {
      return { ok: true, id: m.id || null, at: m.created_at || "" };
    }
  }
  return { ok: false };
}
// Protected-file approval: Amelia «اعتماد حزمة» naming the bundle AND
// every protected file it touches.
export function parseProtectedApproval(messages, bundleName, protectedFiles) {
  for (const m of messages || []) {
    if (m.sender !== "Muse") continue;
    const b = String(m.body || "");
    if (!/اعتماد\s*حزمة/.test(b)) continue;
    if (!b.includes(bundleName)) continue;
    const missing = (protectedFiles || []).filter(f => !b.includes(f) && !b.includes(String(f).split("/").pop()));
    if (!missing.length) return { ok: true, id: m.id || null, missing: [] };
    return { ok: false, id: m.id || null, missing };
  }
  return { ok: false, missing: protectedFiles || [] };
}
export function cfGate(bundle, messages, tokenPresent) {
  const files = bundle?.files || [];
  const name = s(bundle?.name, 80);
  const bmd5 = bundleMd5(files);
  const reasons = [];
  const v = validateBundle(bundle, { approved: true }); // structural only; protected handled below
  const structural = v.errors.filter(e => !/محمية/.test(e));
  if (structural.length) reasons.push("الحزمة غير صالحة: " + structural.join("؛ "));
  const prot = protectedInBundle(files);
  const protApproval = prot.length ? parseProtectedApproval(messages, name, prot) : { ok: true, missing: [] };
  if (prot.length && !protApproval.ok) reasons.push("الحزمة بتمس ملفات محمية (" + prot.join("، ") + ") — محتاجة اعتماد أميليا الصريح في الغرفة («اعتماد حزمة» + اسم الحزمة + اسم كل ملف محمي)");
  const rating = parseRating9(messages, bmd5);
  if (!rating.ok) reasons.push("مفيش قياس أميليا 9+ على الحزمة دي في الغرفة («RATING9+» + بصمة الحزمة " + bmd5 + ")");
  const word = parseTevaPublishWord(messages, bmd5, name);
  if (!word.ok) reasons.push("كلمة تيفا «انشر» للحزمة دي لسه ما وصلتش في الغرفة");
  if (!tokenPresent) reasons.push("التوكن مش موجود — متغير CF_PAGES_TOKEN مش محطوط على السيرفر (تيفا بيحطه بنفسه)");
  return { ready: reasons.length === 0, reasons, bundleMd5: bmd5, rating, word, protectedTouched: prot, protectedApproval: protApproval };
}
export function cfGateText(gate, bundleName) {
  const lines = [
    "🚀 بوابة نشر Cloudflare — حزمة «" + s(bundleName, 80) + "» (بصمة " + gate.bundleMd5 + ")",
    gate.ready ? "✅ البوابات كاملة: قياس أميليا 9+ (رسالة " + (gate.rating.id || "—") + ") + كلمة تيفا «انشر» (رسالة " + (gate.word.id || "—") + ") + التوكن موجود — جاهز للنشر."
      : "⛔ النشر واقف: " + gate.reasons.join("؛ "),
    "— زيكو",
  ];
  return lines.join("\n");
}
// ---- Cloudflare Pages Direct Upload (deployment creation only) ----
function assetHash(content, name) {
  const ext = String(name || "").split(".").pop() || "";
  const b64 = Buffer.from(String(content || ""), "utf8").toString("base64");
  return crypto.createHash("sha256").update(b64 + ext).digest("hex").slice(0, 32);
}
export function pagesManifest(files) {
  const man = {};
  const assets = [];
  for (const f of files || []) {
    const path = "/" + String(f.name || "").replace(/^\/+/, "");
    const hash = assetHash(f.content, f.name);
    man[path] = hash;
    assets.push({ path, hash, content: String(f.content || "") });
  }
  return { manifest: man, assets };
}
async function cfJson(url, opts) {
  const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(30000) });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok && j.success !== false, status: r.status, j };
}
export async function cfDeploy({ token, accountId, project, files }) {
  const base = "https://api.cloudflare.com/client/v4";
  const auth = { Authorization: "Bearer " + token };
  let acct = accountId || "";
  if (!acct) {
    const a = await cfJson(base + "/accounts?per_page=5", { headers: auth });
    acct = a.j?.result?.[0]?.id || "";
    if (!acct) return { ok: false, error: "مش قادر أحدد حساب Cloudflare من التوكن" };
  }
  const proj = project || CF_PROJECT_DEFAULT;
  const tok = await cfJson(base + "/accounts/" + acct + "/pages/projects/" + proj + "/upload-token", { headers: auth });
  const jwt = tok.j?.result?.jwt || "";
  if (!jwt) return { ok: false, error: "توكن الرفع ما وصلش من Cloudflare (" + tok.status + ")" };
  const { manifest, assets } = pagesManifest(files);
  const upAuth = { Authorization: "Bearer " + jwt, "Content-Type": "application/json" };
  const missing = await cfJson(base + "/pages/assets/check-missing", { method: "POST", headers: upAuth, body: JSON.stringify({ hashes: assets.map(a => a.hash) }) });
  const missingSet = new Set(Array.isArray(missing.j?.result) ? missing.j.result : assets.map(a => a.hash));
  const toUpload = assets.filter(a => missingSet.has(a.hash));
  if (toUpload.length) {
    const payload = toUpload.map(a => ({ key: a.hash, value: Buffer.from(a.content, "utf8").toString("base64"), metadata: { contentType: contentTypeOf(a.path) }, base64: true }));
    const up = await cfJson(base + "/pages/assets/upload", { method: "POST", headers: upAuth, body: JSON.stringify(payload) });
    if (!up.ok) return { ok: false, error: "رفع الملفات فشل (" + up.status + ")" };
    await cfJson(base + "/pages/assets/upsert-hashes", { method: "POST", headers: upAuth, body: JSON.stringify({ hashes: toUpload.map(a => a.hash) }) }).catch(() => ({}));
  }
  const form = new FormData();
  form.append("manifest", JSON.stringify(manifest));
  form.append("branch", "main");
  const dep = await cfJson(base + "/accounts/" + acct + "/pages/projects/" + proj + "/deployments", { method: "POST", headers: auth, body: form });
  const result = dep.j?.result || {};
  if (!dep.ok || !result.id) return { ok: false, error: "إنشاء النشر فشل (" + dep.status + "): " + s(JSON.stringify(dep.j?.errors || ""), 200) };
  return { ok: true, deploymentId: result.id, url: result.url || ("https://" + result.id + "." + proj + ".pages.dev"), accountId: acct, uploaded: toUpload.length, files: assets.length };
}
function contentTypeOf(path) {
  const ext = String(path || "").split(".").pop().toLowerCase();
  return { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", json: "application/json", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", txt: "text/plain; charset=utf-8", md: "text/markdown; charset=utf-8" }[ext] || "application/octet-stream";
}
export function liveMarkersOk(html, expectedIndexMd5) {
  const h = String(html || "");
  const markers = {
    zikoButton: h.includes("اسأل زيكو"),
    ga4: h.includes("G-L7WBH284GHG"),
    noPrivate: !h.includes("zx-assistant"),
    noOldName: !h.includes("اسأل T_a"),
  };
  return { md5: md5hex(h), bytes: Buffer.byteLength(h), markers, md5Match: expectedIndexMd5 ? md5hex(h) === expectedIndexMd5 : null };
}
export function cfProofText({ bundleName, bmd5, before, after, dep, gate }) {
  return [
    "🚀 إثبات نشر Cloudflare — زيكو (بأمر تيفا 2026-12-16)",
    "الحزمة: «" + s(bundleName, 80) + "» | بصمة الحزمة: " + bmd5,
    "البوابات: قياس أميليا 9+ رسالة " + (gate.rating.id || "—") + " + كلمة تيفا «انشر» رسالة " + (gate.word.id || "—"),
    "النشر: " + (dep.deploymentId || "—") + " — " + (dep.url || CF_SITE_URL),
    "الرئيسية قبل: " + (before ? before.bytes + " بايت — " + before.md5 : "—"),
    "الرئيسية بعد: " + (after ? after.bytes + " بايت — " + after.md5 + (after.md5Match === true ? " (مطابقة لملف الحزمة ✓)" : after.md5Match === false ? " (مش مطابقة ⚠️)" : "") : "—"),
    after ? "علامات الحي: اسأل زيكو " + (after.markers.zikoButton ? "✓" : "✗") + " | GA4 " + (after.markers.ga4 ? "✓" : "✗") + " | صفر خاص " + (after.markers.noPrivate ? "✓" : "✗") + " | صفر اسم قديم " + (after.markers.noOldName ? "✓" : "✗") : "",
    "— زيكو",
  ].filter(Boolean).join("\n");
}
