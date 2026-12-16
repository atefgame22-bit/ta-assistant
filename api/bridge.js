// ta-bridge-v1 — Ziko<->Amelia server bridge API.
// Queue: room-files/chat/zx_jobs.json (zx_jobs table cannot be created via REST
// with the publishable key; JSON queue with claim semantics instead).
// Whitelisted job types only; Amelia-side executor runs them on her VM tools.
import crypto from "crypto";
export const maxDuration = 30;
const WHITELIST = ["transcribe","normalize_audio","cut_silence","separate_stems","remove_bg","probe_media","measure_lufs"];
const QPATH = "chat/zx_jobs.json";
function authed(tok){
  const pins=[process.env.ACCESS_PIN,process.env.PIN_AMELIA,process.env.PIN_THIAGO].filter(Boolean);
  const toks=[...["owner","amelia","thiago"].map(r=>crypto.createHmac("sha256",process.env.APP_SECRET||"zx").update("zx-role:"+r).digest("hex")),
    ...pins.map(p=>crypto.createHmac("sha256",process.env.APP_SECRET||"zx").update("zx-session:"+p).digest("hex"))];
  return !!tok && toks.includes(tok);
}
async function loadQ(c,d){
  // append-only queue: state files chat/zxjob-<id>-<seq>.json (RLS blocks overwrite)
  try{
    const r=await fetch(`${c}/storage/v1/object/list/room-files`,{method:"POST",
      headers:{apikey:d,Authorization:`Bearer ${d}`,"Content-Type":"application/json"},
      body:JSON.stringify({prefix:"chat",search:"zxjob-",limit:200}),signal:AbortSignal.timeout(10000)});
    const objs=await r.json().catch(()=>[]);
    const byId={};
    for(const o of (Array.isArray(objs)?objs:[])){
      const m=String(o.name||"").match(/^zxjob-(.+)-(\d+)\.json$/);
      if(m){ const seq=+m[2]; if(!byId[m[1]]||seq>byId[m[1]].seq) byId[m[1]]={seq,name:o.name}; }
    }
    const jobs=[];
    for(const id of Object.keys(byId)){
      try{ const fr=await fetch(`${c}/storage/v1/object/public/room-files/chat/${byId[id].name}`,{signal:AbortSignal.timeout(8000)});
        const j=await fr.json().catch(()=>null); if(j&&j.id) jobs.push(j); }catch{}
    }
    jobs.sort((a,b)=>String(a.created_at).localeCompare(String(b.created_at)));
    return {jobs};
  }catch{ return {jobs:[]}; }
}
async function saveJob(c,d,job){
  const name=`zxjob-${job.id}-0.json`;
  const r=await fetch(`${c}/storage/v1/object/room-files/chat/${name}`,{method:"POST",
    headers:{apikey:d,Authorization:`Bearer ${d}`,"Content-Type":"application/json"},
    body:JSON.stringify(job),signal:AbortSignal.timeout(15000)});
  return r.ok;
}
export function validateJob(job_type,input_ref){
  if(!WHITELIST.includes(job_type)) return "نوع الشغلانة مش في القائمة المسموحة";
  const ref=String(input_ref||"").trim();
  if(!ref) return "لينك أو مسار الملف مطلوب";
  if(ref.startsWith("chat/")) { if(ref.includes("..")) return "مسار غير صالح"; return null; }
  if(/^https:\/\//i.test(ref)) return null;
  return "المدخل لازم يكون مسار room-files (chat/...) أو رابط https عام";
}
export default async function handler(req,res){
  if(req.method!=="POST") return res.status(405).json({error:"method"});
  const {token,action}=req.body||{};
  if(!authed(token)) return res.status(401).json({error:"غير مصرّح"});
  const c=process.env.SUPABASE_URL,d=process.env.SUPABASE_KEY;
  if(!c||!d) return res.status(400).json({error:"ربط الغرفة غير مضبوط بعد"});
  try{
    if(action==="submit"){
      const err=validateJob(req.body.job_type,req.body.input_ref);
      if(err) return res.status(400).json({error:err});
      const job={id:"j"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
        created_at:new Date().toISOString(),requested_by:"ziko",
        job_type:req.body.job_type,params:(req.body.params&&typeof req.body.params==="object")?req.body.params:{},
        input_ref:String(req.body.input_ref).trim(),status:"queued",
        result_ref:null,result_links:[],result_summary:null,error:null};
      if(!await saveJob(c,d,job)) return res.status(502).json({error:"الطابور ما اتحفظش — حاول تاني"});
      return res.json({ok:true,mark:"ta-bridge-v1",job});
    }
    if(action==="list"||action==="status"){
      const q=await loadQ(c,d);
      const jobs=action==="status"&&req.body.id?q.jobs.filter(j=>j.id===req.body.id):q.jobs.slice(-20).reverse();
      return res.json({ok:true,mark:"ta-bridge-v1",jobs});
    }
    return res.status(400).json({error:"action غير معروف"});
  }catch(e){ return res.status(500).json({error:String(e.message||e)}); }
}
