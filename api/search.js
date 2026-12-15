import t from "crypto";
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
  const _researchMark="ta-research-v1";
  if("youtube_search"===o||"youtube_subtitle"===o||"github_read"===o||"save_json"===o){
    const t0=Date.now();
    try{
      if("youtube_search"===o){
        const q=String(a||"").trim(); if(!q) return s.status(400).json({error:"اكتب كلمة البحث"});
        const ck="yt:"+q.toLowerCase(); const hit=cacheGet(ck); if(hit) return s.json({...hit,cached:true,ms:Date.now()-t0});
        const r=await tfetch("https://www.youtube.com/youtubei/v1/search?key=AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8",{method:"POST",headers:{"Content-Type":"application/json","User-Agent":"Mozilla/5.0"},body:JSON.stringify({context:{client:{clientName:"WEB",clientVersion:"2.20250101.00.00",hl:"ar",gl:"EG"}},query:q})},9000);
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
