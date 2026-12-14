import crypto from "crypto";
const REPO = "ta-memory", FILE = "memory.json";
async function gh(path, method, body) {
  const r = await fetch("https://api.github.com" + path, {
    method: method || "GET",
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "T_a" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, d };
}
export async function loadMemory() {
  const me = await gh("/user"); if (!me.ok) return { facts: [], owner: null };
  const owner = me.d.login;
  const f = await gh(`/repos/${owner}/${REPO}/contents/${FILE}`);
  if (!f.ok) return { facts: [], owner, sha: null };
  try {
    const data = JSON.parse(Buffer.from(f.d.content, "base64").toString("utf8"));
    return { facts: data.facts || [], owner, sha: f.d.sha };
  } catch { return { facts: [], owner, sha: f.d.sha }; }
}
export async function saveMemory(facts) {
  const me = await gh("/user"); if (!me.ok) return false;
  const owner = me.d.login;
  await gh("/user/repos", "POST", { name: REPO, private: true, description: "T_a persistent memory", auto_init: true });
  const cur = await gh(`/repos/${owner}/${REPO}/contents/${FILE}`);
  const body = { message: "T_a memory update", content: Buffer.from(JSON.stringify({ facts }, null, 2), "utf8").toString("base64") };
  if (cur.ok && cur.d.sha) body.sha = cur.d.sha;
  const r = await gh(`/repos/${owner}/${REPO}/contents/${FILE}`, "PUT", body);
  return r.ok;
}

export async function loadSettings() {
  const me = await gh("/user"); if (!me.ok) return { settings: {}, owner: null };
  const owner = me.d.login;
  const f = await gh(`/repos/${owner}/${REPO}/contents/settings.json`);
  if (!f.ok) return { settings: {}, owner, sha: null };
  try { return { settings: JSON.parse(Buffer.from(f.d.content, "base64").toString("utf8")), owner, sha: f.d.sha }; }
  catch { return { settings: {}, owner, sha: f.d.sha }; }
}
export async function saveSettings(settings) {
  const me = await gh("/user"); if (!me.ok) return false;
  const owner = me.d.login;
  const cur = await gh(`/repos/${owner}/${REPO}/contents/settings.json`);
  const body = { message: "T_a settings update", content: Buffer.from(JSON.stringify(settings, null, 2), "utf8").toString("base64") };
  if (cur.ok && cur.d.sha) body.sha = cur.d.sha;
  const r = await gh(`/repos/${owner}/${REPO}/contents/settings.json`, "PUT", body);
  return r.ok;
}
export async function logInquiry(entry) {
  const me = await gh("/user"); if (!me.ok) return false;
  const owner = me.d.login;
  const cur = await gh(`/repos/${owner}/${REPO}/contents/inquiries.json`);
  let list = [];
  if (cur.ok) { try { list = JSON.parse(Buffer.from(cur.d.content, "base64").toString("utf8")).items || []; } catch {} }
  list.push(entry);
  const body = { message: "T_a public inquiry", content: Buffer.from(JSON.stringify({ items: list.slice(-200) }, null, 2), "utf8").toString("base64") };
  if (cur.ok && cur.d.sha) body.sha = cur.d.sha;
  const r = await gh(`/repos/${owner}/${REPO}/contents/inquiries.json`, "PUT", body);
  return r.ok;
}
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { token, action, fact, index, settings } = req.body || {};
  const expected = crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-session:" + process.env.ACCESS_PIN).digest("hex");
  if (!token || token !== expected) return res.status(401).json({ error: "غير مصرّح" });
  if (!process.env.GITHUB_TOKEN) return res.status(400).json({ error: "الذاكرة تحتاج ربط GitHub" });
  try {
    const { facts } = await loadMemory();
    if (action === "get_settings") { const s = await loadSettings(); return res.json({ ok: true, settings: s.settings }); }
    if (action === "set_settings") { const cur = (await loadSettings()).settings; const next = { ...cur, ...(settings || {}) }; const ok = await saveSettings(next); return res.json({ ok, settings: next }); }
    if (action === "list") return res.json({ ok: true, facts });
    if (action === "add") {
      const f = String(fact || "").trim().slice(0, 300);
      if (f && !facts.includes(f)) { facts.push(f); await saveMemory(facts.slice(-120)); }
      return res.json({ ok: true, facts });
    }
    if (action === "delete") {
      facts.splice(index, 1); await saveMemory(facts);
      return res.json({ ok: true, facts });
    }
    return res.status(400).json({ error: "action غير معروف" });
  } catch (e) { return res.status(500).json({ error: String(e.message || e) }); }
}
