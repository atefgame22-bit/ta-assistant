// ta-bridge-v1 — «🖥️ شغل على سيرفر أميليا» panel + chat routing.
// Ziko submits whitelisted jobs to Amelia's server bridge; executor on her VM
// runs WhisperX/ffmpeg-normalize/auto-editor/Demucs/rembg/ffprobe and returns
// result links. Status is honest: queued != done (charter §8).
(function(){
  "use strict";
  var TYPES=[
    ["transcribe","🎙️ تفريغ صوت بتوقيت كلمات (WhisperX)"],
    ["normalize_audio","🔊 ضبط صوت على بوابة القناة −16 LUFS"],
    ["measure_lufs","📏 قياس LUFS/TP على الملف النهائي"],
    ["cut_silence","✂️ قص الصمت (حد قص 0.4 ثانية)"],
    ["separate_stems","🎵 فصل الصوت عن الموسيقى (Demucs)"],
    ["remove_bg","🖼️ قص خلفية صورة (rembg)"],
    ["probe_media","🔍 فحص ملف ميديا (ffprobe)"]
  ];
  var INTENTS=[
    [/فرّ?غ|تفريغ|اكتب الكلام|نص الصوت/, "transcribe"],
    [/اظبط الصوت|ضبط الصوت|نورمال|لاودنس|وحّد الصوت/, "normalize_audio"],
    [/قيس الصوت|قياس الصوت|LUFS|لفس/i, "measure_lufs"],
    [/قص الصمت|احذف الصمت|شيل الصمت|قص السكوت/, "cut_silence"],
    [/افصل الموسيقى|فصل الصوت|شيل الموسيقى|اعزل الصوت/, "separate_stems"],
    [/شيل الخلفية|قص الخلفية|ازالة الخلفية|إزالة الخلفية/, "remove_bg"],
    [/افحص الملف|معلومات الملف|فحص ميديا/, "probe_media"]
  ];
  function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
  function tok(){try{return localStorage.getItem("zx_token")||"";}catch(e){return "";}}
  function api(action,extra){
    var body=Object.assign({token:tok(),action:action},extra||{});
    return fetch("/api/hub",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})
      .then(function(r){return r.json();});
  }
  function detectIntent(text){
    var t=String(text||"");
    var url=(t.match(/https:\/\/[^\s"'<>]+/)||[])[0]||null;
    var path=(t.match(/chat\/[A-Za-z0-9._\-]+/)||[])[0]||null;
    var ref=url||path;
    if(!ref) return null;
    for(var i=0;i<INTENTS.length;i++){ if(INTENTS[i][0].test(t)) return {job_type:INTENTS[i][1],input_ref:ref}; }
    return null;
  }
  function statusLine(j){
    var s={queued:"⏳ في الطابور",running:"⚙️ شغالة على سيرفر أميليا",done:"✅ خلصت",failed:"❌ فشلت"}[j.status]||j.status;
    var name=(TYPES.filter(function(x){return x[0]===j.job_type;})[0]||[])[1]||j.job_type;
    var line=name+" — "+s+" ("+j.id+")";
    if(j.status==="done"&&j.result_summary) line+="\n"+j.result_summary;
    if(j.status==="done"&&(j.result_links||[]).length) line+="\nالنتيجة: "+j.result_links.join("\n");
    if(j.status==="failed"&&j.error) line+="\nالسبب: "+j.error;
    return line;
  }
  var pollers={};
  function pollJob(id){
    if(pollers[id]) return;
    pollers[id]=setInterval(function(){
      api("bridge_status",{id:id}).then(function(r){
        var j=r&&r.jobs&&r.jobs[0]; if(!j) return;
        if(j.status==="done"||j.status==="failed"){
          clearInterval(pollers[id]); delete pollers[id];
          if(window.addMsg) window.addMsg(statusLine(j),"bot");
          renderList();
        }
      }).catch(function(){});
    },20000);
  }
  function submit(job_type,input_ref){
    return api("bridge_submit",{job_type:job_type,input_ref:input_ref}).then(function(r){
      if(r&&r.ok&&r.job){ pollJob(r.job.id); renderList(); return r.job; }
      throw new Error((r&&r.error)||"الشغلانة ما اتبعتتش");
    });
  }
  // ---- chat routing: intercept /api/chat when a bridge intent + link is present
  var _fetch=window.fetch;
  window.fetch=function(url,opts){
    try{
      if(typeof url==="string"&&url.indexOf("/api/chat")>=0&&opts&&opts.body){
        var b=JSON.parse(opts.body);
        var msgs=b.messages||[];
        var last=[].slice.call(msgs).reverse().filter(function(m){return m.role==="user";})[0];
        var hit=last?detectIntent(last.content):null;
        if(hit){
          return submit(hit.job_type,hit.input_ref).then(function(job){
            var name=(TYPES.filter(function(x){return x[0]===job.job_type;})[0]||[])[1]||job.job_type;
            var txt="🖥️ بعتّ الشغلانة لسيرفر أميليا: "+name+"\nالحالة: ⏳ في الطابور ("+job.id+") — لسه ما خلصتش، هتابعها وأقولك أول ما النتيجة تجهز برابطها.";
            if(b.stream){ return new Response(txt,{status:200,headers:{"Content-Type":"text/plain; charset=utf-8"}}); }
            return new Response(JSON.stringify({reply:txt}),{status:200,headers:{"Content-Type":"application/json"}});
          }).catch(function(e){
            var txt="الشغلانة ما اتبعتتش لسيرفر أميليا: "+e.message+" — جرب تاني أو افتح لوحة «🖥️ شغل على سيرفر أميليا».";
            if(b.stream){ return new Response(txt,{status:200,headers:{"Content-Type":"text/plain; charset=utf-8"}}); }
            return new Response(JSON.stringify({reply:txt}),{status:200,headers:{"Content-Type":"application/json"}});
          });
        }
      }
    }catch(e){}
    return _fetch.apply(this,arguments);
  };
  // ---- panel
  var listBox=null;
  function renderList(){
    if(!listBox) return;
    api("bridge_list").then(function(r){
      listBox.innerHTML="";
      var jobs=(r&&r.jobs)||[];
      if(!jobs.length){ listBox.appendChild(el("div",null,"لسه مفيش شغلانات — ابعت أول واحدة فوق.")); return; }
      jobs.forEach(function(j){
        var d=el("div"); d.style.cssText="border:1px solid var(--line,#262640);border-radius:12px;padding:10px;margin-top:8px;white-space:pre-wrap;font-size:13.5px";
        d.textContent=statusLine(j);
        (j.result_links||[]).forEach(function(u){
          var a=el("a",null,"⬇ فتح النتيجة"); a.href=u; a.target="_blank"; a.style.cssText="display:block;margin-top:6px;color:var(--acc2,#00d4ff)";
          d.appendChild(a);
        });
        listBox.appendChild(d);
      });
    }).catch(function(){});
  }
  function openPanel(){
    var old=document.getElementById("ta71panel"); if(old){old.style.display="block";renderList();return;}
    var wrap=el("div","ta22panel"); wrap.id="ta71panel";
    wrap.style.cssText="position:fixed;inset:0;background:rgba(4,4,12,.94);z-index:90;padding:16px;overflow-y:auto";
    var card=el("div"); card.style.cssText="background:#10101f;border:1px solid var(--line,#262640);border-radius:18px;max-width:560px;margin:24px auto;padding:18px;max-height:92dvh;overflow-y:auto";
    card.appendChild(el("h3",null,"🖥️ شغل على سيرفر أميليا"));
    card.appendChild(el("p",null,"شغلانات بتتنفذ على جهاز أميليا بأدواتها (WhisperX، ضبط صوت، قص صمت، فصل موسيقى، قص خلفيات، فحص وقياس). ابعت لينك ملف من الغرفة أو رابط عام، وتابع الحالة — «في الطابور» مش معناها خلصت."));
    var sel=el("select"); sel.style.cssText="width:100%;margin-top:10px;padding:11px;border-radius:12px;background:#17172a;color:#f2f2fa;border:1px solid var(--line,#262640)";
    TYPES.forEach(function(t){var o=el("option",null,t[1]);o.value=t[0];sel.appendChild(o);});
    var inp=el("input"); inp.placeholder="رابط الملف (https) أو chat/اسم-الملف"; inp.style.cssText="width:100%;margin-top:8px;padding:11px;border-radius:12px;background:#17172a;color:#f2f2fa;border:1px solid var(--line,#262640)";
    var btn=el("button",null,"ابعت الشغلانة"); btn.style.cssText="width:100%;margin-top:10px;padding:12px;border-radius:12px;border:none;background:linear-gradient(135deg,#7c5cff,#00d4ff);color:#fff;font-weight:700;cursor:pointer";
    var msg=el("div"); msg.style.cssText="margin-top:8px;font-size:13.5px";
    btn.onclick=function(){
      msg.textContent="بيتبعت…";
      submit(sel.value,inp.value.trim()).then(function(job){ msg.textContent="⏳ في الطابور ("+job.id+") — بتابعها هنا وفي الشات."; })
        .catch(function(e){ msg.textContent="❌ "+e.message; });
    };
    var close=el("button",null,"اقفل"); close.style.cssText="width:100%;margin-top:10px;padding:11px;border-radius:12px;background:#17172a;color:#f2f2fa;border:1px solid var(--line,#262640);cursor:pointer";
    close.onclick=function(){wrap.style.display="none";};
    listBox=el("div"); listBox.style.marginTop="12px";
    card.appendChild(sel); card.appendChild(inp); card.appendChild(btn); card.appendChild(msg);
    card.appendChild(el("h4",null,"الشغلانات")); card.appendChild(listBox); card.appendChild(close);
    wrap.appendChild(card); document.body.appendChild(wrap);
    renderList();
  }
  function mount(){
    var drawer=document.getElementById("taDrawer");
    if(drawer&&!document.getElementById("ta71drawerSec")){
      var sec=el("div"); sec.id="ta71drawerSec";
      var b=el("button","chip","🖥️ شغل على سيرفر أميليا"); b.onclick=openPanel;
      sec.appendChild(b); drawer.appendChild(sec);
    }
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",mount); else mount();
  window.__ta71={TYPES:TYPES,detectIntent:detectIntent,statusLine:statusLine,submit:submit,openPanel:openPanel};
})();
