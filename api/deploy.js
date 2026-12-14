import crypto from "crypto";
export default async function handler(req, res) {
  if (req.method === "GET" && req.query && req.query.code) {
    const { YT_CLIENT_ID, YT_CLIENT_SECRET } = process.env;
    try {
      const tr = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code: req.query.code, client_id: YT_CLIENT_ID, client_secret: YT_CLIENT_SECRET, redirect_uri: "https://zx-assistant-thigo3.vercel.app/api/deploy", grant_type: "authorization_code" }) });
      const td = await tr.json().catch(() => ({}));
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      if (td.refresh_token) {
        return res.send(`<!DOCTYPE html><html lang="ar" dir="rtl"><body style="font-family:sans-serif;background:#0a0a14;color:#eee;padding:30px;text-align:center"><h2>✅ تمت موافقة يوتيوب</h2><p>انسخ التوكن ده وحطه فورًا في متغيرات Vercel باسم <b>YT_REFRESH_TOKEN</b>، وما تبعتهوش لأي حد:</p><textarea readonly style="width:92%;height:90px;background:#16162a;color:#7cf;border:1px solid #333;border-radius:10px;padding:10px" onclick="this.select()">${td.refresh_token}</textarea><p><a href="https://vercel.com/thigo3/zx-assistant/settings/environment-variables" style="color:#ffc83c">افتح صفحة المتغيرات</a> — وبعد الحفظ ارجع لـ T_a ودوس رفع يوتيوب.</p></body></html>`);
      }
      return res.send(`<!DOCTYPE html><html lang="ar" dir="rtl"><body style="font-family:sans-serif;background:#0a0a14;color:#eee;padding:30px;text-align:center"><h2>⚠️ ما وصلش توكن</h2><p>${td.error_description || td.error || "جرّب تاني من خزنة الوصول في T_a"}</p></body></html>`);
    } catch (e) { return res.status(500).send("خطأ"); }
  }
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const { token, action, name, html, video, title, description, tags, privacy } = req.body || {};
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
      if (r.ok && d.projectId) {
        await fetch("https://api.vercel.com/v9/projects/" + d.projectId, { method: "PATCH", headers: { Authorization: `Bearer ${vt}`, "Content-Type": "application/json" }, body: JSON.stringify({ ssoProtection: null }) }).catch(() => {});
      }
      return res.json({ ok: r.ok, url: d.url ? "https://" + d.url : null, error: d.error?.message || null, status: r.status });
    }

    if (action === "youtube_status") return res.json({ ok: !!(process.env.YT_CLIENT_ID && process.env.YT_CLIENT_SECRET && process.env.YT_REFRESH_TOKEN), configured: !!(process.env.YT_CLIENT_ID && process.env.YT_CLIENT_SECRET && process.env.YT_REFRESH_TOKEN) });
    if (action === "youtube_auth_url") {
      if (!process.env.YT_CLIENT_ID) return res.status(400).json({ error: "YT_CLIENT_ID غير مضبوط" });
      const u = "https://accounts.google.com/o/oauth2/v2/auth?client_id=" + encodeURIComponent(process.env.YT_CLIENT_ID) + "&redirect_uri=" + encodeURIComponent("https://zx-assistant-thigo3.vercel.app/api/deploy") + "&response_type=code&scope=" + encodeURIComponent("https://www.googleapis.com/auth/youtube.upload") + "&access_type=offline&prompt=consent";
      return res.json({ ok: true, url: u });
    }
    if (action === "youtube_upload") {
      const { YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN } = process.env;
      if (!YT_CLIENT_ID || !YT_CLIENT_SECRET || !YT_REFRESH_TOKEN) return res.status(400).json({ error: "يوتيوب غير مربوط بعد" });
      const tr = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: YT_CLIENT_ID, client_secret: YT_CLIENT_SECRET, refresh_token: YT_REFRESH_TOKEN, grant_type: "refresh_token" }) });
      const td = await tr.json().catch(() => ({}));
      if (!td.access_token) return res.status(502).json({ error: "فشل تجديد توكن يوتيوب" });
      const buf = Buffer.from(video || "", "base64");
      if (!buf.length || buf.length > 40 * 1024 * 1024) return res.status(400).json({ error: "ملف فيديو غير صالح أو كبير (الحد 40MB)" });
      const meta = { snippet: { title: String(title || "فيديو بطاطس").slice(0, 100), description: String(description || ""), tags: tags || [], categoryId: "24" }, status: { privacyStatus: privacy || "private", selfDeclaredMadeForKids: false } };
      const boundary = "ta" + Date.now();
      const head = Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: video/mp4\r\n\r\n`);
      const tail = Buffer.from(`\r\n--${boundary}--`);
      const ur = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status", {
        method: "POST",
        headers: { Authorization: `Bearer ${td.access_token}`, "Content-Type": `multipart/related; boundary=${boundary}` },
        body: Buffer.concat([head, buf, tail]),
      });
      const ud = await ur.json().catch(() => ({}));
      if (!ur.ok) return res.status(502).json({ error: ud.error?.message || "فشل الرفع" });
      return res.json({ ok: true, videoId: ud.id, url: "https://youtube.com/watch?v=" + ud.id });
    }

    if (action === "agnes_status") return res.json({ ok: !!process.env.AGNES_API_KEY, configured: !!process.env.AGNES_API_KEY });
    if (action === "agnes_generate") {
      if (!process.env.AGNES_API_KEY) return res.status(400).json({ error: "AGNES_API_KEY غير مضبوط" });
      const r = await fetch("https://apihub.agnes-ai.com/v1/videos", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.AGNES_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "agnes-video-2.5-flash", prompt: String(name || "").slice(0, 900), mode: html ? "keyframe" : "text", seconds: "5", size: "720P", aspect_ratio: "9:16", ...(html ? { first_frame: html } : {}) }),
      });
      const dd = await r.json().catch(() => ({}));
      return res.json({ ok: r.ok, id: dd.video_id || dd.id || dd.data?.id || null, error: dd.error?.message || dd.message || null, status: r.status });
    }
    if (action === "agnes_poll") {
      if (!process.env.AGNES_API_KEY) return res.status(400).json({ error: "AGNES_API_KEY غير مضبوط" });
      const r = await fetch("https://apihub.agnes-ai.com/agnesapi?video_id=" + encodeURIComponent(name || "") + "&model_name=agnes-video-2.5-flash", { headers: { Authorization: `Bearer ${process.env.AGNES_API_KEY}` } });
      const dd = await r.json().catch(() => ({}));
      return res.json({ ok: r.ok, state: dd.status || dd.data?.status || null, url: dd.metadata?.url || dd.url || dd.video_url || dd.data?.video_url || null, raw: dd });
    }


    if (action === "update_access") {
      const { currentPin, newPhone, newPin } = req.body || {};
      if (String(currentPin || "") !== String(process.env.ACCESS_PIN || "")) return res.status(401).json({ error: "الـ PIN الحالي غلط" });
      if (!process.env.VERCEL_TOKEN) return res.status(400).json({ error: "VERCEL_TOKEN غير مضبوط" });
      const vt = process.env.VERCEL_TOKEN;
      const proj = "prj_HnNhVVOKSKbXvW6lF3SxoB8fMYnF";
      const envs = await (await fetch(`https://api.vercel.com/v9/projects/${proj}/env`, { headers: { Authorization: `Bearer ${vt}` } })).json().catch(() => ({}));
      const find = k => (envs.envs || []).find(e => e.key === k);
      const patch = async (key, value) => {
        const e = find(key);
        if (!e) return false;
        const r = await fetch(`https://api.vercel.com/v9/projects/${proj}/env/${e.id}`, { method: "PATCH", headers: { Authorization: `Bearer ${vt}`, "Content-Type": "application/json" }, body: JSON.stringify({ value }) });
        return r.ok;
      };
      let changed = [];
      if (newPhone) { const p = String(newPhone).replace(/[^0-9+]/g, ""); const norm = p.startsWith("0") ? "+20" + p.slice(1) : (p.startsWith("+") ? p : "+" + p); if (await patch("ALLOWED_PHONE", norm)) changed.push("phone"); }
      if (newPin && String(newPin).length >= 4) { if (await patch("ACCESS_PIN", String(newPin))) changed.push("pin"); }
      if (!changed.length) return res.json({ ok: false, error: "مفيش تغيير اتطبق" });
      // Redeploy from the GitHub source repo so new envs take effect
      const gt = process.env.GITHUB_TOKEN;
      const me = await (await fetch("https://api.github.com/user", { headers: { Authorization: `Bearer ${gt}`, "User-Agent": "T_a" } })).json().catch(() => ({}));
      const tree = await (await fetch(`https://api.github.com/repos/${me.login}/ta-assistant/git/trees/main?recursive=1`, { headers: { Authorization: `Bearer ${gt}`, "User-Agent": "T_a" } })).json().catch(() => ({}));
      const files = [];
      for (const t of (tree.tree || [])) {
        if (t.type !== "blob") continue;
        const fc = await (await fetch(`https://api.github.com/repos/${me.login}/ta-assistant/contents/${t.path}`, { headers: { Authorization: `Bearer ${gt}`, "User-Agent": "T_a" } })).json().catch(() => ({}));
        if (fc.content) files.push({ file: t.path, data: Buffer.from(fc.content, "base64").toString("utf8") });
      }
      const dep = await fetch("https://api.vercel.com/v13/deployments", { method: "POST", headers: { Authorization: `Bearer ${vt}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: "zx-assistant", files, projectSettings: { framework: null }, target: "production" }) });
      return res.json({ ok: dep.ok, changed, note: "سجّل دخول من جديد بالبيانات الجديدة بعد دقيقة" });
    }
    if (action === "vault_status") {
      const s = {
        groq: !!process.env.GROQ_API_KEY,
        github: !!process.env.GITHUB_TOKEN,
        gmail: !!(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD),
        hub: !!(process.env.SUPABASE_URL && process.env.SUPABASE_KEY),
        vercel: !!process.env.VERCEL_TOKEN,
        youtube: !!(process.env.YT_CLIENT_ID && process.env.YT_CLIENT_SECRET && process.env.YT_REFRESH_TOKEN),
        youtube_client: !!(process.env.YT_CLIENT_ID && process.env.YT_CLIENT_SECRET),
        agnes: !!process.env.AGNES_API_KEY,
        gemini: !!process.env.GEMINI_API_KEY,
        xingchi: !!process.env.XINGCHI_API_KEY,
      };
      return res.json({ ok: true, services: s });
    }

    if (action === "xingchi_status") {
      if (!process.env.XINGCHI_API_KEY) return res.json({ ok: true, placed: false, working: false });
      try {
        const xr = await fetch("https://api.xingchiapi.com/v1/responses", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.XINGCHI_API_KEY}` },
          body: JSON.stringify({ model: "gpt-5.6-sol", input: [{ role: "user", content: "Reply with exactly: OK" }] }),
        });
        const xd = await xr.json().catch(() => ({}));
        const xtext = xd.output?.flatMap(o => o.content || []).filter(p => p.type === "output_text").map(p => p.text).join("") || "";
        return res.json({ ok: true, placed: true, working: xr.ok && !!xtext, detail: xr.ok ? xtext.slice(0, 60) : (xd.error?.message || ("HTTP " + xr.status)) });
      } catch (e) { return res.json({ ok: true, placed: true, working: false, detail: String(e.message || e).slice(0, 120) }); }
    }
    if (action === "cloudflare_status") return res.json({ ok: !!process.env.CLOUDFLARE_API_TOKEN, configured: !!process.env.CLOUDFLARE_API_TOKEN });
    return res.status(400).json({ error: "action غير معروف" });
  } catch (e) { return res.status(500).json({ error: String(e.message || e) }); }
}
