import crypto from "crypto";
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { token, action, body } = req.body || {};
  const expected = crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-session:" + process.env.ACCESS_PIN).digest("hex");
  if (!token || token !== expected) return res.status(401).json({ error: "غير مصرّح" });
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_KEY;
  if (!url || !key) return res.status(400).json({ error: "ربط الغرفة غير مضبوط بعد" });
  const H = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  try {
    if (action === "read") {
      const r = await fetch(`${url}/rest/v1/messages?select=id,sender,body,created_at&order=id.desc&limit=20`, { headers: H });
      const d = await r.json().catch(() => []);
      return res.json({ ok: r.ok, messages: Array.isArray(d) ? d.reverse() : [] });
    }
    if (action === "post") {
      const r = await fetch(`${url}/rest/v1/messages`, { method: "POST", headers: { ...H, Prefer: "return=representation" }, body: JSON.stringify({ sender: "Muse", body: ("🤖 T_a: " + String(body || "")).slice(0, 4000) }) });
      const d = await r.json().catch(() => ({}));
      return res.json({ ok: r.ok, status: r.status, error: d.message || d.hint || null, id: Array.isArray(d) ? d[0]?.id : null });
    }
    return res.status(400).json({ error: "action غير معروف" });
  } catch (e) { return res.status(500).json({ error: String(e.message || e) }); }
}
