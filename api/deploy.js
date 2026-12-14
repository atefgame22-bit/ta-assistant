import crypto from "crypto";
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { token, action, name, html } = req.body || {};
  const expected = crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-session:" + process.env.ACCESS_PIN).digest("hex");
  if (!token || token !== expected) return res.status(401).json({ error: "غير مصرّح" });
  try {
    if (action === "vercel_status") return res.json({ ok: !!process.env.VERCEL_TOKEN, configured: !!process.env.VERCEL_TOKEN });
    if (action === "vercel_deploy") {
      const vt = process.env.VERCEL_TOKEN;
      if (!vt) return res.status(400).json({ error: "VERCEL_TOKEN غير مضبوط بعد" });
      const r = await fetch("https://api.vercel.com/v13/deployments", {
        method: "POST",
        headers: { Authorization: `Bearer ${vt}`, "Content-Type": "application/json" },
        body: JSON.stringify({ name: name || "ta-site", files: [{ file: "index.html", data: html || "" }], projectSettings: { framework: null }, target: "production" }),
      });
      const d = await r.json().catch(() => ({}));
      return res.json({ ok: r.ok, url: d.url ? "https://" + d.url : null, error: d.error?.message || null, status: r.status });
    }
    if (action === "cloudflare_status") return res.json({ ok: !!process.env.CLOUDFLARE_API_TOKEN, configured: !!process.env.CLOUDFLARE_API_TOKEN });
    return res.status(400).json({ error: "action غير معروف" });
  } catch (e) { return res.status(500).json({ error: String(e.message || e) }); }
}
