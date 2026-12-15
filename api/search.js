import t from "crypto";
const dec = s => String(s||"").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&quot;/gi,'"').replace(/&#0?39;|&apos;/gi,"'").replace(/&#(\d+);/g,(m,n)=>{try{return String.fromCodePoint(+n)}catch{return m}}).replace(/&#x([0-9a-f]+);/gi,(m,n)=>{try{return String.fromCodePoint(parseInt(n,16))}catch{return m}});
const strip = s => dec(String(s||"").replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<noscript[\s\S]*?<\/noscript>/gi," ").replace(/<[^>]+>/g," ")).replace(/\s+/g," ").trim();
const tfetch = (u,o={},ms=6000)=>fetch(u,{...o,signal:AbortSignal.timeout(ms)});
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
      return s.json({ok:res.ok,status:res.status,title,description:desc.slice(0,400),headings,excerpt,text,words:full?full.split(/\s+/).length:0,truncated:full.length>8000,finalUrl:res.url||u.toString()});
    }catch(err){
      const m=String(err.message||err);
      return s.status(/timeout|abort/i.test(m)?504:500).json({error:/timeout|abort/i.test(m)?"الصفحة اتأخرت في الرد، حاول تاني":m});
    }
  }
  try{
    const q=String(a||"").trim();
    if(!q) return s.status(400).json({error:"اكتب كلمة البحث"});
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
    const sliced=out.slice(0,8);
    const sources={}; sliced.forEach(r=>{sources[r.source]=(sources[r.source]||0)+1});
    return s.json({ok:true,results:sliced,count:out.length,sources,wikiLang});
  }catch(err){return s.status(500).json({error:String(err.message||err)})}
}
