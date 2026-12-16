// ta-linkread-v1: server-side auto-read of URLs in Teva's chat messages.
// When a message contains a link, Ziko reads it himself and answers from
// its content — never «ما أقدرش أفتح روابط» and never asks Teva to paste
// page text he already linked. Extraction ladder: direct HTML text ->
// embedded script/JSON strings -> same-origin JS bundle slug context
// (SPA hash routes) -> honest partial report of what loaded.
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36";

export function extractUrls(text) {
  const raw = String(text || "").match(/https?:\/\/[^\s<>"')\]]+/gi) || [];
  const out = [];
  for (const u of raw) {
    const clean = u.replace(/[.,;:!?؟،]+$/u, "");
    if (!out.includes(clean)) out.push(clean);
    if (out.length >= 2) break;
  }
  return out;
}

export function isSafeHost(hostname) {
  const h = String(hostname || "").toLowerCase();
  if (!h || h === "localhost" || h.endsWith(".local")) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) {
    const [a, b] = h.split(".").map(Number);
    if (a === 10 || a === 127 || a === 0) return false;
    if (a === 192 && b === 168) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 169 && b === 254) return false;
    return false; // raw IP hosts are not fetched at all
  }
  return true;
}

function decodeEntities(s) {
  return String(s || "")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"')
    .replace(/&#0?39;/g, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => { try { return String.fromCodePoint(+n); } catch { return " "; } });
}

export function htmlToText(html) {
  const raw = String(html || "").slice(0, 500000);
  const title = decodeEntities((raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "").replace(/\s+/g, " ").trim();
  const meta = decodeEntities((raw.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) || [])[1] || "").trim();
  const main = (raw.match(/<article[\s\S]*?<\/article>/i) || raw.match(/<main[\s\S]*?<\/main>/i) || [])[0] || raw;
  const headings = [...main.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)]
    .map(m => decodeEntities(m[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim())
    .filter(x => x.length > 2).slice(0, 10);
  const text = decodeEntities(main
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ").trim();
  return { title, meta, headings, text };
}

function collectStrings(v, out, depth) {
  if (out.length >= 80 || depth > 6) return;
  if (typeof v === "string") { if (v.trim().length >= 15) out.push(v.trim()); return; }
  if (Array.isArray(v)) { for (const x of v) collectStrings(x, out, depth + 1); return; }
  if (v && typeof v === "object") { for (const k of Object.keys(v)) collectStrings(v[k], out, depth + 1); }
}

export function scriptStrings(html) {
  const raw = String(html || "");
  const out = [];
  for (const m of raw.matchAll(/<script[^>]+type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { collectStrings(JSON.parse(m[1]), out, 0); } catch {}
  }
  const nd = raw.match(/<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (nd) { try { collectStrings(JSON.parse(nd[1]), out, 0); } catch {} }
  return [...new Set(out)].slice(0, 80);
}

export function slugContext(bundleText, slug) {
  const t = String(bundleText || "");
  const s = String(slug || "").trim();
  if (!t || !s) return [];
  const out = [];
  let idx = t.indexOf(s);
  let guard = 0;
  while (idx >= 0 && guard < 3) {
    const win = t.slice(Math.max(0, idx - 8000), idx + 8000);
    for (const m of win.matchAll(/["'`]([^"'`\\]{15,600})["'`]/g)) {
      const v = m[1].replace(/\\n/g, " ").replace(/\s+/g, " ").trim();
      if (v.length >= 15 && /[؀-ۿa-zA-Z]/.test(v) && !out.includes(v)) out.push(v);
      if (out.length >= 60) break;
    }
    idx = t.indexOf(s, idx + s.length);
    guard++;
  }
  return out.slice(0, 60);
}

function slugOf(url) {
  try {
    const u = new URL(url);
    const hash = (u.hash || "").replace(/^#\/?/, "");
    const seg = (hash.split("/").filter(Boolean).pop()) || u.pathname.split("/").filter(Boolean).pop() || "";
    return decodeURIComponent(seg);
  } catch { return ""; }
}

async function fetchText(url, fetchImpl, timeoutMs) {
  const r = await fetchImpl(url, {
    headers: { "User-Agent": UA, "Accept-Language": "ar,en;q=0.8" },
    signal: AbortSignal.timeout(timeoutMs || 9000),
  });
  const body = await r.text();
  return { ok: r.ok, status: r.status, body };
}

export async function readOne(url, fetchImpl) {
  const f = fetchImpl || fetch;
  let u;
  try { u = new URL(url); } catch { return { url, ok: false, reason: "رابط غير صالح", text: "" }; }
  if (!isSafeHost(u.hostname)) return { url, ok: false, reason: "مضيف محظور لأسباب أمان", text: "" };
  let html = "";
  try {
    const r = await fetchText(u.toString(), f, 9000);
    if (!r.ok) return { url, ok: false, reason: "الصفحة ردت بحالة " + r.status, text: "" };
    html = r.body;
  } catch (e) {
    return { url, ok: false, reason: "التحميل وقف (" + String(e && e.name || "شبكة") + ")", text: "" };
  }
  const parsed = htmlToText(html);
  let text = parsed.text;
  let via = "نص الصفحة";
  if (text.length < 500) {
    const ss = scriptStrings(html);
    if (ss.length) { text = (text + " " + ss.join(" ")).trim(); via = "نص الصفحة + بيانات مضمنة"; }
  }
  if (text.length < 500) {
    const slug = slugOf(url);
    const srcs = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)]
      .map(m => { try { return new URL(m[1], u.origin).toString(); } catch { return ""; } })
      .filter(x => x && x.startsWith(u.origin)).slice(0, 2);
    for (const src of srcs) {
      try {
        const b = await fetchText(src, f, 9000);
        if (!b.ok) continue;
        const ctx = slugContext(b.body.slice(0, 1500000), slug);
        if (ctx.length) { text = (text + " " + ctx.join(" ")).trim(); via = "بيانات التطبيق (صفحة JS)"; break; }
      } catch {}
    }
  }
  const head = [parsed.title && ("العنوان: " + parsed.title),
    parsed.headings.length && ("عناوين: " + parsed.headings.join(" | ")),
    parsed.meta && ("وصف: " + parsed.meta)].filter(Boolean).join("\n");
  const ok = text.length >= 120;
  return {
    url, ok, via, title: parsed.title,
    text: (head ? head + "\n" : "") + text.slice(0, 5500),
    reason: ok ? "" : "الصفحة اتحملت جزئيًا بس (محتوى قليل من غير تنفيذ JavaScript)",
  };
}

export async function readLinks(text, fetchImpl) {
  const urls = extractUrls(text);
  if (!urls.length) return null;
  const read = [];
  for (const url of urls) {
    try { read.push(await readOne(url, fetchImpl)); }
    catch { read.push({ url, ok: false, reason: "خطأ قراءة", text: "" }); }
  }
  let block = "\nمحتوى الروابط المقروءة سيرفريًا من رسالة تيفا (اقراها وجاوب منها مباشرة):";
  for (const r of read) {
    if (r.ok) block += "\n[رابط: " + r.url + " — اتقرا عبر " + (r.via || "نص الصفحة") + "]\n" + r.text;
    else block += "\n[رابط: " + r.url + " — القراءة جزئية: " + (r.reason || "مش متأكد") + (r.text ? "]\n" + r.text : "]");
  }
  return { block: block.slice(0, 8000), read };
}

export function linkRuleBlock() {
  return "\nقاعدة الروابط (أمر تيفا 2026-12-16): أي رابط في رسالة تيفا بيُقرا سيرفريًا تلقائيًا ومحتواه بيوصلك تحت «محتوى الروابط المقروءة». جاوب من المحتوى المقروء مباشرة واذكر إنك قريته. ممنوع منعًا باتًا تقول «ما أقدرش أفتح الروابط» أو تطلب من تيفا يلصق نص صفحة هو بعت رابطها أصلًا. لو القراءة جزئية، قول بصراحة اللي اتحمّل واللي ناقص، وكمّل من معرفتك المسجلة من غير ما تدّعي إنك قريت اللي ما وصلكش.";
}
