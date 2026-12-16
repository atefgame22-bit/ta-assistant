import t from "crypto";
import { geminiGenerate as _gem } from "./_gemini.js";
import { GRANT_MARK, sanitizeName, nextVersionName, probeMp4, listStorage, putStorage, getStorageText, hubPost, pubUrl, readRating, hubRecent } from "./_grant.js";
import { MAX_MARK, normalizeSlot, slotGate, parseTevaWord, moveSlot, slotPackageText, normalizeMetaTest, parseSwapApproval, swapTransition, metaSwapOrder, PARITY, paritySummary, parityText, reviewLines, lineReviewText, packagingVariants, competitorDigest, competitorDigestText, validateShip, shipHealth, bundleManifest, parseBundleApproval, validateBundle, bundleText, md5hex, GAMES, normalizeScore, leaderboard, mergeProgress, zombieWave, shooterLevel, appGenPrompt, parseAppFiles, appPreviewHtml, SEED_APPS, passwordStrength, phishingRisk, headersAudit, HARDENING_CHECKLIST } from "./_max.js";
import { CFDEPLOY_MARK, cfGate, cfGateText, cfDeploy, liveMarkersOk, cfProofText, bundleMd5, CF_SITE_URL } from "./_cfdeploy.js";
import { VAULT_MARK, WEBTASK_MARK, SKILLS_MARK, VAULT_FILE, validateVaultDoc, parsePageStructure, planSteps, isCredentialField, matchRecipes, makeRecipe, memReadJson, memWriteJson } from "./_vault.js";
import { WORK_MARK, TRANSLATE_MARK, SURVEY_MARK, translatePrompt, splitBatch, mergeGlossary, planPrompt, parsePlan, stepPrompt, workReportMd, surveyPrompt, SURVEY_BOUNDARY } from "./_work.js";
import { TRANSLATE_FALLBACK_MARK, CONTENT_MGR_MARK, AUTOMATION_MARK, SCRIPTS_MARK, translateWithFallback, searchFiles, isOwnTaFile, sanitizeContentName, copyStorage, deleteStorage, normalizeSchedule, dueSchedules, markRan, cairoParts, normalizeScript, scriptLogEntry } from "./_extras.js";
import { SENTIMENT_MARK, ERRORLOG_MARK, SEO_MARK, GA4_MARK, STORIES_MARK, ERRORS_FILE, splitComments, sentimentPrompt, parseSentiment, extractComments, findContinuation, appendErrors, seoPrompt, parseSeo, validGa4Id, ga4Snippet, normalizeStory, searchStories, retentionSummary, retentionPrompt, normalizeAbTest, signShare, verifyShare, thumbSeoPrompt, parseThumbSeo, trackAggregate, analyticsSummary, normalizeSubscriber, vapidGenerate, vapidJwt, encryptPushPayload, sendMailSmtp} from "./_extras2.js";
const dec = s => String(s||"").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&quot;/gi,'"').replace(/&#0?39;|&apos;/gi,"'").replace(/&#(\d+);/g,(m,n)=>{try{return String.fromCodePoint(+n)}catch{return m}}).replace(/&#x([0-9a-f]+);/gi,(m,n)=>{try{return String.fromCodePoint(parseInt(n,16))}catch{return m}});
const strip = s => dec(String(s||"").replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<noscript[\s\S]*?<\/noscript>/gi," ").replace(/<[^>]+>/g," ")).replace(/\s+/g," ").trim();
import { CICD_MARK, SLACK_MARK, PIPEWRITE_MARK, VULNSCHED_MARK, TGDISCOVER_MARK, GH_OWNER, GH_REPO, SLACK_FILE, VULN_STATE_FILE, mapRuns, tailLines, scrubLog, validSlackWebhook, encSecret, decSecret, slackSend, secLog, validStage, applyStage, applyHold, applyRelease, osvScanAndStore, findStartChat, maskChatId, SETUP_MARK, VAPID_FILE, setVercelEnv, vapidDocEncode, vapidKeys, setupStep, setupSummary, SETUP_AUTO_MARK, SETUP_STATE_FILE, setupServerDone, setupAutoShouldRun, setupStepDone, setupStateMerge, setupSummaryLine, googleTokenRead, googleStatusInfo } from "./_perms.js";
let _ytKeyCache=null,_ytKeyAt=0;
async function ytKey(){
  if(process.env.YT_INNERTUBE_KEY) return process.env.YT_INNERTUBE_KEY;
  if(_ytKeyCache && Date.now()-_ytKeyAt<3600000) return _ytKeyCache;
  try{ const r=await tfetch("https://www.youtube.com/",{headers:{"User-Agent":"Mozilla/5.0"}},8000); const tx=await r.text(); const m=tx.match(/"INNERTUBE_API_KEY":"([^"]+)"/); if(m){_ytKeyCache=m[1];_ytKeyAt=Date.now(); return _ytKeyCache;} }catch(e){}
  return "";
}
const tfetch = (u,o={},ms=6000)=>fetch(u,{...o,signal:AbortSignal.timeout(ms)});
const _cache=new Map();
function cacheGet(k){const v=_cache.get(k);if(!v)return null;if(Date.now()-v.t>300000){_cache.delete(k);return null}return v.d}
function cacheSet(k,d){_cache.set(k,{t:Date.now(),d});if(_cache.size>40){const first=_cache.keys().next().value;_cache.delete(first)}}
function domainOf(u){try{return new URL(u).hostname.replace(/^www\./,"")}catch{return ""}}
function langOf(t){const ar=(String(t||"").match(/[\u0600-\u06FF]/g)||[]).length;const en=(String(t||"").match(/[A-Za-z]/g)||[]).length;return ar>en?"ar":(en>0?"en":"")}

const STOPW=new Set("the a an and or of to in is are was were for on with as at by from that this it its be has have had not but في من إلى على أن إن ما لا لم لن هو هي كان كانت مع عن بعد قبل عند لدى بين غير كل أي هذا هذه ذلك تلك التي الذي وهو وهي كما لقد قد يتم يكون تكون".split(/\s+/));
function summarizeText(t,maxSent=3){
  const sents=String(t||"").replace(/\s+/g," ").split(/(?<=[.!?؟。])\s+|(?<=[.!?؟])\s+/).map(x=>x.trim()).filter(x=>x.length>=40&&x.length<=400);
  if(!sents.length) return "";
  const freq={};
  const wordsOf=x=>x.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu," ").split(/\s+/).filter(w=>w.length>2&&!STOPW.has(w));
  sents.forEach(x=>wordsOf(x).forEach(w=>{freq[w]=(freq[w]||0)+1}));
  const scored=sents.map((x,i)=>{const ws=wordsOf(x);const sc=ws.reduce((a,w)=>a+(freq[w]||0),0)/Math.max(1,Math.sqrt(ws.length));return{x,i,sc}});
  const top=scored.sort((a,b)=>b.sc-a.sc).slice(0,maxSent).sort((a,b)=>a.i-b.i);
  return top.map(o=>o.x).join(" ").slice(0,900);
}
function extractKeyPoints(t,max=5){
  const sents=String(t||"").replace(/\s+/g," ").split(/(?<=[.!?؟])\s+/).map(x=>x.trim()).filter(x=>x.length>=30&&x.length<=320);
  const seen=new Set(),out=[];
  for(const x of sents){
    if(!/[\d٠-٩]/.test(x)) continue;
    const k=x.slice(0,60).toLowerCase(); if(seen.has(k)) continue; seen.add(k);
    out.push(x); if(out.length>=max) break;
  }
  return out;
}
function suggestedQueries(q,lang){
  const base=String(q||"").trim(); if(!base) return [];
  const out=[base];
  if(lang==="ar"){out.push(base+" شرح مبسط");out.push(base+" مصدر رسمي");}
  else{out.push(base+" explained");out.push(base+" official source");}
  return out.slice(0,3);
}
function diversify(list,cap=3,limit=8){
  const counts={},picked=[],skipped=[];
  for(const r of list){const d=r.domain||domainOf(r.url)||"_";if((counts[d]||0)<cap){counts[d]=(counts[d]||0)+1;picked.push(r)}else skipped.push(r);if(picked.length>=limit)break}
  if(picked.length<limit){for(const r of skipped){if(picked.length>=limit)break;picked.push(r)}}
  return picked.slice(0,limit);
}
function blockedHost(e){
  if(!e) return true;
  if(e==="localhost"||e.endsWith(".local")||e.endsWith(".internal")||e==="metadata.google.internal") return true;
  if(/^\d+\.\d+\.\d+\.\d+$/.test(e)) return true;
  if(e.includes(":")) return true;
  return false;
}
export default async function e(req,s){
  if ("GET" === req.method && req.query && (req.query.action === "story_search_public" || req.query.action === "rss_feed")) { let stories = []; try { const t = await getStorageText("stories.json", 900000); stories = t ? (JSON.parse(t).stories || []) : []; } catch (e) {} const pub = stories.filter(x => x.status === "published"); if (req.query.action === "rss_feed") { const esc = v => String(v || "").replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c])); const items = pub.map(x => "<item><title>" + esc(x.title) + "</title><link>" + esc(x.links && x.links.youtube || "") + "</link><guid>" + esc(x.id) + "</guid><pubDate>" + new Date(x.updatedAt || Date.now()).toUTCString() + "</pubDate><description>" + esc(String(x.script || "").slice(0, 200)) + "</description></item>").join(""); s.writeHead(200, { "Content-Type": "application/rss+xml; charset=utf-8" }); return s.end('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>بطاطس | حكايات</title><link>https://zx-assistant-thigo3.vercel.app</link><description>قصص بطاطس المنشورة</description>' + items + "</channel></rss>"); } const q = String(req.query.q || "").toLowerCase(); const res = pub.filter(x => !q || (x.title + " " + (x.script || "")).toLowerCase().includes(q)).map(x => ({ title: x.title, youtube: x.links && x.links.youtube || "", views: x.viewsLog && x.viewsLog.length ? x.viewsLog[x.viewsLog.length - 1].views : 0 })); return s.json({ ok: true, mark: "ta-storysearch-v1", results: res }); }
  if ("GET" === req.method && req.query && req.query.action === "short_go") { const code = String(req.query.c || "").replace(/[^a-zA-Z0-9]/g, ""); let doc = { links: [] }; try { const t = await getStorageText("shortlinks.json", 900000); if (t) doc = JSON.parse(t); } catch (e) {} const link = (doc.links || []).find(x => x.code === code); if (!link) return s.status(404).json({ error: "الرابط مش موجود" }); link.clicks = (link.clicks || 0) + 1; await _putUpsert("shortlinks.json", JSON.stringify(doc)).catch(() => {}); s.writeHead(302, { Location: link.url }); return s.end(); }
  if ("GET" === req.method && req.query && req.query.action === "share_get") { const f = String(req.query.f || "").replace(/[^a-zA-Z0-9_.-]/g, ""); if (!verifyShare(f, req.query.exp, req.query.sig, process.env.SUPABASE_KEY || "ta")) return s.status(403).json({ error: "الرابط منتهي أو غير صالح" }); s.writeHead(302, { Location: process.env.SUPABASE_URL + "/storage/v1/object/public/room-files/chat/" + f }); return s.end(); }
  const _pubAct = (req.body && req.body.action) || (req.query && req.query.action) || "";
  if ("GET" === req.method && (req.query.action === "newsletter_confirm" || req.query.action === "newsletter_unsubscribe")) {
    try {
      const doc = await memReadJson("newsletter.json", { subscribers: [] });
      const tok = String(req.query.token || "");
      const sub = (doc.subscribers || []).find(x => x.token === tok);
      if (!sub) return s.status(404).send("الرابط غير صالح");
      if (req.query.action === "newsletter_confirm") { sub.confirmed = true; sub.confirmedAt = new Date().toISOString(); sub.dripStage = 0; await memWriteJson("newsletter.json", doc); return s.status(200).send("✓ تم تأكيد اشتراكك في نشرة بطاطس"); }
      doc.subscribers = doc.subscribers.filter(x => x.token !== tok); await memWriteJson("newsletter.json", doc); return s.status(200).send("تم إلغاء اشتراكك");
    } catch (e) { return s.status(502).send("فشل"); }
  }
  globalThis.__taRate = globalThis.__taRate || new Map();
  const _rlKey = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() + ":" + _pubAct;
  const _rlNow = Date.now();
  const _rlWin = (globalThis.__taRate.get(_rlKey) || []).filter(t => _rlNow - t < 60000);
  const _rlLimit = _pubAct === "track_event" ? 120 : _pubAct === "banner_public" || _pubAct === "meeting_slots" || _pubAct === "survey_get_public" ? 60 : 8;
  if (_pubAct && _rlWin.length >= _rlLimit) { try { const _sev = await memReadJson("security_events.json", []); _sev.unshift({ at: new Date().toISOString(), kind: "rate_limit", detail: _pubAct }); await memWriteJson("security_events.json", _sev.slice(0, 200)); if (_rlWin.length === _rlLimit) await hubPost("🛡️ تنبيه أمان: إساءة استخدام متكررة على " + _pubAct + " — اتحجبت الطلبات").catch(() => {}); } catch (e) {} return s.status(429).json({ error: "طلبات كتير — استنى دقيقة" }); }
  if (_pubAct) { _rlWin.push(_rlNow); globalThis.__taRate.set(_rlKey, _rlWin); }
  if ("track_event" === _pubAct) { try { let doc = await memReadJson("analytics.json", { days: {} }); doc = trackAggregate(doc, { type: req.body.type, page: req.body.page, referrer: req.body.referrer, story: req.body.story, gx: req.body.gx, gy: req.body.gy }); await memWriteJson("analytics.json", doc); return s.json({ ok: true }); } catch (e) { return s.json({ ok: false }); } }
  if ("banner_public" === _pubAct) { const doc = await memReadJson("banners.json", { banners: [] }); const now = Date.now(); const active = (doc.banners || []).filter(b => b.enabled && (!b.start || Date.parse(b.start) <= now) && (!b.end || Date.parse(b.end) >= now)); return s.json({ ok: true, banners: active.map(b => ({ text: b.text, link: b.link, kind: b.kind })) }); }
  if ("newsletter_subscribe" === _pubAct) { const sub = normalizeSubscriber({ email: req.body.email }); if (!sub) return s.status(400).json({ error: "إيميل غير صالح" }); const doc = await memReadJson("newsletter.json", { subscribers: [] }); if ((doc.subscribers || []).some(x => x.email === sub.email && x.confirmed)) return s.json({ ok: true, note: "مشترك بالفعل" }); sub.token = Math.random().toString(36).slice(2) + Date.now().toString(36); doc.subscribers = (doc.subscribers || []).filter(x => x.email !== sub.email); doc.subscribers.push(sub); await memWriteJson("newsletter.json", doc); const host = req.headers["x-forwarded-host"] || req.headers.host || ""; if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) await sendMailSmtp(process.env.GMAIL_USER, process.env.GMAIL_APP_PASSWORD, sub.email, "أكّد اشتراكك في نشرة بطاطس", "اضغط للتأكيد: https://" + host + "/api/search?action=newsletter_confirm&token=" + sub.token).catch(() => {}); return s.json({ ok: true, mark: "ta-newsletter-v1", note: "ابعتنا إيميل تأكيد — الاشتراك بيكمل بعد الضغط" }); }
  if ("push_subscribe" === _pubAct) { const sub = req.body.subscription || {}; if (!sub.endpoint || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return s.status(400).json({ error: "اشتراك غير صالح" }); const doc = await memReadJson("push_subs.json", { subs: [] }); doc.subs = (doc.subs || []).filter(x => x.endpoint !== sub.endpoint); doc.subs.push({ endpoint: String(sub.endpoint).slice(0, 500), keys: { p256dh: String(sub.keys.p256dh).slice(0, 200), auth: String(sub.keys.auth).slice(0, 100) } }); await memWriteJson("push_subs.json", doc); return s.json({ ok: true, mark: "ta-push-v1" }); }

  if ("survey_get_public" === _pubAct || "survey_respond" === _pubAct || "meeting_slots" === _pubAct || "meeting_book" === _pubAct) {
    try {
      const _load = async (f) => { try { const t = await getStorageText(f, 900000); return t ? JSON.parse(t) : null; } catch (e) { return null; } };
      if ("survey_get_public" === _pubAct) { const doc = await _load("surveys.json"); const sv = (doc && doc.surveys || []).find(x => x.id === String((req.query && req.query.id) || (req.body && req.body.id) || "")); if (!sv || !sv.open) return s.status(404).json({ error: "الاستبيان مش متاح" }); return s.json({ ok: true, survey: { id: sv.id, title: sv.title, questions: sv.questions } }); }
      if ("survey_respond" === _pubAct) { const doc = await _load("surveys.json") || { surveys: [] }; const sv = doc.surveys.find(x => x.id === String(req.body.id || "")); if (!sv || !sv.open) return s.status(404).json({ error: "الاستبيان مش متاح" }); sv.responses = sv.responses || []; sv.responses.push({ answers: (req.body.answers || []).slice(0, 20).map(a => String(a).slice(0, 200)), at: new Date().toISOString() }); await putStorage("surveys.json", JSON.stringify(doc), "application/json"); return s.json({ ok: true, mark: "ta-survey-v1", total: sv.responses.length }); }
      if ("meeting_slots" === _pubAct) { const doc = await _load("meetings.json") || { availability: [], bookings: [] }; const booked = new Set((doc.bookings || []).map(x => x.slot)); return s.json({ ok: true, mark: "ta-meeting-v1", slots: (doc.availability || []).filter(x => !booked.has(x)) }); }
      if ("meeting_book" === _pubAct) { const doc = await _load("meetings.json") || { availability: [], bookings: [] }; const slot = String(req.body.slot || ""); const name = String(req.body.name || "").slice(0, 80); if (!slot || !name) return s.status(400).json({ error: "الاسم والموعد مطلوبين" }); if (!(doc.availability || []).includes(slot)) return s.status(400).json({ error: "الموعد مش متاح" }); if ((doc.bookings || []).some(x => x.slot === slot)) return s.status(409).json({ error: "الموعد اتحجز" }); doc.bookings = doc.bookings || []; doc.bookings.push({ slot, name, note: String(req.body.note || "").slice(0, 300), at: new Date().toISOString() }); await putStorage("meetings.json", JSON.stringify(doc), "application/json"); await hubPost("📅 حجز اجتماع جديد: " + name + " — " + slot).catch(() => {}); return s.json({ ok: true, mark: "ta-meeting-v1", booked: slot }); }
    } catch (e) { return s.status(502).json({ error: "فشل" }); }
  }
  if("POST"!==req.method) return s.status(405).json({error:"method"});
  const{token:r,query:a,action:o,url:n}=req.body||{};
  const i=[process.env.ACCESS_PIN,process.env.PIN_AMELIA,process.env.PIN_THIAGO].filter(Boolean);
  const c=[...["owner","amelia","thiago"].map(x=>t.createHmac("sha256",process.env.APP_SECRET||"zx").update("zx-role:"+x).digest("hex")),...i.map(x=>t.createHmac("sha256",process.env.APP_SECRET||"zx").update("zx-session:"+x).digest("hex"))].includes(r)?r:"__none__";
  globalThis.__taLocks = globalThis.__taLocks || new Map();
  const _ipH = t.createHash("sha256").update(String(req.headers["x-forwarded-for"] || "").split(",")[0].trim()).digest("hex").slice(0, 12);
  // ta-authfix-v1: a valid token always passes (and clears any lock); the lockout
  // counts only non-empty invalid tokens, never missing-token API calls.
  const _validTok = !!r && r === c;
  if (_validTok) globalThis.__taLocks.delete(_ipH);
  else {
    const _lockUntil = globalThis.__taLocks.get(_ipH) || 0;
    if (_lockUntil > Date.now()) return s.status(429).json({ error: "محاولات كتير فاشلة — استنى شوية وحاول تاني" });
    if (r) { try { const _log = await memReadJson("login_log.json", []); _log.unshift({ at: new Date().toISOString(), ok: false, ip: _ipH }); const _recent = _log.filter(x => x.ip === _ipH && !x.ok && Date.now() - Date.parse(x.at) < 15 * 60000); if (_recent.length >= 5) { globalThis.__taLocks.set(_ipH, Date.now() + 15 * 60000); await hubPost("🔐 تنبيه أمان: 5 محاولات دخول فاشلة في زيكو — اتقفلت المحاولات 15 دقيقة").catch(() => {}); } await memWriteJson("login_log.json", _log.slice(0, 200)); } catch (e) {} }
    return s.status(401).json({error:"غير مصرّح"});
  }
  // ---- ta-vault-v1 / ta-webtask-v1 / ta-skills-v1 (Teva order 2026-12-15 23:26 Cairo) ----
  const _ownerTok = t.createHmac("sha256", process.env.APP_SECRET || "zx").update("zx-role:owner").digest("hex");
  const _isOwner = r === _ownerTok;
  const _b = req.body || {};
  if ("vault_get" === o) {
    try {
      const txt = await getStorageText(VAULT_FILE, 300000);
      if (!txt) return s.json({ ok: true, mark: VAULT_MARK, doc: null });
      return s.json({ ok: true, mark: VAULT_MARK, doc: JSON.parse(txt) });
    } catch (e) { return s.status(502).json({ error: "قراءة الخزنة فشلت" }); }
  }
  if ("vault_put" === o) {
    if (!_isOwner) return s.status(403).json({ error: "الخزنة لصاحب التطبيق بس" });
    const bad = validateVaultDoc(_b.doc);
    if (bad) return s.status(400).json({ error: "بيانات خزنة غير صالحة (" + bad + ")" });
    try {
      const okPut = await putStorage(VAULT_FILE, JSON.stringify(_b.doc), "application/json");
      if (!okPut) return s.status(502).json({ error: "حفظ الخزنة فشل" });
      return s.json({ ok: true, mark: VAULT_MARK, entries: _b.doc.entries.length });
    } catch (e) { return s.status(502).json({ error: "حفظ الخزنة فشل" }); }
  }
  if ("vault_enable_server" === o) {
    // One-time copy of a decrypted value (decrypted in Teva's browser) into a
    // Vercel env. Owner-only. The value is never logged or stored anywhere else.
    if (!_isOwner) return s.status(403).json({ error: "تفعيل السيرفر لصاحب التطبيق بس" });
    const envName = String(_b.envName || "");
    const value = String(_b.value || "");
    if (!/^[A-Z][A-Z0-9_]{2,60}$/.test(envName) || !value || value.length > 4000) return s.status(400).json({ error: "اسم متغير أو قيمة غير صالحة" });
    if (!process.env.VERCEL_TOKEN || !process.env.VERCEL_PROJECT_ID) return s.status(503).json({ error: "Vercel مش مربوط على السيرفر" });
    try {
      const pid = process.env.VERCEL_PROJECT_ID;
      const team = process.env.VERCEL_TEAM_ID ? "?teamId=" + process.env.VERCEL_TEAM_ID : "";
      const list = await (await fetch("https://api.vercel.com/v9/projects/" + pid + "/env" + team, { headers: { Authorization: "Bearer " + process.env.VERCEL_TOKEN } })).json().catch(() => ({}));
      const existing = (list.envs || []).find(x => x.key === envName);
      let res;
      if (existing) {
        res = await fetch("https://api.vercel.com/v9/projects/" + pid + "/env/" + existing.id + team, { method: "PATCH", headers: { Authorization: "Bearer " + process.env.VERCEL_TOKEN, "Content-Type": "application/json" }, body: JSON.stringify({ value, target: ["production"], type: "encrypted" }) });
      } else {
        res = await fetch("https://api.vercel.com/v10/projects/" + pid + "/env" + team, { method: "POST", headers: { Authorization: "Bearer " + process.env.VERCEL_TOKEN, "Content-Type": "application/json" }, body: JSON.stringify({ key: envName, value, target: ["production"], type: "encrypted" }) });
      }
      if (!res.ok) return s.status(502).json({ error: "Vercel رفض (" + res.status + ")" });
      return s.json({ ok: true, mark: VAULT_MARK, envName, note: "اتحفظ كمتغير مشفر على Vercel — بيشتغل مع أول نشر جاي" });
    } catch (e) { return s.status(502).json({ error: "تفعيل السيرفر فشل" }); }
  }
  if ("webtask_read" === o) {
    try {
      const u = new URL(String(n || ""));
      if ("https:" !== u.protocol) return s.status(400).json({ error: "روابط https بس" });
      if (blockedHost(u.hostname.toLowerCase())) return s.status(400).json({ error: "الرابط ده مش مسموح" });
      const res = await tfetch(u.toString(), { headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36", "Accept-Language": "ar,en;q=0.8" }, redirect: "follow" }, 10000);
      const html = (await res.text()).slice(0, 400000);
      const structure = parsePageStructure(html, u.toString());
      const recipes = await memReadJson("recipes.json", []);
      const matched = matchRecipes(recipes, String(_b.task || ""), u.toString());
      return s.json({ ok: true, mark: WEBTASK_MARK, url: u.toString(), structure, plan: planSteps(structure, String(_b.task || "")), recipes: matched, skillsMark: SKILLS_MARK });
    } catch (e) { return s.status(502).json({ error: "قراءة الصفحة فشلت: " + String(e.message || e).slice(0, 120) }); }
  }
  if ("webtask_submit" === o) {
    // Form submission ONLY on Teva's explicit «نفّذ» from the app (confirm flag),
    // and NEVER with credential fields — those stay Teva's own browser steps.
    if (_b.confirm !== "نفّذ") return s.status(400).json({ error: "لازم تأكيد «نفّذ» الأول" });
    try {
      const u = new URL(String(_b.formAction || ""));
      if ("https:" !== u.protocol) return s.status(400).json({ error: "روابط https بس" });
      if (blockedHost(u.hostname.toLowerCase())) return s.status(400).json({ error: "الرابط ده مش مسموح" });
      const fields = (_b.fields && typeof _b.fields === "object") ? _b.fields : {};
      for (const k of Object.keys(fields)) {
        if (isCredentialField({ name: k, type: "" })) return s.status(400).json({ error: "حقل حساس («" + k + "») — ده بيتعمل في متصفحك إنت، مش هنا" });
        if (String(fields[k]).length > 2000) return s.status(400).json({ error: "قيمة طويلة زيادة" });
      }
      const method = String(_b.method || "get").toLowerCase() === "post" ? "POST" : "GET";
      let target = u.toString(), init = { method, headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36" }, redirect: "follow" };
      if (method === "GET") { Object.keys(fields).forEach(k => u.searchParams.set(k, String(fields[k]))); target = u.toString(); }
      else { init.headers["Content-Type"] = "application/x-www-form-urlencoded"; init.body = new URLSearchParams(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, String(v)]))).toString(); }
      const res = await tfetch(target, init, 12000);
      const html = (await res.text()).slice(0, 400000);
      const structure = parsePageStructure(html, res.url || target);
      return s.json({ ok: true, mark: WEBTASK_MARK, status: res.status, finalUrl: res.url || target, title: structure.title, text: structure.text.slice(0, 2000), forms: structure.forms.length });
    } catch (e) { return s.status(502).json({ error: "الإرسال فشل: " + String(e.message || e).slice(0, 120) }); }
  }
  if ("webtask_log" === o) {
    try {
      const log = await memReadJson("webtasks.json", []);
      const entry = { at: new Date().toISOString(), url: String(_b.url || "").slice(0, 300), task: String(_b.task || "").slice(0, 300), result: String(_b.result || "").slice(0, 500), ok: !!_b.ok };
      log.unshift(entry);
      const okW = await memWriteJson("webtasks.json", log.slice(0, 200), "زيكو webtask log");
      return s.json({ ok: okW, mark: WEBTASK_MARK });
    } catch (e) { return s.status(502).json({ error: "تسجيل المهمة فشل" }); }
  }
  if ("recipe_list" === o) {
    const recipes = await memReadJson("recipes.json", []);
    const log = await memReadJson("webtasks.json", []);
    return s.json({ ok: true, mark: SKILLS_MARK, recipes, recentTasks: log.slice(0, 10) });
  }
  if ("recipe_save" === o) {
    try {
      const recipes = await memReadJson("recipes.json", []);
      const incoming = makeRecipe(_b);
      const dup = recipes.find(x => x.host && x.host === incoming.host && x.taskType === incoming.taskType);
      if (dup) { dup.success = (dup.success || 1) + 1; dup.steps = incoming.steps; dup.pitfalls = incoming.pitfalls; dup.updatedAt = incoming.updatedAt; }
      else recipes.unshift(incoming);
      const okW = await memWriteJson("recipes.json", recipes.slice(0, 100), "زيكو recipe save");
      return s.json({ ok: okW, mark: SKILLS_MARK, recipe: dup || incoming, count: recipes.length });
    } catch (e) { return s.status(502).json({ error: "حفظ المهارة فشل" }); }
  }
  // ---- ta-projmem-v1: project memory sync (Teva 2026-12-16 20:15) ----
  // Server copy of zx_projects so morning/evening summaries can report
  // project status. Every string is secret-redacted server-side before
  // storage (defense in depth — the client already redacts briefs).
  if ("proj_get" === o) {
    const doc = await memReadJson("ta_projects.json", { projects: [] });
    return s.json({ ok: true, mark: "ta-projmem-v1", projects: Array.isArray(doc.projects) ? doc.projects : [] });
  }
  if ("proj_put" === o) {
    try {
      const _red = (v) => String(v == null ? "" : v)
        .replace(/(password|passwd|pwd|otp|token|secret|api[_-]?key|pin|كلمة\s*السر|الباسورد|رمز\s*التحقق|كود\s*التحقق)\s*[:=：]?\s*([A-Za-z0-9_\-\.!@#$%^*]{3,})/gi, "$1: [محذوف — سر]")
        .replace(/\b(sk-[A-Za-z0-9]{8,}|ghp_[A-Za-z0-9]{8,}|github_pat_[A-Za-z0-9_]{8,}|xox[baprs]-[A-Za-z0-9-]{8,}|AKIA[A-Z0-9]{12,}|AIza[A-Za-z0-9_\-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,})\b/g, "[محذوف — سر]")
        .replace(/\b(?=[A-Za-z0-9_\-]{24,}\b)(?=.*\d)(?=.*[A-Za-z])[A-Za-z0-9_\-]+\b/g, "[محذوف — سر]");
      const _arr = (x, n) => (Array.isArray(x) ? x : []).map(v => _red(v).slice(0, 240)).filter(Boolean).slice(0, n || 30);
      const projects = (Array.isArray(_b.projects) ? _b.projects : []).slice(0, 30).map(p => ({
        id: String(p.id || "").slice(0, 40), name: _red(p.name).slice(0, 80), goal: _red(p.goal).slice(0, 240),
        site: _red(p.site).slice(0, 160), status: _red(p.status).slice(0, 240) || "لسه ما اتسجلش",
        done: _arr(p.done), open: _arr(p.open), nextStep: _red(p.nextStep).slice(0, 240),
        updatedAt: String(p.updatedAt || new Date().toISOString()).slice(0, 40),
        briefs: (Array.isArray(p.briefs) ? p.briefs : []).slice(0, 10).map(b => ({ fileName: _red(b.fileName).slice(0, 120), at: String(b.at || "").slice(0, 40), whatItIs: _red(b.whatItIs).slice(0, 200), keyFacts: _arr(b.keyFacts, 8), tasks: _arr(b.tasks, 8) }))
      })).filter(p => p.id && p.name);
      const okW = await memWriteJson("ta_projects.json", { projects, updatedAt: new Date().toISOString() }, "زيكو project memory sync");
      return s.json({ ok: okW, mark: "ta-projmem-v1", count: projects.length });
    } catch (e) { return s.status(502).json({ error: "حفظ ذاكرة المشاريع فشل" }); }
  }
    // ---- ta-charter-v1: platform registry + Teva profile sync ----
  // Charter section 5 registry (name/link/email/status/last activity/next
  // step) and section «بياناتي» profile. Secrets are redacted server-side
  // before storage; profile stores confirmed flags so registration flows
  // read confirmed facts only (unconfirmed = ask Teva, never invent).
  const _cred = (v) => String(v == null ? "" : v)
    .replace(/(password|passwd|pwd|otp|token|secret|api[_-]?key|pin|كلمة\s*السر|الباسورد|رمز\s*التحقق|كود\s*التحقق)\s*[:=：]?\s*([A-Za-z0-9_\-\.!@#$%^*]{3,})/gi, "$1: [محذوف — سر]")
    .replace(/\b(sk-[A-Za-z0-9]{8,}|ghp_[A-Za-z0-9]{8,}|github_pat_[A-Za-z0-9_]{8,}|xox[baprs]-[A-Za-z0-9-]{8,}|AKIA[A-Z0-9]{12,}|AIza[A-Za-z0-9_\-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,})\b/g, "[محذوف — سر]");
  const PLAT_STATUSES = ["لسه ما اتسجلش", "اتسجل", "بروفايل كامل", "مستني توثيق", "مستني رد", "مقفول", "قراءة وتجهيز بس"];
  if ("plat_get" === o) {
    const doc = await memReadJson("ta_platforms.json", { platforms: [] });
    return s.json({ ok: true, mark: "ta-charter-v1", platforms: Array.isArray(doc.platforms) ? doc.platforms : [] });
  }
  if ("plat_put" === o) {
    try {
      const platforms = (Array.isArray(_b.platforms) ? _b.platforms : []).slice(0, 60).map(p => ({
        id: String(p.id || "").slice(0, 40), name: _cred(p.name).slice(0, 80),
        link: _cred(p.link).slice(0, 200), email: _cred(p.email).slice(0, 120),
        status: PLAT_STATUSES.includes(String(p.status || "")) ? String(p.status) : "لسه ما اتسجلش",
        lastActivity: String(p.lastActivity || "").slice(0, 40), nextStep: _cred(p.nextStep).slice(0, 240),
        note: _cred(p.note).slice(0, 240), brief: _cred(p.brief).slice(0, 2500), studiedAt: String(p.studiedAt || "").slice(0, 40), lastStep: _cred(p.lastStep).slice(0, 240), sessionSaved: !!p.sessionSaved, lastLogin: String(p.lastLogin || "").slice(0, 40), obstacle: _cred(p.obstacle).slice(0, 240), waitingOn: _cred(p.waitingOn).slice(0, 80), evidence: _cred(p.evidence).slice(0, 300), attempts: (Array.isArray(p.attempts) ? p.attempts : []).slice(0, 10).map(a => ({ at: String((a && a.at) || "").slice(0, 40), what: _cred(a && a.what).slice(0, 160), result: _cred(a && a.result).slice(0, 200) })), updatedAt: String(p.updatedAt || new Date().toISOString()).slice(0, 40)
      })).filter(p => p.id && p.name);
      const okW = await memWriteJson("ta_platforms.json", { platforms, updatedAt: new Date().toISOString() }, "زيكو platform registry sync");
      return s.json({ ok: okW, mark: "ta-charter-v1", count: platforms.length });
    } catch (e) { return s.status(502).json({ error: "حفظ سجل المنصات فشل" }); }
  }
  if ("prof_get" === o) {
    const doc = await memReadJson("ta_profile.json", { fields: {} });
    return s.json({ ok: true, mark: "ta-charter-v1", fields: (doc && doc.fields) || {} });
  }
  if ("prof_put" === o) {
    try {
      const raw = (_b.fields && typeof _b.fields === "object") ? _b.fields : {};
      const fields = {};
      for (const k of Object.keys(raw).slice(0, 20)) {
        if (/pass|pwd|otp|token|secret|pin|كلمة.?سر|رمز.?تحقق/i.test(k)) continue;
        const f = raw[k] || {};
        fields[String(k).slice(0, 40)] = { value: _cred(f.value).slice(0, 300), confirmed: !!f.confirmed };
      }
      const okW = await memWriteJson("ta_profile.json", { fields, updatedAt: new Date().toISOString() }, "زيكو profile sync");
      return s.json({ ok: okW, mark: "ta-charter-v1", count: Object.keys(fields).length });
    } catch (e) { return s.status(502).json({ error: "حفظ البيانات فشل" }); }
  }
  const _gemText = async (prompt, maxTokens) => { const r = await _gem({ body: { contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: maxTokens || 2000 } }, timeoutMs: 40000 }); return (r && r.text || "").trim(); };
  // ---- ta-work-v1: translation studio + work runner + survey co-pilot ----
  if ("glossary_get" === o) {
    const g = await memReadJson("glossary.json", []);
    return s.json({ ok: true, mark: TRANSLATE_MARK, glossary: g });
  }
  if ("glossary_put" === o) {
    try {
      const g = mergeGlossary(await memReadJson("glossary.json", []), _b.add || []);
      const okW = await memWriteJson("glossary.json", g, "زيكو glossary update");
      return s.json({ ok: okW, mark: TRANSLATE_MARK, glossary: g });
    } catch (e) { return s.status(502).json({ error: "حفظ المصطلحات فشل" }); }
  }
  if ("translate" === o) {
    try {
      const text = String(_b.text || "").slice(0, 12000);
      if (!text.trim()) return s.status(400).json({ error: "مفيش نص" });
      const glossary = await memReadJson("glossary.json", []);
      const parts = _b.batch ? splitBatch(text) : [text];
      const out = [];
      for (const p of parts) {
        const tr = await translateWithFallback(p, String(_b.from || "en"), String(_b.to || "ar"), { gemini: () => _gemText(translatePrompt(p, String(_b.from || "en"), String(_b.to || "ar"), glossary) + (_b.tone ? "\nنبرة الترجمة: " + String(_b.tone).slice(0, 60) + " — حافظ على المصطلحات الثابتة وراجع الاتساق قبل الإخراج." : ""), 3000) });
        if (!tr.ok) return s.status(502).json({ error: tr.error, mark: TRANSLATE_FALLBACK_MARK });
        out.push({ src: p, dst: tr.text, engine: tr.engine });
      }
      return s.json({ ok: true, mark: TRANSLATE_FALLBACK_MARK, parts: out, glossaryUsed: glossary.length });
    } catch (e) { return s.status(502).json({ error: "الترجمة فشلت: " + String(e.message || e).slice(0, 120) }); }
  }
  if ("translate_export" === o) {
    try {
      const name = "ta_translation_" + Date.now().toString(36) + ".md";
      const md = "# ترجمة زيكو\n\n" + (_b.parts || []).map((p, i) => "## جزء " + (i + 1) + "\n\n**الأصل:**\n" + p.src + "\n\n**الترجمة:**\n" + p.dst).join("\n\n---\n\n");
      const okP = await putStorage(name, md, "text/markdown");
      if (!okP) return s.status(502).json({ error: "التصدير فشل" });
      return s.json({ ok: true, mark: TRANSLATE_MARK, url: pubUrl(name), name });
    } catch (e) { return s.status(502).json({ error: "التصدير فشل" }); }
  }
  if ("work_run" === o) {
    try {
      const task = String(_b.task || "").slice(0, 2000);
      if (!task.trim()) return s.status(400).json({ error: "مفيش مهمة" });
      const plan = parsePlan(await _gemText(planPrompt(task), 1500));
      if (!plan) return s.status(502).json({ error: "ما قدرتش أعمل خطة — وضّح المهمة أكتر" });
      const glossary = await memReadJson("glossary.json", []);
      const results = [];
      for (const step of plan.steps) {
        try {
          if (step.kind === "translate") {
            const _o = await _gemText(translatePrompt(step.input, "en", "ar", glossary), 3000);
            results.push({ kind: step.kind, ok: !!_o, output: _o });
          } else if (step.kind === "summarize_url" || step.kind === "web_read") {
            const u = new URL(step.input.trim());
            if ("https:" !== u.protocol || blockedHost(u.hostname.toLowerCase())) throw new Error("رابط غير مسموح");
            const res = await tfetch(u.toString(), { headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36" }, redirect: "follow" }, 10000);
            const structure = parsePageStructure((await res.text()).slice(0, 400000), u.toString());
            if (step.kind === "web_read") results.push({ kind: step.kind, ok: true, output: structure.title + "\n" + structure.text.slice(0, 2500) });
            else { const _o = await _gemText("لخّص المحتوى ده بالعربي في نقاط واضحة:\n" + structure.text.slice(0, 5000), 1500); results.push({ kind: step.kind, ok: !!_o, output: _o }); }
          } else {
            const _o = await _gemText(stepPrompt(step, task), 3000);
            results.push({ kind: step.kind, ok: !!_o, output: _o });
          }
        } catch (e) { results.push({ kind: step.kind, ok: false, error: String(e.message || e).slice(0, 200) }); }
      }
      const md = workReportMd(task, plan, results);
      const name = "ta_work_" + Date.now().toString(36) + ".md";
      const okP = await putStorage(name, md, "text/markdown");
      const log = await memReadJson("webtasks.json", []);
      log.unshift({ at: new Date().toISOString(), url: "", task: "شغل: " + task.slice(0, 150), result: okP ? pubUrl(name) : "تقرير ما اترفعش", ok: results.every(x => x.ok) });
      await memWriteJson("webtasks.json", log.slice(0, 200), "زيكو work log");
      return s.json({ ok: true, mark: WORK_MARK, plan, results, reportUrl: okP ? pubUrl(name) : null });
    } catch (e) { return s.status(502).json({ error: "تشغيل الشغل فشل: " + String(e.message || e).slice(0, 120) }); }
  }
  if ("survey_help" === o) {
    // Co-pilot ONLY: translate + explain + analyze. No auto-answer, no submit.
    try {
      const q = String(_b.question || "").slice(0, 4000);
      if (!q.trim()) return s.status(400).json({ error: "مفيش سؤال" });
      const help = await _gemText(surveyPrompt(q, String(_b.options || "")), 2500);
      if (!help) return s.status(502).json({ error: "المساعدة فشلت" });
      return s.json({ ok: true, mark: SURVEY_MARK, help, boundary: SURVEY_BOUNDARY });
    } catch (e) { return s.status(502).json({ error: "المساعدة فشلت" }); }
  }

  // ---- extras 2026-12-15 23:46/23:47: content mgr, automation, scripts, sentiment, seo, errorlog, ga4, stories ----

  const _putUpsert = async (name, body, ct) => {
    const { url, key } = { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_KEY };
    const r = await fetch(url + "/storage/v1/object/room-files/chat/" + name, { method: "POST", headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": ct || "application/json", "x-upsert": "true" }, body, signal: AbortSignal.timeout(30000) });
    return r.ok;
  };
  const _readStories = async () => { try { const a = JSON.parse((await getStorageText("stories.json", 900000)) || "[]"); return Array.isArray(a) ? a : []; } catch { return []; } };
  const _ytSearch = async q => {
    const r = await tfetch("https://www.youtube.com/youtubei/v1/search?key=" + encodeURIComponent(await ytKey()), { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0" }, body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: "2.20250101.00.00", hl: "ar", gl: "EG" } }, query: q }) }, 9000);
    const j = await r.json().catch(() => ({})); const items = []; const seen = new Set();
    const walk = x => { if (!x || typeof x !== "object" || items.length >= 10) return; const v = x.videoRenderer; if (v && v.videoId && !seen.has(v.videoId)) { seen.add(v.videoId); const run = o2 => ((o2 && o2.runs) || []).map(y => y.text).join(""); items.push({ id: v.videoId, title: run(v.title).slice(0, 160), channel: run(v.ownerText || v.longBylineText).slice(0, 80), views: run(v.viewCountText).slice(0, 40), url: "https://www.youtube.com/watch?v=" + v.videoId }); } for (const k in x) walk(x[k]); };
    walk(j); return items;
  };
  if ("content_list" === o) {
    try { const files = await listStorage(300); return s.json({ ok: true, mark: CONTENT_MGR_MARK, files: searchFiles(files, _b.q || ""), count: files.length }); }
    catch (e) { return s.status(502).json({ error: "قائمة المحتوى فشلت" }); }
  }
  if ("content_preview" === o) {
    try {
      const name = sanitizeContentName(_b.name || ""); if (!name) return s.status(400).json({ error: "اسم ملف غير صالح" });
      const kind = /\.(png|jpe?g|gif|webp|svg)$/i.test(name) ? "image" : "text";
      if (kind === "image") return s.json({ ok: true, mark: CONTENT_MGR_MARK, kind, url: pubUrl(name) });
      const txt = await getStorageText(name, 60000);
      if (txt == null) return s.status(404).json({ error: "الملف مش موجود أو مش نصي" });
      return s.json({ ok: true, mark: CONTENT_MGR_MARK, kind, text: txt, url: pubUrl(name) });
    } catch (e) { return s.status(502).json({ error: "المعاينة فشلت" }); }
  }
  if ("content_rename" === o) {
    try {
      const src = sanitizeContentName(_b.name || ""), dst = sanitizeContentName(_b.newName || "");
      if (!src || !dst || src === dst) return s.status(400).json({ error: "أسماء غير صالحة" });
      const okC = await copyStorage(src, dst); if (!okC) return s.status(502).json({ error: "النسخ فشل" });
      let removed = false; if (isOwnTaFile(src)) removed = await deleteStorage(src);
      return s.json({ ok: true, mark: CONTENT_MGR_MARK, from: src, to: dst, url: pubUrl(dst), originalRemoved: removed, note: removed ? "اتنسخ واتشال الأصل (ملف زيكو)" : "اتعملت نسخة بالاسم الجديد — الأصل فضل مكانه لأنه مش ملف زيكو" });
    } catch (e) { return s.status(502).json({ error: "إعادة التسمية فشلت" }); }
  }
  if ("content_delete" === o) {
    try {
      const name = sanitizeContentName(_b.name || "");
      if (!name || !isOwnTaFile(name)) return s.status(403).json({ error: "الحذف لملفات زيكو بس (ta_*) — باقي الملفات محمية" });
      const okD = await deleteStorage(name);
      return s.json({ ok: okD, mark: CONTENT_MGR_MARK, name });
    } catch (e) { return s.status(502).json({ error: "الحذف فشل" }); }
  }
  if ("auto_get" === o) {
    const schedules = await memReadJson("automations.json", []);
    const state = await memReadJson("automation-state.json", {});
    return s.json({ ok: true, mark: AUTOMATION_MARK, schedules, state, cairo: cairoParts(Date.now()) });
  }
  if ("auto_put" === o) {
    try {
      const list = (_b.schedules || []).map(normalizeSchedule).filter(Boolean).slice(0, 20);
      const okW = await memWriteJson("automations.json", list, "زيكو automations update");
      return s.json({ ok: okW, mark: AUTOMATION_MARK, schedules: list });
    } catch (e) { return s.status(502).json({ error: "حفظ الأتمتة فشل" }); }
  }
  if ("auto_run" === o) {
    try {
      const schedules = await memReadJson("automations.json", []);
      let state = await memReadJson("automation-state.json", {});
      const due = _b.forceId ? schedules.filter(x => x.id === _b.forceId).map(x => ({ ...x, _day: cairoParts(Date.now()).day })) : dueSchedules(schedules, state, Date.now());
      const ran = [];
      for (const sc of due) {
        try {
          let detail = "";
          if (sc.type === "hub_summary") {
            const recent = await hubRecent(30);
            const txt = await _gemText("لخّص آخر رسائل غرفة الفريق دي في نقاط قصيرة بالعربي:\n" + recent.slice(0, 20).map(m => m.sender + ": " + String(m.body || "").slice(0, 200)).join("\n"), 1200);
            const hp = await hubPost("🤖 ملخص أتمتة زيكو:\n" + (txt || "مفيش رسائل جديدة")); detail = "hub:" + (hp.id || "?");
          } else if (sc.type === "translate_batch") {
            const parts = splitBatch(sc.input); const out = [];
            for (const p of parts) { const tr = await translateWithFallback(p, sc.from, sc.to, { gemini: () => _gemText(translatePrompt(p, sc.from, sc.to, []), 3000) }); out.push(tr.ok ? tr.text : ""); }
            const name = "ta_translation_auto_" + Date.now().toString(36) + ".md";
            const up = await putStorage(name, "# ترجمة أتمتة\n\n" + out.join("\n\n"), "text/markdown"); detail = up && up.ok ? pubUrl(name) : "رفع فشل";
          } else if (sc.type === "content_pack") {
            const txt = await _gemText("اعمل حزمة تغليف لشورت قصصي مصري من الملخص ده: عنوان يفتح فضول من غير حرق النهاية، وصف ينتهي بسؤال تعليق، تعليق مثبت، هاشتاجات، وسطر إفصاح ذكاء اصطناعي:\n" + sc.input, 2000);
            const name = "ta_pack_auto_" + Date.now().toString(36) + ".md";
            const up = await putStorage(name, txt || "", "text/markdown"); detail = up && up.ok ? pubUrl(name) : "رفع فشل";
          } else if (sc.type === "competitor_scan") {
            const items = await _ytSearch(sc.input || "قصص عربية قصيرة شورتس");
            const name = "ta_digest_auto_" + Date.now().toString(36) + ".json";
            const up = await putStorage(name, JSON.stringify({ at: new Date().toISOString(), results: items }, null, 2), "application/json"); detail = up && up.ok ? pubUrl(name) : "رفع فشل";
          }
          state = markRan(state, sc.id, sc._day); ran.push({ id: sc.id, ok: true, detail });
        } catch (e) { ran.push({ id: sc.id, ok: false, error: String(e.message || e).slice(0, 120) }); }
      }
      await memWriteJson("automation-state.json", state, "زيكو automation state");
      return s.json({ ok: true, mark: AUTOMATION_MARK, ran, due: due.length });
    } catch (e) { return s.status(502).json({ error: "تشغيل الأتمتة فشل" }); }
  }
  if ("scripts_get" === o) {
    const scripts = await memReadJson("scripts.json", []);
    const logs = await memReadJson("script-logs.json", []);
    return s.json({ ok: true, mark: SCRIPTS_MARK, scripts, logs: logs.slice(0, 20) });
  }
  if ("scripts_put" === o) {
    try {
      let scripts = await memReadJson("scripts.json", []);
      if (_b.deleteId) scripts = scripts.filter(x => x.id !== _b.deleteId);
      else { const sc = normalizeScript(_b.script); if (!sc) return s.status(400).json({ error: "سكربت فاضي" }); const i = scripts.findIndex(x => x.id === sc.id); if (i >= 0) scripts[i] = sc; else scripts.unshift(sc); }
      const okW = await memWriteJson("scripts.json", scripts.slice(0, 50), "زيكو scripts update");
      return s.json({ ok: okW, mark: SCRIPTS_MARK, scripts });
    } catch (e) { return s.status(502).json({ error: "حفظ السكربت فشل" }); }
  }
  if ("scripts_log" === o) {
    try {
      const logs = await memReadJson("script-logs.json", []);
      logs.unshift(scriptLogEntry(_b.script || {}, _b.output || "", _b.ok));
      const okW = await memWriteJson("script-logs.json", logs.slice(0, 100), "زيكو script log");
      return s.json({ ok: okW, mark: SCRIPTS_MARK });
    } catch (e) { return s.status(502).json({ error: "تسجيل التشغيل فشل" }); }
  }
  if ("sentiment" === o) {
    try {
      let comments = splitComments(_b.comments || "");
      let fetched = 0;
      if (!comments.length && (_b.url || n)) {
        const idm = String(_b.url || n).match(/(?:v=|youtu\.be\/|shorts\/|^)([\w-]{11})/); const vid = idm ? idm[1] : "";
        if (vid) {
          const nx = await tfetch("https://www.youtube.com/youtubei/v1/next?key=" + encodeURIComponent(await ytKey()), { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0" }, body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: "2.20250101.00.00", hl: "ar", gl: "EG" } }, videoId: vid }) }, 10000).then(x => x.json()).catch(() => ({}));
          const tok = findContinuation(nx);
          if (tok) {
            const cj = await tfetch("https://www.youtube.com/youtubei/v1/next?key=" + encodeURIComponent(await ytKey()), { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0" }, body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: "2.20250101.00.00", hl: "ar", gl: "EG" } }, continuation: tok }) }, 10000).then(x => x.json()).catch(() => ({}));
            comments = extractComments(cj); fetched = comments.length;
          }
        }
        if (!comments.length) return s.status(502).json({ error: "ما قدرتش أجيب تعليقات من يوتيوب (ممكن تكون مقفولة أو محجوبة) — الصق التعليقات بنفسك وأنا أحللها", mark: SENTIMENT_MARK });
      }
      if (!comments.length) return s.status(400).json({ error: "الصق تعليقات أو حط رابط فيديو" });
      const parsed = parseSentiment(await _gemText(sentimentPrompt(comments), 2500), comments.length);
      if (!parsed) return s.status(502).json({ error: "التحليل فشل — جرّب تاني" });
      return s.json({ ok: true, mark: SENTIMENT_MARK, total: comments.length, fetched, ...parsed });
    } catch (e) { return s.status(502).json({ error: "تحليل المشاعر فشل" }); }
  }
  if ("seo_analyze" === o) {
    try {
      const topic = String(_b.topic || a || "").trim(); if (!topic) return s.status(400).json({ error: "اكتب الموضوع" });
      const yt = await _ytSearch(topic + " شورتس");
      const ddg = await tfetch("https://html.duckduckgo.com/html/?q=" + encodeURIComponent(topic), { headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "ar,en;q=0.8" } }, 7000).then(x => x.text()).catch(() => "");
      const webTitles = [...ddg.matchAll(/result__a[^>]*>([^<]+)</g)].map(m => dec(m[1]).trim()).filter(Boolean).slice(0, 6);
      const parsed = parseSeo(await _gemText(seoPrompt(topic, yt.map(x => x.title), webTitles), 2000));
      if (!parsed) return s.status(502).json({ error: "التحليل فشل — جرّب تاني" });
      return s.json({ ok: true, mark: SEO_MARK, topic, competitors: yt, webTitles, ...parsed });
    } catch (e) { return s.status(502).json({ error: "محلل العناوين فشل" }); }
  }
  if ("errors_put" === o) {
    try {
      const existing = JSON.parse((await getStorageText(ERRORS_FILE, 300000)) || "[]");
      const merged = appendErrors(Array.isArray(existing) ? existing : [], _b.errors || []);
      const upOk = await _putUpsert(ERRORS_FILE, JSON.stringify(merged));
      try { const counts = {}; merged.forEach(e => { const k = String(e.message || "").slice(0, 120); counts[k] = (counts[k] || 0) + 1; }); const hot = Object.keys(counts).filter(k => counts[k] >= 3); if (hot.length) { const alerted = await memReadJson("error-alerts.json", {}); const today = new Date().toISOString().slice(0, 10); const fresh = hot.filter(k => alerted[k] !== today); if (fresh.length) { await hubPost("🐞 تنبيه أخطاء متكررة في زيكو:\n" + fresh.map(k => "• " + k + " (" + counts[k] + " مرات)").join("\n")).catch(() => {}); fresh.forEach(k => alerted[k] = today); await memWriteJson("error-alerts.json", alerted); } } } catch (e) {}
      return s.json({ ok: upOk, mark: ERRORLOG_MARK, count: merged.length });
    } catch (e) { return s.status(502).json({ error: "حفظ الأخطاء فشل" }); }
  }
  if ("errors_get" === o) {
    try { const arr = JSON.parse((await getStorageText(ERRORS_FILE, 300000)) || "[]"); return s.json({ ok: true, mark: ERRORLOG_MARK, errors: (Array.isArray(arr) ? arr : []).slice(0, 100) }); }
    catch (e) { return s.json({ ok: true, mark: ERRORLOG_MARK, errors: [] }); }
  }
  if ("ga4_get" === o) {
    const cfg = await memReadJson("ga4.json", {});
    return s.json({ ok: true, mark: GA4_MARK, ga4Id: cfg.ga4Id || "", ga4PropertyId: cfg.ga4PropertyId || "" });
  }
  if ("ga4_put" === o) {
    if (!_isOwner) return s.status(403).json({ error: "إعداد GA4 لصاحب الحساب بس" });
    const id = String(_b.ga4Id || "").trim().toUpperCase();
    if (id && !validGa4Id(id)) return s.status(400).json({ error: "رقم القياس شكله G-XXXXXXXXXX" });
    const okW = await memWriteJson("ga4.json", { ga4Id: id }, "زيكو GA4 setting");
    return s.json({ ok: okW, mark: GA4_MARK, ga4Id: id, snippet: id ? ga4Snippet(id) : "" });
  }
  if ("stories_get" === o) {
    const stories = await _readStories();
    return s.json({ ok: true, mark: STORIES_MARK, stories: searchStories(stories, _b.q || "", _b.status || ""), total: stories.length });
  }
  if ("stories_put" === o) {
    try {
      let stories = await _readStories();
      if (_b.deleteId) stories = stories.filter(x => x.id !== _b.deleteId);
      else { const st = normalizeStory(_b.story); if (!st) return s.status(400).json({ error: "العنوان مطلوب" }); const i = stories.findIndex(x => x.id === st.id); const wasPublished = i >= 0 && stories[i].status === "published"; const prevStatus = i >= 0 ? stories[i].status : null; if (i >= 0) stories[i] = st; else stories.unshift(st); if (prevStatus && prevStatus !== st.status && st.status !== "published") { await hubPost("🔄 مرحلة جديدة: «" + st.title + "» — " + prevStatus + " ← " + st.status).catch(() => {}); await slackSend("🔄 «" + st.title + "» وصلت مرحلة: " + st.status).catch(() => {}); try { if (process.env.TELEGRAM_BOT_TOKEN) { const cfg = await memReadJson("telegram.json", {}); const _tgChat = cfg.channelId || cfg.chatId; if (_tgChat) await tfetch("https://api.telegram.org/bot" + process.env.TELEGRAM_BOT_TOKEN + "/sendMessage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: _tgChat, text: "🔄 «" + st.title + "» وصلت مرحلة: " + st.status }) }, 8000); } } catch (e) {} }
        if (st.status === "published" && !wasPublished) {
          const linkTxt = [st.links.youtube, st.links.tiktok, st.links.facebook].filter(Boolean).join("\n");
          await hubPost("🎉 اتنشرت قصة جديدة: «" + st.title + "»" + (linkTxt ? "\n" + linkTxt : "")); await slackSend("🎉 اتنشرت قصة جديدة: «" + st.title + "»" + (linkTxt ? "\n" + linkTxt : "")).catch(() => {}); try { const _esc = v => String(v || "").replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c])); const _items = stories.filter(x => x.status === "published").map(x => "<item><title>" + _esc(x.title) + "</title><link>" + _esc(x.links && x.links.youtube || "") + "</link><guid>" + _esc(x.id) + "</guid><pubDate>" + new Date(x.updatedAt || Date.now()).toUTCString() + "</pubDate></item>").join(""); await _putUpsert("feed.xml", '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>بطاطس | حكايات</title><link>https://zx-assistant-thigo3.vercel.app</link><description>قصص بطاطس المنشورة</description>' + _items + "</channel></rss>", "application/rss+xml"); } catch (e) {} try { const _vk = await vapidKeys(); if (_vk) { const _ps = await memReadJson("push_subs.json", { subs: [] }); const _payload = JSON.stringify({ title: "قصة جديدة من بطاطس", body: st.title, url: st.links.youtube || "" }); for (const _sub of (_ps.subs || []).slice(0, 100)) { try { const _jwt = vapidJwt(_sub.endpoint, "mailto:" + (process.env.GMAIL_USER || "ta@batatas.local"), _vk.pub, _vk.priv); const _enc = encryptPushPayload(_payload, _sub.keys.p256dh, _sub.keys.auth); await fetch(_sub.endpoint, { method: "POST", headers: { Authorization: "vapid t=" + _jwt + ", k=" + _vk.pub, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400" }, body: _enc }); } catch (e) {} } } } catch (e) {}
          try {
            if (process.env.TELEGRAM_BOT_TOKEN) {
              const cfg = await memReadJson("telegram.json", {});
              const _tgChat2 = cfg.channelId || cfg.chatId; if (_tgChat2) await tfetch("https://api.telegram.org/bot" + process.env.TELEGRAM_BOT_TOKEN + "/sendMessage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: _tgChat2, text: "🎉 قصة جديدة من بطاطس: «" + st.title + "»" + (linkTxt ? "\n" + linkTxt : "") }) }, 8000);
            }
          } catch {}
        } }
      const okW = await _putUpsert("stories.json", JSON.stringify(stories.slice(0, 200), null, 2));
      return s.json({ ok: okW, mark: STORIES_MARK, stories });
    } catch (e) { return s.status(502).json({ error: "حفظ القصة فشل" }); }
  }

  if ("image_gen" === o) {
    try {
      const prompt = String(_b.prompt || "").slice(0, 1500); if (!prompt.trim()) return s.status(400).json({ error: "اكتب وصف الصورة" });
      const preset = String(_b.preset || "9:16");
      const full = prompt + (preset === "9:16" ? ". Vertical 9:16 portrait composition, cinematic lighting, no text, no watermark." : preset === "16:9" ? ". Wide 16:9 composition, cinematic lighting, no text, no watermark." : ". Square composition, no text, no watermark.");
      const r = await _gem({ model: "gemini-2.5-flash-image", body: { contents: [{ parts: [{ text: full }] }], generationConfig: { responseModalities: ["IMAGE"] } }, timeoutMs: 60000 });
      const parts = (r && r.json && r.json.candidates && r.json.candidates[0] && r.json.candidates[0].content && r.json.candidates[0].content.parts) || [];
      const img = parts.find(p => p.inlineData && p.inlineData.data);
      if (!img) return s.status(502).json({ error: "توليد الصورة فشل — جرّب وصف تاني", mark: "ta-imagegen-v1" });
      const name = "ta_image_" + Date.now().toString(36) + ".png";
      const up = await putStorage(name, Buffer.from(img.inlineData.data, "base64"), img.inlineData.mimeType || "image/png");
      if (!up || !up.ok) return s.status(502).json({ error: "حفظ الصورة فشل" });
      return s.json({ ok: true, mark: "ta-imagegen-v1", name, url: pubUrl(name), preset });
    } catch (e) { return s.status(502).json({ error: "توليد الصورة فشل" }); }
  }
  if ("social_checklist" === o) {
    try {
      const md = ["# قائمة مراجعة API للنشر الاجتماعي — بطاطس", "",
        "النشر بالـAPI على فيسبوك وإنستجرام وتيك توك محتاج مراجعة تطبيق من كل منصة (App Review). دي الخطوات اللي تيفا يعملها لما يختار:",
        "", "## Meta (فيسبوك + إنستجرام)",
        "1. حساب مطور على developers.facebook.com بحساب تيفا الحقيقي.",
        "2. إنشاء تطبيق + ربط صفحة بطاطس وحساب إنستجرام الاحترافي.",
        "3. طلب صلاحيات: pages_manage_posts, pages_read_engagement, instagram_basic, instagram_content_publish.",
        "4. فيديو شرح (screencast) لاستخدام الصلاحيات + سياسة خصوصية منشورة.",
        "5. مراجعة Meta (أيام لأسابيع) — بعد القبول النشر بالـAPI يشتغل من زيكو.",
        "", "## TikTok",
        "1. حساب مطور على developers.tiktok.com.",
        "2. تطبيق + Login Kit + Content Posting API.",
        "3. مراجعة TikTok للصلاحيات (video.publish) مع فيديو شرح.",
        "", "## لحد ما المراجعة تخلص",
        "- النشر اليدوي بحزم النسخ الجاهزة من لوحة «نشر اجتماعي» في زيكو (تياغو الناشر).",
        "- بوابة 9+ وكلمة تيفا ثابتة في كل الحالات.", ""].join("\n");
      const name = "ta_social_api_review_checklist.md";
      const okW = await _putUpsert(name, md, "text/markdown");
      return s.json({ ok: okW, mark: "ta-social-v1", name, url: pubUrl(name), note: "النشر بالـAPI محتاج مراجعة تطبيق من المنصات — القائمة جاهزة لما تختار تبدأ" });
    } catch (e) { return s.status(502).json({ error: "حفظ القائمة فشل" }); }
  }
  if ("ab_get" === o) { const tests = await memReadJson("abtests.json", []); return s.json({ ok: true, mark: "ta-abtest-v1", tests }); }
if ("ab_put" === o) { let tests = await memReadJson("abtests.json", []); if (req.body.deleteId) tests = tests.filter(x => x.id !== req.body.deleteId); else { const nt = normalizeAbTest(req.body.test || {}); const i = tests.findIndex(x => x.id === nt.id); if (i >= 0) tests[i] = nt; else tests.unshift(nt); } await memWriteJson("abtests.json", tests.slice(0, 100)); return s.json({ ok: true, mark: "ta-abtest-v1", tests }); }
if ("share_link" === o) { const name = String(req.body.name || "").replace(/[^a-zA-Z0-9_.-]/g, ""); if (!name) return s.status(400).json({ error: "اسم الملف مطلوب" }); const hours = [1, 24, 168].includes(+req.body.hours) ? +req.body.hours : 24; const exp = Math.floor(Date.now() / 1000) + hours * 3600; const sig = signShare(name, exp, process.env.SUPABASE_KEY || process.env.SB_KEY || "ta"); const host = req.headers["x-forwarded-host"] || req.headers.host || ""; return s.json({ ok: true, mark: "ta-sharelink-v1", url: "https://" + host + "/api/search?action=share_get&f=" + encodeURIComponent(name) + "&exp=" + exp + "&sig=" + sig, expiresAt: new Date(exp * 1000).toISOString(), note: "الرابط بيقف لوحده بعد " + hours + " ساعة" }); }
if ("share_get" === o) { const f = String(req.query.f || "").replace(/[^a-zA-Z0-9_.-]/g, ""); if (!verifyShare(f, req.query.exp, req.query.sig, process.env.SUPABASE_KEY || process.env.SB_KEY || "ta")) return s.status(403).json({ error: "الرابط منتهي أو غير صالح" }); s.writeHead(302, { Location: process.env.SUPABASE_URL + "/storage/v1/object/public/room-files/chat/" + f }); return s.end(); }
if ("places" === o) { const q = String(req.body.q || "").slice(0, 80); if (!q) return s.status(400).json({ error: "اكتب اسم المكان" }); const r = await fetch("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(q) + "&count=6&language=ar&format=json").then(x => x.json()).catch(() => null); if (!r) return s.status(502).json({ error: "بحث الأماكن فشل" }); return s.json({ ok: true, mark: "ta-places-v1", places: (r.results || []).map(p => ({ name: p.name, admin: p.admin1 || "", country: p.country || "", lat: p.latitude, lon: p.longitude })) }); }
if ("retention_suggest" === o) { const sum = retentionSummary(req.body.points || []); const sug = await _gemText(retentionPrompt(String(req.body.title || "فيديو"), sum, String(req.body.manual || "").slice(0, 500))).catch(() => ""); return s.json({ ok: true, mark: "ta-retention-v1", summary: sum, suggestions: sug || "تعذّر توليد الاقتراحات دلوقتي — الأرقام فوق جاهزة للقراءة" }); }
if ("thumb_seo" === o) { const img = String(req.body.image || ""); if (!img) return s.status(400).json({ error: "الصورة مطلوبة" }); const _vr = await _gem({ body: { contents: [{ parts: [{ text: thumbSeoPrompt(String(req.body.title || "").slice(0, 150)) }, { inlineData: { mimeType: "image/png", data: img } }] }], generationConfig: { maxOutputTokens: 1200 } }, timeoutMs: 45000 }).catch(() => null); const out = _vr && _vr.text || ""; return s.json(Object.assign({ ok: true, mark: "ta-thumbseo-v1" }, parseThumbSeo(out))); }
if ("weekly_plan" === o) { let stories = []; try { const _st = await getStorageText("stories.json", 900000); stories = _st ? (JSON.parse(_st).stories || []) : []; } catch (e) {} const queue = stories.filter(x => x.status !== "published"); const days = ["السبت","الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة"]; const plan = []; let qi = 0; for (let dI = 0; dI < 7; dI++) { const dayStories = []; for (let k = 0; k < 5 && qi < queue.length; k++, qi++) dayStories.push(queue[qi].title); plan.push({ day: days[dI], shorts: dayStories, long: dI === 4 ? (queue[qi] ? queue[qi++].title : "فيديو طويل جديد") : null, times: { production: "09:00", review: "17:00", publish: "19:00" } }); } const text = plan.map(p => p.day + ": " + (p.shorts.join("، ") || "—") + (p.long ? " | طويل: " + p.long : "") + " (إنتاج " + p.times.production + "، مراجعة " + p.times.review + "، نشر " + p.times.publish + ")").join("\n"); if (req.body.toHub) await hubPost("📅 مخطط الأسبوع (زيكو)\n" + text).catch(() => {}); return s.json({ ok: true, mark: "ta-weekplan-v1", plan, text, note: "الخطة من طابور قاعدة القصص — النشر بعد بوابة 9+ وكلمة تيفا" }); }
if ("story_review" === o) { const sid = String(req.body.id || ""); let stories = []; try { const _st = await getStorageText("stories.json", 900000); stories = _st ? (JSON.parse(_st).stories || []) : []; } catch (e) {} const st = stories.find(x => x.id === sid); if (!st) return s.status(404).json({ error: "القصة مش موجودة" }); const verdict = req.body.verdict === "approve" ? "معتمدة ✅" : "محتاجة تعديل 🔧"; const note = String(req.body.note || "").slice(0, 1000); st.review = { verdict: req.body.verdict === "approve" ? "approved" : "changes", note, at: new Date().toISOString() }; await putStorage("stories.json", JSON.stringify({ stories }), "application/json").catch(() => {}); await hubPost("📝 مراجعة قصة: " + st.title + " — " + verdict + (note ? "\n" + note : "") + "\nالمرحلة: " + st.status + (st.ratings && st.ratings.final != null ? " — التقييم: " + st.ratings.final + "/10" : "")).catch(() => {}); return s.json({ ok: true, mark: "ta-storyreview-v1", story: st }); }
if ("dialect_convert" === o) { const txt = String(req.body.text || "").slice(0, 4000); if (!txt) return s.status(400).json({ error: "النص مطلوب" }); const dir = req.body.direction === "toFusha" ? "حوّل من العامية المصرية للفصحى المبسطة" : "حوّل من الفصحى للعامية المصرية الطبيعية"; const out = await _gemText(dir + ". حافظ على المعنى والأسماء. الناتج سطور قصيرة جاهزة للترجمة المحروقة (كل سطر جملة قصيرة). النص:\n" + txt).catch(() => ""); if (!out) return s.status(502).json({ error: "التحويل فشل — جرّب تاني" }); return s.json({ ok: true, mark: "ta-dialect-v1", text: out, lines: out.split("\n").filter(Boolean) }); }
if ("export_data" === o) { let stories = []; try { const _st = await getStorageText("stories.json", 900000); stories = _st ? (JSON.parse(_st).stories || []) : []; } catch (e) {} const esc = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; const head = ["id","title","status","rating","youtube","views","targetDate","updatedAt"]; const rows = stories.map(x => [x.id, x.title, x.status, x.ratings && x.ratings.final != null ? x.ratings.final : "", x.links && x.links.youtube || "", x.viewsLog && x.viewsLog.length ? x.viewsLog[x.viewsLog.length-1].views : 0, x.targetDate || "", x.updatedAt || ""].map(esc).join(",")); const csv = head.join(",") + "\n" + rows.join("\n"); return s.json({ ok: true, mark: "ta-export-v1", csv, json: JSON.stringify({ stories }, null, 1), count: stories.length }); }
if ("interactive_q" === o) { const script = String(req.body.script || "").slice(0, 5000); if (!script) return s.status(400).json({ error: "السكريبت مطلوب" }); const out = await _gemText('من سكريبت القصة ده اعمل محتوى تفاعلي بالعربي المصري الخفيف، رد JSON فقط: {"commentQuestions":["3 أسئلة تعليق مثيرة للجدل من غير حرق النهاية"],"poll":{"question":"سؤال استطلاع","options":["خيار1","خيار2","خيار3","خيار4"]},"quiz":[{"q":"سؤال","options":["أ","ب","ج"],"answer":0}]} السكريبت:\n' + script).catch(() => ""); const m = String(out).match(/\{[\s\S]*\}/); if (!m) return s.status(502).json({ error: "التوليد فشل — جرّب تاني" }); try { const j = JSON.parse(m[0]); return s.json({ ok: true, mark: "ta-interactive-v1", commentQuestions: (j.commentQuestions || []).slice(0, 3), poll: j.poll || null, quiz: (j.quiz || []).slice(0, 3) }); } catch (e) { return s.status(502).json({ error: "قراءة الناتج فشلت" }); } }
if ("survey_put" === o) { let doc = { surveys: [] }; try { const t = await getStorageText("surveys.json", 900000); if (t) doc = JSON.parse(t); } catch (e) {} if(!Array.isArray(doc.surveys))doc.surveys=[]; if (req.body.deleteId) doc.surveys = doc.surveys.filter(x => x.id !== req.body.deleteId); else { const sv = req.body.survey || {}; const nt = { id: String(sv.id || ("sv" + Date.now().toString(36))), title: String(sv.title || "استبيان").slice(0, 150), questions: (sv.questions || []).slice(0, 10).map(q => ({ q: String(q.q || "").slice(0, 200), options: (q.options || []).slice(0, 6).map(x => String(x).slice(0, 100)) })), open: sv.open !== false, responses: [] }; const i = doc.surveys.findIndex(x => x.id === nt.id); if (i >= 0) { nt.responses = doc.surveys[i].responses || []; doc.surveys[i] = nt; } else doc.surveys.unshift(nt); } await putStorage("surveys.json", JSON.stringify(doc), "application/json"); return s.json({ ok: true, mark: "ta-survey-v1", surveys: doc.surveys }); }
if ("survey_list" === o) { let doc = { surveys: [] }; try { const t = await getStorageText("surveys.json", 900000); if (t) doc = JSON.parse(t); } catch (e) {} return s.json({ ok: true, mark: "ta-survey-v1", surveys: doc.surveys }); }
if ("meeting_put" === o) { let doc = { availability: [], bookings: [] }; try { const t = await getStorageText("meetings.json", 900000); if (t) doc = JSON.parse(t); } catch (e) {} if (Array.isArray(req.body.availability)) doc.availability = req.body.availability.slice(0, 50).map(x => String(x).slice(0, 40)); await putStorage("meetings.json", JSON.stringify(doc), "application/json"); return s.json({ ok: true, mark: "ta-meeting-v1", availability: doc.availability, bookings: doc.bookings }); }
if ("meeting_list" === o) { let doc = { availability: [], bookings: [] }; try { const t = await getStorageText("meetings.json", 900000); if (t) doc = JSON.parse(t); } catch (e) {} return s.json({ ok: true, mark: "ta-meeting-v1", availability: doc.availability, bookings: doc.bookings }); }
if ("style_get" === o) { let doc = { guide: "", examples: [], genres: {} }; try { const t = await getStorageText("style_profile.json", 900000); if (t) doc = JSON.parse(t); } catch (e) {} return s.json({ ok: true, mark: "ta-style-v1", profile: doc }); }
if ("style_put" === o) { const p = req.body.profile || {}; const doc = { guide: String(p.guide || "").slice(0, 4000), examples: (p.examples || []).slice(0, 5).map(x => String(x).slice(0, 2000)), genres: { horror: String(p.genres && p.genres.horror || "").slice(0, 1000), love: String(p.genres && p.genres.love || "").slice(0, 1000), action: String(p.genres && p.genres.action || "").slice(0, 1000) } }; await putStorage("style_profile.json", JSON.stringify(doc), "application/json"); return s.json({ ok: true, mark: "ta-style-v1", profile: doc }); }
if ("crm_get" === o) { let doc = { clients: [] }; try { const t = await getStorageText("crm.json", 900000); if (t) doc = JSON.parse(t); } catch (e) {} return s.json({ ok: true, mark: "ta-crm-v1", clients: doc.clients }); }
if ("crm_put" === o) { let doc = { clients: [] }; try { const t = await getStorageText("crm.json", 900000); if (t) doc = JSON.parse(t); } catch (e) {} if(!Array.isArray(doc.clients))doc.clients=[]; if (req.body.deleteId) doc.clients = doc.clients.filter(x => x.id !== req.body.deleteId); else { const c = req.body.client || {}; const nt = { id: String(c.id || ("cl" + Date.now().toString(36))), name: String(c.name || "").slice(0, 100), contact: String(c.contact || "").slice(0, 100), project: String(c.project || "").slice(0, 200), status: ["lead","active","review","done"].includes(c.status) ? c.status : "lead", notes: String(c.notes || "").slice(0, 1000), followUp: String(c.followUp || "").slice(0, 10) }; const i = doc.clients.findIndex(x => x.id === nt.id); if (i >= 0) doc.clients[i] = nt; else doc.clients.unshift(nt); } await putStorage("crm.json", JSON.stringify(doc), "application/json"); return s.json({ ok: true, mark: "ta-crm-v1", clients: doc.clients }); }
if ("safety_check" === o) { const txt = (String(req.body.script || "") + "\n" + String(req.body.description || "")).slice(0, 6000); if (!txt.trim()) return s.status(400).json({ error: "السكريبت أو الوصف مطلوب" }); const parts = [{ text: 'افحص المحتوى ده لمخاطر سياسات منصات الفيديو: عنف مصور، محتوى جنسي، كراهية، أفعال خطرة، نصوص/موسيقى محمية بحقوق. رد JSON فقط: {"flags":[{"type":"...","severity":"منخفض|متوسط|عالي","detail":"...","fix":"..."}],"overall":"آمن|يحتاج مراجعة|خطر"}. التنبيهات إرشادية بس — القرار النهائي لتيفا وأميليا. المحتوى:\n' + txt }]; if (req.body.image) parts.push({ inlineData: { mimeType: "image/png", data: String(req.body.image) } }); const r = await _gem({ body: { contents: [{ parts }], generationConfig: { maxOutputTokens: 1500 } }, timeoutMs: 45000 }).catch(() => null); const m = String(r && r.text || "").match(/\{[\s\S]*\}/); if (!m) return s.status(502).json({ error: "الفحص فشل" }); try { const j = JSON.parse(m[0]); return s.json({ ok: true, mark: "ta-safety-v1", flags: (j.flags || []).slice(0, 10), overall: j.overall || "يحتاج مراجعة", note: "تنبيهات بس — مفيش منع تلقائي؛ القرار لتيفا وأميليا" }); } catch (e) { return s.status(502).json({ error: "قراءة الناتج فشلت" }); } }
if ("story_improve" === o) { const script = String(req.body.script || "").slice(0, 5000); if (!script) return s.status(400).json({ error: "السكريبت مطلوب" }); let style = ""; try { const sp = await getStorageText("style_profile.json", 900000); if (sp) style = JSON.parse(sp).guide || ""; } catch (e) {} const out = await _gemText('انت ناقد قصص لقناة بطاطس. قواعد القناة: أول فريم هو الحادثة، وعد في 3 ثواني، تويست، سؤال تعليق في النهاية، سطور قصيرة بصوت نسائي، تغليف يفتح فضول من غير حرق النهاية. ' + (style ? 'أسلوب بطاطس: ' + style + ' ' : '') + 'انتقد السكريبت واقترح تحسينات ملموسة (هوك، تويست، إيقاع، سؤال التعليق) مع سطور بديلة جاهزة:\n' + script, 2200).catch(() => ""); if (!out) return s.status(502).json({ error: "التحسين فشل" }); return s.json({ ok: true, mark: "ta-improve-v1", critique: out }); }
if ("email_parse" === o) { const txt = String(req.body.text || "").slice(0, 6000); if (!txt) return s.status(400).json({ error: "نص الإيميل مطلوب" }); const out = await _gemText('استخرج بيانات عميل محتمل من الإيميل ده، رد JSON فقط: {"name":"","offer":"","contact":"","deadline":"","budget":""}. الإيميل:\n' + txt, 800).catch(() => ""); const m = String(out).match(/\{[\s\S]*\}/); if (!m) return s.status(502).json({ error: "التحليل فشل" }); try { const j = JSON.parse(m[0]); return s.json({ ok: true, mark: "ta-emailparse-v1", lead: { name: String(j.name || "").slice(0, 100), offer: String(j.offer || "").slice(0, 300), contact: String(j.contact || "").slice(0, 100), deadline: String(j.deadline || "").slice(0, 50), budget: String(j.budget || "").slice(0, 50) } }); } catch (e) { return s.status(502).json({ error: "قراءة الناتج فشلت" }); } }
if ("longtail" === o) { const topic = String(req.body.topic || "").slice(0, 200); if (!topic) return s.status(400).json({ error: "الموضوع مطلوب" }); const ck = "longtail:" + topic.toLowerCase(); const cached = cacheGet(ck); if (cached) return s.json(Object.assign({ ok: true, mark: "ta-longtail-v1", cached: true }, cached)); const out = await _gemText('ولّد 12 كلمة بحث طويلة الذيل لقصص مصرية عن "' + topic + '" بصيغ بحث حقيقية (أسئلة، "قصة"، "حكاية"، لهجة مصرية وفصحى)، رد JSON فقط: {"keywords":[{"kw":"...","intent":"..."}]}', 1200).catch(() => ""); const m = String(out).match(/\{[\s\S]*\}/); if (!m) return s.status(502).json({ error: "التوليد فشل" }); try { const j = JSON.parse(m[0]); const res = { keywords: (j.keywords || []).slice(0, 12) }; cacheSet(ck, res, 6 * 3600 * 1000); return s.json(Object.assign({ ok: true, mark: "ta-longtail-v1" }, res)); } catch (e) { return s.status(502).json({ error: "قراءة الناتج فشلت" }); } }
if ("shortlink_create" === o) { const url = String(req.body.url || "").slice(0, 2000); if (!/^https?:\/\//.test(url)) return s.status(400).json({ error: "رابط صالح مطلوب" }); let doc = { links: [] }; try { const t = await getStorageText("shortlinks.json", 900000); if (t) doc = JSON.parse(t); } catch (e) {} if(!Array.isArray(doc.links))doc.links=[]; const code = Math.random().toString(36).slice(2, 8); doc.links.unshift({ code, url, clicks: 0, at: new Date().toISOString() }); await _putUpsert("shortlinks.json", JSON.stringify(doc)); const host = req.headers["x-forwarded-host"] || req.headers.host || ""; return s.json({ ok: true, mark: "ta-shortlink-v1", short: "https://" + host + "/api/search?action=short_go&c=" + code, links: doc.links.slice(0, 30) }); }
if ("shortlink_list" === o) { let doc = { links: [] }; try { const t = await getStorageText("shortlinks.json", 900000); if (t) doc = JSON.parse(t); } catch (e) {} return s.json({ ok: true, mark: "ta-shortlink-v1", links: doc.links }); }
if ("telegram_inbox" === o) { if (!process.env.TELEGRAM_BOT_TOKEN) return s.json({ ok: true, mark: "ta-tginbox-v1", configured: false, tickets: [], note: "حط توكن البوت من الخزنة (TELEGRAM_BOT_TOKEN) عشان الرسايل تظهر" }); const upd = await tfetch("https://api.telegram.org/bot" + process.env.TELEGRAM_BOT_TOKEN + "/getUpdates?limit=30", {}, 10000).then(r => r.json()).catch(() => ({})); let tickets = await memReadJson("telegram_tickets.json", []); if(!Array.isArray(tickets))tickets=[]; const seen = new Set(tickets.map(t => t.updateId)); (Array.isArray(upd.result)?upd.result:[]).forEach(u => { if (u.message && !seen.has(u.update_id)) tickets.unshift({ updateId: u.update_id, chatId: u.message.chat.id, from: (u.message.from && (u.message.from.first_name || u.message.from.username)) || "", text: String(u.message.text || "").slice(0, 1000), at: new Date((u.message.date || 0) * 1000).toISOString(), replied: false }); }); tickets = tickets.slice(0, 100); await memWriteJson("telegram_tickets.json", tickets); return s.json({ ok: true, mark: "ta-tginbox-v1", configured: true, tickets }); }
if ("telegram_reply" === o) { if (!process.env.TELEGRAM_BOT_TOKEN) return s.status(400).json({ error: "البوت مش مضبوط" }); const chatId = String(req.body.chatId || ""); const text = String(req.body.text || "").slice(0, 3000); if (!chatId || !text) return s.status(400).json({ error: "المحادثة والنص مطلوبين" }); const r = await tfetch("https://api.telegram.org/bot" + process.env.TELEGRAM_BOT_TOKEN + "/sendMessage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text }) }, 10000).then(x => x.json()).catch(() => ({})); if (!r.ok) return s.status(502).json({ error: "الرد فشل" }); let tickets = await memReadJson("telegram_tickets.json", []); if(!Array.isArray(tickets))tickets=[]; tickets = tickets.map(t => String(t.chatId) === chatId ? Object.assign({}, t, { replied: true }) : t); await memWriteJson("telegram_tickets.json", tickets); return s.json({ ok: true, mark: "ta-tginbox-v1", sent: true }); }
if ("prod_settings" === o) { const cur = await memReadJson("prod_settings.json", { lufs: -16, truePeak: -1.5, subFont: "Arial", subSize: 44, subMargin: 220, goldTitle: "بطاطس | حكايات", goldColor: "#ffd700", goldSize: 40, silenceDb: -45, silenceGap: 0.3 }); if (req.body.settings) { const p = req.body.settings; const num = (v, d) => { const n = +v; return isFinite(n) ? n : d; }; const next = { lufs: num(p.lufs, -16), truePeak: num(p.truePeak, -1.5), subFont: String(p.subFont || "Arial").slice(0, 40), subSize: num(p.subSize, 44), subMargin: num(p.subMargin, 220), goldTitle: String(p.goldTitle || "بطاطس | حكايات").slice(0, 60), goldColor: String(p.goldColor || "#ffd700").slice(0, 9), goldSize: num(p.goldSize, 40), silenceDb: num(p.silenceDb, -45), silenceGap: num(p.silenceGap, 0.3) }; await memWriteJson("prod_settings.json", next); return s.json({ ok: true, mark: "ta-prodsettings-v1", settings: next }); } return s.json({ ok: true, mark: "ta-prodsettings-v1", settings: cur }); }
if ("analytics_dash" === o) { const doc = await memReadJson("analytics.json", { days: {} }); return s.json(Object.assign({ ok: true, mark: "ta-analytics-v1", note: "تجميعي بس — من غير كوكيز تتبع ولا بيانات شخصية" }, analyticsSummary(doc))); }
if ("newsletter_list" === o) { const doc = await memReadJson("newsletter.json", { subscribers: [] }); return s.json({ ok: true, mark: "ta-newsletter-v1", subscribers: (doc.subscribers || []).map(x => ({ email: x.email, confirmed: x.confirmed, at: x.at })) }); }
if ("newsletter_send" === o) { if (String(req.body.tevaTap || "") !== "ابعت") return s.status(400).json({ error: "الإرسال محتاج ضغطة تيفا «ابعت»" }); if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return s.status(400).json({ error: "Gmail مش مضبوط على السيرفر" }); const doc = await memReadJson("newsletter.json", { subscribers: [] }); const confirmed = (doc.subscribers || []).filter(x => x.confirmed); const subject = String(req.body.subject || "نشرة بطاطس").slice(0, 150); const html = String(req.body.html || "").slice(0, 20000); const host = req.headers["x-forwarded-host"] || req.headers.host || ""; let sent = 0, failed = 0; for (let i = 0; i < confirmed.length; i += 20) { const batch = confirmed.slice(i, i + 20); for (const sub of batch) { try { await sendMailSmtp(process.env.GMAIL_USER, process.env.GMAIL_APP_PASSWORD, sub.email, subject, html + "<hr><p><a href=\"https://" + host + "/api/search?action=newsletter_unsubscribe&token=" + sub.token + "\">إلغاء الاشتراك</a></p>"); sent++; } catch (e) { failed++; } } if (i + 20 < confirmed.length) await new Promise(r => setTimeout(r, 2000)); } return s.json({ ok: true, mark: "ta-newsletter-v1", sent, failed, total: confirmed.length }); }
if ("drip_get" === o) { const doc = await memReadJson("drip.json", { messages: [{ delayDays: 0, subject: "أهلًا بيك في بطاطس", body: "أهلًا بيك! دي أول رسالة ترحيب." }, { delayDays: 2, subject: "أحلى قصصنا", body: "دي أشهر قصص القناة." }, { delayDays: 5, subject: "شاركنا رأيك", body: "قولنا تحب تسمع إيه." }] }); return s.json({ ok: true, mark: "ta-drip-v1", messages: doc.messages }); }
if ("drip_put" === o) { const msgs = (req.body.messages || []).slice(0, 3).map(m => ({ delayDays: Math.max(0, Math.min(30, +m.delayDays || 0)), subject: String(m.subject || "").slice(0, 150), body: String(m.body || "").slice(0, 5000) })); await memWriteJson("drip.json", { messages: msgs }); return s.json({ ok: true, mark: "ta-drip-v1", messages: msgs }); }
if ("vapid_gen" === o) { if (!_isOwner) return s.status(403).json({ error: "لصاحب التطبيق بس" }); const keys = vapidGenerate(); return s.json({ ok: true, mark: "ta-push-v1", publicKey: keys.publicKey, privateKey: keys.privateKey, note: "حطهم في إعدادات السيرفر VAPID_PUBLIC_KEY وVAPID_PRIVATE_KEY مرة واحدة — المفتاح الخاص ما يظهرش تاني" }); }
if ("vapid_public" === o) { const _k = await vapidKeys(); return s.json({ ok: !!_k, mark: SETUP_MARK, publicKey: _k ? _k.pub : "", note: _k ? "" : "مفاتيح الإشعارات لسه مش جاهزة — دوس «إكمال الإعداد»" }); }
async function runSetupSteps(state, ga4Raw, gtmRaw) {
  const steps = [];
  // 1) VAPID: generate + store server-side + set envs. Private key never returned.
  try {
    const existing = await vapidKeys();
    if (existing) steps.push(setupStep("vapid", true, "مفاتيح الإشعارات جاهزة من قبل (" + (existing.source === "env" ? "متغيرات السيرفر" : "محفوظة على السيرفر") + ")"));
    else {
      const keys = vapidGenerate();
      const stored = await memWriteJson(VAPID_FILE, vapidDocEncode(keys), "زيكو vapid keys (encrypted)");
      const envPub = await setVercelEnv("VAPID_PUBLIC_KEY", keys.publicKey);
      const envPriv = await setVercelEnv("VAPID_PRIVATE_KEY", keys.privateKey);
      steps.push(setupStep("vapid", stored, stored ? "اتولدت مفاتيح الإشعارات واتحفظت مشفرة على السيرفر" + (envPub && envPriv ? " + اتضبطت في متغيرات Vercel" : " (متغيرات Vercel ما اتأكدتش — الشغل شغال من الحفظ السيرفري)") : "حفظ المفاتيح على السيرفر فشل — جرّب تاني"));
    }
  } catch (e) { steps.push(setupStep("vapid", false, "توليد مفاتيح الإشعارات فشل — جرّب تاني")); }
  // 2) Telegram: discover chat + test send. Skipped once state says done (no test spam).
  try {
    if (setupStepDone(state, "telegram")) steps.push(setupStep("telegram", true, "تيليجرام جاهز من قبل — المحادثة معروفة والاختبار وصل"));
    else if (!process.env.TELEGRAM_BOT_TOKEN) steps.push(setupStep("telegram", false, "توكن البوت مش مضبوط على السيرفر لسه", true));
    else {
      const upd = await tfetch("https://api.telegram.org/bot" + process.env.TELEGRAM_BOT_TOKEN + "/getUpdates?limit=50", {}, 12000).then(r => r.json()).catch(() => ({}));
      if (!upd.ok) steps.push(setupStep("telegram", false, "تيليجرام رفض الطلب — اتأكد إن التوكن صح"));
      else {
        const found = findStartChat(upd.result || []);
        if (!found) steps.push(setupStep("telegram", false, "مفيش رسايل للبوت لسه — افتح البوت وابعت /start وبعدين افتح التطبيق تاني", true));
        else {
          const cfg = await memReadJson("telegram.json", {});
          cfg.chatId = found.chatId; cfg.discoveredFrom = found.from; cfg.discoveredAt = new Date().toISOString();
          await memWriteJson("telegram.json", cfg, "زيكو telegram chat discovered (setup)");
          await setVercelEnv("TELEGRAM_CHAT_ID", found.chatId);
          const tr = await tfetch("https://api.telegram.org/bot" + process.env.TELEGRAM_BOT_TOKEN + "/sendMessage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: found.chatId, text: "✅ إكمال إعداد زيكو — بوت بطاطس وصل بنجاح. إشعارات النشر والمراحل هتوصلك هنا." }) }, 10000).then(x => x.json()).catch(() => ({}));
          await secLog("setup_telegram", tr.ok ? "اكتشاف+اختبار نجح (" + maskChatId(found.chatId) + ")" : "الاختبار فشل");
          steps.push(setupStep("telegram", !!tr.ok, tr.ok ? "اتكتشفت المحادثة ورسالة الاختبار وصلت" : "اتكتشفت المحادثة بس رسالة الاختبار فشلت — اتأكد إنك بدأت المحادثة بـ/start"));
        }
      }
    }
  } catch (e) { steps.push(setupStep("telegram", false, "خطوة تيليجرام فشلت — جرّب تاني")); }
  // 3) GA4/GTM: save typed IDs (fall back to saved), confirm by re-reading.
  try {
    const prev = await memReadJson("ga4.json", {});
    const ga4Id = String(ga4Raw || prev.ga4Id || "").trim().toUpperCase();
    const gtmId = String(gtmRaw || prev.gtmId || "").trim().toUpperCase();
    if (ga4Id && !validGa4Id(ga4Id)) steps.push(setupStep("ga4", false, "رقم GA4 شكله G-XXXXXXXXXX — صححه في لوحة الإعداد", true));
    else if (gtmId && !/^GTM-[A-Z0-9]{5,12}$/.test(gtmId)) steps.push(setupStep("ga4", false, "رقم GTM شكله GTM-XXXXXXX — صححه في لوحة الإعداد", true));
    else if (!ga4Id && !gtmId) steps.push(setupStep("ga4", false, "لسه مفيش رقم GA4 — الصقه في لوحة الإعداد مرة واحدة", true));
    else if (setupStepDone(state, "ga4") && prev.ga4Id === ga4Id && prev.gtmId === gtmId) steps.push(setupStep("ga4", true, "أرقام التحليلات محفوظة من قبل: " + [ga4Id, gtmId].filter(Boolean).join(" · ")));
    else {
      const okW = await memWriteJson("ga4.json", { ...prev, ga4Id, gtmId }, "زيكو analytics settings (setup)");
      const back = await memReadJson("ga4.json", {});
      const confirmed = okW && back.ga4Id === ga4Id && back.gtmId === gtmId;
      steps.push(setupStep("ga4", confirmed, confirmed ? "اتحفظت أرقام التحليلات واتأكدت القراءة: " + [ga4Id, gtmId].filter(Boolean).join(" · ") : "الحفظ ما اتأكدش — جرّب تاني"));
    }
  } catch (e) { steps.push(setupStep("ga4", false, "حفظ أرقام التحليلات فشل — جرّب تاني")); }
  // 4) Google link: status only — consent is Teva's tap on Google's page.
  const _gsi = await googleStatusInfo();
  const gLinked = _gsi.linked;
  const gReady = _gsi.clientReady;
  steps.push(setupStep("google", gLinked, gLinked ? "حساب جوجل مربوط" : gReady ? "محتاج موافقتك على صفحة جوجل" : "الربط محتاج YT_CLIENT_ID وYT_CLIENT_SECRET في متغيرات Vercel الأول", !gLinked));
  return steps;
}
function setupTaps(steps, pushGranted) {
  const taps = [];
  (steps || []).forEach(s => { if (s.needsTap && !s.ok) taps.push(s.id); });
  const vapidOk = (steps || []).some(s => s.id === "vapid" && s.ok);
  if (vapidOk && !pushGranted) taps.push("push");
  return taps;
}
if ("setup_status" === o) {
  const _k = await vapidKeys();
  const _tg = await memReadJson("telegram.json", {});
  const _ga = await memReadJson("ga4.json", {});
  const _st = await memReadJson(SETUP_STATE_FILE, {});
  return s.json({ ok: true, mark: SETUP_MARK, autoMark: SETUP_AUTO_MARK, state: _st, vapid: { configured: !!_k, source: _k ? _k.source : "" }, telegram: { tokenSet: !!process.env.TELEGRAM_BOT_TOKEN, chatKnown: !!(_tg.chatId || process.env.TELEGRAM_CHAT_ID) }, ga4: { ga4Id: _ga.ga4Id || "", gtmId: _ga.gtmId || "", saved: !!(_ga.ga4Id || _ga.gtmId) }, google: await googleStatusInfo().then(g => ({ linked: g.linked, clientReady: g.clientReady, scopes: g.scopes, linkedAt: g.linkedAt })) });
}
if ("setup_run" === o) {
  if (!_isOwner) return s.status(403).json({ error: "إكمال الإعداد لصاحب التطبيق بس" });
  const state = await memReadJson(SETUP_STATE_FILE, {});
  const steps = await runSetupSteps(state, _b.ga4Id, _b.gtmId);
  const next = setupStateMerge(state, steps);
  await memWriteJson(SETUP_STATE_FILE, next, "زيكو setup state (manual run)");
  await secLog("setup_run", steps.map(x => x.id + ":" + (x.ok ? "ok" : "fail")).join(" "));
  const summary = setupSummary(steps);
  return s.json({ ok: true, mark: SETUP_MARK, steps, summary, state: next, google: await googleStatusInfo().then(g => ({ linked: g.linked, clientReady: g.clientReady, scopes: g.scopes, linkedAt: g.linkedAt })) });
}
if ("setup_auto" === o) {
  if (!_isOwner) return s.status(403).json({ error: "الإعداد التلقائي لصاحب التطبيق بس" });
  const state = await memReadJson(SETUP_STATE_FILE, {});
  const _gsi = await googleStatusInfo();
  const gLinked = _gsi.linked;
  const gReady = _gsi.clientReady;
  if (!setupAutoShouldRun(state)) {
    const steps = ["vapid", "telegram", "ga4"].map(id => setupStep(id, true, "جاهز من قبل")).concat([setupStep("google", gLinked, gLinked ? "حساب جوجل مربوط" : "محتاج موافقتك على صفحة جوجل", !gLinked)]);
    const summary = setupSummary(steps);
    return s.json({ ok: true, mark: SETUP_AUTO_MARK, ran: false, steps, summary, line: setupSummaryLine(summary, setupTaps(steps, !!_b.pushGranted)), state, google: { linked: gLinked, clientReady: gReady, scopes: _gsi.scopes, linkedAt: _gsi.linkedAt } });
  }
  const steps = await runSetupSteps(state, _b.ga4Id, _b.gtmId);
  const next = setupStateMerge(state, steps);
  await memWriteJson(SETUP_STATE_FILE, next, "زيكو setup state (auto run)");
  await secLog("setup_auto", steps.map(x => x.id + ":" + (x.ok ? "ok" : "fail")).join(" ") + " serverDone:" + next.serverDone);
  const summary = setupSummary(steps);
  return s.json({ ok: true, mark: SETUP_AUTO_MARK, ran: true, steps, summary, line: setupSummaryLine(summary, setupTaps(steps, !!_b.pushGranted)), state: next, google: { linked: gLinked, clientReady: gReady, scopes: _gsi.scopes, linkedAt: _gsi.linkedAt } });
}
if ("banners_get" === o) { const doc = await memReadJson("banners.json", { banners: [] }); return s.json({ ok: true, mark: "ta-banners-v1", banners: doc.banners }); }
if ("banners_put" === o) { const doc = await memReadJson("banners.json", { banners: [] }); if (req.body.deleteId) doc.banners = doc.banners.filter(x => x.id !== req.body.deleteId); else { const b = req.body.banner || {}; const nt = { id: String(b.id || ("bn" + Date.now().toString(36))), text: String(b.text || "").slice(0, 200), link: String(b.link || "").slice(0, 500), kind: ["story", "quiz", "live", "info"].includes(b.kind) ? b.kind : "info", start: String(b.start || "").slice(0, 30), end: String(b.end || "").slice(0, 30), enabled: b.enabled !== false }; const i = doc.banners.findIndex(x => x.id === nt.id); if (i >= 0) doc.banners[i] = nt; else doc.banners.unshift(nt); } await memWriteJson("banners.json", doc); return s.json({ ok: true, mark: "ta-banners-v1", banners: doc.banners }); }
if ("adsense_txt" === o) { const cfg = await memReadJson("ga4.json", {}); const pid = String(cfg.adsenseId || "").replace(/[^0-9]/g, ""); if (!pid) return s.json({ ok: false, error: "حط رقم ناشر AdSense في الإعدادات الأول" }); const txt = "google.com, pub-" + pid + ", DIRECT, f08c47fec0942fa0"; const okW = await _putUpsert("ads.txt", txt, "text/plain"); return s.json({ ok: okW, mark: "ta-adsense-v1", url: pubUrl("ads.txt"), txt, note: "حط الملف في جذر موقعك العام" }); }
if ("uptime_get" === o) { const doc = await memReadJson("uptime.json", { checks: [] }); return s.json({ ok: true, mark: "ta-uptime-v1", checks: (doc.checks || []).slice(0, 50) }); }
if ("uptime_check" === o) { const targets = [["زيكو", "https://zx-assistant-thigo3.vercel.app/version.json"], ["المنصة العامة", "https://batatas-public-thigo3.vercel.app"], ["صفحة البحث", "https://zx-assistant-thigo3.vercel.app/search.html"]]; const results = []; for (const [name, url] of targets) { const t0 = Date.now(); try { const r = await tfetch(url, {}, 8000); results.push({ name, url, ok: r.ok, status: r.status, ms: Date.now() - t0 }); } catch (e) { results.push({ name, url, ok: false, status: 0, ms: Date.now() - t0 }); } } const doc = await memReadJson("uptime.json", { checks: [] }); doc.checks.unshift({ at: new Date().toISOString(), results }); doc.checks = doc.checks.slice(0, 200); await memWriteJson("uptime.json", doc); return s.json({ ok: true, mark: "ta-uptime-v1", results }); }
if ("headers_check" === o) { const url = String(req.body.url || "https://zx-assistant-thigo3.vercel.app"); if (!/^https:\/\//.test(url)) return s.status(400).json({ error: "رابط https مطلوب" }); try { const r = await fetch(url, { redirect: "follow" }); const h = r.headers; const checks = [["Content-Security-Policy", !!h.get("content-security-policy")], ["Strict-Transport-Security", !!h.get("strict-transport-security")], ["X-Frame-Options", !!h.get("x-frame-options")], ["X-Content-Type-Options", !!h.get("x-content-type-options")], ["Referrer-Policy", !!h.get("referrer-policy")], ["Permissions-Policy", !!h.get("permissions-policy")]]; const score = checks.filter(c => c[1]).length; return s.json({ ok: true, mark: "ta-headers-v1", url, checks: checks.map(c => ({ header: c[0], pass: c[1] })), score: score + "/" + checks.length }); } catch (e) { return s.status(502).json({ error: "الفحص فشل" }); } }
if ("vuln_scan" === o) { try { const pkg = await fetch("https://raw.githubusercontent.com/atefgame22-bit/ta-assistant/main/package.json").then(x => x.json()).catch(() => null); const deps = Object.assign({}, pkg && pkg.dependencies || {}, pkg && pkg.devDependencies || {}); const names = Object.keys(deps); if (!names.length) return s.json({ ok: true, mark: "ta-vuln-v1", total: 0, note: "مفيش تبعيات npm — السطح صغير" }); const queries = names.map(n => ({ package: { name: n, ecosystem: "npm" }, version: String(deps[n]).replace(/^[^0-9]*/, "") })); const r = await fetch("https://api.osv.dev/v1/querybatch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ queries }) }).then(x => x.json()).catch(() => null); const results = (r && r.results) || []; const vulns = []; results.forEach((res, i) => { (res.vulns || []).forEach(v => vulns.push({ pkg: names[i], id: v.id, severity: (v.severity && v.severity[0] && v.severity[0].score) || "unknown" })); }); const sev = { critical: 0, high: 0, medium: 0, low: 0, unknown: 0 }; vulns.forEach(v => { const s2 = String(v.severity).toLowerCase(); if (s2.includes("critical") || parseFloat(s2) >= 9) sev.critical++; else if (s2.includes("high") || parseFloat(s2) >= 7) sev.high++; else if (s2.includes("medium") || parseFloat(s2) >= 4) sev.medium++; else if (s2.includes("low")) sev.low++; else sev.unknown++; }); return s.json({ ok: true, mark: "ta-vuln-v1", total: vulns.length, severity: sev, vulns: vulns.slice(0, 20), note: "فحص OSV — نفس قاعدة npm audit" }); } catch (e) { return s.status(502).json({ error: "الفحص فشل" }); } }
if ("login_log" === o) { const log = await memReadJson("login_log.json", []); return s.json({ ok: true, mark: "ta-loginsec-v1", log: log.slice(0, 50) }); }
if ("security_gate" === o) { try { const tree = await fetch("https://api.github.com/repos/atefgame22-bit/ta-assistant/git/trees/main?recursive=1", { headers: { "User-Agent": "ta-assistant" } }).then(x => x.json()).catch(() => ({})); const files = (tree.tree || []).filter(f => f.type === "blob" && /\.(js|html|json|md)$/.test(f.path) && f.size < 300000).slice(0, 60); const secretPats = [[/sk-[a-zA-Z0-9]{20,}/, "مفتاح API محتمل"], [/ghp_[a-zA-Z0-9]{20,}/, "توكن GitHub"], [/github_pat_[a-zA-Z0-9_]{20,}/, "توكن GitHub"], [/AKIA[A-Z0-9]{16}/, "مفتاح AWS"], [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "مفتاح خاص"], [/sb_secret_[a-zA-Z0-9]+/, "مفتاح Supabase سري"], [/xox[baprs]-[a-zA-Z0-9-]+/, "توكن Slack"]]; const dangerPats = [[/\beval\s*\(/, "eval"], [/\.innerHTML\s*=\s*[^"']*\+/, "innerHTML بمتغيرات"], [/document\.write\s*\(/, "document.write"]]; const findings = []; for (const f of files) { const txt = await fetch("https://raw.githubusercontent.com/atefgame22-bit/ta-assistant/main/" + f.path).then(x => x.text()).catch(() => ""); if (!txt) continue; for (const [re, label] of secretPats) if (re.test(txt)) findings.push({ file: f.path, severity: "critical", issue: label }); for (const [re, label] of dangerPats) if (re.test(txt)) findings.push({ file: f.path, severity: "warning", issue: label }); } const critical = findings.filter(f => f.severity === "critical").length; const pass = critical === 0; try { const _sev = await memReadJson("security_events.json", []); _sev.unshift({ at: new Date().toISOString(), kind: "deploy_gate", detail: pass ? "عدّت" : critical + " حرجة" }); await memWriteJson("security_events.json", _sev.slice(0, 200)); } catch (e) {} if (!pass) await hubPost("🛑 بوابة الأمان: " + critical + " نتيجة حرجة — النشر متوقف لحد الإصلاح:\n" + findings.filter(f => f.severity === "critical").map(f => "• " + f.file + ": " + f.issue).join("\n")).catch(() => {}); return s.json({ ok: true, mark: "ta-secgate-v1", pass, critical, warnings: findings.length - critical, findings: findings.slice(0, 30), note: pass ? "البوابة عدّت — مفيش أسرار في الملفات" : "النشر متوقف: صلّح النتائج الحرجة الأول" }); } catch (e) { return s.status(502).json({ error: "بوابة الأمان فشلت" }); } }
if ("security_log" === o) { const logins = await memReadJson("login_log.json", []); const events = await memReadJson("security_events.json", []); const timeline = logins.map(x => ({ at: x.at, kind: x.ok ? "login_ok" : "login_fail", detail: "محاولة دخول " + (x.ok ? "ناجحة" : "فاشلة") })).concat(events.map(x => ({ at: x.at, kind: x.kind, detail: x.detail }))).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)); const filter = String(req.body.filter || ""); return s.json({ ok: true, mark: "ta-seclog-v1", timeline: (filter ? timeline.filter(x => x.kind === filter) : timeline).slice(0, 100) }); }
// ---- opened permissions 2026-12-16 (Teva: «افتحي»): CI/CD logs, Slack, pipeline writes, OSV schedule ----
const _ghApi = async (path, asText) => {
  const tok = process.env.GITHUB_TOKEN;
  const r = await tfetch("https://api.github.com" + path, { headers: { Authorization: "Bearer " + tok, Accept: "application/vnd.github+json", "User-Agent": "Ziko" } }, 15000);
  if (asText) return { ok: r.ok, status: r.status, text: await r.text().catch(() => "") };
  return { ok: r.ok, status: r.status, d: await r.json().catch(() => ({})) };
};
if ("cicd_runs" === o) {
  if (!process.env.GITHUB_TOKEN) return s.status(400).json({ error: "GITHUB_TOKEN غير مضبوط بعد" });
  const r = await _ghApi("/repos/" + GH_OWNER + "/" + GH_REPO + "/actions/runs?per_page=10");
  if (!r.ok) return s.status(502).json({ error: "GitHub ما ردش (" + r.status + ")" });
  return s.json({ ok: true, mark: CICD_MARK, runs: mapRuns(r.d) });
}
if ("cicd_log" === o) {
  if (!process.env.GITHUB_TOKEN) return s.status(400).json({ error: "GITHUB_TOKEN غير مضبوط بعد" });
  const runId = String(req.body.runId || "").replace(/[^0-9]/g, "");
  if (!runId) return s.status(400).json({ error: "رقم التشغيل مطلوب" });
  const jobs = await _ghApi("/repos/" + GH_OWNER + "/" + GH_REPO + "/actions/runs/" + runId + "/jobs");
  const job = jobs.d && jobs.d.jobs && jobs.d.jobs[0];
  if (!job) return s.json({ ok: true, mark: CICD_MARK, log: "مفيش مهام مسجلة للتشغيل ده لسه" });
  const lg = await _ghApi("/repos/" + GH_OWNER + "/" + GH_REPO + "/actions/jobs/" + job.id + "/logs", true);
  return s.json({ ok: true, mark: CICD_MARK, job: job.name, conclusion: job.conclusion || job.status, log: scrubLog(tailLines(lg.text, 120)) });
}
if ("slack_settings" === o) {
  if (req.body.clear) {
    if (!_isOwner) return s.status(403).json({ error: "لصاحب التطبيق بس" });
    await memWriteJson(SLACK_FILE, {}, "زيكو slack cleared");
    await secLog("slack_settings", "اتمسح رابط Slack");
    return s.json({ ok: true, mark: SLACK_MARK, configured: false });
  }
  if (req.body.url) {
    if (!_isOwner) return s.status(403).json({ error: "لصاحب التطبيق بس" });
    const url = String(req.body.url).trim();
    if (!validSlackWebhook(url)) return s.status(400).json({ error: "رابط Slack شكله https://hooks.slack.com/services/..." });
    await memWriteJson(SLACK_FILE, { enc: encSecret(url), at: new Date().toISOString() }, "زيكو slack webhook");
    await secLog("slack_settings", "اتحفظ رابط Slack مشفر");
    return s.json({ ok: true, mark: SLACK_MARK, configured: true, note: "اتحفظ مشفر على السيرفر — مش هيظهر تاني" });
  }
  const doc = await memReadJson(SLACK_FILE, {});
  return s.json({ ok: true, mark: SLACK_MARK, configured: !!(doc && doc.enc), at: (doc && doc.at) || null });
}
if ("slack_test" === o) {
  const r = await slackSend("✅ اختبار زيكو — إشعارات بطاطس وصلت Slack بنجاح.");
  await secLog("slack_test", r.ok ? "نجح" : "فشل " + (r.status || r.error || ""));
  if (r.skipped) return s.json({ ok: false, mark: SLACK_MARK, error: "رابط Slack مش محفوظ لسه — الصقه في الإعدادات الأول" });
  return s.json({ ok: r.ok, mark: SLACK_MARK, status: r.status || 0, error: r.error || null });
}
if ("pipeline_write" === o) {
  try {
    const op = String(req.body.op || "");
    if (op === "story_stage") {
      const stories = await _readStories();
      const r = applyStage(stories, String(req.body.id || ""), String(req.body.stage || ""));
      if (!r.ok) return s.status(400).json({ error: r.error });
      await _putUpsert("stories.json", JSON.stringify(stories.slice(0, 200), null, 2));
      await secLog("pipeline_write", "مرحلة «" + r.story.title + "»: " + r.prev + " ← " + r.story.status);
      await slackSend("🔄 «" + r.story.title + "» وصلت مرحلة: " + r.story.status).catch(() => {});
      return s.json({ ok: true, mark: PIPEWRITE_MARK, story: r.story });
    }
    if (op === "hold_add" || op === "hold_release") {
      const queue = await memReadJson("publish-queue.json", []);
      const r = op === "hold_add" ? applyHold(queue, String(req.body.itemId || ""), req.body.holdHours) : applyRelease(queue, String(req.body.itemId || ""), req.body.releasedBy);
      if (!r.ok) return s.status(400).json({ error: r.error });
      await memWriteJson("publish-queue.json", queue.slice(0, 50), "زيكو pipeline hold write");
      await secLog("pipeline_write", (op === "hold_add" ? "تعليق قبل النشر: " : "إفراج (" + r.item.releasedBy + "): ") + r.item.title);
      return s.json({ ok: true, mark: PIPEWRITE_MARK, item: r.item });
    }
    return s.status(400).json({ error: "عملية كتابة غير معروفة" });
  } catch (e) { return s.status(502).json({ error: "كتابة خط الإنتاج فشلت" }); }
}
if ("vuln_state" === o) {
  const st = await memReadJson(VULN_STATE_FILE, {});
  return s.json({ ok: true, mark: VULNSCHED_MARK, state: st, note: "فحص OSV مجدول يوميًا — تنبيه غرفة عند ثغرة حرجة أو عالية جديدة" });
}
if ("vuln_scan_now" === o) {
  const r = await osvScanAndStore();
  await secLog("vuln_scan", r.ok ? ("فحص OSV: " + r.total + " ثغرة") : "فحص OSV فشل");
  if (r.ok && r.fresh && r.fresh.length) await hubPost("🛡️ فحص الثغرات: " + r.fresh.length + " ثغرة حرجة/عالية جديدة:\n" + r.fresh.map(v => "• " + v.pkg + " — " + v.id).join("\n")).catch(() => {});
  return s.json({ ok: r.ok, mark: VULNSCHED_MARK, total: r.total || 0, severity: r.severity || null, vulns: r.vulns || [], fresh: (r.fresh || []).length, error: r.error || null });
}
if ("notifications" === o) {
    try {
      const recent = await hubRecent(120);
      const ev = recent.filter(m => /نشر|منشور|رابط|⏰|تنبيه|تقييم|⭐|📅|🔭|باتش|إثبات/.test(String(m.body || ""))).slice(0, 30)
        .map(m => ({ id: m.id, sender: m.sender, at: m.created_at, text: String(m.body || "").slice(0, 300) }));
      return s.json({ ok: true, mark: "ta-notify-v1", events: ev });
    } catch (e) { return s.status(502).json({ error: "جلب الإشعارات فشل" }); }
  }

  if ("api_test" === o) {
    try {
      const u = new URL(String(_b.url || ""));
      if ("https:" !== u.protocol) return s.status(400).json({ error: "روابط https بس" });
      if (blockedHost(u.hostname.toLowerCase())) return s.status(400).json({ error: "الرابط ده مش مسموح" });
      const method = ["GET", "POST", "PUT", "PATCH", "DELETE"].includes(String(_b.method || "GET").toUpperCase()) ? String(_b.method).toUpperCase() : "GET";
      const headers = {};
      for (const line of String(_b.headers || "").split(/\n+/)) { const i = line.indexOf(":"); if (i > 0) { const k = line.slice(0, i).trim(); if (/^(host|content-length|connection)$/i.test(k)) continue; headers[k] = line.slice(i + 1).trim().slice(0, 500); } }
      const init = { method, headers, redirect: "follow" };
      if (method !== "GET" && _b.body) { init.body = String(_b.body).slice(0, 20000); if (!headers["Content-Type"] && !headers["content-type"]) headers["Content-Type"] = "application/json"; }
      const t0 = Date.now();
      const res = await tfetch(u.toString(), init, 15000);
      const text = (await res.text()).slice(0, 20000);
      const rh = {}; res.headers.forEach((v, k) => { rh[k] = String(v).slice(0, 200); });
      return s.json({ ok: true, mark: "ta-apitester-v1", status: res.status, ms: Date.now() - t0, headers: rh, body: text });
    } catch (e) { return s.status(502).json({ error: "طلب الـAPI فشل: " + String(e.message || e).slice(0, 140) }); }
  }
  if ("api_presets_get" === o) { const presets = await memReadJson("api-presets.json", []); return s.json({ ok: true, mark: "ta-apitester-v1", presets }); }
  if ("api_presets_put" === o) {
    try {
      let presets = await memReadJson("api-presets.json", []);
      if (_b.deleteId) presets = presets.filter(x => x.id !== _b.deleteId);
      else { const p = { id: String(_b.preset && _b.preset.id || ("preset_" + Date.now().toString(36))).slice(0, 40), name: String(_b.preset && _b.preset.name || "طلب").slice(0, 80), method: String(_b.preset && _b.preset.method || "GET").slice(0, 8), url: String(_b.preset && _b.preset.url || "").slice(0, 500), headers: String(_b.preset && _b.preset.headers || "").slice(0, 2000), body: String(_b.preset && _b.preset.body || "").slice(0, 5000) }; const i = presets.findIndex(x => x.id === p.id); if (i >= 0) presets[i] = p; else presets.unshift(p); }
      const okW = await memWriteJson("api-presets.json", presets.slice(0, 30), "زيكو api presets");
      return s.json({ ok: okW, mark: "ta-apitester-v1", presets });
    } catch (e) { return s.status(502).json({ error: "حفظ الإعداد فشل" }); }
  }
  if ("pubqueue_get" === o) { const queue = await memReadJson("publish-queue.json", []); return s.json({ ok: true, mark: "ta-pubqueue-v1", queue }); }
  if ("pubqueue_put" === o) {
    try {
      let queue = await memReadJson("publish-queue.json", []);
      if (_b.deleteId) queue = queue.filter(x => x.id !== _b.deleteId);
      else if (_b.doneId) queue = queue.map(x => x.id === _b.doneId ? { ...x, status: "done" } : x);
      else if (_b.holdId) queue = queue.map(x => x.id === _b.holdId ? { ...x, status: "hold", holdUntil: new Date(Date.now() + Math.max(1, Math.min(72, +_b.holdHours || 2)) * 3600000).toISOString(), holdChecklist: ["قياس أميليا 9+", "فحص أمان المحتوى", "كلمة تيفا"] } : x);
      else if (_b.releaseId) { if (!String(_b.releasedBy || "").trim()) return s.status(400).json({ error: "الإفراج محتاج اسم المفرج (أميليا/تيفا) — مفيش إفراج تلقائي" }); queue = queue.map(x => x.id === _b.releaseId ? { ...x, status: "queued", releasedBy: String(_b.releasedBy).slice(0, 40), releasedAt: new Date().toISOString() } : x); }
      else {
        const q = _b.item || {};
        const item = { id: String(q.id || ("pq_" + Date.now().toString(36))).slice(0, 40), title: String(q.title || "").slice(0, 140), videoName: String(q.videoName || "").slice(0, 140), platforms: (Array.isArray(q.platforms) ? q.platforms : []).filter(p => ["youtube", "tiktok", "facebook", "instagram"].includes(p)).slice(0, 4), at: String(q.at || "").slice(0, 30), description: String(q.description || "").slice(0, 2000), status: "queued" };
        if (!item.title || !item.at) return s.status(400).json({ error: "العنوان والموعد مطلوبين" });
        const i = queue.findIndex(x => x.id === item.id); if (i >= 0) queue[i] = item; else queue.unshift(item);
      }
      const okW = await memWriteJson("publish-queue.json", queue.slice(0, 50), "زيكو publish queue");
      return s.json({ ok: okW, mark: "ta-pubqueue-v1", queue, note: "التنفيذ بيعدي على بوابات النشر الحالية (9+ وكلمة تيفا) — الجدولة تجهيز وتذكير بس" });
    } catch (e) { return s.status(502).json({ error: "حفظ الجدولة فشل" }); }
  }

  // ---------- ta-max-v1: Ziko maximum capability (Teva 2026-12-16 02:21) ----------
  if ("slot_get" === o || "slot_put" === o || "slot_package" === o) {
    try {
      let slots = await memReadJson("publish-slots.json", []);
      if ("slot_put" === o) {
        if (_b.deleteId) slots = slots.filter(x => x.id !== _b.deleteId);
        else if (_b.moveId) slots = moveSlot(slots, _b.moveId, _b.at);
        else if (_b.holdId) slots = slots.map(x => x.id === _b.holdId ? { ...x, status: "hold" } : x);
        else if (_b.releaseId) { if (!String(_b.releasedBy || "").trim()) return s.status(400).json({ error: "الإفراج محتاج اسم المفرج (أميليا/تيفا)" }); slots = slots.map(x => x.id === _b.releaseId ? { ...x, status: "queued", releasedBy: String(_b.releasedBy).slice(0, 40) } : x); }
        else if (_b.doneId) slots = slots.map(x => x.id === _b.doneId ? { ...x, status: "done" } : x);
        else { const it = normalizeSlot(_b.item || {}); if (!it.title || !it.at) return s.status(400).json({ error: "العنوان والموعد مطلوبين" }); const i = slots.findIndex(x => x.id === it.id); if (i >= 0) slots[i] = it; else slots.unshift(it); slots = moveSlot(slots, it.id, it.at); }
        await memWriteJson("publish-slots.json", slots.slice(0, 60), "زيكو publish slots");
      }
      const recent = await hubRecent(200).catch(() => []);
      const enriched = [];
      for (const sl of slots) {
        const rating = sl.videoName ? await readRating(sl.videoName).catch(() => ({ rated: false })) : { rated: false };
        enriched.push({ ...sl, gate: slotGate(sl, rating, parseTevaWord(recent, sl)) });
      }
      if ("slot_package" === o) {
        const sl = enriched.find(x => x.id === _b.id) || enriched[0];
        if (!sl) return s.status(404).json({ error: "مفيش خانة نشر" });
        const text = slotPackageText(sl, sl.gate);
        let hubId = null;
        if (_b.toHub) { const hp = await hubPost(text).catch(() => null); hubId = hp && hp.id; }
        return s.json({ ok: true, mark: MAX_MARK, slot: sl, text, hubId });
      }
      return s.json({ ok: true, mark: MAX_MARK, slots: enriched, note: "الجدولة تجهيز كامل — النشر الفعلي بعد تقييم أميليا 9+ على الملف في الغرفة وكلمة تيفا «نشر مؤكد»" });
    } catch (e) { return s.status(502).json({ error: "خانات النشر فشلت: " + String(e.message || e).slice(0, 120) }); }
  }
  if ("meta_ab_get" === o || "meta_ab_put" === o || "meta_ab_order" === o) {
    try {
      let tests = await memReadJson("meta-abtests.json", []);
      if ("meta_ab_put" === o) {
        if (_b.deleteId) tests = tests.filter(x => x.id !== _b.deleteId);
        else if (_b.swapId) {
          const t = tests.find(x => x.id === _b.swapId);
          if (!t) return s.status(404).json({ error: "الاختبار مش موجود" });
          const recent = await hubRecent(200).catch(() => []);
          const tr = swapTransition(t, String(_b.nextStatus || ""), _b.proof, parseSwapApproval(recent, t));
          if (!tr.ok) return s.status(400).json({ error: tr.error });
          tests = tests.map(x => x.id === t.id ? { ...x, swap: tr.swap, updatedAt: new Date().toISOString() } : x);
        } else { const nt = normalizeMetaTest(_b.test || {}); if (!nt.video) return s.status(400).json({ error: "اسم/رابط الفيديو مطلوب" }); const i = tests.findIndex(x => x.id === nt.id); if (i >= 0) tests[i] = { ...nt, swap: tests[i].swap }; else tests.unshift(nt); }
        await memWriteJson("meta-abtests.json", tests.slice(0, 100), "زيكو meta A/B");
      }
      if ("meta_ab_order" === o) {
        const t = tests.find(x => x.id === _b.id);
        if (!t) return s.status(404).json({ error: "الاختبار مش موجود" });
        if (t.swap.status === "draft") return s.status(400).json({ error: "أمر التبديل بيطلع بعد اعتماد أميليا في الغرفة («اعتماد A/B» + اسم الفيديو)" });
        if (!t.winner) return s.status(400).json({ error: "مفيش نسخة فايزة لسه — " + t.winnerNote });
        const text = metaSwapOrder(t);
        let hubId = null;
        if (_b.toHub) { const hp = await hubPost(text).catch(() => null); hubId = hp && hp.id; }
        return s.json({ ok: true, mark: MAX_MARK, text, hubId });
      }
      return s.json({ ok: true, mark: MAX_MARK, tests, note: "تعديل بيانات وصفية على المنشور الحي فقط — صفر حذف وإعادة نشر؛ التبديل باعتماد أميليا وتنفيذ تياغو اليدوي" });
    } catch (e) { return s.status(502).json({ error: "اختبارات A/B فشلت: " + String(e.message || e).slice(0, 120) }); }
  }
  if ("parity_get" === o) return s.json({ ok: true, mark: MAX_MARK, parity: PARITY, summary: paritySummary(), text: parityText() });
  if ("line_review" === o) {
    const rev = reviewLines(_b.lines || "");
    const text = lineReviewText(rev, _b.name);
    let hubId = null;
    if (_b.toHub) { const hp = await hubPost(text).catch(() => null); hubId = hp && hp.id; }
    return s.json({ ok: true, mark: MAX_MARK, review: rev, text, hubId });
  }
  if ("packaging_variants" === o) {
    const v = packagingVariants({ hero: _b.hero, incident: _b.incident, twist: _b.twist });
    return s.json({ ok: true, mark: MAX_MARK, variants: v, note: "نسخ تغليف لمراجعة أميليا — العنوان الأعلى درجة هو المقترح الأول" });
  }
  if ("competitor_digest" === o) {
    let scan = Array.isArray(_b.scan) ? _b.scan : null;
    if (!scan) {
      const day = new Date().toISOString().slice(0, 10);
      const t = await getStorageText("ta_digest_" + day + ".json", 300000).catch(() => null);
      try { scan = t ? (JSON.parse(t).scan || []) : []; } catch { scan = []; }
    }
    const d = competitorDigest(scan);
    const text = competitorDigestText(d);
    let hubId = null;
    if (_b.toHub) { const hp = await hubPost(text).catch(() => null); hubId = hp && hp.id; }
    return s.json({ ok: true, mark: MAX_MARK, digest: d, text, hubId });
  }
  if ("selfship" === o || "selfship_health" === o || "selfship_status" === o) {
    try {
      const GH = process.env.GITHUB_TOKEN;
      const gh = async (method, path, body) => {
        const r = await fetch("https://api.github.com" + path, { method, headers: { Authorization: "Bearer " + GH, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "Ziko" }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
        const j = await r.json().catch(() => ({}));
        return { ok: r.ok, status: r.status, j };
      };
      let rec = await memReadJson("ta_selfship.json", { pending: null, log: [] });
      if ("selfship_status" === o) return s.json({ ok: true, mark: MAX_MARK, pending: rec.pending, log: (rec.log || []).slice(0, 20) });
      if ("selfship_health" === o) {
        const p = rec.pending;
        if (!p) return s.json({ ok: true, mark: MAX_MARK, status: "no-pending" });
        const live = await fetch("https://zx-assistant-thigo3.vercel.app/" + p.file, { cache: "no-store", signal: AbortSignal.timeout(15000) }).then(r => r.ok ? r.text() : null).catch(() => null);
        const liveVer = await fetch("https://zx-assistant-thigo3.vercel.app/version.json", { cache: "no-store" }).then(r => r.json()).then(j => j.version || "").catch(() => "");
        const h = shipHealth(live, p.md5, liveVer, p.versionAtShip || "");
        const ageMin = (Date.now() - p.at) / 60000;
        if (h.healthy) {
          rec.log.unshift({ at: new Date().toISOString(), file: p.file, result: "live-ok", md5: p.md5, note: p.note || "" });
          rec.pending = null;
          await memWriteJson("ta_selfship.json", rec, "زيكو selfship");
          await hubPost("✅ شحن ذاتي لزيكو سليم حي: " + p.file + " (md5 " + p.md5.slice(0, 8) + ") — " + (p.note || "")).catch(() => {});
          return s.json({ ok: true, mark: MAX_MARK, status: "live-ok", md5: p.md5 });
        }
        if (ageMin > 10) {
          if (!GH) return s.status(400).json({ error: "GITHUB_TOKEN غير مضبوط — التراجع محتاج تدخل أميليا" });
          const prev = await getStorageText("ta_selfship_prev_" + p.file, 200000).catch(() => null);
          if (prev == null) return s.status(502).json({ error: "نسخة التراجع مش موجودة — أميليا تراجع فورًا" });
          const cur = await gh("GET", "/repos/" + GH_OWNER + "/" + GH_REPO + "/contents/vercel/" + p.file);
          const put = await gh("PUT", "/repos/" + GH_OWNER + "/" + GH_REPO + "/contents/vercel/" + p.file, { message: "زيكو selfship rollback " + p.file + " (health failed: " + h.why + ")", content: Buffer.from(prev, "utf8").toString("base64"), sha: cur.j && cur.j.sha });
          rec.log.unshift({ at: new Date().toISOString(), file: p.file, result: put.ok ? "rolled-back" : "rollback-failed", why: h.why });
          rec.pending = null;
          await memWriteJson("ta_selfship.json", rec, "زيكو selfship");
          await hubPost("⛔ شحن ذاتي لزيكو فشل فحص الصحة (" + p.file + ": " + h.why + ") — " + (put.ok ? "اتعمل تراجع تلقائي للنسخة السابقة" : "التراجع فشل، أميليا تراجع فورًا")).catch(() => {});
          return s.json({ ok: put.ok, mark: MAX_MARK, status: put.ok ? "rolled-back" : "rollback-failed", why: h.why });
        }
        return s.json({ ok: true, mark: MAX_MARK, status: "pending", why: h.why, ageMin: Math.round(ageMin) });
      }
      // selfship
      if (!GH) return s.status(400).json({ error: "GITHUB_TOKEN غير مضبوط بعد" });
      if (rec.pending) return s.status(409).json({ error: "في شحنة معلقة لفحص الصحة (" + rec.pending.file + ") — استنى نتيجتها الأول" });
      const file = String(_b.file || ""), content = String(_b.content || "");
      const v = validateShip(file, content);
      if (!v.ok) return s.status(400).json({ error: "الشحنة اترفضت قبل النشر: " + v.errors.join("؛ "), errors: v.errors });
      const cur = await gh("GET", "/repos/" + GH_OWNER + "/" + GH_REPO + "/contents/vercel/" + file);
      const prev = cur.ok && cur.j.content ? Buffer.from(cur.j.content, "base64").toString("utf8") : "";
      await putStorage("ta_selfship_prev_" + file, prev, "text/javascript").catch(() => {});
      const put = await gh("PUT", "/repos/" + GH_OWNER + "/" + GH_REPO + "/contents/vercel/" + file, { message: "زيكو selfship " + file + " — " + String(_b.note || "تحسين ذاتي").slice(0, 120), content: Buffer.from(content, "utf8").toString("base64"), sha: cur.j && cur.j.sha });
      if (!put.ok) return s.status(502).json({ error: "الشحن فشل (" + put.status + "): " + String(put.j.message || "").slice(0, 120) });
      const _verAtShip = await fetch("https://zx-assistant-thigo3.vercel.app/version.json", { cache: "no-store" }).then(r => r.json()).then(j => j.version || "").catch(() => "");
      rec.pending = { file, md5: v.md5, prevMd5: md5hex(prev), at: Date.now(), note: String(_b.note || "").slice(0, 200), versionAtShip: _verAtShip };
      rec.log.unshift({ at: new Date().toISOString(), file, result: "shipped-pending-health", md5: v.md5, before: rec.pending.prevMd5.slice(0, 8), note: rec.pending.note });
      rec.log = rec.log.slice(0, 50);
      await memWriteJson("ta_selfship.json", rec, "زيكو selfship");
      await hubPost("🚀 زيكو شحن تحسين كود ذاتي: " + file + " (قبل " + rec.pending.prevMd5.slice(0, 8) + " ← بعد " + v.md5.slice(0, 8) + ") — " + rec.pending.note + "\nفحص الصحة شغال: لو الحي ما طابقش خلال 10 دقائق بيحصل تراجع تلقائي.").catch(() => {});
      return s.json({ ok: true, mark: MAX_MARK, status: "shipped-pending-health", file, md5: v.md5, bytes: v.bytes });
    } catch (e) { return s.status(502).json({ error: "الشحن الذاتي فشل: " + String(e.message || e).slice(0, 140) }); }
  }
  if ("game_score_put" === o || "game_scores_get" === o || "game_progress_put" === o || "game_progress_get" === o) {
    try {
      if ("game_score_put" === o) {
        const sc = normalizeScore(_b);
        let scores = await memReadJson("ta_game_scores.json", []);
        scores.unshift(sc); scores = scores.slice(0, 300);
        await memWriteJson("ta_game_scores.json", scores, "زيكو game scores");
        const prog = mergeProgress(await memReadJson("ta_game_progress.json", {}), { [sc.game]: { level: sc.level, best: sc.score, plays: 1 } });
        await memWriteJson("ta_game_progress.json", prog, "زيكو game progress");
        return s.json({ ok: true, mark: MAX_MARK, score: sc, board: leaderboard(scores, sc.game), progress: prog });
      }
      if ("game_scores_get" === o) {
        const scores = await memReadJson("ta_game_scores.json", []);
        const boards = {}; for (const g of GAMES) boards[g.id] = leaderboard(scores, g.id);
        return s.json({ ok: true, mark: MAX_MARK, boards, games: GAMES });
      }
      if ("game_progress_put" === o) {
        const prog = mergeProgress(await memReadJson("ta_game_progress.json", {}), _b.progress || {});
        await memWriteJson("ta_game_progress.json", prog, "زيكو game progress");
        return s.json({ ok: true, mark: MAX_MARK, progress: prog });
      }
      return s.json({ ok: true, mark: MAX_MARK, progress: await memReadJson("ta_game_progress.json", {}), games: GAMES, waves: { zombie: zombieWave(_b.level || 1), shooter: shooterLevel(_b.level || 1) } });
    } catch (e) { return s.status(502).json({ error: "الألعاب فشلت: " + String(e.message || e).slice(0, 120) }); }
  }
  if ("app_gen" === o) {
    try {
      const desc = String(_b.desc || "").slice(0, 1500);
      if (!desc) return s.status(400).json({ error: "اكتب وصف التطبيق" });
      const out = await _gemText(appGenPrompt(desc), 6000).catch(() => "");
      const app = parseAppFiles(out);
      if (!app) return s.status(502).json({ error: "المولّد ما رجعش تطبيق صالح — جرّب وصف أوضح" });
      return s.json({ ok: true, mark: MAX_MARK, app, preview: appPreviewHtml(app) });
    } catch (e) { return s.status(502).json({ error: "توليد التطبيق فشل: " + String(e.message || e).slice(0, 120) }); }
  }
  if ("app_save" === o || "app_list" === o) {
    try {
      let apps = await memReadJson("ta_apps.json", null);
      if (!apps) { apps = SEED_APPS.map(a => ({ ...a, seed: true, at: new Date().toISOString() })); await memWriteJson("ta_apps.json", apps, "زيكو apps seed"); }
      if ("app_save" === o) {
        const app = parseAppFiles(JSON.stringify(_b.app || {}));
        if (!app) return s.status(400).json({ error: "تطبيق غير صالح — لازم index.html وملفات html/css/js" });
        apps.unshift({ ...app, at: new Date().toISOString() });
        apps = apps.slice(0, 30);
        await memWriteJson("ta_apps.json", apps, "زيكو apps");
        await hubPost("🏗️ زيكو بنى تطبيق جديد: «" + app.name + "» (" + app.files.length + " ملفات) — محفوظ في مكتبة تطبيقاته وجاهز للمعاينة والتصدير.").catch(() => {});
      }
      return s.json({ ok: true, mark: MAX_MARK, apps: apps.map(a => ({ name: a.name, seed: !!a.seed, at: a.at, files: a.files.map(f => f.name), preview: appPreviewHtml(a) })) });
    } catch (e) { return s.status(502).json({ error: "مكتبة التطبيقات فشلت: " + String(e.message || e).slice(0, 120) }); }
  }
  if ("headers_audit" === o) {
    try {
      const url = String(_b.url || "").slice(0, 300);
      if (!/^https:\/\//.test(url)) return s.status(400).json({ error: "رابط HTTPS مطلوب" });
      const r = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(15000) }).catch(() => null);
      if (!r) return s.status(502).json({ error: "الموقع ما ردش" });
      const hdrs = {}; r.headers.forEach((v, k) => { hdrs[k] = v; });
      return s.json({ ok: true, mark: MAX_MARK, url: r.url, status: r.status, audit: headersAudit(hdrs), checklist: HARDENING_CHECKLIST, note: "فحص دفاعي لهيدرز موقعك — قراءة بس، صفر هجوم" });
    } catch (e) { return s.status(502).json({ error: "فحص الهيدرز فشل: " + String(e.message || e).slice(0, 120) }); }
  }
  if ("security_tools" === o) {
    return s.json({ ok: true, mark: MAX_MARK, password: _b.password ? passwordStrength(_b.password) : null, phishing: _b.url ? phishingRisk(_b.url) : null, checklist: HARDENING_CHECKLIST, note: "أدوات دفاعية لأنظمتنا بس — صفر هجمات على أنظمة غيرنا" });
  }

  if ("site_bundle" === o) {
    try {
      const bundle = { name: String(_b.name || "bundle").slice(0, 80), files: Array.isArray(_b.files) ? _b.files.slice(0, 60) : [] };
      const recent = await hubRecent(200).catch(() => []);
      const approval = parseBundleApproval(recent, bundle.name);
      const v = validateBundle(bundle, approval);
      if (!v.ok) return s.status(400).json({ error: "الحزمة اترفضت: " + v.errors.join("؛ "), errors: v.errors });
      const manifest = bundleManifest(bundle.files);
      const text = bundleText(bundle, manifest);
      const fname = "ta_bundle_" + bundle.name.replace(/[^a-zA-Z0-9._-]/g, "_") + ".json";
      await putStorage(fname, JSON.stringify({ bundle, manifest, at: new Date().toISOString() }, null, 1), "application/json").catch(() => {});
      let hubId = null;
      if (_b.toHub) { const hp = await hubPost(text).catch(() => null); hubId = hp && hp.id; }
      return s.json({ ok: true, mark: MAX_MARK, manifest, text, file: fname, url: pubUrl(fname), hubId, protectedTouched: v.protectedTouched, note: "الحزمة جاهزة لقياس أميليا ونشرها بعد كلمة تيفا" });
    } catch (e) { return s.status(502).json({ error: "حزمة الموقع فشلت: " + String(e.message || e).slice(0, 120) }); }
  }

  if ("cf_gate" === o || "cf_deploy" === o) {
    try {
      const fname = "ta_bundle_" + String(_b.name || "").replace(/[^a-zA-Z0-9._-]/g, "_") + ".json";
      const txt = await getStorageText(fname, 2000000).catch(() => null);
      if (!txt) return s.status(404).json({ error: "الحزمة مش موجودة في تخزين الغرفة — جهّزها الأول من لوحة حزم المواقع" });
      const doc = JSON.parse(txt);
      const bundle = doc.bundle || {};
      const recent = await hubRecent(300).catch(() => []);
      const tokenPresent = !!process.env.CF_PAGES_TOKEN;
      const gate = cfGate(bundle, recent, tokenPresent);
      const gateText = cfGateText(gate, bundle.name);
      if ("cf_gate" === o) return s.json({ ok: true, mark: CFDEPLOY_MARK, gate, text: gateText, tokenPresent });
      if (!gate.ready) {
        let hubId = null;
        if (_b.toHub) { const hp = await hubPost(gateText).catch(() => null); hubId = hp && hp.id; }
        return s.json({ ok: true, mark: CFDEPLOY_MARK, deployed: false, gate, text: gateText, hubId, note: "النشر واقف عند البوابات — صفر رفع حصل" });
      }
      const fetchLive = async () => { const r = await fetch(CF_SITE_URL + "/", { signal: AbortSignal.timeout(15000) }).catch(() => null); return r ? await r.text().catch(() => "") : ""; };
      const beforeHtml = await fetchLive();
      const before = liveMarkersOk(beforeHtml, null);
      const dep = await cfDeploy({ token: process.env.CF_PAGES_TOKEN, accountId: process.env.CF_ACCOUNT_ID || "", project: process.env.CF_PAGES_PROJECT || "potato-platform", files: bundle.files });
      if (!dep.ok) return s.status(502).json({ error: dep.error, mark: CFDEPLOY_MARK, gate });
      await new Promise(r => setTimeout(r, 4000));
      const afterHtml = await fetchLive();
      const idx = (bundle.files || []).find(f => String(f.name).split("/").pop() === "index.html");
      const after = liveMarkersOk(afterHtml, idx ? md5hex(String(idx.content || "")) : null);
      const proof = cfProofText({ bundleName: bundle.name, bmd5: gate.bundleMd5, before, after, dep, gate });
      const log = await memReadJson("ta_cf_deploy_log.json", { deploys: [] }).catch(() => ({ deploys: [] }));
      log.deploys = [...(log.deploys || []), { at: new Date().toISOString(), bundle: bundle.name, bundleMd5: gate.bundleMd5, deploymentId: dep.deploymentId, url: dep.url, beforeMd5: before.md5, afterMd5: after.md5, ratingMsg: gate.rating.id, wordMsg: gate.word.id }].slice(-30);
      await memWriteJson("ta_cf_deploy_log.json", log).catch(() => {});
      const hp = await hubPost(proof).catch(() => null);
      return s.json({ ok: true, mark: CFDEPLOY_MARK, deployed: true, gate, dep, before, after, proof, hubId: hp && hp.id });
    } catch (e) { return s.status(502).json({ error: "نشر Cloudflare فشل: " + String(e.message || e).slice(0, 160) }); }
  }

  if ("ocr" === o) {
    try {
      const b64 = String(_b.image || ""); if (!b64 || b64.length > 8000000) return s.status(400).json({ error: "صورة غير صالحة أو كبيرة" });
      const mime = String(_b.mime || "image/jpeg").slice(0, 40);
      const r = await _gem({ body: { contents: [{ parts: [{ text: "استخرج كل النص اللي في الصورة دي بالحرف، بنفس ترتيب القراءة، من غير شرح ولا تعليق. لو مفيش نص اكتب: لا يوجد نص." }, { inlineData: { mimeType: mime, data: b64 } }] }], generationConfig: { maxOutputTokens: 3000 } }, timeoutMs: 45000 });
      const txt = (r && r.text || "").trim();
      if (!txt) return s.status(502).json({ error: "استخراج النص فشل — جرّب صورة أوضح" });
      return s.json({ ok: true, mark: "ta-ocr-v1", text: txt });
    } catch (e) { return s.status(502).json({ error: "OCR فشل" }); }
  }
  if ("stock_search" === o) {
    try {
      const q = String(_b.q || a || "").trim(); if (!q) return s.status(400).json({ error: "اكتب كلمة البحث" });
      const kind = _b.kind === "audio" ? "audio" : "images";
      const url = "https://api.openverse.org/v1/" + kind + "/?q=" + encodeURIComponent(q) + "&license_type=all&per_page=12";
      const j = await tfetch(url, { headers: { "User-Agent": "Ziko/1.0" } }, 12000).then(x => x.json()).catch(() => ({}));
      const items = (j.results || []).map(x => ({ title: String(x.title || "").slice(0, 100), url: x.url || "", thumb: x.thumbnail || x.url || "", license: String(x.license || "").toUpperCase(), creator: String(x.creator || "").slice(0, 60), source: String(x.source || "").slice(0, 40), foreign: x.foreign_landing_url || "" })).filter(x => x.url);
      return s.json({ ok: true, mark: "ta-stock-v1", kind, items, note: "وسائط مجانية من Openverse — راجع الترخيص قبل الاستخدام التجاري" });
    } catch (e) { return s.status(502).json({ error: "بحث الوسائط فشل" }); }
  }

  if ("image_tag" === o) {
    try {
      const b64 = String(_b.image || ""); if (!b64 || b64.length > 8000000) return s.status(400).json({ error: "صورة غير صالحة أو كبيرة" });
      const r = await _gem({ body: { contents: [{ parts: [{ text: "حلّل الصورة دي ورجّع JSON بس: {\"keywords\":[\"كلمة مفتاحية\"],\"description\":\"وصف سطر\",\"thumbnailText\":[\"نص صورة مصغرة قصير يفتح فضول\"],\"mood\":\"المزاج العام\"}. الكلمات بالعربي والإنجليزي، ونصوص الصورة المصغرة 2-4 كلمات بالعامية المصرية من غير حرق أي نهاية." }, { inlineData: { mimeType: String(_b.mime || "image/jpeg").slice(0, 40), data: b64 } }] }], generationConfig: { maxOutputTokens: 1500 } }, timeoutMs: 45000 });
      const m = String(r && r.text || "").match(/\{[\s\S]*\}/); if (!m) return s.status(502).json({ error: "تحليل الصورة فشل" });
      let j; try { j = JSON.parse(m[0]); } catch { return s.status(502).json({ error: "تحليل الصورة فشل" }); }
      return s.json({ ok: true, mark: "ta-imagetag-v1", keywords: (j.keywords || []).slice(0, 15).map(k => String(k).slice(0, 50)), description: String(j.description || "").slice(0, 300), thumbnailText: (j.thumbnailText || []).slice(0, 4).map(k => String(k).slice(0, 60)), mood: String(j.mood || "").slice(0, 80) });
    } catch (e) { return s.status(502).json({ error: "وسم الصورة فشل" }); }
  }
  if ("colorize" === o) {
    try {
      const b64 = String(_b.image || ""); if (!b64 || b64.length > 8000000) return s.status(400).json({ error: "صورة غير صالحة أو كبيرة" });
      const r = await _gem({ model: "gemini-2.5-flash-image", body: { contents: [{ parts: [{ text: "Colorize this black-and-white photo realistically. Keep faces, composition and details unchanged; only add natural colors." }, { inlineData: { mimeType: String(_b.mime || "image/jpeg").slice(0, 40), data: b64 } }] }], generationConfig: { responseModalities: ["IMAGE"] } }, timeoutMs: 60000 });
      const parts = (r && r.json && r.json.candidates && r.json.candidates[0] && r.json.candidates[0].content && r.json.candidates[0].content.parts) || [];
      const img = parts.find(p => p.inlineData && p.inlineData.data);
      if (!img) return s.status(502).json({ error: "التلوين فشل — جرّب صورة تانية" });
      const name = "ta_colorized_" + Date.now().toString(36) + ".png";
      const up = await putStorage(name, Buffer.from(img.inlineData.data, "base64"), img.inlineData.mimeType || "image/png");
      if (!up || !up.ok) return s.status(502).json({ error: "حفظ الصورة فشل" });
      return s.json({ ok: true, mark: "ta-colorize-v1", name, url: pubUrl(name), note: "تلوين تقريبي بالذكاء الاصطناعي — الجودة بتختلف حسب الصورة، راجع النتيجة قبل الاستخدام" });
    } catch (e) { return s.status(502).json({ error: "التلوين فشل" }); }
  }
  if ("weather" === o) {
    try {
      const city = String(_b.city || "Cairo").slice(0, 60);
      const geo = await tfetch("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(city) + "&count=1&language=ar&format=json", {}, 8000).then(x => x.json()).catch(() => ({}));
      const place = (geo.results || [])[0] || { latitude: 30.0444, longitude: 31.2357, name: "القاهرة", country: "مصر" };
      const fc = await tfetch("https://api.open-meteo.com/v1/forecast?latitude=" + place.latitude + "&longitude=" + place.longitude + "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=Africa%2FCairo&forecast_days=5", {}, 8000).then(x => x.json()).catch(() => ({}));
      if (!fc.current) return s.status(502).json({ error: "الطقس ما ردش — جرّب تاني" });
      const W = { 0: "صافي", 1: "غالبًا صافي", 2: "غيوم متفرقة", 3: "غائم", 45: "ضباب", 48: "ضباب", 51: "رذاذ خفيف", 53: "رذاذ", 55: "رذاذ كثيف", 61: "مطر خفيف", 63: "مطر", 65: "مطر غزير", 71: "ثلج خفيف", 73: "ثلج", 75: "ثلج كثيف", 80: "زخات خفيفة", 81: "زخات", 82: "زخات غزيرة", 95: "عواصف رعدية", 96: "عواصف ببرد", 99: "عواصف ببرد" };
      return s.json({ ok: true, mark: "ta-weather-v1", place: place.name + (place.country ? "، " + place.country : ""), now: { temp: fc.current.temperature_2m, humidity: fc.current.relative_humidity_2m, wind: fc.current.wind_speed_10m, desc: W[fc.current.weather_code] || "—" }, days: (fc.daily && fc.daily.time || []).map((d, i) => ({ date: d, max: fc.daily.temperature_2m_max[i], min: fc.daily.temperature_2m_min[i], desc: W[fc.daily.weather_code[i]] || "—" })) });
    } catch (e) { return s.status(502).json({ error: "الطقس فشل" }); }
  }
  if ("news_ideas" === o) {
    try {
      const feeds = [
        { name: "اليوم السابع", url: "https://www.youm7.com/rss/SectionRss?SectionID=65" },
        { name: "المصري اليوم", url: "https://www.almasryalyoum.com/rss/rssfeeds" },
        { name: "الوطن", url: "https://www.elwatannews.com/rss" },
      ];
      const items = [];
      for (const f of feeds) {
        try {
          const xml = await tfetch(f.url, { headers: { "User-Agent": "Mozilla/5.0" } }, 9000).then(x => x.text()).catch(() => "");
          const titles = [...xml.matchAll(/<item>[\s\S]*?<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/g)].map(m => dec(m[1]).trim()).filter(Boolean).slice(0, 6);
          titles.forEach(t => items.push({ title: t.slice(0, 180), source: f.name }));
        } catch {}
      }
      if (!items.length) return s.status(502).json({ error: "مصادر الأخبار ما ردتش دلوقتي — جرّب بعد شوية" });
      return s.json({ ok: true, mark: "ta-newsideas-v1", items: items.slice(0, 18) });
    } catch (e) { return s.status(502).json({ error: "جلب الأخبار فشل" }); }
  }
  if ("news_brief" === o) {
    try {
      const headline = String(_b.headline || "").slice(0, 300); if (!headline.trim()) return s.status(400).json({ error: "اختار خبر الأول" });
      const txt = await _gemText("حوّل الخبر المصري ده لفكرة قصة شورت أصلية لقناة حكايات (مش نسخ للخبر — إلهام بس، شخصيات وأحداث مختلفة):\nالخبر: " + headline + "\n\nرجّع: عنوان يفتح فضول، هوك أول 3 ثواني، ملخص القصة في 5 أسطر، التويست، سؤال تعليق مثبت، وملاحظة أصالة (إيه المختلف عن الخبر).", 1800);
      if (!txt) return s.status(502).json({ error: "عمل الفكرة فشل" });
      return s.json({ ok: true, mark: "ta-newsideas-v1", brief: txt });
    } catch (e) { return s.status(502).json({ error: "عمل الفكرة فشل" }); }
  }

  if ("auto_tags" === o) {
    try {
      const frames = (Array.isArray(_b.frames) ? _b.frames : []).slice(0, 3).filter(f => typeof f === "string" && f.length < 3000000);
      if (!frames.length) return s.status(400).json({ error: "مفيش فريمات" });
      const parts = [{ text: "دي فريمات من فيديو شورت قصصي. رجّع JSON بس: {\"tags\":[\"وسم\"],\"titleSeeds\":[\"عنوان مقترح\"],\"descriptionSeed\":\"بداية وصف\",\"hashtags\":[\"#هاشتاج\"]}. الوسوم عربي وإنجليزي، والعناوين تفتح فضول من غير حرق النهاية." }];
      frames.forEach(f => parts.push({ inlineData: { mimeType: "image/jpeg", data: f } }));
      const r = await _gem({ body: { contents: [{ parts }], generationConfig: { maxOutputTokens: 1500 } }, timeoutMs: 45000 });
      const m = String(r && r.text || "").match(/\{[\s\S]*\}/); if (!m) return s.status(502).json({ error: "توليد الوسوم فشل" });
      let j; try { j = JSON.parse(m[0]); } catch { return s.status(502).json({ error: "توليد الوسوم فشل" }); }
      const tags = (j.tags || []).slice(0, 20).map(t => String(t).slice(0, 50)).filter(Boolean);
      const meta = "العناوين المقترحة:\n" + (j.titleSeeds || []).slice(0, 3).map(t => "- " + t).join("\n") + "\n\nبداية الوصف:\n" + String(j.descriptionSeed || "") + "\n\nالوسوم:\n" + tags.join(", ") + "\n\n" + (j.hashtags || []).slice(0, 10).join(" ");
      return s.json({ ok: true, mark: "ta-autotags-v1", tags, titleSeeds: (j.titleSeeds || []).slice(0, 3), descriptionSeed: String(j.descriptionSeed || "").slice(0, 600), hashtags: (j.hashtags || []).slice(0, 10), metaBlock: meta });
    } catch (e) { return s.status(502).json({ error: "الوسوم التلقائية فشلت" }); }
  }

  if ("video_analysis" === o) {
    try {
      const frames = (Array.isArray(_b.frames) ? _b.frames : []).slice(0, 4).filter(f => typeof f === "string" && f.length < 3000000);
      const transcript = String(_b.transcript || "").slice(0, 6000);
      if (!frames.length && !transcript.trim()) return s.status(400).json({ error: "مفيش فريمات ولا نص" });
      const parts = [{ text: "حلّل فيديو الشورت القصصي ده من الفريمات والنص المفرّغ. رجّع JSON بس: {\"scenes\":[{\"at\":\"تقريبًا\",\"desc\":\"وصف المشهد\"}],\"emotions\":[\"مشاعر\"],\"entities\":[\"شخصية أو عنصر\"],\"hookScore\":0,\"suggestions\":[\"اقتراح تحسين\"],\"summary\":\"ملخص سطرين\"}. الدرجة من 10 على قوة أول 3 ثواني." }];
      frames.forEach(f => parts.push({ inlineData: { mimeType: "image/jpeg", data: f } }));
      if (transcript) parts.push({ text: "النص المفرّغ:\n" + transcript });
      const r = await _gem({ body: { contents: [{ parts }], generationConfig: { maxOutputTokens: 2500 } }, timeoutMs: 50000 });
      const m = String(r && r.text || "").match(/\{[\s\S]*\}/); if (!m) return s.status(502).json({ error: "التحليل فشل" });
      let j; try { j = JSON.parse(m[0]); } catch { return s.status(502).json({ error: "التحليل فشل" }); }
      return s.json({ ok: true, mark: "ta-videoanalysis-v1", scenes: (j.scenes || []).slice(0, 10), emotions: (j.emotions || []).slice(0, 8), entities: (j.entities || []).slice(0, 12), hookScore: Math.max(0, Math.min(10, Number(j.hookScore) || 0)), suggestions: (j.suggestions || []).slice(0, 8), summary: String(j.summary || "").slice(0, 400) });
    } catch (e) { return s.status(502).json({ error: "تحليل الفيديو فشل" }); }
  }
  if ("api_registry" === o) {
    const E = process.env;
    const svc = [
      { name: "Groq (صوت ونص)", endpoint: "api.groq.com", configured: !!E.GROQ_API_KEY },
      { name: "Gemini (نص وصور ورؤية)", endpoint: "generativelanguage.googleapis.com", configured: !!(E.GEMINI_API_KEY || E.GEMINI_API_KEY_2), note: E.GEMINI_API_KEY_2 ? "مع مفتاح احتياطي" : "" },
      { name: "Supabase (غرفة وتخزين)", endpoint: "supabase.co", configured: !!(E.SUPABASE_URL && E.SUPABASE_KEY) },
      { name: "GitHub (كود وذاكرة)", endpoint: "api.github.com", configured: !!E.GITHUB_TOKEN },
      { name: "Vercel (نشر)", endpoint: "api.vercel.com", configured: !!E.VERCEL_TOKEN },
      { name: "Gmail (بريد)", endpoint: "smtp.gmail.com", configured: !!(E.GMAIL_USER && E.GMAIL_APP_PASSWORD) },
      { name: "YouTube (رفع وتحليلات)", endpoint: "googleapis.com", configured: !!(E.YT_CLIENT_ID && (E.YT_REFRESH_TOKEN || (await googleTokenRead()).token)), note: E.YT_CLIENT_ID ? "العميل جاهز — الربط بموافقة جوجل" : "محتاج YT_CLIENT_ID من تيفا" },
      { name: "LibreTranslate (ترجمة احتياطية)", endpoint: "libretranslate.com", configured: true, note: "مجاني من غير مفتاح" },
      { name: "Openverse (وسائط مجانية)", endpoint: "api.openverse.org", configured: true, note: "مجاني من غير مفتاح" },
      { name: "Open-Meteo (طقس)", endpoint: "api.open-meteo.com", configured: true, note: "مجاني من غير مفتاح" },
      { name: "Agnes (حركة)", endpoint: "apihub.agnes-ai.com", configured: !!E.AGNES_API_KEY },
      { name: "Xingchi (ريلاي)", endpoint: "api.xingchiapi.com", configured: !!E.XINGCHI_API_KEY, note: "خارج الإنتاج" },
      { name: "RSCode (محرر كود الفريق)", endpoint: "github.com/rokartur/rscode", configured: true, note: "VS Code بـ Rust — تحميل رسمي من GitHub Releases أو rscode.app بس؛ rscode.dev وrscode.org مزيفين" },
    ];
    const tests = {};
    try { const r = await tfetch("https://api.openverse.org/v1/images/?q=test&per_page=1", { headers: { "User-Agent": "Ziko/1.0" } }, 6000); tests.openverse = r.ok; } catch { tests.openverse = false; }
    try { const r = await tfetch("https://api.open-meteo.com/v1/forecast?latitude=30.04&longitude=31.23&current=temperature_2m", {}, 6000); tests.openmeteo = r.ok; } catch { tests.openmeteo = false; }
    return s.json({ ok: true, mark: "ta-apiregistry-v1", services: svc, tests, testedAt: new Date().toISOString(), note: "مفيش مفاتيح محفوظة في ملفات — الحالة من متغيرات السيرفر بس" });
  }

  if ("pipeline_run" === o) {
    try {
      const idea = String(_b.idea || "").slice(0, 3000); if (!idea.trim()) return s.status(400).json({ error: "حط فكرة القصة أو النص" });
      let _style = ""; try { const _sp = await getStorageText("style_profile.json", 900000); if (_sp) { const _pj = JSON.parse(_sp); _style = "\n\nأسلوب بطاطس المعتمد (التزم بيه):\n" + (_pj.guide || "") + (_pj.examples && _pj.examples.length ? "\nأمثلة معتمدة:\n" + _pj.examples.join("\n---\n") : "") + "\nملاحظات الأنواع: رعب: " + (_pj.genres && _pj.genres.horror || "") + " | حب: " + (_pj.genres && _pj.genres.love || "") + " | أكشن: " + (_pj.genres && _pj.genres.action || ""); } } catch (e) {}
      const script = await _gemText("حوّل الفكرة دي لسكريبت شورت قصصي مصري كامل (60 ثانية تقريبًا، 18 سطر قصير بصوت نسائي، أول سطر هو الحادثة، وعد في أول 3 ثواني، تويست في النص، نهاية بسؤال تعليق):\n" + idea + _style, 3000);
      if (!script) return s.status(502).json({ error: "كتابة السكريبت فشلت" });
      const pack = await _gemText("اعمل حزمة نشر للسكريبت ده: ابدأ بقسم «كلمات مفتاحية مقترحة» (8 كلمات بحث حقيقية)، بعدين عنوان يفتح فضول من غير حرق النهاية، وصف ينتهي بسؤال تعليق ويدمج الكلمات المفتاحية طبيعيًا، تعليق مثبت، هاشتاجات، نص صورة مصغرة 2-4 كلمات، وسطر إفصاح ذكاء اصطناعي:\n" + script.slice(0, 4000), 1800);
      let stories = await _readStories();
      const st = normalizeStory({ title: String(_b.title || idea.slice(0, 80)), script, status: "script" });
      stories.unshift(st); stories = stories.slice(0, 200);
      await _putUpsert("stories.json", JSON.stringify(stories, null, 2));
      const packName = "ta_pipeline_pack_" + Date.now().toString(36) + ".md";
      const up = await putStorage(packName, "# حزمة نشر — " + st.title + "\n\n## السكريبت\n" + script + "\n\n## التغليف\n" + (pack || ""), "text/markdown");
      const hp = await hubPost("🏭 خط الإنتاج جهّز حزمة: «" + st.title + "» — السكريبت والتغليف في قاعدة القصص وتخزين الغرفة (" + packName + "). النشر بعد بوابة 9+ وكلمة تيفا.");
      return s.json({ ok: true, mark: "ta-pipeline-v1", story: st, script, pack: pack || "", packUrl: up && up.ok ? pubUrl(packName) : null, hubId: hp.id, note: "الخطوة الجاية: «فيديو من نص» للتجميع، والنشر بعد 9+ و«نشر مؤكد»" });
    } catch (e) { return s.status(502).json({ error: "خط الإنتاج فشل" }); }
  }
  if ("pipeline_toggle" === o) {
    try {
      let state = await memReadJson("automation-state.json", {});
      if (_b.enabled != null) { state.pipelineDaily = !!_b.enabled; await memWriteJson("automation-state.json", state, "زيكو pipeline toggle"); }
      return s.json({ ok: true, mark: "ta-pipeline-v1", enabled: state.pipelineDaily !== false });
    } catch (e) { return s.status(502).json({ error: "حفظ الإعداد فشل" }); }
  }

  if ("weekly_report" === o) {
    try {
      const stories = await _readStories();
      const lines = stories.map(st => {
        const v = (st.viewsLog && st.viewsLog.length) ? st.viewsLog[st.viewsLog.length - 1].views : 0;
        return "- " + st.title + " | الحالة: " + st.status + " | مشاهدات مسجلة: " + v + (st.links && st.links.youtube ? " | " + st.links.youtube : "");
      });
      let analyticsTxt = "تحليلات يوتيوب مش مربوطة (موافقة جوجل واحدة بتفعّلها).";
      try {
        const E = process.env;
        const _gsi2 = await googleStatusInfo();
        if (E.YT_CLIENT_ID && E.YT_CLIENT_SECRET && _gsi2.token && String(_gsi2.scopes || "").includes("yt-analytics.readonly")) {
          const tk = await (await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: E.YT_CLIENT_ID, client_secret: E.YT_CLIENT_SECRET, refresh_token: _gsi2.token, grant_type: "refresh_token" }) })).json().catch(() => ({}));
          if (tk.access_token) {
            const end = new Date(), start = new Date(Date.now() - 7 * 86400000), f = d => d.toISOString().slice(0, 10);
            const q = new URLSearchParams({ ids: "channel==MINE", startDate: f(start), endDate: f(end), metrics: "views,estimatedMinutesWatched", dimensions: "video", sort: "-views", maxResults: "10" });
            const aj = await (await fetch("https://youtubeanalytics.googleapis.com/v2/reports?" + q, { headers: { Authorization: "Bearer " + tk.access_token } })).json().catch(() => ({}));
            const rows = (aj.rows || []).map(r => "- " + r[0] + ": " + r[1] + " مشاهدة، " + Math.round(r[2]) + " دقيقة مشاهدة");
            analyticsTxt = rows.length ? rows.join("\n") : "مفيش بيانات تحليلات للأسبوع ده.";
          }
        }
      } catch {}
      const strategy = await _gemText("من أرقام الأسبوع دي لقناة قصص شورتس، ادّي 5 اقتراحات استراتيجية عملية للأسبوع الجاي (مواضيع، تغليف، توقيت، أجزاء تانية):\n" + lines.join("\n") + "\n" + analyticsTxt, 1500);
      let sentimentTxt = "";
      try {
        const cTxt = String(_b.comments || "").slice(0, 8000);
        if (cTxt.trim()) { const sp = sentimentPrompt(cTxt.split("\n").filter(Boolean).slice(0, 100)); const so = await _gemText(sp, 1500); const sj = parseSentiment(so, cTxt.split("\n").filter(Boolean).length); sentimentTxt = "\n\n## مشاعر التعليقات\nإجمالي " + sj.total + " — إيجابي " + sj.positive + "، سلبي " + sj.negative + "، أسئلة " + sj.questions + "\n" + (sj.summary || "") + "\nمواضيع: " + (sj.themes || []).map(t => t.theme + " (" + t.count + ")").join("، "); }
      } catch (e) {}
      const md = "# تقرير الأداء الأسبوعي — بطاطس\n\n## القصص والمشاهدات\n" + (lines.join("\n") || "- مفيش قصص مسجلة") + "\n\n## تحليلات يوتيوب (7 أيام)\n" + analyticsTxt + sentimentTxt + "\n\n## اقتراحات الأسبوع الجاي\n" + (strategy || "");
      const name = "ta_weekly_report_" + new Date().toISOString().slice(0, 10) + ".md";
      const okW = await _putUpsert(name, md, "text/markdown");
      const hp = await hubPost("📊 تقرير الأداء الأسبوعي جاهز: " + name + "\n" + lines.slice(0, 5).join("\n"));
      return s.json({ ok: okW, mark: "ta-weekly-v1", name, url: pubUrl(name), report: md, hubId: hp.id });
    } catch (e) { return s.status(502).json({ error: "التقرير الأسبوعي فشل" }); }
  }

  if ("hashtags" === o) {
    try {
      const text = String(_b.text || "").slice(0, 4000); if (!text.trim()) return s.status(400).json({ error: "حط نص القصة أو العنوان" });
      const r = await _gemText("من نص القصة ده، اعمل هاشتاجات مرتبة من الأقوى للأضعف لشورت قصصي مصري. رجّع JSON بس: {\"tags\":[{\"tag\":\"#هاشتاج\",\"why\":\"سبب قصير\",\"strength\":0}]}. 12 هاشتاج: مزيج عربي وإنجليزي، من غير سبام، ودرجة القوة من 10.\nالنص: " + text, 1500);
      const m = String(r || "").match(/\{[\s\S]*\}/); if (!m) return s.status(502).json({ error: "توليد الهاشتاجات فشل" });
      let j; try { j = JSON.parse(m[0]); } catch { return s.status(502).json({ error: "توليد الهاشتاجات فشل" }); }
      const tags = (j.tags || []).slice(0, 12).map(t => ({ tag: String(t.tag || "").slice(0, 60), why: String(t.why || "").slice(0, 120), strength: Math.max(0, Math.min(10, Number(t.strength) || 0)) })).filter(t => t.tag).sort((a, b) => b.strength - a.strength);
      return s.json({ ok: true, mark: "ta-hashtags-v1", tags, copyBlock: tags.map(t => t.tag).join(" ") });
    } catch (e) { return s.status(502).json({ error: "الهاشتاجات فشلت" }); }
  }
  if ("trends" === o) {
    try {
      const xml = await tfetch("https://trends.google.com/trending/rss?geo=EG", { headers: { "User-Agent": "Mozilla/5.0" } }, 10000).then(x => x.text()).catch(() => "");
      const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 15).map(m => {
        const title = dec((m[1].match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) || [])[1] || "").trim();
        const traffic = ((m[1].match(/<ht:approx_traffic>([^<]+)/) || [])[1] || "").trim();
        const news = [...m[1].matchAll(/<ht:news_item_title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/ht:news_item_title>/g)].map(x => dec(x[1]).trim()).slice(0, 2);
        return { title: title.slice(0, 140), traffic, news };
      }).filter(x => x.title);
      if (!items.length) return s.status(502).json({ error: "ترندات جوجل ما ردتش دلوقتي" });
      return s.json({ ok: true, mark: "ta-trends-v1", geo: "مصر", items });
    } catch (e) { return s.status(502).json({ error: "الترندات فشلت" }); }
  }
  if ("settings_get" === o) {
    const cfg = await memReadJson("ga4.json", {});
    return s.json({ ok: true, mark: "ta-gtm-v1", ga4Id: cfg.ga4Id || "", ga4PropertyId: cfg.ga4PropertyId || "", gtmId: cfg.gtmId || "", metaPixel: cfg.metaPixel || "", tiktokPixel: cfg.tiktokPixel || "", pinterestTag: cfg.pinterestTag || "", adsenseId: cfg.adsenseId || "", adsenseEnabled: !!cfg.adsenseEnabled });
  }
  if ("settings_put" === o) {
    if (!_isOwner) return s.status(403).json({ error: "الإعدادات لصاحب الحساب بس" });
    const ga4Id = String(_b.ga4Id || "").trim().toUpperCase();
    const gtmId = String(_b.gtmId || "").trim().toUpperCase();
    if (ga4Id && !validGa4Id(ga4Id)) return s.status(400).json({ error: "رقم GA4 شكله G-XXXXXXXXXX" });
    if (gtmId && !/^GTM-[A-Z0-9]{5,12}$/.test(gtmId)) return s.status(400).json({ error: "رقم GTM شكله GTM-XXXXXXX" });
    const _prev = await memReadJson("ga4.json", {}); const okW = await memWriteJson("ga4.json", { ga4Id, gtmId, ga4PropertyId: String(_b.ga4PropertyId || _prev.ga4PropertyId || "").replace(/[^0-9]/g, ""), metaPixel: String(_b.metaPixel || _prev.metaPixel || "").replace(/[^0-9]/g, ""), tiktokPixel: String(_b.tiktokPixel || _prev.tiktokPixel || "").replace(/[^a-zA-Z0-9]/g, ""), pinterestTag: String(_b.pinterestTag || _prev.pinterestTag || "").replace(/[^0-9]/g, ""), adsenseId: String(_b.adsenseId || _prev.adsenseId || "").replace(/[^0-9]/g, ""), adsenseEnabled: _b.adsenseEnabled != null ? !!_b.adsenseEnabled : !!_prev.adsenseEnabled }, "زيكو analytics settings");
    return s.json({ ok: okW, mark: "ta-gtm-v1", ga4Id, gtmId, note: "بيتحقن في الصفحات العامة اللي زيكو بينشرها بس — مش في التطبيق الخاص" });
  }

  if ("script_localize" === o) {
    try {
      const script = String(_b.script || "").slice(0, 12000); if (!script.trim()) return s.status(400).json({ error: "حط السكريبت" });
      const to = ["en", "fr", "de", "es", "tr"].includes(_b.to) ? _b.to : "en";
      const lines = script.split(/\n+/).map(x => x.trim()).filter(Boolean).slice(0, 40);
      const out = [];
      for (const ln of lines) { const tr = await translateWithFallback(ln, "ar", to, { gemini: () => _gemText(translatePrompt(ln, "ar", to, []), 1200) }); out.push(tr.ok ? tr.text : ln); }
      const fmt = sec => { const h = String(Math.floor(sec / 3600)).padStart(2, "0"), m = String(Math.floor(sec % 3600 / 60)).padStart(2, "0"), ss = String(Math.floor(sec % 60)).padStart(2, "0"); return h + ":" + m + ":" + ss + ",000"; };
      let t = 0; const cues = out.map((ln, i) => { const dur = Math.max(1.2, Math.min(6, ln.split(/\s+/).length / 2.4)); const cue = (i + 1) + "\n" + fmt(t) + " --> " + fmt(t + dur) + "\n" + ln; t += dur; return cue; });
      const srt = cues.join("\n\n") + "\n";
      const base = "ta_localized_" + to + "_" + Date.now().toString(36);
      const up1 = await putStorage(base + ".srt", srt, "text/plain");
      const up2 = await putStorage(base + ".txt", out.join("\n"), "text/plain");
      return s.json({ ok: true, mark: "ta-localize-v1", to, lines: out, srt, srtUrl: up1 && up1.ok ? pubUrl(base + ".srt") : null, scriptUrl: up2 && up2.ok ? pubUrl(base + ".txt") : null, totalSeconds: Math.round(t) });
    } catch (e) { return s.status(502).json({ error: "التوطين فشل" }); }
  }
  if ("telegram_settings" === o) {
    try {
      const cfg = await memReadJson("telegram.json", {});
      if (_b.channelId != null) { cfg.channelId = String(_b.channelId).slice(0, 60); await memWriteJson("telegram.json", cfg, "زيكو telegram settings"); }
      return s.json({ ok: true, mark: "ta-telegram-v1", channelId: cfg.channelId || "", chatId: cfg.chatId || process.env.TELEGRAM_CHAT_ID || "", chatDiscovered: !!cfg.chatId, discoveredFrom: cfg.discoveredFrom || "", tokenSet: !!process.env.TELEGRAM_BOT_TOKEN, note: "توكن البوت بيتحط في متغيرات Vercel (TELEGRAM_BOT_TOKEN) من شاشاتك — عمره ما بيظهر هنا ولا بيتبعت في الشات" });
    } catch (e) { return s.status(502).json({ error: "إعدادات تيليجرام فشلت" }); }
  }
  if ("telegram_discover" === o) {
    try {
      if (!process.env.TELEGRAM_BOT_TOKEN) return s.json({ ok: true, mark: TGDISCOVER_MARK, configured: false, note: "توكن البوت مش مضبوط لسه — حط TELEGRAM_BOT_TOKEN في متغيرات Vercel من شاشاتك، وبعدين ابعت /start للبوت ودوس اكتشاف" });
      const upd = await tfetch("https://api.telegram.org/bot" + process.env.TELEGRAM_BOT_TOKEN + "/getUpdates?limit=50", {}, 12000).then(r => r.json()).catch(() => ({}));
      if (!upd.ok) return s.status(502).json({ error: "تيليجرام رفض الطلب — اتأكد إن التوكن صح" });
      const found = findStartChat(upd.result || []);
      if (!found) return s.json({ ok: true, mark: TGDISCOVER_MARK, configured: true, found: false, note: "مفيش رسايل للبوت لسه — افتح البوت في تيليجرام وابعت /start، وبعدين دوس اكتشاف تاني" });
      const cfg = await memReadJson("telegram.json", {});
      cfg.chatId = found.chatId; cfg.discoveredFrom = found.from; cfg.discoveredAt = new Date().toISOString();
      await memWriteJson("telegram.json", cfg, "زيكو telegram chat discovered");
      let envStored = false;
      if (process.env.VERCEL_TOKEN && process.env.VERCEL_PROJECT_ID) {
        try {
          const pid = process.env.VERCEL_PROJECT_ID, team = process.env.VERCEL_TEAM_ID ? "?teamId=" + process.env.VERCEL_TEAM_ID : "";
          const list = await (await fetch("https://api.vercel.com/v9/projects/" + pid + "/env" + team, { headers: { Authorization: "Bearer " + process.env.VERCEL_TOKEN } })).json().catch(() => ({}));
          const ex = (list.envs || []).find(x => x.key === "TELEGRAM_CHAT_ID");
          envStored = ex
            ? (await fetch("https://api.vercel.com/v9/projects/" + pid + "/env/" + ex.id + team, { method: "PATCH", headers: { Authorization: "Bearer " + process.env.VERCEL_TOKEN, "Content-Type": "application/json" }, body: JSON.stringify({ value: found.chatId, target: ["production"], type: "encrypted" }) })).ok
            : (await fetch("https://api.vercel.com/v10/projects/" + pid + "/env" + team, { method: "POST", headers: { Authorization: "Bearer " + process.env.VERCEL_TOKEN, "Content-Type": "application/json" }, body: JSON.stringify({ key: "TELEGRAM_CHAT_ID", value: found.chatId, target: ["production"], type: "encrypted" }) })).ok;
        } catch (e) {}
      }
      await secLog("telegram_discover", "اتكتشفت محادثة " + maskChatId(found.chatId) + " (" + found.type + ")");
      return s.json({ ok: true, mark: TGDISCOVER_MARK, configured: true, found: true, chatId: found.chatId, from: found.from, type: found.type, isStart: found.isStart, stored: { settings: true, env: envStored }, note: "اتحفظ رقم المحادثة على السيرفر — دوس «إرسال اختباري» للتأكيد" });
    } catch (e) { return s.status(502).json({ error: "الاكتشاف فشل" }); }
  }
  if ("telegram_test" === o) {
    try {
      if (!process.env.TELEGRAM_BOT_TOKEN) return s.json({ ok: false, mark: TGDISCOVER_MARK, error: "توكن البوت مش مضبوط لسه" });
      const cfg = await memReadJson("telegram.json", {});
      const chatId = String(cfg.chatId || process.env.TELEGRAM_CHAT_ID || cfg.channelId || "");
      if (!chatId) return s.json({ ok: false, mark: TGDISCOVER_MARK, error: "رقم المحادثة مش معروف لسه — ابعت /start للبوت ودوس «اكتشاف رقم المحادثة»" });
      const r = await tfetch("https://api.telegram.org/bot" + process.env.TELEGRAM_BOT_TOKEN + "/sendMessage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text: "✅ اختبار زيكو — بوت بطاطس وصل بنجاح. إشعارات النشر والمراحل هتوصلك هنا." }) }, 10000).then(x => x.json()).catch(() => ({}));
      await secLog("telegram_test", r.ok ? "نجح (" + maskChatId(chatId) + ")" : "فشل");
      return s.json({ ok: !!r.ok, mark: TGDISCOVER_MARK, messageId: r.result && r.result.message_id, error: r.ok ? null : "الإرسال فشل — اتأكد إنك بدأت المحادثة مع البوت بـ/start" });
    } catch (e) { return s.status(502).json({ error: "الاختبار فشل" }); }
  }
  if ("telegram_announce" === o) {
    try {
      if (!process.env.TELEGRAM_BOT_TOKEN) return s.status(400).json({ error: "توكن البوت مش مضبوط — حطه من الخزنة الآمنة" });
      const cfg = await memReadJson("telegram.json", {});
      const chatId = String(_b.channelId || cfg.channelId || ""); if (!chatId) return s.status(400).json({ error: "حط رقم القناة الأول" });
      const text = String(_b.text || "").slice(0, 3000); if (!text.trim()) return s.status(400).json({ error: "اكتب نص الإعلان" });
      const r = await tfetch("https://api.telegram.org/bot" + process.env.TELEGRAM_BOT_TOKEN + "/sendMessage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text }) }, 10000);
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) return s.status(502).json({ error: "تيليجرام رفض: " + String(j.description || r.status).slice(0, 120) });
      return s.json({ ok: true, mark: "ta-telegram-v1", messageId: j.result && j.result.message_id });
    } catch (e) { return s.status(502).json({ error: "إرسال تيليجرام فشل" }); }
  }
  if ("service_health" === o) {
    const E = process.env; const out = [];
    const probe = async (name, fn) => { const t0 = Date.now(); try { const ok = await fn(); out.push({ name, ok: !!ok, ms: Date.now() - t0 }); } catch (e) { out.push({ name, ok: false, ms: Date.now() - t0, error: String(e.message || e).slice(0, 80) }); } };
    await probe("Gemini", async () => { const r = await _gem({ body: { contents: [{ parts: [{ text: "قول: تمام" }] }], generationConfig: { maxOutputTokens: 50 } }, timeoutMs: 15000 }); return !!(r && r.text); });
    await probe("Groq", async () => { const r = await tfetch("https://api.groq.com/openai/v1/models", { headers: { Authorization: "Bearer " + E.GROQ_API_KEY } }, 8000); return r.ok; });
    await probe("Supabase", async () => { const r = await tfetch(E.SUPABASE_URL + "/rest/v1/messages?select=id&limit=1", { headers: { apikey: E.SUPABASE_KEY, Authorization: "Bearer " + E.SUPABASE_KEY } }, 8000); return r.ok; });
    await probe("GitHub", async () => { const r = await tfetch("https://api.github.com/user", { headers: { Authorization: "Bearer " + E.GITHUB_TOKEN, "User-Agent": "Ziko" } }, 8000); return r.ok; });
    await probe("Openverse", async () => (await tfetch("https://api.openverse.org/v1/images/?q=test&per_page=1", { headers: { "User-Agent": "Ziko/1.0" } }, 8000)).ok);
    await probe("Open-Meteo", async () => (await tfetch("https://api.open-meteo.com/v1/forecast?latitude=30.04&longitude=31.23&current=temperature_2m", {}, 8000)).ok);
    await probe("LibreTranslate", async () => { const r = await tfetch("https://libretranslate.com/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: "hello", source: "en", target: "ar" }) }, 8000); return r.ok; });
    out.push({ name: "Vercel", ok: !!E.VERCEL_TOKEN, ms: 0, note: E.VERCEL_TOKEN ? "مضبوط" : "مش مضبوط" });
    out.push({ name: "YouTube", ok: !!(E.YT_CLIENT_ID && (E.YT_REFRESH_TOKEN || (await googleTokenRead()).token)), ms: 0, note: (E.YT_REFRESH_TOKEN || (await googleTokenRead()).token) ? "مربوط" : "محتاج موافقة جوجل" });
    out.push({ name: "Telegram", ok: !!E.TELEGRAM_BOT_TOKEN, ms: 0, note: E.TELEGRAM_BOT_TOKEN ? "التوكن مضبوط" : "حطه من الخزنة" });
    const log = await memReadJson("health-log.json", []);
    log.unshift({ at: new Date().toISOString(), results: out.map(x => ({ name: x.name, ok: x.ok, ms: x.ms })) });
    await memWriteJson("health-log.json", log.slice(0, 50), "زيكو health log");
    return s.json({ ok: true, mark: "ta-health-v1", results: out, testedAt: new Date().toISOString() });
  }
  if("fetch_url"===o){
    try{
      const u=new URL(String(n||""));
      if("https:"!==u.protocol) return s.status(400).json({error:"روابط https بس"});
      if(blockedHost(u.hostname.toLowerCase())) return s.status(400).json({error:"الرابط ده مش مسموح"});
      const _t0=Date.now();
      const _ck="url:"+u.toString();
      const _hit=cacheGet(_ck);
      if(_hit) return s.json({..._hit,cached:true,ms:Date.now()-_t0});
      const res=await tfetch(u.toString(),{headers:{"User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36","Accept-Language":"ar,en;q=0.8"},redirect:"follow"},9000);
      const ct=(res.headers.get("content-type")||"").toLowerCase();
      if(ct && !/text\/html|text\/plain|application\/xhtml|application\/json/.test(ct)) return s.status(400).json({error:"نوع المحتوى ده مش صفحة نصية"});
      const raw=(await res.text()).slice(0,600000);
      const title=dec((raw.match(/<title[^>]*>([^<]*)<\/title>/i)||[])[1]||"").trim();
      const desc=dec((raw.match(/<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]+content=["']([^"']*)["']/i)||raw.match(/<meta[^>]+content=["']([^"']*)["'][^>]+(?:name|property)=["'](?:description|og:description)["']/i)||[])[1]||"").trim();
      const main=(raw.match(/<article[\s\S]*?<\/article>/i)||raw.match(/<main[\s\S]*?<\/main>/i)||[])[0]||raw;
      const cleaned=main.replace(/<header[\s\S]*?<\/header>/gi," ").replace(/<footer[\s\S]*?<\/footer>/gi," ").replace(/<nav[\s\S]*?<\/nav>/gi," ");
      const full=strip(cleaned);
      const text=full.slice(0,8000);
      const headings=[...cleaned.matchAll(/<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/gi)].map(m=>strip(m[2])).filter(h=>h.length>2).slice(0,12);
      const paras=[...cleaned.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>strip(m[1])).filter(p=>p.length>60);
      const excerpt=paras.slice(0,3).join(" ").slice(0,600);
      const published=dec((raw.match(/<meta[^>]+(?:property|name)=["'](?:article:published_time|datePublished|publish-date|date)["'][^>]+content=["']([^"']*)["']/i)||raw.match(/<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["'](?:article:published_time|datePublished)["']/i)||raw.match(/"datePublished"\s*:\s*"([^"]+)"/i)||[])[1]||"").trim().slice(0,40);
      const links=[];const seenL=new Set();
      for(const m of cleaned.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
        let href=dec(m[1]).trim();const lt=strip(m[2]).slice(0,80);
        try{href=new URL(href,u.toString()).toString()}catch{continue}
        if(!/^https:\/\//i.test(href)||seenL.has(href)||lt.length<3)continue;
        seenL.add(href);links.push({text:lt,url:href,domain:domainOf(href)});
        if(links.length>=10)break;
      }
      const wordCount=full?full.split(/\s+/).length:0;
      const ogImage=dec((raw.match(/<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']*)["']/i)||raw.match(/<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']og:image["']/i)||[])[1]||"").trim().slice(0,500);
      const canonical=dec((raw.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i)||[])[1]||"").trim().slice(0,500);
      const keyPoints=extractKeyPoints(full);
      const summary=summarizeText(full);const _payload={ok:res.ok,status:res.status,title,description:desc.slice(0,400),headings,excerpt,summary,keyPoints,ogImage,canonical,text,words:wordCount,truncated:full.length>8000,finalUrl:res.url||u.toString(),published,links,readingMinutes:Math.max(1,Math.round(wordCount/180)),lang:langOf(full.slice(0,2000)),cached:false,ms:Date.now()-_t0};
      if(res.ok) cacheSet(_ck,_payload);
      return s.json(_payload);
    }catch(err){
      const m=String(err.message||err);
      return s.status(/timeout|abort/i.test(m)?504:500).json({error:/timeout|abort/i.test(m)?"الصفحة اتأخرت في الرد، حاول تاني":m});
    }
  }
  const _grantMark=GRANT_MARK;
  if(["storage_list","storage_read","pack_save","slate_sync","slate_read","media_info","packaging_gen","digest_run"].includes(o)){
    const t0=Date.now();
    try{
      if("storage_list"===o){
        const kind=String(req.body.kind||"all");
        const all=await listStorage(400);
        const filt=all.filter(x=>kind==="video"?/\.mp4$/i.test(x.name):kind==="pack"?/\.(md|txt)$/i.test(x.name)&&!/^rating_|^ta_slate/.test(x.name):true);
        return s.json({ok:true,mark:_grantMark,files:filt.map(x=>({...x,url:pubUrl(x.name)})).slice(0,200),ms:Date.now()-t0});
      }
      if("storage_read"===o){
        const name=sanitizeName(req.body.name||"");
        if(!/\.(md|txt|json)$/i.test(name)) return s.status(400).json({error:"القراءة للملفات النصية بس"});
        const txt=await getStorageText(name);
        if(txt===null) return s.status(404).json({error:"الملف مش موجود"});
        return s.json({ok:true,mark:_grantMark,name,text:txt,ms:Date.now()-t0});
      }
      if("pack_save"===o){
        const src=sanitizeName(req.body.name||"pack.md");
        const content=String(req.body.content||"");
        const note=String(req.body.note||"").slice(0,600);
        if(!content.trim()) return s.status(400).json({error:"المحتوى فاضي"});
        if(content.length>400000) return s.status(400).json({error:"الملف كبير قوي"});
        const existing=(await listStorage(400)).map(x=>x.name);
        let name=nextVersionName(existing,src);
        let up=await putStorage(name,content,"text/markdown; charset=utf-8");
        if(!up.ok){ name=nextVersionName([...existing,name],src); up=await putStorage(name,content,"text/markdown; charset=utf-8"); }
        if(!up.ok) return s.status(502).json({error:"الحفظ فشل ("+up.status+") — الأصل المقفول ما اتلمسش"});
        const hp=await hubPost("✏️ زيكو عدّل حزمة برومبت: "+src+" ← نسخة جديدة "+name+(note?"\nالتغيير: "+note:"")+"\nالأصل المقفول زي ما هو — النسخة الجديدة للمراجعة قبل أي توليد.");
        return s.json({ok:true,mark:_grantMark,name,url:pubUrl(name),hubId:hp.id,ms:Date.now()-t0});
      }
      if("slate_sync"===o){
        const items=Array.isArray(req.body.items)?req.body.items.slice(0,60).map((x,i)=>({id:String(x.id||("d"+i)).slice(0,40),title:String(x.title||"").slice(0,160),deadline:String(x.deadline||"").slice(0,40),owner:String(x.owner||"").slice(0,40)})):[];
        const body=JSON.stringify({items,updated:new Date().toISOString()},null,2);
        const r=await fetch(process.env.SUPABASE_URL+"/storage/v1/object/room-files/chat/ta_slate.json",{method:"POST",headers:{apikey:process.env.SUPABASE_KEY,Authorization:"Bearer "+process.env.SUPABASE_KEY,"Content-Type":"application/json","x-upsert":"true"},body,signal:AbortSignal.timeout(12000)});
        if(!r.ok) return s.status(502).json({error:"حفظ الجدول فشل ("+r.status+")"});
        return s.json({ok:true,mark:_grantMark,count:items.length,ms:Date.now()-t0});
      }
      if("slate_read"===o){
        const txt=await getStorageText("ta_slate.json",100000);
        let items=[]; try{items=JSON.parse(txt||"{}").items||[]}catch{}
        return s.json({ok:true,mark:_grantMark,items,ms:Date.now()-t0});
      }
      if("media_info"===o){
        const name=sanitizeName(req.body.name||"");
        if(!/\.mp4$/i.test(name)) return s.status(400).json({error:"حط اسم ملف mp4 من تخزين الغرفة"});
        const u=pubUrl(name);
        const head=await fetch(u,{headers:{Range:"bytes=0-2097151"},signal:AbortSignal.timeout(20000)});
        if(!head.ok&&head.status!==206) return s.status(404).json({error:"الملف مش موجود ("+head.status+")"});
        let buf=Buffer.from(await head.arrayBuffer());
        let info=probeMp4(buf);
        if(!info||info.duration===null){
          const total=+(head.headers.get("content-range")||"").split("/")[1]||0;
          if(total>buf.length){
            const tail=await fetch(u,{headers:{Range:"bytes="+Math.max(0,total-3145728)+"-"},signal:AbortSignal.timeout(20000)});
            if(tail.ok||tail.status===206){ buf=Buffer.concat([buf,Buffer.from(await tail.arrayBuffer())]); info=probeMp4(buf); }
          }
        }
        if(!info) return s.status(422).json({error:"مش قادر أقرأ بيانات الفيديو"});
        return s.json({ok:true,mark:_grantMark,name,duration:info.duration,width:info.width,height:info.height,ms:Date.now()-t0});
      }
      if("packaging_gen"===o){
        const brief=String(req.body.brief||"").slice(0,3000);
        if(brief.trim().length<10) return s.status(400).json({error:"اكتب ملخص القصة الأول"});
        const sys="أنت كاتب تغليف لقناة قصص مصرية قصيرة «بطاطس». من ملخص القصة اكتب بالعربية المصرية: عنوان يوتيوب يفتح فضول من غير ما يحرق النهاية أو المغزى (أقل من 70 حرف)، وصف من 3 سطور ينتهي بسؤال تعليق، تعليق مثبت بسؤال، كابشن تيك توك قصير، نص فيسبوك، و5 هاشتاجات. آخر سطر في الوصف لازم يكون: المحتوى ده مولّد بالذكاء الاصطناعي. رد بصيغة JSON بس بالمفاتيح: title, description, pinned, tiktok, facebook, hashtags (مصفوفة).";
        let out="";
        try{
          const g=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+process.env.GROQ_API_KEY},signal:AbortSignal.timeout(15000),body:JSON.stringify({model:"openai/gpt-oss-20b",messages:[{role:"system",content:sys},{role:"user",content:brief}],max_tokens:1200,temperature:.7})});
          const gj=await g.json().catch(()=>({})); out=gj.choices?.[0]?.message?.content||"";
        }catch{}
        if(!out){ const gr=await _gem({body:{contents:[{parts:[{text:sys+"\n\nملخص القصة:\n"+brief}]}],generationConfig:{maxOutputTokens:1600}},timeoutMs:40000}); out=gr.text||""; }
        let pack=null; try{ pack=JSON.parse(String(out).match(/\{[\s\S]*\}/)[0]); }catch{}
        if(!pack||!pack.title) return s.status(502).json({error:"المولّد ما رجعش حزمة صالحة — جرّب تاني"});
        return s.json({ok:true,mark:_grantMark,pack,ms:Date.now()-t0});
      }
      if("digest_run"===o){
        const queries=["قصص عربية قصيرة شورتس","حكايات مصرية قصيرة","قصص رعب قصيرة شورتس","قصص واقعية مؤثرة قصيرة"];
        const scan=[];
        for(const q of queries){
          try{
            

        const r=await tfetch("https://www.youtube.com/youtubei/v1/search?key="+encodeURIComponent(await ytKey()),{method:"POST",headers:{"Content-Type":"application/json","User-Agent":"Mozilla/5.0"},body:JSON.stringify({context:{client:{clientName:"WEB",clientVersion:"2.20250101.00.00",hl:"ar",gl:"EG"}},query:q})},9000);
            const j=await r.json().catch(()=>({})); const items=[]; const seen=new Set();
            const walk=x=>{ if(!x||typeof x!=="object"||items.length>=5) return; const v=x.videoRenderer; if(v&&v.videoId&&!seen.has(v.videoId)){seen.add(v.videoId);const run=(o2)=>((o2&&o2.runs)||[]).map(y=>y.text).join("");items.push({id:v.videoId,title:run(v.title).slice(0,140),channel:run(v.ownerText||v.longBylineText).slice(0,60),views:run(v.viewCountText).slice(0,30),url:"https://www.youtube.com/watch?v="+v.videoId});} for(const k in x) walk(x[k]); };
            walk(j); scan.push({query:q,results:items});
          }catch{ scan.push({query:q,results:[]}); }
        }
        const day=new Date().toISOString().slice(0,10);
        const name="ta_digest_"+day+".json";
        const body=JSON.stringify({day,generated:new Date().toISOString(),scan},null,2);
        const up=await fetch(process.env.SUPABASE_URL+"/storage/v1/object/room-files/chat/"+name,{method:"POST",headers:{apikey:process.env.SUPABASE_KEY,Authorization:"Bearer "+process.env.SUPABASE_KEY,"Content-Type":"application/json","x-upsert":"true"},body,signal:AbortSignal.timeout(15000)});
        const top=scan.flatMap(x=>x.results).slice(0,3).map(x=>"• "+x.title+" ("+x.views+")").join("\n");
        const hp=await hubPost("🔭 مسح المنافسين اليومي ("+day+") اتحفظ في تخزين الغرفة: "+name+"\nأقوى العناوين دلوقتي:\n"+top);
        return s.json({ok:up.ok,mark:_grantMark,name,url:pubUrl(name),hubId:hp.id,scan,ms:Date.now()-t0});
      }
    }catch(err){ return s.status(500).json({error:String(err.message||err)}) }
  }
  const _researchMark="ta-research-v1";
  if("youtube_search"===o||"youtube_subtitle"===o||"github_read"===o||"save_json"===o){
    const t0=Date.now();
    try{
      if("youtube_search"===o){
        const q=String(a||"").trim(); if(!q) return s.status(400).json({error:"اكتب كلمة البحث"});
        const ck="yt:"+q.toLowerCase(); const hit=cacheGet(ck); if(hit) return s.json({...hit,cached:true,ms:Date.now()-t0});
        const r=await tfetch("https://www.youtube.com/youtubei/v1/search?key="+encodeURIComponent(await ytKey()),{method:"POST",headers:{"Content-Type":"application/json","User-Agent":"Mozilla/5.0"},body:JSON.stringify({context:{client:{clientName:"WEB",clientVersion:"2.20250101.00.00",hl:"ar",gl:"EG"}},query:q})},9000);
        const j=await r.json().catch(()=>({}));
        const items=[]; const seen=new Set();
        const walk=x=>{ if(!x||typeof x!=="object"||items.length>=10) return; const v=x.videoRenderer; if(v&&v.videoId&&!seen.has(v.videoId)){seen.add(v.videoId);const run=(o2)=>((o2&&o2.runs)||[]).map(y=>y.text).join("");items.push({id:v.videoId,title:run(v.title).slice(0,160),channel:run(v.ownerText||v.longBylineText).slice(0,80),views:run(v.viewCountText).slice(0,40),length:run(v.lengthText).slice(0,20),url:"https://www.youtube.com/watch?v="+v.videoId,published:run(v.publishedTimeText).slice(0,30)});} for(const k in x) walk(x[k]); };
        walk(j);
        const payload={ok:true,mark:_researchMark,results:items,count:items.length,ms:Date.now()-t0};
        if(items.length) cacheSet(ck,payload);
        return s.json(payload);
      }
      if("youtube_subtitle"===o){
        const raw=String(n||a||"").trim();
        const idm=raw.match(/(?:v=|youtu\.be\/|shorts\/|^)([\w-]{11})/); const vid=idm?idm[1]:"";
        if(!vid) return s.status(400).json({error:"حط رابط فيديو يوتيوب أو الرقم بتاعه"});
        const h=await tfetch("https://www.youtube.com/watch?v="+vid,{headers:{"User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36","Accept-Language":"ar,en;q=0.8"}},9000).then(x=>x.text()).catch(()=>"");
        const m=h.match(/"captionTracks":(\[.*?\])/);
        if(!m) return s.json({ok:true,mark:_researchMark,videoId:vid,hasCaptions:false,text:"",note:"الفيديو ده مالوش ترجمة متاحة (ممكن تكون محروقة في الصورة)",ms:Date.now()-t0});
        let tracks=[]; try{tracks=JSON.parse(m[1].replace(/\\u0026/g,"&"))}catch{}
        const pick=tracks.find(x=>/^ar/.test(x.languageCode||""))||tracks[0];
        if(!pick||!pick.baseUrl) return s.json({ok:true,mark:_researchMark,videoId:vid,hasCaptions:false,text:"",ms:Date.now()-t0});
        let lines=[];
        for(const tr of [pick,...tracks.filter(x=>x!==pick)].slice(0,3)){
          const cj=await tfetch(tr.baseUrl+"&fmt=json3",{headers:{"User-Agent":"Mozilla/5.0","Referer":"https://www.youtube.com/watch?v="+vid}},9000).then(x=>x.json()).catch(()=>({}));
          lines=(cj.events||[]).map(ev=>({t:Math.round((ev.tStartMs||0)/1000),x:(ev.segs||[]).map(sg=>sg.utf8||"").join("").replace(/\s+/g," ").trim()})).filter(x=>x.x);
          if(lines.length){pick.languageCode=tr.languageCode;pick.kind=tr.kind;break}
        }
        const text=lines.map(x=>x.x).join(" ").slice(0,20000);
        if(!text) return s.json({ok:true,mark:_researchMark,videoId:vid,hasCaptions:true,blocked:true,langs:tracks.map(x=>x.languageCode+(x.kind==="asr"?"/auto":"")).slice(0,12),text:"",note:"الفيديو عنده ترجمة ("+tracks.length+" مسار) بس يوتيوب حاجب جلب النص من السيرفر — أميليا تقدر تجيبها بأداة Agent-Reach عندها، ابعتلها الرابط",ms:Date.now()-t0});
        return s.json({ok:true,mark:_researchMark,videoId:vid,hasCaptions:true,lang:pick.languageCode||"",auto:pick.kind==="asr",lines:lines.slice(0,300),text,chars:text.length,ms:Date.now()-t0});
      }
      if("github_read"===o){
        const raw=String(n||a||"").trim();
        const gm=raw.match(/(?:github\.com\/)?([\w.-]+)\/([\w.-]+)/);
        if(!gm) return s.status(400).json({error:"حط رابط مستودع GitHub أو owner/repo"});
        const repo=gm[1]+"/"+gm[2].replace(/\.git$/,"");
        const H={"User-Agent":"Ziko/1.0","Accept":"application/vnd.github+json"};
        const meta=await tfetch("https://api.github.com/repos/"+repo,{headers:H},8000).then(x=>x.json()).catch(()=>({}));
        if(!meta||!meta.full_name) return s.status(404).json({error:"المستودع مش لاقيه أو خاص"});
        const rd=await tfetch("https://api.github.com/repos/"+repo+"/readme",{headers:{...H,"Accept":"application/vnd.github.raw+json"}},8000).then(x=>x.ok?x.text():"").catch(()=>"");
        return s.json({ok:true,mark:_researchMark,repo:meta.full_name,description:(meta.description||"").slice(0,400),stars:meta.stargazers_count||0,forks:meta.forks_count||0,language:meta.language||"",license:meta.license?.spdx_id||"",url:meta.html_url,readme:String(rd||"").slice(0,12000),ms:Date.now()-t0});
      }
      if("save_json"===o){
        const c=process.env.SUPABASE_URL,d=process.env.SUPABASE_KEY;
        if(!c||!d) return s.status(400).json({error:"تخزين الغرفة غير مضبوط"});
        const data=req.body.data; if(data===undefined) return s.status(400).json({error:"مفيش بيانات"});
        const name="ta_research_"+new Date().toISOString().replace(/[:.]/g,"-").slice(0,19)+"_"+Math.random().toString(36).slice(2,7)+".json";
        const body=typeof data==="string"?data:JSON.stringify(data,null,2);
        if(body.length>900000) return s.status(400).json({error:"الملف كبير قوي"});
        const up=await tfetch(c+"/storage/v1/object/room-files/chat/"+name,{method:"POST",headers:{apikey:d,Authorization:"Bearer "+d,"Content-Type":"application/json"},body},12000);
        if(!up.ok) return s.status(502).json({error:"الحفظ فشل ("+up.status+")"});
        return s.json({ok:true,mark:_researchMark,name,url:c+"/storage/v1/object/public/room-files/chat/"+name,bytes:body.length,ms:Date.now()-t0});
      }
    }catch(err){ return s.status(500).json({error:String(err.message||err)}) }
  }
  try{
    const q=String(a||"").trim();
    if(!q) return s.status(400).json({error:"اكتب كلمة البحث"});
    const t0=Date.now();
    const cacheKey=q.toLowerCase().replace(/\s+/g," ");
    const cached=cacheGet(cacheKey);
    if(cached) return s.json({...cached,cached:true,ms:Date.now()-t0});
    const lang=/[\u0600-\u06FF]/.test(q)?"ar":"en";
    const [wiki,ddg,ddgHtml]=await Promise.all([
      tfetch(`https://${lang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=5&format=json`,{headers:{"User-Agent":"Ziko/1.0"}},6000).then(x=>x.json()).catch(()=>[]),
      tfetch("https://api.duckduckgo.com/?q="+encodeURIComponent(q)+"&format=json&no_html=1&skip_disambig=1",{headers:{"User-Agent":"Ziko/1.0"}},6000).then(x=>x.json()).catch(()=>({})),
      tfetch("https://html.duckduckgo.com/html/?q="+encodeURIComponent(q),{headers:{"User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36","Accept-Language":"ar,en;q=0.8"}},7000).then(x=>x.text()).catch(()=>"")
    ]);
    let wikiData=wiki, wikiLang=lang;
    if(!((wikiData&&wikiData[1])||[]).length){
      const alt=lang==="ar"?"en":"ar";
      const w2=await tfetch(`https://${alt}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=5&format=json`,{headers:{"User-Agent":"Ziko/1.0"}},5000).then(x=>x.json()).catch(()=>[]);
      if(((w2&&w2[1])||[]).length){wikiData=w2;wikiLang=alt;}
    }
    const out=[],seen=new Set();
    const push=(title,url,snippet,source)=>{const k=(url||title||"").toLowerCase();if(!title||seen.has(k))return;seen.add(k);out.push({title:String(title).slice(0,160),url:url||"",snippet:strip(snippet).slice(0,320),source})};
    if(ddg&&ddg.AbstractText) push(ddg.Heading||q,ddg.AbstractURL||"",ddg.AbstractText,"DuckDuckGo");
    const titles=(wikiData&&wikiData[1])||[],snips=(wikiData&&wikiData[2])||[],urls=(wikiData&&wikiData[3])||[];
    for(let k=0;k<titles.length;k++) push(titles[k],urls[k]||"",snips[k],"Wikipedia");
    if(ddgHtml){
      const blocks=ddgHtml.split(/result__body/).slice(1,9);
      for(const b of blocks){
        const aM=b.match(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
        if(!aM) continue;
        let url=dec(aM[1]);
        const ud=url.match(/[?&]uddg=([^&]+)/);
        if(ud){try{url=decodeURIComponent(ud[1])}catch{}}
        if(!/^https:\/\//i.test(url)) continue;
        const snM=b.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/i);
        push(strip(aM[2]),url,snM?snM[1]:"","Web");
      }
    }
    const terms=q.toLowerCase().split(/\s+/).filter(w=>w.length>2);
    const score=r=>{const hay=(r.title+" "+r.snippet).toLowerCase();return terms.reduce((acc,w)=>acc+(hay.includes(w)?1:0),0)+(r.source==="Wikipedia"?0.5:0)+(r.source==="DuckDuckGo"?1:0)};
    out.sort((x,y)=>score(y)-score(x));
    if(titles[0]){
      const sum=await tfetch(`https://${wikiLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titles[0])}`,{headers:{"User-Agent":"Ziko/1.0"}},5000).then(x=>x.json()).catch(()=>({}));
      const hit=out.find(x=>x.title===titles[0]);
      if(hit&&sum&&sum.extract) hit.snippet=strip(sum.extract).slice(0,500);
    }
    out.forEach(r=>{r.domain=domainOf(r.url);r.score=Math.round(score(r)*10)/10});
    const sliced=diversify(out,3,8);
    const sources={}; sliced.forEach(r=>{sources[r.source]=(sources[r.source]||0)+1});
    const domains={}; sliced.forEach(r=>{if(r.domain)domains[r.domain]=(domains[r.domain]||0)+1});
    const payload={ok:true,results:sliced,count:out.length,sources,domains,uniqueDomains:Object.keys(domains).length,wikiLang,suggestedQueries:suggestedQueries(q,lang),cached:false,ms:Date.now()-t0};
    cacheSet(cacheKey,payload);
    return s.json(payload);
  }catch(err){return s.status(500).json({error:String(err.message||err)})}
}
