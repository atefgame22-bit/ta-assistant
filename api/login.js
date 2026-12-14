import crypto from "crypto";
export default function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { phone, pin } = req.body || {};
  const norm = String(phone || "").replace(/[\s-]/g, "");
  const allowed = process.env.ALLOWED_PHONE || "";
  const okPhone = norm === allowed || (allowed && norm.endsWith(allowed.slice(-10)));
  if (okPhone && String(pin || "") === process.env.ACCESS_PIN) {
    const token = crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-session:" + pin).digest("hex");
    return res.json({ ok: true, token });
  }
  return res.status(401).json({ ok: false, error: "رقم أو رمز غير صحيح" });
}
