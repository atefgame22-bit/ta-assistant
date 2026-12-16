// ta-cicd-v1 + ta-slack-v1 + ta-pipewrite-v1 + ta-vulnsched-v1
// (Teva 2026-12-16 00:14 Cairo: «افتحي» — open the زيكو-requested permissions.)
// Underscore file: no extra Vercel function.
// Scope: read-only CI/CD logs, Slack webhook notifications (URL pasted by Teva
// in settings, stored AES-GCM encrypted server-side), scoped pipeline writes
// through server actions only, scheduled OSV scan. Nessus stays out (paid).
// No keys in files/Hub/chat; publishing gates unchanged.

import crypto from "crypto";
import { memReadJson, memWriteJson } from "./_vault.js";

export const CICD_MARK = "ta-cicd-v1";
export const SLACK_MARK = "ta-slack-v1";
export const PIPEWRITE_MARK = "ta-pipewrite-v1";
export const VULNSCHED_MARK = "ta-vulnsched-v1";
export const TGDISCOVER_MARK = "ta-tgdiscover-v1";

export const GH_OWNER = "atefgame22-bit";
export const GH_REPO = "ta-assistant";
export const SLACK_FILE = "slack.json";
export const VULN_STATE_FILE = "vuln_state.json";

// ---------- pure: CI/CD runs mapping ----------
export function mapRuns(json) {
  const runs = (json && json.workflow_runs) || [];
  return runs.slice(0, 10).map(r => ({
    id: r.id,
    name: String(r.name || "").slice(0, 80),
    status: String(r.status || ""),
    conclusion: String(r.conclusion || ""),
    branch: String(r.head_branch || "").slice(0, 60),
    sha: String(r.head_sha || "").slice(0, 7),
    commit: String((r.head_commit && r.head_commit.message) || "").split("\n")[0].slice(0, 120),
    at: String(r.created_at || ""),
    url: String(r.html_url || ""),
  }));
}
export function tailLines(text, n) {
  const lines = String(text || "").split(/\r?\n/);
  return lines.slice(-(n || 120)).join("\n").slice(-12000);
}
// Defensive scrub: GitHub already masks secrets in logs; never relay token shapes.
export function scrubLog(text) {
  return String(text || "")
    .replace(/gh[pousr]_[A-Za-z0-9]{20,}/g, "***")
    .replace(/github_pat_[A-Za-z0-9_]{20,}/g, "***")
    .replace(/Bearer\s+[A-Za-z0-9._-]{16,}/g, "Bearer ***")
    .replace(/sb_(publishable|secret)_[A-Za-z0-9_-]{10,}/g, "***");
}

// ---------- pure: Slack webhook ----------
export function validSlackWebhook(url) {
  const u = String(url || "").trim();
  return /^https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/_-]+$/.test(u) && u.length <= 300;
}
function slackKey() {
  return crypto.createHash("sha256").update(String(process.env.APP_SECRET || "zx") + ":slack-webhook").digest();
}
export function encSecret(plain) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", slackKey(), iv);
  const data = Buffer.concat([c.update(String(plain), "utf8"), c.final()]);
  return { iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data: data.toString("base64") };
}
export function decSecret(enc) {
  try {
    const d = crypto.createDecipheriv("aes-256-gcm", slackKey(), Buffer.from(enc.iv, "base64"));
    d.setAuthTag(Buffer.from(enc.tag, "base64"));
    return Buffer.concat([d.update(Buffer.from(enc.data, "base64")), d.final()]).toString("utf8");
  } catch { return ""; }
}
export async function slackConfigured() {
  const doc = await memReadJson(SLACK_FILE, {});
  return !!(doc && doc.enc && doc.enc.data);
}
export async function slackSend(text, fetchFn) {
  const doc = await memReadJson(SLACK_FILE, {});
  if (!doc || !doc.enc) return { ok: false, skipped: true };
  const url = decSecret(doc.enc);
  if (!validSlackWebhook(url)) return { ok: false, error: "رابط Slack المحفوظ غير صالح" };
  const f = fetchFn || fetch;
  try {
    const r = await f(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: String(text || "").slice(0, 3000) }),
      signal: AbortSignal.timeout(8000),
    });
    return { ok: r.ok, status: r.status };
  } catch (e) { return { ok: false, error: String(e.message || e).slice(0, 80) }; }
}

// ---------- pure: Telegram chat discovery ----------
// Finds Teva's chat from getUpdates: latest /start wins; else latest message.
export function findStartChat(updates) {
  const msgs = (updates || []).filter(u => u && u.message && u.message.chat && u.message.chat.id != null);
  if (!msgs.length) return null;
  const starts = msgs.filter(u => /^\s*\/start\b/.test(String(u.message.text || "")));
  const pick = (starts.length ? starts : msgs).slice(-1)[0];
  const m = pick.message;
  return {
    chatId: String(m.chat.id),
    type: String(m.chat.type || ""),
    from: String((m.from && (m.from.first_name || m.from.username)) || "").slice(0, 60),
    isStart: starts.length > 0,
    text: String(m.text || "").slice(0, 80),
  };
}
export function maskChatId(id) {
  const s = String(id || "");
  return s.length <= 4 ? s : "…" + s.slice(-4);
}

// ---------- security log (every opened-permission write lands here) ----------
export async function secLog(kind, detail) {
  try {
    const ev = await memReadJson("security_events.json", []);
    const arr = Array.isArray(ev) ? ev : [];
    arr.unshift({ at: new Date().toISOString(), kind: String(kind).slice(0, 40), detail: String(detail || "").slice(0, 300) });
    await memWriteJson("security_events.json", arr.slice(0, 200), "زيكو security event");
    return true;
  } catch { return false; }
}

// ---------- pure: pipeline scoped writes ----------
export const STORY_STAGES = ["idea", "script", "voice", "frames", "motion", "assembly", "review", "ready", "published"];
export function validStage(s) { return STORY_STAGES.includes(String(s || "")); }
export function applyStage(stories, id, stage) {
  const st = (stories || []).find(x => x.id === id);
  if (!st) return { ok: false, error: "القصة مش موجودة" };
  if (!validStage(stage)) return { ok: false, error: "مرحلة غير معروفة" };
  // Publishing stays behind the gates: the pipeline may never set "published".
  if (stage === "published") return { ok: false, error: "النشر ببواباته (9+ وكلمة تيفا) — خط الإنتاج ما بينشرش" };
  const prev = st.status;
  st.status = stage;
  st.updatedAt = new Date().toISOString();
  return { ok: true, prev, story: st };
}
export function applyHold(queue, itemId, hours) {
  const q = (queue || []).find(x => x.id === itemId);
  if (!q) return { ok: false, error: "العنصر مش موجود في قائمة النشر" };
  q.status = "hold";
  q.holdUntil = new Date(Date.now() + Math.max(1, Math.min(72, +hours || 2)) * 3600000).toISOString();
  q.holdChecklist = ["قياس أميليا 9+", "فحص أمان المحتوى", "كلمة تيفا"];
  return { ok: true, item: q };
}
export function applyRelease(queue, itemId, releasedBy) {
  if (!String(releasedBy || "").trim()) return { ok: false, error: "الإفراج محتاج اسم المفرج — مفيش إفراج تلقائي" };
  const q = (queue || []).find(x => x.id === itemId);
  if (!q) return { ok: false, error: "العنصر مش موجود في قائمة النشر" };
  q.status = "queued";
  q.releasedBy = String(releasedBy).slice(0, 40);
  q.releasedAt = new Date().toISOString();
  return { ok: true, item: q };
}

// ---------- OSV scan (shared by panel action + scheduled cron) ----------
export function osvQueries(deps) {
  return Object.keys(deps || {}).map(n => ({
    package: { name: n, ecosystem: "npm" },
    version: String(deps[n]).replace(/^[^0-9]*/, ""),
  }));
}
export function osvSummarize(results, names) {
  const vulns = [];
  (results || []).forEach((res, i) => {
    (res.vulns || []).forEach(v => vulns.push({ pkg: names[i], id: v.id, severity: (v.severity && v.severity[0] && v.severity[0].score) || "unknown" }));
  });
  const sev = { critical: 0, high: 0, medium: 0, low: 0, unknown: 0 };
  vulns.forEach(v => {
    const s2 = String(v.severity).toLowerCase();
    if (s2.includes("critical") || parseFloat(s2) >= 9) sev.critical++;
    else if (s2.includes("high") || parseFloat(s2) >= 7) sev.high++;
    else if (s2.includes("medium") || parseFloat(s2) >= 4) sev.medium++;
    else if (s2.includes("low")) sev.low++;
    else sev.unknown++;
  });
  return { total: vulns.length, severity: sev, vulns: vulns.slice(0, 20), ids: vulns.map(v => v.id) };
}
export function newSevere(prevIds, vulns) {
  const prev = new Set(prevIds || []);
  return (vulns || []).filter(v => {
    if (prev.has(v.id)) return false;
    const s2 = String(v.severity).toLowerCase();
    return s2.includes("critical") || s2.includes("high") || parseFloat(s2) >= 7;
  });
}
export async function runOsvScan(fetchFn) {
  const f = fetchFn || fetch;
  const pkg = await f("https://raw.githubusercontent.com/" + GH_OWNER + "/" + GH_REPO + "/main/package.json").then(x => x.json()).catch(() => null);
  const deps = Object.assign({}, (pkg && pkg.dependencies) || {}, (pkg && pkg.devDependencies) || {});
  const names = Object.keys(deps);
  if (!names.length) return { ok: true, total: 0, severity: { critical: 0, high: 0, medium: 0, low: 0, unknown: 0 }, vulns: [], ids: [], note: "مفيش تبعيات npm" };
  const r = await f("https://api.osv.dev/v1/querybatch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ queries: osvQueries(deps) }),
    signal: AbortSignal.timeout(15000),
  }).then(x => x.json()).catch(() => null);
  if (!r) return { ok: false, error: "OSV ما ردش" };
  return { ok: true, ...osvSummarize(r.results || [], names) };
}
export async function osvScanAndStore(fetchFn) {
  const prev = await memReadJson(VULN_STATE_FILE, {});
  const scan = await runOsvScan(fetchFn);
  if (!scan.ok) return { ...scan, fresh: [] };
  const fresh = newSevere(prev.ids || [], scan.vulns);
  await memWriteJson(VULN_STATE_FILE, { at: new Date().toISOString(), total: scan.total, severity: scan.severity, ids: scan.ids, vulns: scan.vulns }, "زيكو OSV scan state");
  return { ...scan, fresh, prevAt: prev.at || null };
}

// ---------- one-tap setup (Teva 2026-12-16 00:47 Cairo: handle setup end-to-end) ----------
export const SETUP_MARK = "ta-setup-v1";
export const VAPID_FILE = "vapid.json";

// Resolves the Vercel project id robustly: explicit env first, then a live
// lookup by project name (zx-assistant) with the team id. VERCEL_PROJECT_ID
// was set as a GitHub Actions secret (2026-12-14), which does NOT reach the
// Vercel runtime — the lookup keeps env stores working either way.
let _pidCache = "";
export async function resolveVercelProjectId(fetchFn, env) {
  const E = env || process.env;
  const f = fetchFn || fetch;
  if (E.VERCEL_PROJECT_ID) return E.VERCEL_PROJECT_ID;
  if (_pidCache) return _pidCache;
  if (!E.VERCEL_TOKEN) return "";
  try {
    const teamId = E.VERCEL_TEAM_ID || E.VERCEL_ORG_ID || "";
    const q = teamId ? "?teamId=" + encodeURIComponent(teamId) : "";
    const r = await f("https://api.vercel.com/v9/projects/zx-assistant" + q, { headers: { Authorization: "Bearer " + E.VERCEL_TOKEN } });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d && d.id) { _pidCache = String(d.id); return _pidCache; }
  } catch {}
  return "";
}

// Stores one env var on the Vercel project (same pattern as YT_REFRESH_TOKEN).
// Returns true only when Vercel confirms. Never logs the value.
export async function setVercelEnv(key, value, fetchFn, env) {
  const E = env || process.env;
  const f = fetchFn || fetch;
  if (!E.VERCEL_TOKEN) return false;
  try {
    const pid = await resolveVercelProjectId(f, E);
    if (!pid) return false;
    const teamId = E.VERCEL_TEAM_ID || E.VERCEL_ORG_ID || "";
    const team = teamId ? "?teamId=" + encodeURIComponent(teamId) : "";
    const list = await (await f("https://api.vercel.com/v9/projects/" + pid + "/env" + team, { headers: { Authorization: "Bearer " + E.VERCEL_TOKEN } })).json().catch(() => ({}));
    const ex = (list.envs || []).find(x => x.key === key);
    if (ex) return (await f("https://api.vercel.com/v9/projects/" + pid + "/env/" + ex.id + team, { method: "PATCH", headers: { Authorization: "Bearer " + E.VERCEL_TOKEN, "Content-Type": "application/json" }, body: JSON.stringify({ value, target: ["production"], type: "encrypted" }) })).ok;
    return (await f("https://api.vercel.com/v10/projects/" + pid + "/env" + team, { method: "POST", headers: { Authorization: "Bearer " + E.VERCEL_TOKEN, "Content-Type": "application/json" }, body: JSON.stringify({ key, value, target: ["production"], type: "encrypted" }) })).ok;
  } catch { return false; }
}

// ---------- Google link token store (ta-google-link-v2) ----------
// Root cause of the 2026-12-16 «consent done but panel still shows the
// button» bug: the callback stored YT_REFRESH_TOKEN only as a Vercel env,
// and google_status reads process.env of the CURRENT deployment — a stored
// env is invisible until the next deploy. Fix: also persist the refresh
// token AES-GCM encrypted server-side (same pattern as VAPID/Slack) so the
// link is effective immediately, and trigger a redeploy so env readers
// catch up too. Token value never leaves the server.
export const GOOGLE_LINK_MARK = "ta-google-link-v2";
export const GOOGLE_TOKEN_FILE = "google_token.json";

export function googleTokenDocEncode(token, scopes, atIso) {
  return { enc: encSecret(JSON.stringify({ token: String(token || ""), scopes: String(scopes || ""), at: atIso || new Date().toISOString() })), at: atIso || new Date().toISOString() };
}
export function googleTokenDocDecode(doc) {
  try {
    if (!doc || !doc.enc) return null;
    const j = JSON.parse(decSecret(doc.enc) || "{}");
    return { token: String(j.token || ""), scopes: String(j.scopes || ""), at: String(j.at || doc.at || "") };
  } catch { return null; }
}
export async function googleTokenStore(token, scopes) {
  const at = new Date().toISOString();
  return memWriteJson(GOOGLE_TOKEN_FILE, googleTokenDocEncode(token, scopes, at), "زيكو google link token (encrypted)");
}
export async function googleTokenRead() {
  const doc = googleTokenDocDecode(await memReadJson(GOOGLE_TOKEN_FILE, {}));
  return doc || { token: "", scopes: "", at: "" };
}
// Effective link state: env token (post-redeploy) OR stored token (immediate).
export async function googleStatusInfo(env) {
  const E = env || process.env;
  const clientReady = !!(E.YT_CLIENT_ID && E.YT_CLIENT_SECRET);
  const stored = await googleTokenRead();
  const envToken = String(E.YT_REFRESH_TOKEN || "");
  const token = envToken || stored.token;
  return {
    linked: !!(clientReady && token),
    clientReady,
    scopes: String(E.GOOGLE_SCOPES || stored.scopes || ""),
    linkedAt: stored.at || "",
    source: envToken ? "env" : stored.token ? "stored" : "",
    token,
  };
}
// Redeploys the latest production deployment so freshly stored envs go live.
export async function redeployLatestProduction(fetchFn, env) {
  const E = env || process.env;
  const f = fetchFn || fetch;
  if (!E.VERCEL_TOKEN) return false;
  try {
    const pid = await resolveVercelProjectId(f, E);
    if (!pid) return false;
    const teamId = E.VERCEL_TEAM_ID || E.VERCEL_ORG_ID || "";
    const team = teamId ? "&teamId=" + encodeURIComponent(teamId) : "";
    const list = await (await f("https://api.vercel.com/v6/deployments?projectId=" + encodeURIComponent(pid) + "&target=production&limit=1" + team, { headers: { Authorization: "Bearer " + E.VERCEL_TOKEN } })).json().catch(() => ({}));
    const dep = (list.deployments || [])[0];
    if (!dep || !dep.uid) return false;
    const r = await f("https://api.vercel.com/v13/deployments" + (teamId ? "?teamId=" + encodeURIComponent(teamId) : ""), {
      method: "POST",
      headers: { Authorization: "Bearer " + E.VERCEL_TOKEN, "Content-Type": "application/json" },
      body: JSON.stringify({ deploymentId: dep.uid, name: "zx-assistant", target: "production" }),
    });
    return r.ok;
  } catch { return false; }
}

// VAPID keypair persisted server-side (AES-GCM) so push works immediately;
// envs are also set for future deploys. Private key never leaves the server.
export function vapidDocEncode(keys) {
  return { enc: encSecret(JSON.stringify({ pub: keys.publicKey, priv: keys.privateKey })), at: new Date().toISOString() };
}
export function vapidDocDecode(doc) {
  try {
    if (!doc || !doc.enc) return null;
    const j = JSON.parse(decSecret(doc.enc) || "{}");
    return j.pub && j.priv ? { pub: j.pub, priv: j.priv } : null;
  } catch { return null; }
}
export async function vapidKeys() {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) return { pub: process.env.VAPID_PUBLIC_KEY, priv: process.env.VAPID_PRIVATE_KEY, source: "env" };
  const stored = vapidDocDecode(await memReadJson(VAPID_FILE, {}));
  return stored ? { ...stored, source: "stored" } : null;
}

// One setup sub-step result. needsTap marks the steps only Teva can finish.
export function setupStep(id, ok, note, needsTap) {
  return { id, ok: !!ok, note: String(note || ""), needsTap: !!needsTap };
}
export function setupSummary(steps) {
  const list = Array.isArray(steps) ? steps : [];
  return { total: list.length, done: list.filter(s => s.ok).length, taps: list.filter(s => s.needsTap).map(s => s.id) };
}

// ---------- auto-run setup (Teva 2026-12-16 00:54 Cairo: no taps beyond opening) ----------
// Server-side steps finish without Teva; Google consent + notification
// permission stay his taps. State persists server-side so auto-run is
// idempotent: it runs only until every server-side step reports ok.
export const SETUP_AUTO_MARK = "ta-setup-auto-v1";
export const SETUP_STATE_FILE = "setup_state.json";
export const SERVER_SETUP_IDS = ["vapid", "telegram", "ga4"];
export function setupServerDone(steps) {
  const m = {};
  (Array.isArray(steps) ? steps : []).forEach(s => { m[s.id] = !!s.ok; });
  return SERVER_SETUP_IDS.every(id => m[id]);
}
export function setupAutoShouldRun(state) {
  return !(state && state.serverDone);
}
export function setupStepDone(state, id) {
  return !!(state && state.steps && state.steps[id]);
}
export function setupStateMerge(prev, steps, nowIso) {
  const p = prev && typeof prev === "object" ? prev : {};
  const map = { ...(p.steps || {}) };
  (Array.isArray(steps) ? steps : []).forEach(s => { map[s.id] = !!s.ok; });
  return {
    mark: SETUP_AUTO_MARK,
    steps: map,
    serverDone: SERVER_SETUP_IDS.every(id => map[id]),
    at: nowIso || new Date().toISOString(),
    runs: (p.runs || 0) + 1,
  };
}
// Short Arabic completion line for the chat area. taps: ids still needing
// Teva's own tap (google consent, notification permission, missing GA4 ID).
export function setupSummaryLine(summary, taps) {
  const s = summary || { done: 0, total: 4 };
  let line = "الإعداد اكتمل: " + s.done + " من " + s.total;
  const names = { google: "موافقة جوجل", push: "إذن إشعارات الهاتف", ga4: "لصق رقم GA4 في لوحة الإعداد" };
  const need = (taps || []).map(id => names[id]).filter(Boolean);
  if (need.length) line += " — باقي دوسة منك: " + need.join("، ");
  return line;
}
