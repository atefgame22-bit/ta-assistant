import crypto from "crypto";
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { token, action, repo, path, content, description } = req.body || {};
  const expected = crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-session:" + process.env.ACCESS_PIN).digest("hex");
  if (!token || token !== expected) return res.status(401).json({ error: "غير مصرّح" });
  const gh = process.env.GITHUB_TOKEN;
  if (!gh) return res.status(400).json({ error: "GITHUB_TOKEN غير مضبوط بعد" });
  const H = { Authorization: `Bearer ${gh}`, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "T_a" };
  const api = async (method, p, body) => {
    const r = await fetch("https://api.github.com" + p, { method, headers: H, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, d };
  };
  try {
    if (action === "me") { const r = await api("GET", "/user"); return res.json({ ok: r.ok, login: r.d.login, error: r.d.message }); }
    if (action === "list") { const r = await api("GET", "/user/repos?per_page=20&sort=updated"); return res.json({ ok: r.ok, repos: (r.d || []).map(x => ({ name: x.name, url: x.html_url, pages: x.has_pages })) }); }
    if (action === "create_repo") {
      const r = await api("POST", "/user/repos", { name: repo, description: description || "Created by T_a", auto_init: true });
      return res.json({ ok: r.ok, url: r.d.html_url, error: r.d.message, status: r.status });
    }
    if (action === "put_file") {
      const me = await api("GET", "/user"); const owner = me.d.login;
      const p = `/repos/${owner}/${repo}/contents/${path}`;
      const cur = await api("GET", p);
      const body = { message: "T_a update " + path, content: Buffer.from(content || "", "utf8").toString("base64") };
      if (cur.ok && cur.d.sha) body.sha = cur.d.sha;
      const r = await api("PUT", p, body);
      return res.json({ ok: r.ok, url: r.d.content?.html_url, error: r.d.message, status: r.status });
    }
    if (action === "enable_pages") {
      const me = await api("GET", "/user"); const owner = me.d.login;
      const r = await api("POST", `/repos/${owner}/${repo}/pages`, { source: { branch: "main", path: "/" } });
      return res.json({ ok: r.ok || r.status === 409, url: `https://${owner}.github.io/${repo}/`, error: r.d.message, status: r.status });
    }
    return res.status(400).json({ error: "action غير معروف" });
  } catch (e) { return res.status(500).json({ error: String(e.message || e) }); }
}
