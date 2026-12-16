// ta-vault-v1 / ta-webtask-v1 / ta-skills-v1 — shared helpers (Teva order 2026-12-15 23:26 Cairo).
// Vault: server stores CIPHERTEXT ONLY. Encryption happens in the browser with a
// key derived from the owner PIN (PBKDF2 + AES-GCM). The server never sees the
// PIN or any plaintext secret, and nothing here logs secret material.
// Underscore file: no extra Vercel function.

export const VAULT_MARK = "ta-vault-v1";
export const WEBTASK_MARK = "ta-webtask-v1";
export const SKILLS_MARK = "ta-skills-v1";
export const VAULT_FILE = "ta_vault.json";

// ---------- pure: vault document shape validation (ciphertext only) ----------
const B64 = /^[A-Za-z0-9+/=_-]+$/;
function isB64(s, min, max) { return typeof s === "string" && s.length >= min && s.length <= max && B64.test(s); }

export function validateVaultDoc(doc) {
  if (!doc || typeof doc !== "object") return "doc";
  if (doc.v !== 1) return "v";
  if (!isB64(doc.salt, 16, 128)) return "salt";
  if (!doc.verifier || !isB64(doc.verifier.iv, 12, 64) || !isB64(doc.verifier.ct, 16, 512)) return "verifier";
  if (!Array.isArray(doc.entries) || doc.entries.length > 200) return "entries";
  for (const e of doc.entries) {
    if (!e || typeof e !== "object") return "entry";
    if (!/^[a-z0-9-]{4,40}$/.test(String(e.id || ""))) return "id";
    if (typeof e.label !== "string" || !e.label.trim() || e.label.length > 80) return "label";
    if (!["api_key", "token", "app_password", "note"].includes(e.type)) return "type";
    if (!isB64(e.iv, 12, 64) || !isB64(e.ct, 16, 20000)) return "ct";
    if (e.serverEnabled && !/^[A-Z][A-Z0-9_]{2,60}$/.test(String(e.envName || ""))) return "envName";
  }
  return null;
}

// ---------- pure: page structure extraction ----------
function stripTags(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ").trim();
}
function attr(tag, name) {
  const m = String(tag).match(new RegExp(name + "\\s*=\\s*\"([^\"]*)\"|" + name + "\\s*=\\s*'([^']*)'", "i"));
  return m ? (m[1] !== undefined ? m[1] : m[2]) : "";
}
export function parsePageStructure(html, baseUrl) {
  const h = String(html || "").slice(0, 400000);
  const titleM = h.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleM ? stripTags(titleM[1]).slice(0, 200) : "";
  const forms = [];
  const formRe = /<form\b([^>]*)>([\s\S]*?)<\/form>/gi;
  let fm;
  while ((fm = formRe.exec(h)) && forms.length < 10) {
    const fattrs = fm[1], fbody = fm[2];
    let action = attr(fattrs, "action") || baseUrl;
    try { action = new URL(action, baseUrl).toString(); } catch { action = baseUrl; }
    const method = (attr(fattrs, "method") || "get").toLowerCase() === "post" ? "post" : "get";
    const fields = [];
    const fieldRe = /<(input|select|textarea)\b([^>]*)>/gi;
    let fd;
    while ((fd = fieldRe.exec(fbody)) && fields.length < 40) {
      const name = attr(fd[2], "name");
      if (!name) continue;
      const type = fd[1].toLowerCase() === "input" ? (attr(fd[2], "type") || "text").toLowerCase() : fd[1].toLowerCase();
      if (["submit", "button", "image", "reset", "file"].includes(type)) continue;
      fields.push({
        name: name.slice(0, 80), type,
        label: (attr(fd[2], "placeholder") || attr(fd[2], "aria-label") || name).slice(0, 80),
        required: /\brequired\b/i.test(fd[2]),
        credential: isCredentialField({ name, type }),
      });
    }
    forms.push({ action, method, fields });
  }
  const links = [];
  const linkRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let lm;
  while ((lm = linkRe.exec(h)) && links.length < 60) {
    const href = attr(lm[1], "href");
    if (!href || /^(#|javascript:|mailto:|tel:)/i.test(href)) continue;
    let abs; try { abs = new URL(href, baseUrl).toString(); } catch { continue; }
    if (!/^https:/i.test(abs)) continue;
    links.push({ href: abs, text: stripTags(lm[2]).slice(0, 80) });
  }
  return { title, forms, links, text: stripTags(h).slice(0, 4000) };
}

export function isCredentialField(f) {
  const t = String((f && f.type) || "").toLowerCase();
  const n = String((f && f.name) || "").toLowerCase();
  if (t === "password") return true;
  return /(pass|pwd|otp|pin|secret|token|code|cvv|card)/.test(n);
}

// ---------- pure: task plan ----------
export function planSteps(structure, task) {
  const steps = [
    { kind: "read", text: "قراءة الصفحة واستخراج النص والروابط والفورمات", auto: true },
    { kind: "extract", text: "تلخيص ما يخدم المهمة: «" + String(task || "").slice(0, 120) + "»", auto: true },
  ];
  (structure.forms || []).forEach((f, i) => {
    const creds = f.fields.filter(x => x.credential);
    steps.push({
      kind: "form", formIndex: i, auto: false,
      text: "فورم " + (i + 1) + " (" + f.method.toUpperCase() + " → " + f.action + ") — الحقول: " +
        f.fields.map(x => x.name + (x.credential ? " 🔒" : "")).join("، ") +
        (creds.length ? " — فيها حقول حساسة: زيكو ما يدخّلهاش أبدًا، دي خطوتك إنت في متصفحك" : " — الإرسال بعد تأكيدك «نفّذ» بس"),
    });
  });
  return steps;
}

// ---------- pure: recipes (skill growth) ----------
const STOP = new Set(["في", "من", "على", "إلى", "الى", "أن", "ان", "ما", "لا", "هو", "هي", "ده", "دي", "كده", "عايز", "اعمل", "the", "a", "an", "to", "of", "and", "for"]);
export function taskWords(t) {
  return [...new Set(String(t || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)))];
}
export function matchRecipes(recipes, taskText, url) {
  const words = taskWords(taskText + " " + (url || ""));
  return (recipes || []).map(r => {
    const rw = taskWords((r.taskType || "") + " " + (r.keywords || []).join(" "));
    const hit = words.filter(w => rw.includes(w)).length;
    const hostHit = url && r.host && String(url).includes(r.host) ? 2 : 0;
    return { recipe: r, score: hit + hostHit };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).map(x => x.recipe);
}
export function makeRecipe(input) {
  const now = new Date().toISOString();
  let host = "";
  try { host = new URL(input.url || "").hostname; } catch {}
  return {
    id: "r" + Date.now().toString(36),
    taskType: String(input.taskType || "").slice(0, 120),
    host,
    keywords: taskWords((input.taskType || "") + " " + (input.task || "")).slice(0, 12),
    steps: (input.steps || []).map(s => String(s).slice(0, 200)).slice(0, 12),
    pitfalls: (input.pitfalls || []).map(s => String(s).slice(0, 200)).slice(0, 8),
    success: 1, createdAt: now, updatedAt: now,
  };
}

// ---------- ta-memory private repo files (recipes + task log) ----------
async function gh(path, method, body) {
  const res = await fetch("https://api.github.com" + path, {
    method: method || "GET",
    headers: { Authorization: "Bearer " + process.env.GITHUB_TOKEN, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "Ziko" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, d };
}
let _owner = null;
async function ghOwner() {
  if (_owner) return _owner;
  const u = await gh("/user");
  _owner = u.ok ? u.d.login : null;
  return _owner;
}
export async function memReadJson(name, fallback) {
  const owner = await ghOwner();
  if (!owner) return fallback;
  const r = await gh(`/repos/${owner}/ta-memory/contents/${name}`);
  if (!r.ok) return fallback;
  try { return JSON.parse(Buffer.from(r.d.content, "base64").toString("utf8")); } catch { return fallback; }
}
export async function memWriteJson(name, obj, message) {
  const owner = await ghOwner();
  if (!owner) return false;
  await gh("/user/repos", "POST", { name: "ta-memory", private: true, description: "زيكو persistent memory", auto_init: true });
  const cur = await gh(`/repos/${owner}/ta-memory/contents/${name}`);
  const body = { message: message || "زيكو update", content: Buffer.from(JSON.stringify(obj, null, 2), "utf8").toString("base64") };
  if (cur.ok && cur.d.sha) body.sha = cur.d.sha;
  const r = await gh(`/repos/${owner}/ta-memory/contents/${name}`, "PUT", body);
  return r.ok;
}
