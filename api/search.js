import t from "crypto";
import { geminiGenerate as _gem } from "./_gemini.js";
import { GRANT_MARK, sanitizeName, nextVersionName, probeMp4, listStorage, putStorage, getStorageText, hubPost, pubUrl } from "./_grant.js";
import { VAULT_MARK, WEBTASK_MARK, SKILLS_MARK, VAULT_FILE, validateVaultDoc, parsePageStructure, planSteps, isCredentialField, matchRecipes, makeRecipe, memReadJson, memWriteJson } from "./_vault.js";
import { WORK_MARK, TRANSLATE_MARK, SURVEY_MARK, translatePrompt, splitBatch, mergeGlossary, planPrompt, parsePlan, stepPrompt, workReportMd, surveyPrompt, SURVEY_BOUNDARY } from "./_work.js";
const dec = s => String(s||"").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&quot;/gi,'"').replace(/&#0?39;|&apos;/gi,"'").replace(/&#(\d+);/g,(m,n)=>{try{return String.fromCodePoint(+n)}catch{return m}}).replace(/&#x([0-9a-f]+);/gi,(m,n)=>{try{return String.fromCodePoint(parseInt(n,16))}catch{return m}});
const strip = s => dec(String(s||"").replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<noscript[\s\S]*?<\/noscript>/gi," ").replace(/<[^>]+>/g," ")).replace(/\s+/g," ").trim();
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
  if("POST"!==req.method) return s.status(405).json({error:"method"});
  const{token:r,query:a,action:o,url:n}=req.body||{};
  const i=[process.env.ACCESS_PIN,process.env.PIN_AMELIA,process.env.PIN_THIAGO].filter(Boolean);
  const c=[...["owner","amelia","thiago"].map(x=>t.createHmac("sha256",process.env.APP_SECRET||"zx").update("zx-role:"+x).digest("hex")),...i.map(x=>t.createHmac("sha256",process.env.APP_SECRET||"zx").update("zx-session:"+x).digest("hex"))].includes(r)?r:"__none__";
  if(!r||r!==c) return s.status(401).json({error:"غير مصرّح"});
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
      const okW = await memWriteJson("webtasks.json", log.slice(0, 200), "T_a webtask log");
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
      const okW = await memWriteJson("recipes.json", recipes.slice(0, 100), "T_a recipe save");
      return s.json({ ok: okW, mark: SKILLS_MARK, recipe: dup || incoming, count: recipes.length });
    } catch (e) { return s.status(502).json({ error: "حفظ المهارة فشل" }); }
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
      const okW = await memWriteJson("glossary.json", g, "T_a glossary update");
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
        out.push({ src: p, dst: await _gemText(translatePrompt(p, String(_b.from || "en"), String(_b.to || "ar"), glossary), 3000) });
      }
      return s.json({ ok: true, mark: TRANSLATE_MARK, parts: out, glossaryUsed: glossary.length });
    } catch (e) { return s.status(502).json({ error: "الترجمة فشلت: " + String(e.message || e).slice(0, 120) }); }
  }
  if ("translate_export" === o) {
    try {
      const name = "ta_translation_" + Date.now().toString(36) + ".md";
      const md = "# ترجمة T_a\n\n" + (_b.parts || []).map((p, i) => "## جزء " + (i + 1) + "\n\n**الأصل:**\n" + p.src + "\n\n**الترجمة:**\n" + p.dst).join("\n\n---\n\n");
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
      await memWriteJson("webtasks.json", log.slice(0, 200), "T_a work log");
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
        const hp=await hubPost("✏️ T_a عدّل حزمة برومبت: "+src+" ← نسخة جديدة "+name+(note?"\nالتغيير: "+note:"")+"\nالأصل المقفول زي ما هو — النسخة الجديدة للمراجعة قبل أي توليد.");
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
            
let _ytKeyCache=null,_ytKeyAt=0;
async function ytKey(){
  if(process.env.YT_INNERTUBE_KEY) return process.env.YT_INNERTUBE_KEY;
  if(_ytKeyCache && Date.now()-_ytKeyAt<3600000) return _ytKeyCache;
  try{ const r=await tfetch("https://www.youtube.com/",{headers:{"User-Agent":"Mozilla/5.0"}},8000); const t=await r.text(); const m=t.match(/"INNERTUBE_API_KEY":"([^"]+)"/); if(m){_ytKeyCache=m[1];_ytKeyAt=Date.now(); return _ytKeyCache;} }catch(e){}
  return "";
}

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
        const H={"User-Agent":"T_a/1.0","Accept":"application/vnd.github+json"};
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
      tfetch(`https://${lang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=5&format=json`,{headers:{"User-Agent":"T_a/1.0"}},6000).then(x=>x.json()).catch(()=>[]),
      tfetch("https://api.duckduckgo.com/?q="+encodeURIComponent(q)+"&format=json&no_html=1&skip_disambig=1",{headers:{"User-Agent":"T_a/1.0"}},6000).then(x=>x.json()).catch(()=>({})),
      tfetch("https://html.duckduckgo.com/html/?q="+encodeURIComponent(q),{headers:{"User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36","Accept-Language":"ar,en;q=0.8"}},7000).then(x=>x.text()).catch(()=>"")
    ]);
    let wikiData=wiki, wikiLang=lang;
    if(!((wikiData&&wikiData[1])||[]).length){
      const alt=lang==="ar"?"en":"ar";
      const w2=await tfetch(`https://${alt}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=5&format=json`,{headers:{"User-Agent":"T_a/1.0"}},5000).then(x=>x.json()).catch(()=>[]);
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
      const sum=await tfetch(`https://${wikiLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titles[0])}`,{headers:{"User-Agent":"T_a/1.0"}},5000).then(x=>x.json()).catch(()=>({}));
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
