import crypto from "crypto";
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { token, action, query, to, subject, text } = req.body || {};
  const expected = crypto.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-session:" + process.env.ACCESS_PIN).digest("hex");
  if (!token || token !== expected) return res.status(401).json({ error: "غير مصرّح" });
  const user = (process.env.GMAIL_USER || "").trim(), pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  if (!user || !pass) return res.status(400).json({ error: "Gmail غير مربوط بعد — محتاج GMAIL_USER وكلمة مرور التطبيقات" });
  try {
    if (action === "list" || action === "search") {
      const { ImapFlow } = await import("imapflow");
      const client = new ImapFlow({ host: "imap.gmail.com", port: 993, secure: true, auth: { user, pass }, logger: false });
      await client.connect();
      const lock = await client.getMailboxLock("INBOX");
      const out = [];
      try {
        const range = action === "search" && query ? await client.search({ text: query }) : null;
        const seq = range && range.length ? range.slice(-10) : null;
        const fetchRange = seq ? seq.join(",") : `${Math.max(1, client.mailbox.exists - 9)}:*`;
        for await (const msg of client.fetch(fetchRange, { envelope: true })) {
          out.push({ from: msg.envelope.from?.[0]?.address || "", subject: msg.envelope.subject || "", date: msg.envelope.date });
        }
      } finally { lock.release(); await client.logout(); }
      return res.json({ ok: true, messages: out.reverse() });
    }
    if (action === "send") {
      const nodemailer = (await import("nodemailer")).default;
      const t = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
      await t.sendMail({ from: user, to, subject, text });
      return res.json({ ok: true });
    }
    return res.status(400).json({ error: "action غير معروف" });
  } catch (e) { return res.status(500).json({ error: String(e.responseText || e.message || e).slice(0, 300) }); }
}
