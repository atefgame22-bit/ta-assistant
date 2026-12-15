// ta-sentiment-v1 + ta-errorlog-v1 + ta-seo-v1 + ta-ga4-v1
// (Teva 2026-12-15 23:47 Cairo — second free additions list).
// Underscore file: no extra Vercel function. Free only: Gemini + innertube.

export const SENTIMENT_MARK = "ta-sentiment-v1";
export const ERRORLOG_MARK = "ta-errorlog-v1";
export const SEO_MARK = "ta-seo-v1";
export const GA4_MARK = "ta-ga4-v1";
export const ERRORS_FILE = "ta_errors.json";

// ---------- pure: comment sentiment ----------
export function splitComments(text) {
  return String(text || "").split(/\n+/).map(s => s.trim()).filter(Boolean).slice(0, 200);
}
export function sentimentPrompt(comments) {
  return "حلّل التعليقات دي على فيديو قصصي عربي. رجّع JSON بس من غير أي كلام بره الـJSON:\n" +
    '{"positive":0,"negative":0,"questions":0,"neutral":0,"themes":[{"theme":"موضوع متكرر","count":0,"example":"مثال قصير"}],"replies":[{"for":"نوع التعليق","reply":"رد مقترح قصير بالعامية المصرية"}],"summary":"ملخص سطرين"}\n' +
    "العدّات أرقام حقيقية من التعليقات، والمواضيع الأكثر تكرارًا بس، والردود مقترحة للمراجعة مش للنشر التلقائي.\n\nالتعليقات:\n" +
    comments.map((c, i) => (i + 1) + ". " + String(c).slice(0, 300)).join("\n").slice(0, 9000);
}
export function parseSentiment(text, total) {
  const m = String(text || "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    const num = v => Math.max(0, Math.min(total || 9999, parseInt(v, 10) || 0));
    return {
      positive: num(j.positive), negative: num(j.negative), questions: num(j.questions), neutral: num(j.neutral),
      themes: (Array.isArray(j.themes) ? j.themes : []).slice(0, 8).map(t => ({ theme: String(t.theme || "").slice(0, 80), count: num(t.count), example: String(t.example || "").slice(0, 160) })).filter(t => t.theme),
      replies: (Array.isArray(j.replies) ? j.replies : []).slice(0, 6).map(r => ({ for: String(r.for || "").slice(0, 60), reply: String(r.reply || "").slice(0, 240) })).filter(r => r.reply),
      summary: String(j.summary || "").slice(0, 400),
    };
  } catch { return null; }
}
// Extract comment texts from an innertube next response (best-effort walk).
export function extractComments(json) {
  const out = [], seen = new Set();
  const walk = x => {
    if (!x || typeof x !== "object" || out.length >= 60) return;
    const c = x.commentRenderer || (x.comment && x.comment.commentRenderer);
    if (c && c.contentText) {
      const t = ((c.contentText.runs || []).map(r => r.text).join("") || c.contentText.simpleText || "").trim();
      if (t && !seen.has(t)) { seen.add(t); out.push(t.slice(0, 400)); }
    }
    for (const k in x) walk(x[k]);
  };
  walk(json);
  return out;
}
export function findContinuation(json) {
  let tok = "";
  const walk = x => {
    if (!x || typeof x !== "object" || tok) return;
    const c = x.continuationItemRenderer;
    if (c && c.continuationEndpoint && c.continuationEndpoint.continuationCommand && c.continuationEndpoint.continuationCommand.token) { tok = c.continuationEndpoint.continuationCommand.token; return; }
    for (const k in x) walk(x[k]);
  };
  walk(json);
  return tok;
}

// ---------- pure: error log ----------
export function normalizeError(e) {
  if (!e) return null;
  const msg = String(e.message || e.msg || "").slice(0, 300);
  if (!msg) return null;
  return {
    at: new Date().toISOString(),
    message: msg,
    source: String(e.source || "client").slice(0, 120),
    page: String(e.page || "").slice(0, 200),
    stack: String(e.stack || "").slice(0, 600),
  };
}
export function appendErrors(existing, incoming, cap = 200) {
  const add = (incoming || []).map(normalizeError).filter(Boolean);
  const out = [...add, ...(Array.isArray(existing) ? existing : [])];
  const seen = new Set(), ded = [];
  for (const e of out) { const k = e.message + "|" + e.source; if (seen.has(k)) continue; seen.add(k); ded.push(e); }
  return ded.slice(0, cap);
}

// ---------- pure: SEO / title analyzer ----------
export function seoPrompt(topic, competitorTitles, webTitles) {
  return "إنت محلل عناوين يوتيوب شورتس لقناة قصص مصرية. الموضوع: «" + String(topic || "").slice(0, 200) + "».\n" +
    "عناوين منافسين من يوتيوب:\n" + (competitorTitles || []).slice(0, 10).map(t => "- " + t).join("\n") + "\n" +
    "نتائج ويب:\n" + (webTitles || []).slice(0, 6).map(t => "- " + t).join("\n") + "\n\n" +
    "رجّع JSON بس:\n" +
    '{"keywords":["كلمة مفتاحية"],"titles":[{"title":"عنوان مقترح","score":0,"why":"ليه بيفتح فضول"}],"avoid":["نمط يتجنب"],"summary":"سطرين"}\n' +
    "العناوين: 3 خيارات، تفتح فضول من غير ما تحرق النهاية أو المغزى، 25-60 حرف، بالعامية المصرية. الدرجة من 10 على قوة الفضول.";
}
export function parseSeo(text) {
  const m = String(text || "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    return {
      keywords: (Array.isArray(j.keywords) ? j.keywords : []).slice(0, 12).map(k => String(k).slice(0, 60)).filter(Boolean),
      titles: (Array.isArray(j.titles) ? j.titles : []).slice(0, 3).map(t => ({ title: String(t.title || "").slice(0, 90), score: Math.max(0, Math.min(10, Number(t.score) || 0)), why: String(t.why || "").slice(0, 160) })).filter(t => t.title),
      avoid: (Array.isArray(j.avoid) ? j.avoid : []).slice(0, 5).map(a => String(a).slice(0, 120)).filter(Boolean),
      summary: String(j.summary || "").slice(0, 400),
    };
  } catch { return null; }
}

// ---------- pure: GA4 ----------
export function validGa4Id(id) { return /^G-[A-Z0-9]{6,20}$/i.test(String(id || "").trim()); }
export function ga4Snippet(id) {
  const g = String(id || "").trim().toUpperCase();
  if (!validGa4Id(g)) return "";
  return '<!-- Google tag (gtag.js) -->\n<script async src="https://www.googletagmanager.com/gtag/js?id=' + g + '"></script>\n<script>\nwindow.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag("js", new Date());\ngtag("config", "' + g + '");\n</script>';
}
export function injectGa4(html, id) {
  const snip = ga4Snippet(id);
  const h = String(html || "");
  if (!snip) return h;
  if (h.includes("googletagmanager.com/gtag/js")) return h.replace(/id=G-[A-Z0-9]+/gi, "id=" + String(id).trim().toUpperCase()).replace(/gtag\("config",\s*"G-[A-Z0-9]+"\)/gi, 'gtag("config", "' + String(id).trim().toUpperCase() + '")');
  if (/<\/head>/i.test(h)) return h.replace(/<\/head>/i, snip + "\n</head>");
  return snip + "\n" + h;
}

// ---------- pure: stories database ----------
export const STORIES_MARK = "ta-stories-v1 ta-retention-v1 ta-abtest-v1 ta-sharelink-v1 ta-kanban-v1 ta-thumbseo-v1 ta-ga4rt-v1";
export const STORY_STATUSES = ["idea", "script", "voice", "frames", "motion", "assembly", "review", "published"];
export function normalizeStory(s) {
  if (!s) return null;
  const title = String(s.title || "").trim().slice(0, 160);
  if (!title) return null;
  const status = STORY_STATUSES.includes(s.status) ? s.status : "idea";
  const num = v => { const n = Number(v); return isNaN(n) ? null : Math.max(0, Math.min(10, n)); };
  return {
    id: String(s.id || ("story_" + Date.now().toString(36))).slice(0, 40),
    title,
    script: String(s.script || "").slice(0, 20000),
    status,
    ratings: { script: num(s.ratings && s.ratings.script), voice: num(s.ratings && s.ratings.voice), motion: num(s.ratings && s.ratings.motion), final: num(s.ratings && s.ratings.final) },
    links: { youtube: String(s.links && s.links.youtube || "").slice(0, 300), tiktok: String(s.links && s.links.tiktok || "").slice(0, 300), facebook: String(s.links && s.links.facebook || "").slice(0, 300) },
    viewsLog: (Array.isArray(s.viewsLog) ? s.viewsLog : []).slice(-30).map(v => ({ at: String(v.at || "").slice(0, 30), views: Math.max(0, parseInt(v.views, 10) || 0) })),
    targetDate: String(s.targetDate || "").slice(0, 10),
    updatedAt: new Date().toISOString(),
  };
}
export function searchStories(stories, q, status) {
  const s = String(q || "").trim().toLowerCase();
  return (stories || []).filter(x => (!status || x.status === status) && (!s || x.title.toLowerCase().includes(s) || String(x.script || "").toLowerCase().includes(s)));
}
export function publishTargets(stories, day) {
  return (stories || []).filter(x => x.status !== "published" && (!x.targetDate || x.targetDate <= day));
}
export function storiesReminderText(targets, day) {
  if (!targets.length) return "📅 تذكير النشر (" + day + "): مفيش قصص مستهدفة النهاردة في قاعدة القصص.";
  const lines = targets.slice(0, 8).map(x => "• " + x.title + " — الحالة: " + x.status + (x.ratings && x.ratings.final != null ? " — التقييم النهائي: " + x.ratings.final + "/10" : ""));
  return "📅 تذكير النشر (" + day + ") — أهداف النهاردة من قاعدة القصص:\n" + lines.join("\n") + "\nالنشر بعد بوابة 9+ بس.";
}

// ---------- pure: YouTube Analytics ----------
export function analyticsRange(days) {
  const end = new Date(); const start = new Date(Date.now() - (days || 28) * 86400000);
  const f = d => d.toISOString().slice(0, 10);
  return { start: f(start), end: f(end) };
}
export function parseAnalytics(json) {
  const rows = (json && json.rows) || [];
  return rows.map(r => ({ video: String(r[0] || ""), views: Number(r[1]) || 0, watchMinutes: Math.round(Number(r[2]) || 0) })).filter(r => r.video);
}

// ---------- retention / A-B / share links / kanban / thumb SEO / GA4 RT (items 181-230) ----------
export const KANBAN_COLS = ["idea","script","voice","frames","motion","assembly","review","published"];
export const ST_LABELS = { idea: "فكرة", script: "سكريبت", voice: "صوت", frames: "فريمات", motion: "حركة", assembly: "تجميع", review: "مراجعة", published: "منشورة" };
export function retentionSummary(points) {
  const pts = (points || []).map(p => ({ ratio: +p.ratio || 0, watch: +p.watch || 0 })).sort((a, b) => a.ratio - b.ratio);
  if (!pts.length) return { points: [], dropoffs: [], avgWatch: 0, startWatch: 0, endWatch: 0 };
  const dropoffs = [];
  for (let i = 1; i < pts.length; i++) { const drop = pts[i-1].watch - pts[i].watch; if (drop > 0.05) dropoffs.push({ at: Math.round(pts[i].ratio * 100), drop: Math.round(drop * 100) }); }
  dropoffs.sort((a, b) => b.drop - a.drop);
  const avg = pts.reduce((s, p) => s + p.watch, 0) / pts.length;
  return { points: pts, dropoffs: dropoffs.slice(0, 3), avgWatch: Math.round(avg * 100), startWatch: Math.round(pts[0].watch * 100), endWatch: Math.round(pts[pts.length-1].watch * 100) };
}
export function retentionPrompt(videoTitle, summary, manual) {
  return 'انت محلل احتفاظ مشاهدين لشورتس قصص عربية. الفيديو: "' + videoTitle + '". منحنى الاحتفاظ: بداية ' + summary.startWatch + '%، نهاية ' + summary.endWatch + '%، متوسط ' + summary.avgWatch + '%. نقاط هبوط: ' + (summary.dropoffs.map(x => 'عند ' + x.at + '% هبوط ' + x.drop + '%').join('، ') || 'لا يوجد') + (manual ? '. بيانات يدوية: ' + manual : '') + '. اقترح 4 تحسينات عملية لرفع الاحتفاظ (أول 3 ثواني، إيقاع، نقطة التحول، النهاية) بالعربي باختصار.';
}
export function normalizeAbTest(t) {
  t = t || {};
  const num = v => { const n = +v; return isFinite(n) && n >= 0 ? n : 0; };
  const variant = v => { v = v || {}; return { title: String(v.title || "").slice(0, 200), thumb: String(v.thumb || "").slice(0, 200), impressions: num(v.impressions), ctr: num(v.ctr), views: num(v.views) }; };
  const a = variant(t.a), b = variant(t.b);
  let verdict = String(t.verdict || "").slice(0, 500);
  if (!verdict && a.impressions > 0 && b.impressions > 0) {
    if (a.ctr > b.ctr) verdict = 'النسخة A أقوى (CTR ' + a.ctr + '% مقابل ' + b.ctr + '%)';
    else if (b.ctr > a.ctr) verdict = 'النسخة B أقوى (CTR ' + b.ctr + '% مقابل ' + a.ctr + '%)';
    else verdict = 'تعادل في CTR — كمل جمع بيانات';
  }
  return { id: String(t.id || ("ab" + Date.now().toString(36))), video: String(t.video || "").slice(0, 200), a, b, verdict, at: t.at || new Date().toISOString() };
}
import { createHmac } from "crypto";
export function signShare(file, exp, secret) { return createHmac("sha256", String(secret || "")).update(String(file) + "|" + exp).digest("hex").slice(0, 32); }
export function verifyShare(file, exp, sig, secret) { if (!file || !exp || !sig) return false; if (+exp * 1000 < Date.now()) return false; return signShare(file, exp, secret) === String(sig); }
export function thumbSeoPrompt(title) { return 'قيّم صورة مصغرة لفيديو قصص عربي عنوانه "' + title + '". افحص: (1) النص مقروء في حجم صغير؟ (2) التباين كافي؟ (3) الكلمة المفتاحية من العنوان ظاهرة؟ (4) الفضول مفتوح من غير حرق النهاية؟ رد JSON فقط: {"score":0-10,"readable":true,"contrast":true,"keywordMatch":true,"fixes":["..."],"note":"..."}'; }
export function parseThumbSeo(text) {
  const m = String(text || "").match(/\{[\s\S]*\}/);
  if (!m) return { score: 0, fixes: [], note: "الرد مش JSON" };
  try { const j = JSON.parse(m[0]); return { score: Math.max(0, Math.min(10, +j.score || 0)), readable: !!j.readable, contrast: !!j.contrast, keywordMatch: !!j.keywordMatch, fixes: (j.fixes || []).slice(0, 5).map(x => String(x).slice(0, 200)), note: String(j.note || "").slice(0, 300) }; } catch (e) { return { score: 0, fixes: [], note: "فشل قراءة الرد" }; }
}
export function ga4RealtimeParse(j) {
  const rows = (j && j.rows) || []; let total = 0; const pages = [];
  rows.forEach(r => { const dim = r.dimensionValues && r.dimensionValues[0] && r.dimensionValues[0].value || ""; const val = +(r.metricValues && r.metricValues[0] && r.metricValues[0].value || 0); total += val; if (dim) pages.push({ page: dim, users: val }); });
  pages.sort((a, b) => b.users - a.users);
  return { activeUsers: total, topPages: pages.slice(0, 5) };
}

// ---------- privacy analytics / newsletter / web push (100-list 1-34) ----------
export function trackAggregate(doc, ev) {
  doc = doc || { days: {} };
  const day = new Date().toISOString().slice(0, 10);
  const d = doc.days[day] = doc.days[day] || { pageviews: 0, pages: {}, referrers: {}, storyClicks: {} };
  const page = String(ev.page || "/").slice(0, 120);
  const ref = String(ev.referrer || "direct").slice(0, 80);
  if (ev.type === "story_click") { const t = String(ev.story || "").slice(0, 120); d.storyClicks[t] = (d.storyClicks[t] || 0) + 1; }
  else if (ev.type === "click") { const gx = Math.max(0, Math.min(9, +ev.gx || 0)), gy = Math.max(0, Math.min(9, +ev.gy || 0)); d.heat = d.heat || {}; const k = gx + "," + gy; d.heat[k] = (d.heat[k] || 0) + 1; }
  else { d.pageviews++; d.pages[page] = (d.pages[page] || 0) + 1; d.referrers[ref] = (d.referrers[ref] || 0) + 1; }
  const keys = Object.keys(doc.days).sort();
  while (keys.length > 60) delete doc.days[keys.shift()];
  return doc;
}
export function analyticsSummary(doc) {
  const days = (doc && doc.days) || {};
  let pv = 0; const pages = {}, refs = {}, clicks = {};
  const heat = {};
  Object.values(days).forEach(d => { Object.entries(d.heat || {}).forEach(([k, v]) => heat[k] = (heat[k] || 0) + v); pv += d.pageviews || 0; Object.entries(d.pages || {}).forEach(([k, v]) => pages[k] = (pages[k] || 0) + v); Object.entries(d.referrers || {}).forEach(([k, v]) => refs[k] = (refs[k] || 0) + v); Object.entries(d.storyClicks || {}).forEach(([k, v]) => clicks[k] = (clicks[k] || 0) + v); });
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ key: k, count: v }));
  return { pageviews: pv, topPages: top(pages), topReferrers: top(refs), topStoryClicks: top(clicks), heat, days: Object.keys(days).length };
}
export function normalizeSubscriber(s) {
  const email = String((s && s.email) || "").trim().toLowerCase().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return { email, token: String(s.token || ""), confirmed: !!s.confirmed, at: s.at || new Date().toISOString() };
}
import { generateKeyPairSync, createECDH, hkdfSync, createCipheriv, randomBytes, createSign } from "crypto";
export function vapidGenerate() {
  const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const pub = publicKey.export({ type: "spki", format: "der" }).subarray(-65);
  const jwk = privateKey.export({ format: "jwk" });
  const b64u = b => Buffer.from(b).toString("base64url");
  return { publicKey: b64u(pub), privateKey: jwk.d };
}
export function vapidJwt(endpoint, subject, pubB64u, privB64u) {
  const aud = new URL(endpoint).origin;
  const head = Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })).toString("base64url");
  const body = Buffer.from(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })).toString("base64url");
  const data = head + "." + body;
  const pubBytes = Buffer.from(pubB64u, "base64url");
  const jwk = { kty: "EC", crv: "P-256", d: privB64u, x: pubBytes.subarray(1, 33).toString("base64url"), y: pubBytes.subarray(33, 65).toString("base64url") };
  const sign = createSign("SHA256"); sign.update(data);
  const sig = sign.sign({ key: jwk, format: "jwk", dsaEncoding: "ieee-p1363" });
  return data + "." + Buffer.from(sig).toString("base64url");
}
export function encryptPushPayload(payload, p256dhB64u, authB64u) {
  const uaPub = Buffer.from(p256dhB64u, "base64url");
  const authSecret = Buffer.from(authB64u, "base64url");
  const ecdh = createECDH("prime256v1"); ecdh.generateKeys();
  const asPub = ecdh.getPublicKey(null, "uncompressed");
  const shared = ecdh.computeSecret(uaPub);
  const salt = randomBytes(16);
  const keyInfo = Buffer.concat([Buffer.from("WebPush: info\0"), uaPub, asPub]);
  const ikm = hkdfSync("sha256", shared, authSecret, keyInfo, 32);
  const cek = hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12);
  const plain = Buffer.concat([Buffer.from(payload), Buffer.from([2])]);
  const cipher = createCipheriv("aes-128-gcm", cek, nonce);
  const enc = Buffer.concat([cipher.update(plain), cipher.final(), cipher.getAuthTag()]);
  const header = Buffer.alloc(21); salt.copy(header, 0); header.writeUInt32BE(4096, 16); header[20] = asPub.length;
  return Buffer.concat([header, asPub, enc]);
}
import { connect as tlsConnect } from "tls";
export function sendMailSmtp(user, pass, to, subject, html) {
  return new Promise((resolve, reject) => {
    const sock = tlsConnect(465, "smtp.gmail.com", { servername: "smtp.gmail.com" });
    let step = 0, buf = "";
    const b64 = s => Buffer.from(s).toString("base64");
    const msg = "From: " + user + "\r\nTo: " + to + "\r\nSubject: =?UTF-8?B?" + b64(subject) + "?=\r\nMIME-Version: 1.0\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n" + html + "\r\n.\r\n";
    sock.setTimeout(20000, () => { sock.destroy(); reject(new Error("SMTP timeout")); });
    sock.on("error", reject);
    sock.on("data", chunk => {
      buf += chunk.toString();
      if (!/\r\n$/.test(buf)) return;
      const lines = buf.trim().split("\r\n"); buf = "";
      const code = parseInt(lines[lines.length - 1].slice(0, 3), 10);
      if (code >= 400) { sock.end(); return reject(new Error("SMTP " + code)); }
      if (step === 0) { sock.write("EHLO ta.local\r\n"); step = 1; }
      else if (step === 1) { sock.write("AUTH LOGIN\r\n"); step = 2; }
      else if (step === 2) { sock.write(b64(user) + "\r\n"); step = 3; }
      else if (step === 3) { sock.write(b64(pass) + "\r\n"); step = 4; }
      else if (step === 4) { sock.write("MAIL FROM:<" + user + ">\r\n"); step = 5; }
      else if (step === 5) { sock.write("RCPT TO:<" + to + ">\r\n"); step = 6; }
      else if (step === 6) { sock.write("DATA\r\n"); step = 7; }
      else if (step === 7) { sock.write(msg); step = 8; }
      else if (step === 8) { sock.write("QUIT\r\n"); sock.end(); resolve(true); }
    });
  });
}
