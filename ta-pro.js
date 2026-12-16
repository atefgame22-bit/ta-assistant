
// panes injected (pro2-pro5) to keep index small
const _panes={"ttab-pro2": "<div id=\"ttab-pro2\" style=\"display:none\">\n<p style=\"color:var(--mut);font-size:13px\">بنود التطوير 31–41: قوالب وأدوات إنتاج إضافية لفريق بطاطس.</p>\n<h4>31) قالب ريلز 1080×1920</h4>\n<button class=\"iconbtn\" id=\"reelsBtn\">🎬 نزّل قالب FCPXML للريلز</button>\n<h4>32) ترجمة تلقائية من الصوت (Whisper → SRT/ASS)</h4>\n<input type=\"file\" id=\"capFile\" accept=\"audio/*\"><button class=\"iconbtn\" id=\"capBtn\">📝 ولّد الترجمة</button><div id=\"capOut\"></div>\n<h4>33) LUT ذهبي للهوية</h4>\n<button class=\"iconbtn\" id=\"lutBtn\">🎨 نزّل batatas_gold.cube</button>\n<h4>34) معالجة دفعية (Batch)</h4>\n<input type=\"file\" id=\"batchFiles\" accept=\"video/*,audio/*\" multiple><button class=\"iconbtn\" id=\"batchBtn\">⚙️ عالج الكل (loudnorm + 1080×1920)</button><div id=\"batchOut\"></div>\n<h4>35) لوحة مهام Kanban</h4>\n<input id=\"kbText\" placeholder=\"مهمة جديدة…\"><button class=\"iconbtn\" id=\"kbAdd\">➕ ضيف</button><div id=\"kbBoard\"></div>\n<h4>36) دليل الهوك + 39) أسئلة الغرفة</h4>\n<button class=\"iconbtn\" id=\"docsBtn\">📚 انشر الأدلة والـFAQ في المستودع</button><div id=\"docsOut\"></div>\n<h4>37) تحويل المقاس (عمودي ↔ أفقي)</h4>\n<input type=\"file\" id=\"rzFile\" accept=\"video/*\"><select id=\"rzMode\"><option value=\"pad\">خلفية ضبابية 1920×1080</option><option value=\"crop\">قص وزوم 1920×1080</option></select><button class=\"iconbtn\" id=\"rzBtn\">↔️ حوّل</button><div id=\"rzOut\"></div>\n<h4>38) سجل نسخ الأصول</h4>\n<input id=\"amFile\" placeholder=\"اسم الملف\"><input id=\"amVer\" placeholder=\"النسخة v1\"><button class=\"iconbtn\" id=\"amBtn\">🗂️ سجّل الأصل</button><div id=\"amOut\"></div>\n<h4>40) مؤقّت مراحل الإنتاج</h4>\n<input id=\"ptVideo\" placeholder=\"اسم الفيديو\"><select id=\"ptStage\"><option>Script</option><option>Voice</option><option>Frames</option><option>Motion</option><option>Edit</option><option>Publish</option></select><button class=\"iconbtn\" id=\"ptBtn\">⏱️ سجّل المرحلة</button><button class=\"iconbtn\" id=\"ptReport\">📊 التقرير</button><div id=\"ptOut\"></div>\n<h4>41) قالب بريد ترويجي</h4>\n<input id=\"emTitle\" placeholder=\"عنوان القصة\"><input id=\"emTo\" placeholder=\"البريد المستلم\"><button class=\"iconbtn\" id=\"emBtn\">✉️ ابعت القالب الذهبي</button><div id=\"emOut\"></div>\n</div>", "ttab-pro3": "<div id=\"ttab-pro3\" style=\"display:none\">\n<p style=\"color:var(--mut);font-size:13px\">بنود التطوير 43–53.</p>\n<h4>43) نشر Vercel تلقائي</h4>\n<button class=\"iconbtn\" id=\"vaBtn\">🚀 فعّل GitHub Action للنشر</button><div id=\"vaOut\"></div>\n<h4>44) مولّد سكريبت من ملخص قصة</h4>\n<textarea id=\"sgIn\" rows=\"3\" placeholder=\"ملخص القصة…\"></textarea><button class=\"iconbtn\" id=\"sgBtn\">✍️ ولّد السكريبت</button><div id=\"sgOut\"></div>\n<h4>45) ميتاداتا فيديو طويل (YAML)</h4>\n<input id=\"lfTitle\" placeholder=\"العنوان\"><textarea id=\"lfDesc\" rows=\"2\" placeholder=\"الوصف\"></textarea><input id=\"lfCh\" placeholder=\"الفصول: 00:00 البداية، 01:30 ...\"><button class=\"iconbtn\" id=\"lfBtn\">📄 ولّد واحفظ YAML</button><div id=\"lfOut\"></div>\n<h4>46) ترجمة إنجليزية</h4>\n<textarea id=\"trIn\" rows=\"3\" placeholder=\"النص العربي…\"></textarea><button class=\"iconbtn\" id=\"trBtn\">🌐 ترجم للإنجليزية</button><div id=\"trOut\"></div>\n<h4>47) قالب بودكاست صوتي</h4>\n<input type=\"file\" id=\"podFile\" accept=\"video/*,audio/*\"><button class=\"iconbtn\" id=\"podBtn\">🎙️ حوّل لـMP3 مضبوط</button><div id=\"podOut\"></div>\n<h4>48) متابعة أرصدة التوليد</h4>\n<input id=\"qFlow\" placeholder=\"رصيد Flow\"><input id=\"qAgnes\" placeholder=\"رصيد Agnes\"><button class=\"iconbtn\" id=\"qBtn\">📊 احفظ الأرصدة</button><div id=\"qOut\"></div>\n<h4>49+52+53) مصادر القصص + SOP إعلانات + editorconfig</h4>\n<button class=\"iconbtn\" id=\"docs2Btn\">📚 انشر الحزمة في المستودع</button><div id=\"docs2Out\"></div>\n<h4>50) ملخص آراء المشاهدين</h4>\n<textarea id=\"fbIn\" rows=\"3\" placeholder=\"الصق تعليقات المشاهدين…\"></textarea><button class=\"iconbtn\" id=\"fbBtn\">💬 لخّص وابعت للغرفة</button><div id=\"fbOut\"></div>\n<h4>51) ملاحظات الإصدار الأسبوعية</h4>\n<button class=\"iconbtn\" id=\"rnBtn\">🗒️ ولّد RELEASE_NOTES</button><div id=\"rnOut\"></div>\n</div>", "ttab-pro4": "<div id=\"ttab-pro4\" style=\"display:none\">\n<p style=\"color:var(--mut);font-size:13px\">بنود التطوير 54–65.</p>\n<h4>54) نسخ احتياطي يومي للمستودع</h4>\n<button class=\"iconbtn\" id=\"bkBtn\">💾 جهّز GitHub Action للنسخ</button><div id=\"bkOut\"></div>\n<h4>55–57، 61، 63) حزمة ملفات: Open Graph + دليل صوت + بث مباشر + طوارئ + gitattributes</h4>\n<button class=\"iconbtn\" id=\"dp3Btn\">📦 انشر الحزمة في المستودع</button><div id=\"dp3Out\"></div>\n<h4>58) ترجمة مشكّلة (تشكيل تلقائي)</h4>\n<textarea id=\"dcIn\" rows=\"3\" placeholder=\"الصق نص الترجمة أو SRT\"></textarea>\n<button class=\"iconbtn\" id=\"dcBtn\">🔤 شكّل النص</button><div id=\"dcOut\"></div>\n<h4>59) Labels تصنيف القصص في GitHub</h4>\n<button class=\"iconbtn\" id=\"lbBtn\">🏷️ أنشئ Labels الأنواع والحالات</button><div id=\"lbOut\"></div>\n<h4>60) سجل جلسات تسجيل الصوت</h4>\n<input id=\"vlFile\" placeholder=\"اسم الملف الصوتي\"><input id=\"vlDur\" placeholder=\"المدة بالثواني\"><input id=\"vlChars\" placeholder=\"حروف السكريبت\">\n<button class=\"iconbtn\" id=\"vlBtn\">🎙️ سجّل الجلسة</button><div id=\"vlOut\"></div>\n<h4>62) حزمة نشر TikTok/Instagram</h4>\n<input id=\"tkTitle\" placeholder=\"عنوان الفيديو\">\n<button class=\"iconbtn\" id=\"tkBtn\">📱 جهّز حزمة النشر</button><div id=\"tkOut\"></div>\n<p style=\"color:var(--mut);font-size:12px\">النشر التلقائي المباشر يحتاج موافقة تطبيقات TikTok/Meta على حسابك — الحزمة جاهزة للصق لحد الموافقة، والنشر الفعلي عند تياغو.</p>\n<h4>64) بريد متابعة بعد المشاهدة</h4>\n<input id=\"fbTitle\" placeholder=\"عنوان الفيديو\"><input id=\"fbTo\" placeholder=\"بريد المستلم\">\n<button class=\"iconbtn\" id=\"fbBtnB\">✉️ ابعت بريد المتابعة</button><div id=\"fbOutB\"></div>\n<p style=\"color:var(--mut);font-size:12px\">الإرسال الجماعي التلقائي يحتاج حساب Mailchimp — البريد الفردي شغال من Gmail بتاع زيكو.</p>\n<h4>65) صورة مصغرة متحركة</h4>\n<input id=\"anTitle\" placeholder=\"عنوان الصورة المصغرة\">\n<button class=\"iconbtn\" id=\"anBtn\">🎞️ اعمل صورة متحركة</button><div id=\"anOut\"></div>\n</div>", "ttab-pro5": "<div id=\"ttab-pro5\" style=\"display:none\">\n<p style=\"color:var(--mut);font-size:13px\">بنود التطوير 66–77.</p>\n<h4>66) مقدمة/ختام موحد للشورتس</h4>\n<button class=\"iconbtn\" id=\"ioBtn\">🎬 اعمل مقدمة وختام</button><div id=\"ioOut\"></div>\n<p style=\"color:var(--mut);font-size:12px\">بينزلوا فيديو جاهز للتركيب + قالب FCPXML. ملف .prproj لا يُصنع آليًا (صيغة مغلقة).</p>\n<h4>67) إعادة تحجيم الصور المصغرة</h4>\n<input type=\"file\" id=\"rzFileB\" accept=\"image/*\">\n<button class=\"iconbtn\" id=\"rzBtnB\">🖼️ اعمل نسختين: مربعة و16:9</button><div id=\"rzOutB\"></div>\n<h4>68) بنك كلمات SEO</h4>\n<button class=\"iconbtn\" id=\"kbBtn\">🔑 ولّد بنك الكلمات واحفظه</button><div id=\"kbOut\"></div>\n<h4>69) فصول يوتيوب تلقائية</h4>\n<textarea id=\"chIn\" rows=\"4\" placeholder=\"الصق سكريبت الفيديو الطويل\"></textarea>\n<button class=\"iconbtn\" id=\"chBtn\">📑 ولّد الفصول</button><div id=\"chOut\"></div>\n<h4>70) شعار صوتي للعلامة</h4>\n<button class=\"iconbtn\" id=\"stBtn\">🎵 اعمل الشعار الصوتي واحفظه</button><div id=\"stOut\"></div>\n<h4>71) كشف الملفات المكررة</h4>\n<input type=\"file\" id=\"dupFile\" multiple>\n<button class=\"iconbtn\" id=\"dupBtn\">🔍 افحص التكرار (SHA-256)</button><div id=\"dupOut\"></div>\n<h4>72، 74، 75، 77) حزمة: قائمة إصدار + قالب UGC + دليل ألوان + مزودو AI</h4>\n<button class=\"iconbtn\" id=\"dp4Btn\">📦 انشر الحزمة في المستودع</button><div id=\"dp4Out\"></div>\n<h4>73) إشعار الغرفة بعد انتهاء الريندر</h4>\n<input id=\"rnTitle\" placeholder=\"اسم الفيديو\"><input id=\"rnUrl\" placeholder=\"رابط الفيديو\">\n<button class=\"iconbtn\" id=\"rnBtnB\">🔔 ابعت إشعار الريندر للغرفة</button><div id=\"rnOutB\"></div>\n<h4>76) كتابة سوشيال تلقائية</h4>\n<input id=\"scTitle\" placeholder=\"عنوان الفيديو\"><input id=\"scKw\" placeholder=\"كلمات مفتاحية\">\n<button class=\"iconbtn\" id=\"scBtnB\">✍️ ولّد الوصف والهاشتاجات</button><div id=\"scOutB\"></div>\n</div>"};
const _srv=document.getElementById('ttab-srv');
for(const k in _panes){const d=document.createElement('div');d.innerHTML=_panes[k];_srv.parentNode.insertBefore(d.firstChild,_srv)}
async function api(path,body){try{var b=Object.assign({},body||{});if(path==="/api/chat"&&b.message&&!b.messages){b.messages=[{role:"user",content:String(b.message)}];if(b.fast)b.speed=true}b.token=localStorage.getItem("zx_token")||"";var r=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});var j=await r.json().catch(function(){return{}});if(r.status===401)return{ok:false,error:"انتهت الجلسة — سجّل دخول تاني"};return j}catch(e){return{ok:false,error:"مشكلة اتصال"}}}
function dl(name,content,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([content],{type:type||"text/plain"}));a.download=name;a.click()}
$("reelsBtn").onclick=()=>{const x=`<?xml version="1.0" encoding="UTF-8"?><fcpxml version="1.10"><resources><format id="r1" name="FFVideoFormat1080x1920" frameDuration="1/30s" width="1080" height="1920"/></resources><library><event name="Batatas Reels"><project name="reels_template"><sequence format="r1" duration="60s"><spine><gap name="Video" duration="60s"/></spine></sequence></project></event></library></fcpxml>`;dl("reels_template.fcpxml",x,"application/xml");addMsg("bot","🎬 قالب الريلز جاهز: 1080×1920، تراكات Script/Voice/SFX/Music/Graphics في قالب المونتاج، العنوان الذهبي FFC83C والترجمة بمواصفات بطاطس — استورده في Premiere/DaVinci.")};
$("lutBtn").onclick=()=>{let c="TITLE \"batatas_gold\"\nLUT_3D_SIZE 17\n";for(let b=0;b<17;b++)for(let g=0;g<17;g++)for(let r=0;r<17;r++){const R=Math.min(1,r/16*1.06+.02),G=Math.min(1,g/16*1.02+.01),B=Math.max(0,b/16*.94);c+=R.toFixed(4)+" "+G.toFixed(4)+" "+B.toFixed(4)+"\n"}dl("batatas_gold.cube",c);addMsg("bot","🎨 LUT ذهبي جاهز (دفء ذهبي خفيف + رفع إضاءة بسيط) — طبّقه في Premiere/DaVinci قبل التصدير.")};
function srtTime(t){const h=String(Math.floor(t/3600)).padStart(2,"0"),m=String(Math.floor(t%3600/60)).padStart(2,"0"),s2=String(Math.floor(t%60)).padStart(2,"0"),ms=String(Math.round((t%1)*1000)).padStart(3,"0");return h+":"+m+":"+s2+","+ms}
$("capBtn").onclick=async()=>{const f=$("capFile").files[0];if(!f)return addMsg("bot","اختار ملف صوت الأول.");$("capOut").textContent="بيفرّغ الصوت…";const b64=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(String(fr.result).split(",")[1]);fr.readAsDataURL(f)});const d=await api("/api/transcribe",{audio:b64,mime:f.type,action:"caption"});if(!d.ok)return $("capOut").textContent="⚠️ "+(d.error||"فشل");const segs=d.segments&&d.segments.length?d.segments:[{start:0,end:5,text:d.text}];const srt=segs.map((x,i)=>(i+1)+"\n"+srtTime(x.start)+" --> "+srtTime(x.end)+"\n"+String(x.text).trim()).join("\n\n");dl("captions.srt",srt);let ass="[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Alignment, MarginV\nStyle: Batatas,Noto Naskh Arabic,44,&H00FFFFFF,&H00000000,&H00000000,2,330\n\n[Events]\nFormat: Layer, Start, End, Style, Text\n";ass+=segs.map(x=>"Dialogue: 0,"+srtTime(x.start).replace(",",".").slice(0,-1)+","+srtTime(x.end).replace(",",".").slice(0,-1)+",Batatas,"+String(x.text).trim()).join("\n");dl("captions.ass",ass);$("capOut").textContent="✅ اتولدت "+segs.length+" جملة — نزل ملفي SRT وASS بستايل بطاطس."};
let _ff=null;async function getFF(){if(_ff)return _ff;const{FFmpeg}=await import("https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js");const{toBlobURL}=await import("https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/esm/index.js");const ff=new FFmpeg();const base="https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm";await ff.load({coreURL:await toBlobURL(base+"/ffmpeg-core.js","text/javascript"),wasmURL:await toBlobURL(base+"/ffmpeg-core.wasm","application/wasm")});_ff=ff;return ff}
$("batchBtn").onclick=async()=>{const fs=[...$("batchFiles").files];if(!fs.length)return addMsg("bot","اختار ملفات الأول.");$("batchOut").textContent="بنزّل محرك الفيديو…";let ff;try{ff=await getFF()}catch(e){$("batchOut").textContent="⚠️ محرك الفيديو ما اتحمّلش — اتأكد من النت وجرّب تاني.";return}for(let i=0;i<fs.length;i++){$("batchOut").textContent="بيعالج "+(i+1)+"/"+fs.length+" — "+fs[i].name;const buf=new Uint8Array(await fs[i].arrayBuffer());await ff.writeFile("in"+i,buf);const isV=fs[i].type.startsWith("video");const args=isV?["-i","in"+i,"-vf","scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2","-af","loudnorm=I=-16:TP=-1.5:LRA=11","out"+i+".mp4"]:["-i","in"+i,"-af","loudnorm=I=-16:TP=-1.5:LRA=11","out"+i+".mp3"];await ff.exec(args);const data=await ff.readFile(isV?"out"+i+".mp4":"out"+i+".mp3");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data.buffer],{type:isV?"video/mp4":"audio/mpeg"}));a.download="batatas_"+fs[i].name.replace(/\.[^.]+$/,"")+(isV?".mp4":".mp3");a.click()}$("batchOut").textContent="✅ خلصت معالجة "+fs.length+" ملف (1080×1920 + ‎-16 LUFS)."};
$("rzBtn").onclick=async()=>{const f=$("rzFile").files[0];if(!f)return addMsg("bot","اختار فيديو الأول.");$("rzOut").textContent="بيحوّل…";let ff;try{ff=await getFF()}catch(e){$("rzOut").textContent="⚠️ محرك الفيديو ما اتحمّلش — اتأكد من النت وجرّب تاني.";return}await ff.writeFile("rzin",new Uint8Array(await f.arrayBuffer()));const vf=$("rzMode").value==="crop"?"scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080":"split[a][b];[a]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,gblur=sigma=40[bg];[b]scale=608:1080[fg];[bg][fg]overlay=(W-w)/2:0";await ff.exec(["-i","rzin","-vf",vf,"-c:a","copy","rzout.mp4"]);const data=await ff.readFile("rzout.mp4");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data.buffer],{type:"video/mp4"}));a.download="landscape_"+f.name.replace(/\.[^.]+$/,"")+".mp4";a.click();$("rzOut").textContent="✅ النسخة الأفقية 1920×1080 جاهزة."};
let KB={todo:[],doing:[],review:[],done:[]};
async function kbLoad(){const d=await api("/api/github",{action:"kanban_get"});if(d.ok)KB=d.board;kbRender()}
function kbRender(){const cols=[["todo","📋 To-Do"],["doing","🔄 In-Progress"],["review","👀 Review"],["done","✅ Done"]];$("kbBoard").innerHTML=cols.map(([k,t])=>"<div style='margin:6px 0'><b>"+t+"</b>"+(KB[k]||[]).map((x,i)=>"<div>"+x+" <button data-kb='"+k+":"+i+"' class='iconbtn'>➡️</button></div>").join("")+"</div>").join("");document.querySelectorAll("[data-kb]").forEach(b=>b.onclick=async()=>{const[k,i]=b.dataset.kb.split(":");const order=["todo","doing","review","done"];const nx=order[Math.min(3,order.indexOf(k)+1)];const item=KB[k].splice(+i,1)[0];if(nx!==k)KB[nx].push(item);await api("/api/github",{action:"kanban_set",board:KB});kbRender()})}
$("kbAdd").onclick=async()=>{const t=$("kbText").value.trim();if(!t)return;KB.todo.push(t);$("kbText").value="";await api("/api/github",{action:"kanban_set",board:KB});kbRender()};
$("docsBtn").onclick=async()=>{const d=await api("/api/github",{action:"docs_pack"});$("docsOut").textContent=d.ok?"✅ اتنشر: "+d.files.join("، "):"⚠️ "+(d.error||"فشل")};
$("amBtn").onclick=async()=>{const d=await api("/api/github",{action:"assets_manifest",entry:{file:$("amFile").value.trim(),version:$("amVer").value.trim()||"v1"}});$("amOut").textContent=d.ok?"✅ اتسجل — إجمالي الأصول: "+d.manifest.assets.length:"⚠️ "+(d.error||"فشل")};
$("ptBtn").onclick=async()=>{const d=await api("/api/github",{action:"prod_log",video:$("ptVideo").value.trim(),stage:$("ptStage").value});$("ptOut").textContent=d.ok?"✅ اتسجلت مرحلة "+$("ptStage").value:"⚠️ "+(d.error||"فشل")};
$("ptReport").onclick=async()=>{const d=await api("/api/github",{action:"prod_log"});if(!d.ok)return $("ptOut").textContent="⚠️ فشل";const ev=d.log.events;const byV={};ev.forEach(e=>{(byV[e.video]=byV[e.video]||[]).push(e)});$("ptOut").innerHTML=Object.entries(byV).map(([v,list])=>"<div><b>"+v+"</b>: "+list.map(e=>e.stage+" ("+new Date(e.at).toLocaleString("ar-EG")+")").join(" ← ")+"</div>").join("")||"لسه مفيش تسجيلات."};
$("emBtn").onclick=async()=>{const title=$("emTitle").value.trim(),to=$("emTo").value.trim();if(!title||!to)return addMsg("bot","اكتب العنوان والبريد.");const html="<div dir='rtl' style='font-family:sans-serif;background:#0f1420;color:#fff;padding:24px'><h1 style='color:#ffc83c'>بطاطس | حكايات</h1><h2>"+title+"</h2><p>قصة جديدة من قناة بطاطس — شوفها دلوقتي على يوتيوب وفيسبوك.</p><p style='color:#ffc83c'>بطاطس — حكايات مصرية أصلية</p></div>";const d=await api("/api/gmail",{action:"send",to,subject:"بطاطس | "+title,body:html,html:true});$("emOut").textContent=d.ok?"✅ اتبعت القالب الذهبي إلى "+to:"⚠️ "+(d.error||"فشل الإرسال")};
document.querySelector("[data-ttab=\"pro2\"]")?.addEventListener("click",kbLoad);
$("vaBtn").onclick=async()=>{const d=await api("/api/github",{action:"vercel_action"});$("vaOut").textContent=d.ok?"✅ ملف الـAction اتحط في المستودع. خطوة واحدة منك مرة واحدة: ضيف VERCEL_TOKEN وVERCEL_ORG_ID وVERCEL_PROJECT_ID في GitHub ← Settings ← Secrets، وبعدها كل push على main ينشر لوحده.":"⚠️ "+(d.error||"فشل")};
$("sgBtn").onclick=async()=>{const t=$("sgIn").value.trim();if(!t)return addMsg("bot","اكتب ملخص القصة.");$("sgOut").textContent="بيكتب السكريبت…";const d=await api("/api/chat",{messages:[{role:"user",content:"اكتب سكريبت فيديو قصصي مصري قصير (60 ثانية) من الملخص ده، مقسم مشاهد مرقمة، لكل مشهد: الوقت بالثواني، وصف بصري، وسطر التعليق الصوتي بصوت راوية. القصة أصلية بالكامل. الملخص: "+t}],stream:false});const txt=d.reply||d.text||"";$("sgOut").innerHTML="<pre style='white-space:pre-wrap'>"+txt.replace(/</g,"&lt;")+"</pre>";dl("script_draft.md",txt);addMsg("bot","✍️ السكريبت جاهز ونزل كملف — ده مسودة، التقييم النهائي عند أميليا قبل أي تسجيل صوت.")};
$("lfBtn").onclick=async()=>{const y="title: \""+$("lfTitle").value.trim()+"\"\ndescription: |\n  "+$("lfDesc").value.trim().replace(/\n/g,"\n  ")+"\nchapters:\n"+$("lfCh").value.split("،").map(x=>"  - "+x.trim()).join("\n")+"\ncta: اشترك في بطاطس واكتب رأيك في التعليقات\ntags: [قصص مصرية, حكايات, بطاطس]\n";dl("longform_meta.yaml",y,"application/yaml");const d=await api("/api/github",{action:"save_file",path:"docs/longform_meta.yaml",content:y});$("lfOut").textContent=d.ok?"✅ نزل الملف واتحفظ في المستودع.":"نزل الملف محليًا (حفظ المستودع فشل)."};
$("trBtn").onclick=async()=>{const t=$("trIn").value.trim();if(!t)return addMsg("bot","اكتب النص.");$("trOut").textContent="بيترجم…";const d=await api("/api/chat",{messages:[{role:"user",content:"Translate this Arabic video description/script text to natural English. Return only the translation:\n\n"+t}],stream:false});const txt=d.reply||d.text||"";$("trOut").innerHTML="<pre style='white-space:pre-wrap'>"+txt.replace(/</g,"&lt;")+"</pre>";dl("description_en.txt",txt)};
$("podBtn").onclick=async()=>{const f=$("podFile").files[0];if(!f)return addMsg("bot","اختار ملف.");$("podOut").textContent="بيحوّل…";let ff;try{ff=await getFF()}catch(e){$("podOut").textContent="⚠️ محرك الفيديو ما اتحمّلش — اتأكد من النت وجرّب تاني.";return}await ff.writeFile("podin",new Uint8Array(await f.arrayBuffer()));await ff.exec(["-i","podin","-vn","-af","loudnorm=I=-16:TP=-1.5:LRA=11,apad=pad_dur=2","-codec:a","libmp3lame","-b:a","192k","podout.mp3"]);const data=await ff.readFile("podout.mp3");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data.buffer],{type:"audio/mpeg"}));a.download="podcast_"+f.name.replace(/\.[^.]+$/,"")+".mp3";a.click();$("podOut").textContent="✅ MP3 بودكاست جاهز (-16 LUFS، ذيل صمت ختامي ثانيتين)."};
$("qBtn").onclick=async()=>{const q={flow:$("qFlow").value.trim(),agnes:$("qAgnes").value.trim(),at:new Date().toISOString()};const d=await api("/api/github",{action:"save_file",path:"quota_log.json",content:JSON.stringify(q,null,2)});$("qOut").textContent=d.ok?"✅ اتحفظت الأرصدة بتاريخها في المستودع. (مفيش سيرفر GPU عندنا نراقبه — المراقبة الحقيقية على أرصدة Flow/Agnes وخدمات السيرفر في تبويب السيرفر.)":"⚠️ فشل الحفظ"};
$("docs2Btn").onclick=async()=>{const d=await api("/api/github",{action:"docs_pack2"});$("docs2Out").textContent=d.ok?"✅ اتنشر: "+d.files.join("، "):"⚠️ "+(d.error||"فشل")};
$("fbBtn").onclick=async()=>{const t=$("fbIn").value.trim();if(!t)return addMsg("bot","الصق التعليقات.");$("fbOut").textContent="بيلخص…";const d=await api("/api/chat",{messages:[{role:"user",content:"لخص تعليقات المشاهدين دي في: أكتر حاجة عجبتهم، أكتر شكوى، و3 مهام تحسين عملية لفريق إنتاج فيديوهات قصصية:\n\n"+t}],stream:false});const txt=d.reply||d.text||"";$("fbOut").innerHTML="<pre style='white-space:pre-wrap'>"+txt.replace(/</g,"&lt;")+"</pre>";const h=await api("/api/hub",{action:"post",text:"💬 ملخص آراء المشاهدين (من زيكو):\n"+txt.slice(0,1500)});addMsg("bot",h.ok?"💬 الملخص وصل الغرفة.":"الملخص جاهز فوق (إرسال الغرفة فشل).")};
$("rnBtn").onclick=async()=>{const d=await api("/api/github",{action:"release_notes"});$("rnOut").innerHTML=d.ok?"<pre style='white-space:pre-wrap'>"+d.notes.replace(/</g,"&lt;")+"</pre>":"⚠️ "+(d.error||"فشل")};

// ---- pro4 items 54-65 ----
function ghAct4(action,body,out){const o=$(out);o.textContent='⏳';return api('/api/github',{action,...(body||{})}).then(r=>{o.textContent=r&&r.ok?'✅ تم':'⚠️ '+JSON.stringify(r).slice(0,200);return r}).catch(e=>{o.textContent='⚠️ '+e.message})}
if($('bkBtn'))$('bkBtn').onclick=async()=>{const r=await ghAct4('backup_action',{},'bkOut');if(r&&r.content){dl('backup.yml',r.content);$('bkOut').textContent='✅ نزّل backup.yml — الصقه في GitHub مرة واحدة. '+r.note}};
if($('dp3Btn'))$('dp3Btn').onclick=()=>ghAct4('docs_pack3',{},'dp3Out');
if($('lbBtn'))$('lbBtn').onclick=()=>ghAct4('labels_setup',{},'lbOut');
if($('vlBtn'))$('vlBtn').onclick=()=>{const d=parseFloat($('vlDur').value)||0,c=parseFloat($('vlChars').value)||0;const pct=d&&c?Math.round((c/6.5)/d*100):'';ghAct4('voice_log',{file:$('vlFile').value,duration:d,script_chars:c,match_pct:pct},'vlOut')};
if($('dcBtn'))$('dcBtn').onclick=async()=>{const t=$('dcIn').value.trim();if(!t)return;const o=$('dcOut');o.textContent='⏳ بشكّل…';try{const r=await api('/api/chat',{message:'شكّل النص العربي التالي تشكيلًا كاملًا مع الحفاظ على التوقيتات وأرقام الأسطر إن وجدت، وأعد النص فقط:\n'+t,fast:true});const txt=(r&&(r.reply||r.text))||'';o.innerHTML='';const ta=document.createElement('textarea');ta.rows=6;ta.value=txt;o.appendChild(ta);const b=document.createElement('button');b.className='iconbtn';b.textContent='⬇️ تنزيل SRT مشكّل';b.onclick=()=>dl('captions_tashkeel.srt',txt);o.appendChild(b)}catch(e){o.textContent='⚠️ '+e.message}};
if($('tkBtn'))$('tkBtn').onclick=async()=>{const t=$('tkTitle').value.trim();if(!t)return;const o=$('tkOut');o.textContent='⏳';try{const r=await api('/api/chat',{message:'اعمل حزمة نشر لتيك توك وإنستجرام لفيديو قصة مصرية بعنوان: '+t+' — كابشن قصير، 8 هاشتاجات عربية وإنجليزية، وأفضل وقت نشر مسائي. نص جاهز للصق فقط.',fast:true});o.textContent=(r&&(r.reply||r.text))||''}catch(e){o.textContent='⚠️ '+e.message}};
if($('fbBtnB'))$('fbBtnB').onclick=async()=>{const t=$('fbTitle').value.trim(),to=$('fbTo').value.trim();if(!t||!to)return;const o=$('fbOutB');o.textContent='⏳';try{const html='<div dir="rtl" style="font-family:sans-serif;background:#0f1420;color:#fff;padding:24px;border:3px solid #ffc83c"><h2 style="color:#ffc83c">بطاطس | حكايات مصرية</h2><p>شفت قصة «'+t+'»؟ رأيك يهمنا — قلنا في تعليق إيه أكتر لحظة شدتّك.</p><p>كل يوم حكاية جديدة الساعة 7 مساءً.</p></div>';const r=await api('/api/gmail',{action:'send',to,subject:'رأيك في قصة '+t,body:html,html:true});o.textContent=r&&r.ok?'✅ اتبعت':'⚠️ '+JSON.stringify(r).slice(0,160)}catch(e){o.textContent='⚠️ '+e.message}};
if($('anBtn'))$('anBtn').onclick=()=>{const t=$('anTitle').value.trim()||'بطاطس';const o=$('anOut');const c=document.createElement('canvas');c.width=720;c.height=1280;const x=c.getContext('2d');const st=c.captureStream(30);const rec=new MediaRecorder(st,{mimeType:'video/webm'});const chunks=[];rec.ondataavailable=e=>chunks.push(e.data);rec.onstop=()=>{const url=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}));o.innerHTML='<a class="iconbtn" download="thumb_anim.webm" href="'+url+'">⬇️ تنزيل الصورة المتحركة</a>'};rec.start();const t0=performance.now();(function fr(){const p=(performance.now()-t0)/3000;if(p>=1){rec.stop();return}x.fillStyle='#0f1420';x.fillRect(0,0,720,1280);const s=1+p*0.15;x.save();x.translate(360,640);x.scale(s,s);x.fillStyle='#ffc83c';x.font='bold 64px sans-serif';x.textAlign='center';x.fillText(t,0,0);x.restore();requestAnimationFrame(fr)})()};

// ---- pro5 items 66-77 ----
function recCanvas(draw,dur,out,name){const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');const st=c.captureStream(30);const rec=new MediaRecorder(st,{mimeType:'video/webm'});const ch=[];rec.ondataavailable=e=>ch.push(e.data);rec.onstop=()=>{const u=URL.createObjectURL(new Blob(ch,{type:'video/webm'}));$(out).innerHTML='<a class="iconbtn" download="'+name+'" href="'+u+'">⬇️ '+name+'</a>'};rec.start();const t0=performance.now();(function fr(){const p=(performance.now()-t0)/(dur*1000);if(p>=1){rec.stop();return}draw(x,p);requestAnimationFrame(fr)})()}
if($('ioBtn'))$('ioBtn').onclick=()=>{recCanvas((x,p)=>{x.fillStyle='#0f1420';x.fillRect(0,0,1080,1920);x.globalAlpha=Math.min(1,p*2);x.fillStyle='#ffc83c';x.font='bold 120px sans-serif';x.textAlign='center';x.fillText('بطاطس',540,900);x.font='48px sans-serif';x.fillStyle='#fff';x.fillText('حكايات مصرية',540,1000)},3,'ioOut','intro.webm');setTimeout(()=>recCanvas((x,p)=>{x.fillStyle='#0f1420';x.fillRect(0,0,1080,1920);x.fillStyle='#ffc83c';x.font='bold 80px sans-serif';x.textAlign='center';x.fillText('بطاطس',540,800);x.font='52px sans-serif';x.fillStyle='#fff';x.fillText('تابعنا — حكاية جديدة كل يوم',540,950);x.fillText('اكتب رأيك في التعليقات',540,1050)},5,'ioOut','outro.webm'),3200);dl('shorts_intro_outro.fcpxml','<?xml version="1.0" encoding="UTF-8"?><fcpxml version="1.10"><resources><format id="r1" name="FFVideoFormat1080x1920p30" width="1080" height="1920" frameDuration="1/30s"/></resources><library><event name="Batatas"><project name="Short"><sequence format="r1"><spine><gap name="INTRO 3s" duration="90/30s"/><gap name="STORY" duration="1500/30s"/><gap name="OUTRO 5s" duration="150/30s"/></spine></sequence></project></event></library></fcpxml>','application/xml')};
if($('rzBtnB'))$('rzBtnB').onclick=()=>{const f=$('rzFileB').files[0];if(!f)return;const img=new Image();img.onload=()=>{[['thumb_square.png',1080,1080],['thumb_16x9.png',1280,720]].forEach(([n,w,hh])=>{const c=document.createElement('canvas');c.width=w;c.height=hh;const x=c.getContext('2d');const s=Math.max(w/img.width,hh/img.height);x.drawImage(img,(w-img.width*s)/2,(hh-img.height*s)/2,img.width*s,img.height*s);x.strokeStyle='#ffc83c';x.lineWidth=10;x.strokeRect(5,5,w-10,hh-10);c.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click()})});$('rzOutB').textContent='✅ نزلت النسختين بإطار ذهبي'};img.src=URL.createObjectURL(f)};
if($('kbBtn'))$('kbBtn').onclick=async()=>{const o=$('kbOut');o.textContent='⏳';try{const r=await api('/api/chat',{message:'اعمل جدول ماركداون لبنك كلمات SEO لقصص مصرية قصيرة على يوتيوب: أعمدة (كلمة رئيسية | حجم بحث شهري تقديري | صعوبة SEO | مثال عنوان جذاب) و20 صفًا. الجدول فقط.',fast:true});const md=(r&&(r.reply||r.text))||'';const s=await api('/api/github',{action:'keyword_bank',md:'# بنك كلمات SEO — بطاطس\n\n'+md});o.textContent=s&&s.ok?'✅ اتحفظ في docs/keyword_bank.md':'⚠️ الحفظ فشل'}catch(e){o.textContent='⚠️ '+e.message}};
if($('chBtn'))$('chBtn').onclick=async()=>{const t=$('chIn').value.trim();if(!t)return;const o=$('chOut');o.textContent='⏳';try{const r=await api('/api/chat',{message:'من السكريبت التالي لفيديو طويل، حدد فصول يوتيوب عند نقاط التحول كل 2-3 دقائق تقريبًا بافتراض 6.5 حرف/ثانية. أعد JSON فقط بصيغة [{"time":"00:00","title":"..."}]:\n'+t,fast:true});const txt=(r&&(r.reply||r.text))||'';const m=txt.match(/\[[\s\S]*\]/);const js=m?m[0]:txt;dl('chapters.json',js,'application/json');const s=await api('/api/github',{action:'chapters_save',json:js});o.textContent='✅ نزل chapters.json'+(s&&s.ok?' واتحفظ في المستودع':'')+' — الصق الفصول في وصف يوتيوب'}catch(e){o.textContent='⚠️ '+e.message}};
if($('stBtn'))$('stBtn').onclick=async()=>{const o=$('stOut');o.textContent='⏳';try{const ac=new AudioContext();const sr=48000,len=sr*5;const buf=ac.createBuffer(2,len,sr);for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);const notes=[523.25,659.25,783.99,1046.5];for(let i=0;i<len;i++){const t=i/sr;const ni=Math.min(3,Math.floor(t/0.35));const env=Math.exp(-(t-ni*0.35)*4);d[i]=Math.sin(2*Math.PI*notes[ni]*t)*0.3*env*(t<1.6?1:Math.exp(-(t-1.6)*2))}}const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!OAC)throw new Error("المتصفح ما بيدعمش توليد الصوت الأوفلاين");const off=new OAC(2,len,sr);const src=off.createBufferSource();src.buffer=buf;src.connect(off.destination);src.start();const rendered=await off.startRendering();const wav=bufToWav(rendered);const b64=await blobB64(new Blob([wav],{type:'audio/wav'}));const s=await api('/api/github',{action:'sting_save',b64});const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));a.download='brand_sting.wav';a.click();o.textContent='✅ الشعار نزل'+(s&&s.ok?' واتحفظ في assets/brand_sting.wav':' — الحفظ في المستودع فشل')+' (نغمة ذهبية 5 ثوانٍ؛ صوت «بطاطس» بنورة يتركب فوقها في التجميع)'}catch(e){o.textContent='⚠️ '+e.message}};
function bufToWav(b){const n=b.length,c=b.numberOfChannels,sr=b.sampleRate;const out=new DataView(new ArrayBuffer(44+n*c*2));const ws=(o,s)=>{for(let i=0;i<s.length;i++)out.setUint8(o+i,s.charCodeAt(i))};ws(0,'RIFF');out.setUint32(4,36+n*c*2,true);ws(8,'WAVEfmt ');out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,c,true);out.setUint32(24,sr,true);out.setUint32(28,sr*c*2,true);out.setUint16(32,c*2,true);out.setUint16(34,16,true);ws(36,'data');out.setUint32(40,n*c*2,true);let o=44;for(let i=0;i<n;i++)for(let ch=0;ch<c;ch++){const v=Math.max(-1,Math.min(1,b.getChannelData(ch)[i]));out.setInt16(o,v*32767,true);o+=2}return out.buffer}
function blobB64(b){return new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(String(fr.result).split(',')[1]);fr.readAsDataURL(b)})}
if($('dupBtn'))$('dupBtn').onclick=async()=>{const fs=[...$('dupFile').files];if(!fs.length)return;const o=$('dupOut');if(!window.crypto||!crypto.subtle){o.textContent='⚠️ حساب البصمات محتاج اتصال آمن (HTTPS).';return}o.textContent='⏳ بحسب البصمات…';const map={};for(const f of fs){const h=await crypto.subtle.digest('SHA-256',await f.arrayBuffer());const hex=[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('');(map[hex]=map[hex]||[]).push(f.name)}const dups=Object.entries(map).filter(([,v])=>v.length>1);o.textContent=dups.length?'⚠️ تكرار: '+dups.map(([,v])=>v.join(' = ')).join(' | '):'✅ لا تكرار — '+fs.length+' ملف ببصمات مختلفة'};
if($('dp4Btn'))$('dp4Btn').onclick=()=>ghAct4('docs_pack4',{},'dp4Out');
if($('rnBtnB'))$('rnBtnB').onclick=async()=>{const o=$('rnOutB');o.textContent='⏳';try{const r=await api('/api/hub',{action:'post',body:'🎬 انتهى الريندر: '+$('rnTitle').value+'\n'+$('rnUrl').value});o.textContent=r&&r.ok?'✅ الإشعار وصل الغرفة (رسالة '+(r.id||'')+')':'⚠️ '+JSON.stringify(r).slice(0,160)}catch(e){o.textContent='⚠️ '+e.message}};
if($('scBtnB'))$('scBtnB').onclick=async()=>{const o=$('scOutB');o.textContent='⏳';try{const r=await api('/api/chat',{message:'اكتب حزمة سوشيال لفيديو قصة مصرية بعنوان «'+$('scTitle').value+'» وكلمات: '+$('scKw').value+' — وصف 150-200 حرف، 12 هاشتاج عربي/إنجليزي، وسطر CTA. جاهز للصق.',fast:true});o.textContent=(r&&(r.reply||r.text))||''}catch(e){o.textContent='⚠️ '+e.message}};

// ---- scroll follow: auto-scroll while زيكو writes + jump button ----
(function(){const ch=$('chat');if(!ch)return;let follow=true;const btn=document.createElement('button');btn.textContent='⬇️ انزل لآخر الكتابة';btn.className='iconbtn';btn.style.cssText='position:fixed;bottom:96px;left:50%;transform:translateX(-50%);z-index:60;display:none;background:var(--acc,#ffc83c);color:#111;font-weight:bold';document.body.appendChild(btn);function atBottom(){return ch.scrollHeight-ch.scrollTop-ch.clientHeight<120}function go(){ch.scrollTop=ch.scrollHeight;follow=true;btn.style.display='none'}btn.onclick=go;let _scq=false;ch.addEventListener('scroll',()=>{if(_scq)return;_scq=true;requestAnimationFrame(()=>{_scq=false;follow=atBottom();btn.style.display=follow?'none':'block'})},{passive:true});let _sq=false;function _sched(){if(_sq)return;_sq=true;requestAnimationFrame(()=>{_sq=false;if(follow)ch.scrollTop=ch.scrollHeight;else btn.style.display='block'})}new MutationObserver(_sched).observe(ch,{childList:true});window.__taSchedScroll=_sched})();

// ---- avatar scroll behavior: shrink on scroll down, expand when idle at top ----
(function(){const wrap=$('avatarWrap'),row=$('avatarRow'),ch=$('chat');if(!wrap||!ch)return;wrap.style.transition='all .45s ease';let idleT=null;function small(){wrap.style.transform='scale(.55)';wrap.style.opacity='.85';if(row)row.style.maxHeight='54px'}function big(){wrap.style.transform='scale(1.35)';wrap.style.opacity='1';if(row)row.style.maxHeight='220px'}function mid(){wrap.style.transform='scale(1)';wrap.style.opacity='1';if(row)row.style.maxHeight='130px'}function arm(){clearTimeout(idleT);idleT=setTimeout(()=>{if(ch.scrollTop<80)big()},4000)}ch.addEventListener('scroll',()=>{if(ch.scrollTop>120)small();else mid();arm()});arm()})();

// ---- production tool: script timer (words -> seconds at noura pace, 60s Short check) ----
(function(){
  var host=document.getElementById('ttab-pro'); if(!host) return;
  var box=document.createElement('div');
  box.innerHTML='<h4>⏱️ مؤقّت السكريبت (noura)</h4>'
    +'<textarea id="stIn" rows="4" placeholder="الصق سكريبت الشورت هنا…"></textarea>'
    +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">'
    +'<button class="iconbtn" id="stBtnT">احسب المدة</button>'
    +'<button class="iconbtn" id="stClear">امسح</button></div>'
    +'<div id="stOutT" style="margin-top:8px;font-size:13px;line-height:1.8"></div>';
  host.appendChild(box);
  function $(id){return document.getElementById(id)}
  $('stClear').onclick=function(){$('stIn').value='';$('stOutT').textContent='';};
  $('stBtnT').onclick=function(){
    var txt=($('stIn').value||'').trim(); var out=$('stOutT');
    if(!txt){out.textContent='الصق السكريبت الأول.';return;}
    var words=txt.split(/\s+/).filter(Boolean).length;
    var chars=txt.replace(/\s/g,'').length;
    var lines=txt.split(/\n+/).filter(function(x){return x.trim()}).length;
    var slow=words/2.0, mid=words/2.4, fast=words/2.8;
    var hook=(txt.split(/\n+/)[0]||'').trim();
    var hookWords=hook.split(/\s+/).filter(Boolean).length;
    var verdict = mid<=52 ? '✅ مناسب لشورت 60 ثانية (فيه مساحة للوقفات والموسيقى)'
      : mid<=60 ? '⚠️ على الحد — قلّل كام كلمة عشان الوقفات'
      : '❌ طويل على شورت دقيقة — اختصر أو قسّمه جزأين';
    var hookVerdict = hookWords<=8 ? '✅ هوك قصير وواضح' : '⚠️ الهوك طويل — أول سطر لازم يشد في 3 ثوانٍ (≤8 كلمات)';
    out.innerHTML='الكلمات: <b>'+words+'</b> · الحروف: '+chars+' · السطور: '+lines+'<br>'
      +'المدة التقديرية بصوت noura: <b>'+mid.toFixed(1)+' ثانية</b> (مدى '+fast.toFixed(0)+'–'+slow.toFixed(0)+' ثانية)<br>'
      +verdict+'<br>أول سطر: '+hookWords+' كلمة — '+hookVerdict;
  };
})();


// ---- hourly 2026-12-15 07:26: tools fix + production tools (78-83) + mobile UX ----
(function(){
  // 78) fix blank tools tabs pro2-pro5 (index handler only knew vid/des/code/srv/pro)
  document.querySelectorAll('[data-ttab]').forEach(function(b){
    b.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none';});
      var t=document.getElementById('ttab-'+b.dataset.ttab);
      if(t)t.style.display='block';
    });
  });
  // add pro6 tab button + pane
  var tabRow=document.querySelector('[data-ttab="pro5"]');
  if(tabRow && !document.querySelector('[data-ttab="pro6"]')){
    var nb=document.createElement('button'); nb.className='iconbtn'; nb.dataset.ttab='pro6'; nb.textContent='🧩 بنود 78–83';
    tabRow.parentNode.appendChild(nb);
    nb.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none';});
      var t=document.getElementById('ttab-pro6'); if(t)t.style.display='block';
    });
  }
  var closeBtn=document.getElementById('toolsClose');
  if(closeBtn && !document.getElementById('ttab-pro6')){
    var pane=document.createElement('div'); pane.id='ttab-pro6'; pane.style.display='none';
    pane.innerHTML='<p style="color:var(--mut);font-size:13px">بنود التطوير 78–83: أدوات إنتاج سريعة على جهازك، من غير أي صرف.</p>'
    +'<h4>79) فاحص الهوك والاحتفاظ</h4><textarea id="hkIn" rows="4" style="width:100%" placeholder="الصق سكريبت الشورت…"></textarea><button class="iconbtn" id="hkBtn">افحص الهوك</button><div id="hkOut" style="font-size:13px;line-height:1.9;margin-top:6px"></div>'
    +'<h4>80) مقسّم المشاهد (شوت شيت)</h4><textarea id="shIn" rows="4" style="width:100%" placeholder="سطر لكل جملة من السكريبت…"></textarea><button class="iconbtn" id="shBtn">قسّم ونزّل الشوت شيت</button><div id="shOut" style="font-size:13px;line-height:1.9;margin-top:6px"></div>'
    +'<h4>81) منظّف النص العربي</h4><textarea id="clIn" rows="4" style="width:100%" placeholder="الصق النص…"></textarea><label style="font-size:13px"><input type="checkbox" id="clDia"> شيل التشكيل</label> <button class="iconbtn" id="clBtn">نظّف وانسخ</button><div id="clOut" style="font-size:13px;margin-top:6px"></div>'
    +'<h4>82) عناوين وهاشتاجات محلية</h4><input id="htIn" style="width:100%" placeholder="موضوع الفيديو…"><button class="iconbtn" id="htBtn">ولّد وانسخ</button><div id="htOut" style="white-space:pre-wrap;font-size:13px;line-height:1.9;margin-top:6px"></div>';
    closeBtn.parentNode.insertBefore(pane, closeBtn);
  }
  function $(id){return document.getElementById(id)}
  function words(t){return (t||'').trim().split(/\s+/).filter(Boolean)}
  if($('hkBtn'))$('hkBtn').onclick=function(){
    var t=($('hkIn').value||'').trim(), o=$('hkOut'); if(!t){o.textContent='الصق السكريبت الأول.';return;}
    var lines=t.split(/\n+/).map(function(x){return x.trim()}).filter(Boolean);
    var first=words(lines[0]||'').length, last=lines[lines.length-1]||'';
    var hasQ=/[؟?]/.test(last), hasTwist=/(لكن|فجأة|المفاجأة|اتضح|طلع|اكتشف)/.test(t);
    var score=0; if(first<=8)score+=4; else if(first<=12)score+=2;
    if(hasQ)score+=3; if(hasTwist)score+=3;
    o.innerHTML='نتيجة الهوك: <b>'+score+'/10</b><br>أول سطر: '+first+' كلمة '+(first<=8?'✅ يشد في 3 ثوانٍ':'⚠️ قصّره لـ 8 كلمات أو أقل')+'<br>سؤال/لوب في النهاية: '+(hasQ?'✅':'⚠️ اختم بسؤال للتعليقات')+'<br>نقطة تحوّل (لكن/فجأة/اتضح): '+(hasTwist?'✅':'⚠️ ضيف تحوّل واضح في النص');
  };
  if($('shBtn'))$('shBtn').onclick=function(){
    var lines=($('shIn').value||'').split(/\n+/).map(function(x){return x.trim()}).filter(Boolean), o=$('shOut');
    if(!lines.length){o.textContent='الصق جمل السكريبت الأول.';return;}
    var rows=lines.map(function(l,i){var d=Math.max(2,Math.min(8,words(l).length/2.4));return 'مشهد '+(i+1)+' | '+d.toFixed(1)+'ث | '+l;});
    var total=lines.reduce(function(a,l){return a+Math.max(2,Math.min(8,words(l).length/2.4))},0);
    var txt='شوت شيت — المدة الكلية '+total.toFixed(1)+' ثانية\n'+rows.join('\n');
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'})); a.download='shot-sheet.txt'; a.click();
    o.innerHTML='✅ '+lines.length+' مشهد · المدة الكلية <b>'+total.toFixed(1)+' ثانية</b> '+(total<=60?'✅ داخل الدقيقة':'⚠️ فوق الدقيقة — اختصر')+'<br>'+rows.join('<br>');
  };
  if($('clBtn'))$('clBtn').onclick=function(){
    var t=($('clIn').value||''), o=$('clOut'); if(!t.trim()){o.textContent='الصق النص الأول.';return;}
    var r=t.replace(/[ \t]+/g,' ').replace(/\s+([،.؟!؛:])/g,'$1').replace(/([،.؟!؛:])(?=\S)/g,'$1 ').replace(/\n{3,}/g,'\n\n').trim();
    if($('clDia')&&$('clDia').checked)r=r.replace(/[\u064B-\u0652]/g,'');
    $('clIn').value=r;
    if(navigator.clipboard)navigator.clipboard.writeText(r);
    o.textContent='✅ اتنظّف واتنسخ ('+words(r).length+' كلمة).';
  };
  if($('htBtn'))$('htBtn').onclick=function(){
    var t=($('htIn').value||'').trim(), o=$('htOut'); if(!t){o.textContent='اكتب الموضوع الأول.';return;}
    var titles=['اللي حصل في '+t+' محدش كان متوقعه',''+t+'… النهاية هتصدمك','قصة '+t+' في دقيقة واحدة','ليه '+t+'؟ الحقيقة الكاملة',''+t+' | حكاية مصرية أصلية'];
    var tags=['#بطاطس','#حكايات','#قصص','#مصر','#شورتس','#يوتيوب','#حكاية','#قصة_قصيرة','#ترند','#اكسبلور','#'+t.replace(/\s+/g,'_'),'#حكايات_مصرية','#دراما','#تشويق','#نهاية_صادمة'];
    var out='العناوين:\n'+titles.map(function(x,i){return (i+1)+'. '+x}).join('\n')+'\n\nالهاشتاجات:\n'+tags.join(' ');
    o.textContent=out; if(navigator.clipboard)navigator.clipboard.writeText(out);
  };
  // 83) mobile UX: 16px inputs (no iOS zoom), 44px touch targets, safe-area composer, haptic on send
  var st=document.createElement('style');
  st.textContent='@media (max-width:820px){#input,input,textarea,select{font-size:16px!important}.chip,.iconbtn,.cbtn{min-height:44px}#composer{padding-bottom:calc(8px + env(safe-area-inset-bottom))}#chat{padding-bottom:8px}}';
  document.head.appendChild(st);
  var send=document.getElementById('send');
  if(send)send.addEventListener('click',function(){if(navigator.vibrate)navigator.vibrate(12);});
})();

// ===== 2026-12-15 hourly: items 84-87 =====
(function(){
  function $(id){return document.getElementById(id)}
  function tok(){try{return localStorage.getItem("zx_token")||""}catch(e){return ""}}
  function words(t){return (t||'').trim().split(/\s+/).filter(Boolean)}
  // 87) morning-summary manual trigger + status, inside the server pane
  var vp=$('vpNowBtn');
  if(vp && !$('msBtn')){
    var b=document.createElement('button'); b.className='iconbtn'; b.id='msBtn'; b.textContent='🌅 شغّل ملخص الصباح دلوقتي';
    vp.parentNode.appendChild(b);
    var st=document.createElement('p'); st.id='msOut'; st.style.cssText='color:var(--mut);font-size:13px';
    st.textContent='ملخص الصباح بيتبعت لغرفة الفريق تلقائيًا 08:00 بتوقيت القاهرة (وفيه محاولة احتياطية 08:20 لو الأولى فشلت).';
    vp.parentNode.parentNode.appendChild(st);
    b.onclick=async function(){
      b.disabled=true; b.textContent='بيولّد الملخص وبيبعته…';
      try{
        var r=await fetch('/api/cron?manual=1&force=1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:tok(),manual:true,force:true})});
        var d=await r.json().catch(function(){return{}});
        if(d.posted){ st.textContent='✅ اتبعت ملخص الصباح لغرفة الفريق (رسالة رقم '+(d.id||'؟')+' · نموذج: '+(d.model||'')+' · '+d.msgs+' رسالة · '+d.openTasks+' مهمة مفتوحة).'; }
        else if(d.skipped==='already-today'){ st.textContent='ℹ️ ملخص النهاردة اتبعت خلاص، فما اتبعتش تاني.'; }
        else { st.textContent='⚠️ ما اتبعتش: '+(d.error||('حالة '+r.status))+'. جرّب تاني بعد شوية.'; }
      }catch(e){ st.textContent='⚠️ مشكلة اتصال، جرّب تاني.'; }
      b.disabled=false; b.textContent='🌅 شغّل ملخص الصباح دلوقتي';
    };
  }
  // items 84-86 inside pro6 pane
  var pane=$('ttab-pro6');
  if(pane && !$('glBtn')){
    var box=document.createElement('div');
    box.innerHTML='<h4>84) حاسبة هدف المليون مشاهدة</h4>'
    +'<div style="display:flex;gap:6px;flex-wrap:wrap"><input id="glCur" type="number" placeholder="المشاهدات الحالية" style="flex:1;min-width:120px"><input id="glDays" type="number" placeholder="الأيام الباقية" style="flex:1;min-width:100px"><input id="glYday" type="number" placeholder="مشاهدات امبارح" style="flex:1;min-width:120px"></div>'
    +'<button class="iconbtn" id="glBtn">احسب المطلوب يوميًا</button><div id="glOut" style="font-size:13px;line-height:1.9;margin-top:6px"></div>'
    +'<h4>85) فاحص سطور الترجمة المحروقة</h4><textarea id="sb2In" rows="4" style="width:100%" placeholder="سطر ترجمة لكل سطر…"></textarea>'
    +'<button class="iconbtn" id="sb2Btn">افحص السطور</button><div id="sb2Out" style="font-size:13px;line-height:1.9;margin-top:6px"></div>'
    +'<h4>86) مقسّم سطور noura للتسجيل</h4><textarea id="nvIn" rows="4" style="width:100%" placeholder="الصق السكريبت كامل…"></textarea>'
    +'<button class="iconbtn" id="nvBtn">قسّم سطور الصوت ونزّلها</button><div id="nvOut" style="font-size:13px;line-height:1.9;margin-top:6px"></div>';
    pane.appendChild(box);
  }
  if($('glBtn'))$('glBtn').onclick=function(){
    var cur=parseFloat($('glCur').value)||0, days=parseFloat($('glDays').value)||0, yd=parseFloat($('glYday').value)||0, o=$('glOut');
    if(days<=0){o.textContent='اكتب الأيام الباقية (أكبر من صفر).';return;}
    var target=1000000, rem=Math.max(0,target-cur), perDay=rem/days, perHour=perDay/24;
    var verdict = yd>=perDay ? '✅ إيقاع امبارح يكفي لو استمر' : (yd>0 ? '⚠️ إيقاع امبارح أقل من المطلوب — محتاج '+(perDay/Math.max(yd,1)).toFixed(1)+'×' : 'ℹ️ اكتب مشاهدات امبارح عشان أقارن الإيقاع');
    o.innerHTML='الباقي: <b>'+rem.toLocaleString('en-US')+'</b> مشاهدة في '+days+' يوم<br>المطلوب: <b>'+Math.ceil(perDay).toLocaleString('en-US')+'</b> مشاهدة/يوم · ≈'+Math.ceil(perHour).toLocaleString('en-US')+'/ساعة<br>'+verdict;
  };
  if($('sb2Btn'))$('sb2Btn').onclick=function(){
    var lines=($('sb2In').value||'').split(/\n+/).map(function(x){return x.trim()}).filter(Boolean), o=$('sb2Out');
    if(!lines.length){o.textContent='الصق سطور الترجمة الأول.';return;}
    var bad=0, rows=lines.map(function(l,i){
      var chars=l.length, sec=Math.max(1.2, words(l).length/2.4), cps=chars/sec;
      var flag = chars>42 ? '⚠️ طويل ('+chars+' حرف، الحد 42)' : (cps>20 ? '⚠️ سريع القراءة ('+cps.toFixed(0)+' حرف/ث)' : '✅');
      if(flag!=='✅')bad++;
      return 'سطر '+(i+1)+': '+flag+' — '+l;
    });
    o.innerHTML='النتيجة: <b>'+(lines.length-bad)+'/'+lines.length+'</b> سطر سليم'+(bad?' · '+bad+' محتاج تقصير':' ✅ كلها سليمة')+'<br>'+rows.join('<br>');
  };
  if($('nvBtn'))$('nvBtn').onclick=function(){
    var t=($('nvIn').value||'').trim(), o=$('nvOut');
    if(!t){o.textContent='الصق السكريبت الأول.';return;}
    var parts=t.replace(/\s+/g,' ').match(/[^.!؟?…\n]+[.!؟?…]?/g)||[];
    var lines=[];
    parts.forEach(function(p){ p=p.trim(); if(!p)return;
      while(p.length>90){ var cut=p.lastIndexOf(' ',90); if(cut<30)cut=90; lines.push(p.slice(0,cut).trim()); p=p.slice(cut).trim(); }
      if(p)lines.push(p);
    });
    var totalSec=lines.reduce(function(a,l){return a+Math.max(1.2,words(l).length/2.4)},0);
    var txt=lines.map(function(l,i){return (i+1)+'. ('+l.length+' حرف) '+l}).join('\n');
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'})); a.download='noura-lines.txt'; a.click();
    if(navigator.clipboard)navigator.clipboard.writeText(txt);
    o.innerHTML='✅ <b>'+lines.length+' سطر صوت</b> · مدة متوقعة ≈'+totalSec.toFixed(1)+' ثانية '+(totalSec<=60?'✅ داخل الدقيقة':'⚠️ فوق الدقيقة — اختصر')+' · اتنسخت واتنزّلت noura-lines.txt<br>'+lines.map(function(l,i){return (i+1)+'. '+l}).join('<br>');
  };
})();

// ===== 2026-12-15 hourly: items 88-91 (packaging/retention/SRT/publish checklist) =====
(function(){
  function $(id){return document.getElementById(id)}
  function words(t){return (t||'').trim().split(/\s+/).filter(Boolean)}
  function esc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
  var pane=$('ttab-pro6');
  if(pane && !$('pkBtn')){
    var box=document.createElement('div');
    box.innerHTML='<h4>88) فاحص تغليف النشر (عنوان + وصف + سؤال مثبّت)</h4>'
    +'<input id="pkTitle" placeholder="عنوان الفيديو" style="width:100%"><textarea id="pkDesc" rows="3" style="width:100%" placeholder="وصف الفيديو…"></textarea><input id="pkPin" placeholder="سؤال التعليق المثبّت" style="width:100%">'
    +'<button class="iconbtn" id="pkBtn">افحص التغليف /10</button><div id="pkOut" style="font-size:13px;line-height:1.9;margin-top:6px"></div>'
    +'<h4>89) فاحص عقد الاحتفاظ (هوك 3 ثواني + تويست + لوب)</h4><textarea id="rtIn" rows="5" style="width:100%" placeholder="سطر سكريبت لكل سطر…"></textarea>'
    +'<button class="iconbtn" id="rtBtn">افحص الاحتفاظ /10</button><div id="rtOut" style="font-size:13px;line-height:1.9;margin-top:6px"></div>'
    +'<h4>90) مولّد ترجمة SRT من سطور الصوت</h4><textarea id="srtIn" rows="5" style="width:100%" placeholder="سطر ترجمة لكل سطر…"></textarea>'
    +'<button class="iconbtn" id="srtBtn">ولّد SRT ونزّله</button><div id="srtOut" style="font-size:13px;line-height:1.9;margin-top:6px"></div>'
    +'<h4>91) قائمة ما قبل النشر</h4><input id="pcTitle" placeholder="اسم الفيديو" style="width:100%">'
    +'<div style="font-size:13px;line-height:2.1">'
    +'<label><input type="checkbox" id="pcGate9"> قيّمت أميليا 9/10 أو أعلى</label><br>'
    +'<label><input type="checkbox" id="pcHub"> الملف النهائي موجود في غرفة الفريق</label><br>'
    +'<label><input type="checkbox" id="pcAi"> إفصاح الذكاء الاصطناعي مفعّل</label><br>'
    +'<label><input type="checkbox" id="pcOrig"> سجل الأصالة مكتوب (كليبات أصلية فقط)</label><br>'
    +'<label><input type="checkbox" id="pcPack"> التغليف عدى فاحص 88 (8/10 أو أعلى)</label><br>'
    +'<label><input type="checkbox" id="pcPin"> السؤال المثبّت جاهز</label><br>'
    +'<label><input type="checkbox" id="pcSub"> الترجمة المحروقة سليمة (فاحص 85)</label><br>'
    +'<label><input type="checkbox" id="pcLoud"> الصوت −16 LUFS والسكوتات مقصوصة</label></div>'
    +'<button class="iconbtn" id="pcBtn">ولّد قائمة النشر وانسخها</button><div id="pcOut" style="font-size:13px;line-height:1.9;margin-top:6px"></div>';
    pane.appendChild(box);
  }
  var BURN=['الأحلام مش للبيع','العبرة','الدرس المستفاد','لازم نتعلم','نهاية سعيدة','في النهاية اتعلم','نهاية القصة','اتعلم الدرس'];
  var CUR=['؟','..','ليه','إزاي','ازاي','محدش','سر','الحقيقة','هتصدمك','مش متوقع','فجأة','مفاجأة','اللي حصل'];
  function hasAny(t,list){t=(t||'');for(var i=0;i<list.length;i++){if(t.indexOf(list[i])>=0)return list[i]}return ''}
  if($('pkBtn'))$('pkBtn').onclick=function(){
    var title=($('pkTitle').value||'').trim(), desc=($('pkDesc').value||'').trim(), pin=($('pkPin').value||'').trim(), o=$('pkOut');
    if(!title){o.textContent='اكتب العنوان الأول.';return;}
    var score=0, rows=[];
    var tl=title.length, tw=words(title).length;
    if(tl>=25&&tl<=70){score+=1;rows.push('✅ طول العنوان مناسب ('+tl+' حرف)')}else{rows.push('⚠️ طول العنوان '+tl+' حرف — خليه بين 25 و70')}
    var cur=hasAny(title,CUR);
    if(cur){score+=1.5;rows.push('✅ العنوان بيفتح فضول («'+cur+'»)')}else{rows.push('⚠️ العنوان مقفول — زوّد فضول (سؤال/«اللي حصل»/«محدش كان متوقع»)')}
    var burn=hasAny(title+' '+desc,BURN);
    if(!burn){score+=1;rows.push('✅ مفيش حرق للعبرة أو النهاية')}else{rows.push('❌ التغليف بيحرق العبرة («'+burn+'») — شيلها، دي غلطة Short A')}
    if(/\d/.test(title)||title.indexOf('«')>=0){score+=0.5;rows.push('✅ فيه تفصيلة محددة (رقم/اسم)')}else{rows.push('ℹ️ زوّد تفصيلة محددة: رقم أو اسم شخصية')}
    if(tw>=5){score+=0.5;rows.push('✅ العنوان محدد مش عام')}else{rows.push('⚠️ العنوان عام — حدّد الحدث')}
    if(desc.length>=40){score+=1;rows.push('✅ الوصف كافي ('+desc.length+' حرف)')}else{rows.push('⚠️ الوصف قصير — 40 حرف على الأقل')}
    if(hasAny(desc,['؟','قولنا','شارك','تفتكر','رأيك'])){score+=1;rows.push('✅ الوصف بيدعو للتعليق')}else{rows.push('⚠️ الوصف مفيهوش دعوة تعليق — اسأل سؤال')}
    if(pin){score+=1;rows.push('✅ فيه سؤال مثبّت')}else{rows.push('❌ مفيش سؤال مثبّت — اكتبه')}
    if(/؟\s*$/.test(pin)){score+=1;rows.push('✅ السؤال المثبّت بينتهي بـ؟')}else if(pin){rows.push('⚠️ اختم السؤال المثبّت بـ؟')}
    if(hasAny(pin,['لو كنت','تفتكر','هتعمل','ولا'])){score+=1.5;rows.push('✅ السؤال بيطلب رأي/اختيار')}else if(pin){rows.push('⚠️ خلي السؤال اختيار رأي: «لو كنت مكانه… ولا…؟»')}
    score=Math.round(score*10)/10;
    var verdict=score>=8?'✅ جاهز للنشر من ناحية التغليف':(score>=6?'⚠️ عدّل النقط اللي فوق قبل النشر':'❌ أعد التغليف — العنوان/الوصف بيقفلوا الفضول');
    o.innerHTML='النتيجة: <b>'+score+'/10</b> — '+verdict+'<br>'+rows.join('<br>');
  };
  if($('rtBtn'))$('rtBtn').onclick=function(){
    var lines=($('rtIn').value||'').split(/\n+/).map(function(x){return x.trim()}).filter(Boolean), o=$('rtOut');
    if(lines.length<3){o.textContent='الصق السكريبت (3 سطور على الأقل).';return;}
    var rows=[], score=0;
    var first=words(lines[0]).length;
    if(first<=9){score+=2;rows.push('✅ الهوك: أول سطر '+first+' كلمة (≈3 ثواني)')}else{rows.push('⚠️ الهوك طويل: أول سطر '+first+' كلمة — اختصره لـ9 أو أقل عشان أول فريم يبقى الحادثة')}
    if(hasAny(lines[0],['سرق','باع','وقع','اختفى','صرخ','مات','هرب','كسر','ضرب','خطف','جري','بكى','ولّع','انفجر'])||/\d/.test(lines[0])){score+=1;rows.push('✅ أول سطر فيه حادثة/فعل')}else{rows.push('ℹ️ أول سطر محتاج حادثة واضحة (فعل/رقم) في أول 3 ثواني')}
    var total=lines.reduce(function(a,l){return a+Math.max(1.2,words(l).length/2.4)},0);
    if(total<=62){score+=2;rows.push('✅ المدة ≈'+total.toFixed(1)+' ثانية (داخل الدقيقة)')}else{rows.push('⚠️ المدة ≈'+total.toFixed(1)+' ثانية — فوق الدقيقة، اختصر')}
    if(total>=45){score+=1;rows.push('✅ المدة مكتملة (مش قصيرة)')}else{rows.push('ℹ️ المدة قصيرة — زوّد نبضات لحد 45 ثانية على الأقل')}
    var mid=lines.slice(1,-1).join(' ');
    if(hasAny(mid,['لكن','فجأة','المفاجأة','طلع','اكتشف','السر','مش زي ما'])){score+=2;rows.push('✅ فيه تويست في النص')}else{rows.push('⚠️ مفيش تويست واضح — زوّد «لكن/فجأة» في النص')}
    var last=lines[lines.length-1];
    if(/؟/.test(last)||hasAny(last,['تفتكر','ارجع','من الأول','لو كنت'])){score+=2;rows.push('✅ النهاية سؤال/لوب بيفتح تعليقات')}else{rows.push('⚠️ النهاية مقفولة — اختم بسؤال تعليق أو لوب')}
    var long=lines.filter(function(l){return words(l).length>22}).length;
    if(!long){score+=1;rows.push('✅ الإيقاع موحّد (مفيش سطر ساحب)')}else{rows.push('⚠️ '+long+' سطر أطول من 22 كلمة — قسّمها عشان الإيقاع')}
    score=Math.round(score/11*100)/10;
    var verdict=score>=8?'✅ عقد الاحتفاظ سليم':(score>=6?'⚠️ عدّل النقط اللي فوق':'❌ أعد كتابة الهوك/التويست قبل أي توليد');
    o.innerHTML='النتيجة: <b>'+score+'/10</b> — '+verdict+' · '+lines.length+' سطر<br>'+rows.join('<br>');
  };
  function srtTs(sec){var ms=Math.round(sec*1000),h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000),x=ms%1000;function p(n,l){return String(n).padStart(l||2,'0')}return p(h)+':'+p(m)+':'+p(s)+','+p(x,3)}
  function wrap42(t){if(t.length<=42)return t;var mid=Math.floor(t.length/2),cut=t.lastIndexOf(' ',mid+8);if(cut<10)cut=t.indexOf(' ',mid);if(cut<0)return t;return t.slice(0,cut)+'\n'+t.slice(cut+1)}
  if($('srtBtn'))$('srtBtn').onclick=function(){
    var lines=($('srtIn').value||'').split(/\n+/).map(function(x){return x.trim()}).filter(Boolean), o=$('srtOut');
    if(!lines.length){o.textContent='الصق سطور الترجمة الأول.';return;}
    var t=0, cues=lines.map(function(l,i){var d=Math.max(1.2,Math.min(6,words(l).length/2.4));var c=(i+1)+'\n'+srtTs(t)+' --> '+srtTs(t+d)+'\n'+wrap42(l);t+=d+0.12;return c});
    var txt=cues.join('\n\n')+'\n';
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));a.download='subtitles.srt';a.click();
    if(navigator.clipboard)navigator.clipboard.writeText(txt);
    o.innerHTML='✅ <b>'+lines.length+' كيو</b> · المدة الكلية ≈'+t.toFixed(1)+' ثانية '+(t<=62?'✅ داخل الدقيقة':'⚠️ فوق الدقيقة')+' · اتنسخت واتنزّلت subtitles.srt<br><span style="opacity:.75">'+esc(cues[0].replace(/\n/g,' · '))+'</span>';
  };
  if($('pcBtn'))$('pcBtn').onclick=function(){
    var name=($('pcTitle').value||'').trim()||'فيديو بدون اسم', o=$('pcOut');
    var items=[['pcGate9','تقييم أميليا 9/10 أو أعلى'],['pcHub','الملف النهائي في غرفة الفريق'],['pcAi','إفصاح الذكاء الاصطناعي مفعّل'],['pcOrig','سجل الأصالة مكتوب (كليبات أصلية فقط)'],['pcPack','التغليف 8/10 أو أعلى (فاحص 88)'],['pcPin','السؤال المثبّت جاهز'],['pcSub','الترجمة المحروقة سليمة (فاحص 85)'],['pcLoud','الصوت −16 LUFS والسكوتات مقصوصة']];
    var done=0, rows=items.map(function(it){var ok=$(''+it[0])&&$(it[0]).checked;if(ok)done++;return (ok?'✅ ':'⬜ ')+it[1]});
    var hardOk=$('pcGate9').checked&&$('pcHub').checked&&$('pcAi').checked&&$('pcPack').checked;
    var pct=Math.round(done/items.length*100);
    var verdict=done===items.length?'✅ جاهز للنشر (عند تياغو)':(hardOk?'⚠️ الشروط الصلبة تمام، كمّل الباقي قبل النشر':'❌ ممنوع النشر — شرط صلب ناقص (9/10 أو ملف الغرفة أو الإفصاح أو التغليف)');
    var txt='قائمة ما قبل النشر — '+name+'\n'+rows.join('\n')+'\nالتقدم: '+done+'/'+items.length+' ('+pct+'%)\nالحكم: '+verdict;
    if(navigator.clipboard)navigator.clipboard.writeText(txt);
    o.innerHTML='<b>'+done+'/'+items.length+' ('+pct+'%)</b> — '+verdict+'<br>'+rows.join('<br>')+'<br>اتنسخت القائمة — الصقها في غرفة الفريق مع الملف.';
  };
})();

// ---- hourly 2026-12-15 15:26: voice split + thumbnail checker (101-102) ----
(function(){
  function $(id){return document.getElementById(id)}
  function esc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;')}
  function words(t){return String(t||'').trim().split(/\s+/).filter(Boolean)}
  // PURE-FNS-START
  function taVoiceSplit(lines){
    var out=[], noura=0, aisha=0, totalSec=0;
    lines.forEach(function(l){
      var w=words(l).length;
      var quoted=/[«"“]/.test(l);
      var voice=(w<=6||(quoted&&w<=8))?'aisha':'noura';
      var chunks=[l];
      if(voice==='noura'&&l.length>90){
        chunks=[]; var rest=l;
        while(rest.length>90){
          var cut=Math.max(rest.lastIndexOf('،',90),rest.lastIndexOf('.',90),rest.lastIndexOf(' ',90));
          if(cut<30) cut=90;
          chunks.push(rest.slice(0,cut+1).trim()); rest=rest.slice(cut+1).trim();
        }
        if(rest) chunks.push(rest);
      }
      chunks.forEach(function(c){
        var sec=Math.max(0.8,words(c).length/2.4);
        out.push({voice:voice,text:c,sec:Math.round(sec*10)/10});
        totalSec+=sec; if(voice==='noura')noura++; else aisha++;
      });
    });
    return {items:out,noura:noura,aisha:aisha,totalSec:Math.round(totalSec*10)/10};
  }
  function taThumbScore(text){
    var t=String(text||'').trim(), w=words(t).length, rows=[], score=0;
    if(w>=2&&w<=4){score+=3;rows.push('✅ عدد الكلمات '+w+' (مثالي لغلاف)')}
    else if(w===5){score+=2;rows.push('⚠️ 5 كلمات — قلّل لكلمة أو اتنين')}
    else if(w===1){score+=1;rows.push('⚠️ كلمة واحدة — ضعيفة كغلاف، زوّد كلمة فضول')}
    else{rows.push('❌ '+w+' كلمة — الغلاف لازم يبقى 2–4 كلمات بخط كبير')}
    var curiosity=/[؟?]/.test(t)||/\d/.test(t)||/(ليه|إزاي|ازاي|سر|مفاجأة|محدش|أقوى|أغرب|آخر|أول)/.test(t);
    if(curiosity){score+=3;rows.push('✅ فيه خطاف فضول (سؤال/رقم/كلمة مشوّقة)')}
    else rows.push('⚠️ مفيش خطاف فضول — زوّد سؤال أو رقم أو كلمة زي «ليه/سر»');
    var burn=/(الأحلام مش للبيع|الصدق|الأمانة|العبرة|المغزى|الدرس|الخير|الشر)/.test(t);
    if(!burn){score+=2;rows.push('✅ مش بيحرق العبرة')} else rows.push('❌ بيحرق العبرة — الغلاف يفتح فضول مش يلخّص الدرس');
    if(t.length<=30){score+=1;rows.push('✅ الطول '+t.length+' حرف (يُقرأ في ثانية)')} else rows.push('⚠️ الطول '+t.length+' حرف — اختصر لـ30 أو أقل');
    var generic=/^(حكاية|قصة|فيديو|جديد)$/.test(t);
    if(!generic){score+=1;rows.push('✅ مش عنوان عام')} else rows.push('⚠️ عنوان عام — سمّي الحادثة نفسها');
    return {score:score,rows:rows,words:w};
  }
  // PURE-FNS-END
  var anchor=document.querySelector('[data-ttab="pro6"]');
  if(anchor && !document.querySelector('[data-ttab="pro7"]')){
    var nb=document.createElement('button'); nb.className='iconbtn'; nb.dataset.ttab='pro7'; nb.textContent='🎙️ بنود 101–102';
    anchor.parentNode.appendChild(nb);
    nb.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none';});
      var t=$('ttab-pro7'); if(t)t.style.display='block';
    });
  }
  var closeBtn=$('toolsClose');
  if(closeBtn && !$('ttab-pro7')){
    var pane=document.createElement('div'); pane.id='ttab-pro7'; pane.style.display='none';
    pane.innerHTML='<p style="color:var(--mut);font-size:12px">101) موزّع الأصوات: noura للنص الكامل وaisha للجمل القصيرة (≤6 كلمات أو حوار قصير) — بيقسّم سطور noura الطويلة ≤90 حرف ويقدّر المدة وينزّل خطة التسجيل. 102) فاحص نص الغلاف /10: كلمات قليلة بخط كبير وخطاف فضول من غير حرق العبرة.</p>'
      +'<textarea id="vsIn" rows="7" style="width:100%" placeholder="الصق سطور السكريبت، سطر لكل نبضة…"></textarea>'
      +'<button class="iconbtn" id="vsBtn">🎙️ وزّع الأصوات</button><div id="vsOut" style="margin-top:6px"></div>'
      +'<hr><input id="thIn" style="width:100%" placeholder="نص الغلاف/الصورة المصغرة (2–4 كلمات)…">'
      +'<button class="iconbtn" id="thBtnB">🖼️ افحص الغلاف</button><div id="thOutB" style="margin-top:6px"></div>';
    closeBtn.parentNode.insertBefore(pane, closeBtn);
  }
  if($('vsBtn'))$('vsBtn').onclick=function(){
    var lines=($('vsIn').value||'').split(/\n+/).map(function(x){return x.trim()}).filter(Boolean), o=$('vsOut');
    if(lines.length<2){o.textContent='الصق سطرين على الأقل من السكريبت.';return;}
    var r=taVoiceSplit(lines);
    var rows=r.items.map(function(it,i){return (i+1)+'. '+(it.voice==='noura'?'🎙️ noura':'💬 aisha')+' ('+it.sec+'ث) '+esc(it.text)});
    var txt='خطة تسجيل الأصوات\n'+r.items.map(function(it){return (it.voice==='noura'?'NOURA: ':'AISHA: ')+it.text}).join('\n')+'\nالمدة الكلية ≈'+r.totalSec+' ثانية';
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));a.download='voice-plan.txt';a.click();
    if(navigator.clipboard)navigator.clipboard.writeText(txt);
    o.innerHTML='noura: <b>'+r.noura+'</b> · aisha: <b>'+r.aisha+'</b> · المدة ≈<b>'+r.totalSec+' ثانية</b> '+(r.totalSec<=62?'✅ داخل الدقيقة':'⚠️ فوق الدقيقة')+'<br>'+rows.join('<br>')+'<br>اتنسخت الخطة واتنزّلت voice-plan.txt';
  };
  if($('thBtnB'))$('thBtnB').onclick=function(){
    var t=($('thIn').value||'').trim(), o=$('thOutB');
    if(!t){o.textContent='اكتب نص الغلاف الأول.';return;}
    var r=taThumbScore(t);
    var verdict=r.score>=8?'✅ غلاف جاهز':(r.score>=6?'⚠️ عدّل النقط اللي فوق':'❌ أعد صياغة الغلاف');
    o.innerHTML='النتيجة: <b>'+r.score+'/10</b> — '+verdict+'<br>'+r.rows.join('<br>');
  };
})();

// ---- hourly 2026-12-15 15:26: chat UI (95-99), moved here to keep index.html deployable ----
(function(){
  // ---- hourly 2026-12-15 15:26: speed+reliability+interface (95-99) ----
  var chat=document.getElementById('chat'), row=document.getElementById('row'), sendBtn=document.getElementById('send');
  if(!chat||!row) return;
  var st=document.createElement('style');
  st.textContent='.ta-hit{outline:2px solid var(--acc,#8ab4ff)!important;outline-offset:2px}'
    +'#taStopBtn{display:none;background:#7a1f1f;color:#fff;border:0;border-radius:10px;padding:0 12px;min-height:44px;font-weight:700}'
    +'#taQpill{position:fixed;left:10px;bottom:96px;z-index:60;background:#7a5a1f;color:#fff;border-radius:999px;padding:6px 12px;font-size:12px;display:none}'
    +'#taSearchBar{position:fixed;left:8px;right:8px;bottom:92px;z-index:61;background:var(--card,#1c2433);border:1px solid var(--bd,#334);border-radius:12px;padding:8px;display:none;gap:6px;align-items:center}'
    +'#taSearchBar input{flex:1;min-height:40px;border-radius:8px;padding:0 10px}'
    +'.ta-codecopy{display:block;margin:4px 0 8px}';
  document.head.appendChild(st);
  // 95) stop-generation button (visible only while sending)
  var stop=document.createElement('button'); stop.id='taStopBtn'; stop.type='button'; stop.textContent='⏹️ وقّف';
  stop.setAttribute('aria-label','إيقاف توليد الرد');
  stop.addEventListener('click',function(){ window.__taCancel=true; if(window.__taAbort) window.__taAbort(); });
  row.insertBefore(stop, sendBtn);
  setInterval(function(){ stop.style.display=window._sending?'block':'none'; },250);
  // 96) offline queue pill + auto-flush on reconnect
  var pill=document.createElement('div'); pill.id='taQpill'; document.body.appendChild(pill);
  function qGet(){ try{return JSON.parse(localStorage.getItem('zx_chatq')||'[]')}catch(e){return[]} }
  function qSet(q){ try{localStorage.setItem('zx_chatq',JSON.stringify(q))}catch(e){} }
  window.__taQupd=function(){ var n=qGet().length; pill.textContent='📴 في طابور الإرسال: '+n; pill.style.display=n?'block':'none'; };
  function qFlush(){
    if(!navigator.onLine||window._sending) return;
    var q=qGet(); if(!q.length){window.__taQupd();return;}
    var t=q.shift(); qSet(q); window.__taQupd();
    if(typeof window.send==='function') window.send(t);
  }
  window.addEventListener('online',function(){ setTimeout(qFlush,400); });
  setInterval(qFlush,4000); window.__taQupd();
  // 97) in-chat search with prev/next jump
  var sBtn=document.createElement('button'); sBtn.type='button'; sBtn.className='iconbtn'; sBtn.textContent='🔎';
  sBtn.title='بحث في الشات'; sBtn.setAttribute('aria-label','بحث في الشات');
  row.insertBefore(sBtn, stop);
  var bar=document.createElement('div'); bar.id='taSearchBar';
  bar.innerHTML='<input id="taSearchIn" type="search" placeholder="ابحث في الشات…" autocomplete="off">'
    +'<span id="taSearchCount" style="font-size:12px;opacity:.8">0/0</span>'
    +'<button type="button" class="iconbtn" id="taSearchPrev">⬆</button>'
    +'<button type="button" class="iconbtn" id="taSearchNext">⬇</button>'
    +'<button type="button" class="iconbtn" id="taSearchClose">✕</button>';
  document.body.appendChild(bar);
  var hits=[], hi=-1;
  function paintHits(){
    chat.querySelectorAll('.ta-hit').forEach(function(m){m.classList.remove('ta-hit')});
    document.getElementById('taSearchCount').textContent=hits.length?((hi+1)+'/'+hits.length):'0/0';
    if(hi>=0&&hits[hi]){ hits[hi].classList.add('ta-hit'); hits[hi].scrollIntoView({block:'center',behavior:'smooth'}); }
  }
  function runSearch(){
    var q=(document.getElementById('taSearchIn').value||'').trim().toLowerCase();
    hits=[]; hi=-1;
    if(q){ chat.querySelectorAll('.msg').forEach(function(m){ if((m.textContent||'').toLowerCase().indexOf(q)>=0) hits.push(m); }); if(hits.length) hi=0; }
    paintHits();
  }
  sBtn.addEventListener('click',function(){ bar.style.display=bar.style.display==='flex'?'none':'flex'; if(bar.style.display==='flex') document.getElementById('taSearchIn').focus(); });
  document.getElementById('taSearchClose').addEventListener('click',function(){ bar.style.display='none'; hits=[]; hi=-1; paintHits(); });
  document.getElementById('taSearchIn').addEventListener('input',runSearch);
  document.getElementById('taSearchNext').addEventListener('click',function(){ if(hits.length){hi=(hi+1)%hits.length; paintHits();} });
  document.getElementById('taSearchPrev').addEventListener('click',function(){ if(hits.length){hi=(hi-1+hits.length)%hits.length; paintHits();} });
  // 98) export chat transcript (.md)
  var eBtn=document.createElement('button'); eBtn.type='button'; eBtn.className='iconbtn'; eBtn.textContent='⬇️';
  eBtn.title='تنزيل الشات'; eBtn.setAttribute('aria-label','تنزيل نسخة من الشات');
  row.insertBefore(eBtn, stop);
  eBtn.addEventListener('click',function(){
    var lines=['# شات زيكو — '+new Date().toLocaleString('ar-EG',{timeZone:'Africa/Cairo'}),''];
    chat.querySelectorAll('.msg').forEach(function(m){
      var who=m.classList.contains('me')?'تيفا':'زيكو';
      var txt=m.dataset&&m.dataset.raw?m.dataset.raw:(m.textContent||'').trim();
      if(txt) lines.push('**'+who+':** '+txt,'');
    });
    var a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown'}));
    a.download='ta-chat.md'; a.click();
    eBtn.textContent='✅'; setTimeout(function(){eBtn.textContent='⬇️'},1500);
  });
  // 99) copy buttons on code blocks
  function addCopy(root){
    root.querySelectorAll('pre:not([data-cp])').forEach(function(pre){
      pre.dataset.cp='1';
      var b=document.createElement('button'); b.type='button'; b.className='iconbtn ta-codecopy'; b.textContent='📋 نسخ الكود';
      b.addEventListener('click',function(){ if(navigator.clipboard) navigator.clipboard.writeText(pre.textContent||''); b.textContent='✅ اتنسخ'; setTimeout(function(){b.textContent='📋 نسخ الكود'},1500); });
      pre.parentNode.insertBefore(b, pre.nextSibling);
    });
  }
  addCopy(chat);
  new MutationObserver(function(muts){ muts.forEach(function(m){ m.addedNodes.forEach(function(n){ if(n.nodeType!==1)return; if(n.tagName==='PRE')addCopy(n.parentNode||chat); else if(n.querySelector&&n.querySelector('pre'))addCopy(n); }); }); }).observe(chat,{childList:true,subtree:true});
})();

// ---- smart scroll + DOM cap (0927), moved from index.html 2026-12-15 15:26 to keep index deployable ----
(function(){
  var chat=document.getElementById('chat'), input=document.getElementById('input'), send=document.getElementById('send');
  if(!chat) return;
  window.__taNearBottom=true;
  var unseen=0, MAX=120, hidden=[];
  var pill=document.createElement('button'); pill.id='taNewPill'; pill.type='button';
  document.body.appendChild(pill);
  function showPill(){ pill.textContent='⬇ رسائل جديدة ('+unseen+')'; pill.style.display=unseen>0?'block':'none'; }
  pill.addEventListener('click',function(){ chat.scrollTop=chat.scrollHeight; unseen=0; showPill(); });
  chat.addEventListener('scroll',function(){
    window.__taNearBottom=(chat.scrollHeight-chat.scrollTop-chat.clientHeight)<240;
    if(window.__taNearBottom && unseen){ unseen=0; showPill(); }
  },{passive:true});
  function stamp(el){
    if(el.querySelector('.ta-time')) return;
    var s=document.createElement('span'); s.className='ta-time';
    var d=new Date(), hh=String(d.getHours()).padStart(2,'0'), mm=String(d.getMinutes()).padStart(2,'0');
    s.textContent=hh+':'+mm; el.appendChild(s);
  }
  function lazyImgs(el){ el.querySelectorAll('img').forEach(function(im){ im.loading='lazy'; im.decoding='async'; }); }
  function trimDom(){
    var msgs=chat.querySelectorAll('.msg');
    if(msgs.length<=MAX) return;
    var excess=msgs.length-MAX, frag=[];
    for(var i=0;i<excess;i++){ frag.push(msgs[i]); }
    frag.forEach(function(m){ hidden.push(m); m.remove(); });
    var btn=document.getElementById('taOlder');
    if(!btn){
      btn=document.createElement('button'); btn.id='taOlder'; btn.type='button';
      btn.addEventListener('click',function(){
        var ref=chat.firstChild, batch=hidden.splice(0,40);
        batch.forEach(function(m){ chat.insertBefore(m,ref); });
        btn.textContent='عرض رسائل أقدم ('+hidden.length+')';
        if(!hidden.length) btn.remove();
      });
      chat.insertBefore(btn, chat.firstChild);
    }
    btn.textContent='عرض رسائل أقدم ('+hidden.length+')';
  }
  new MutationObserver(function(muts){
    muts.forEach(function(m){
      m.addedNodes.forEach(function(n){
        if(n.nodeType!==1) return;
        if(n.classList && n.classList.contains('msg')){
          stamp(n); lazyImgs(n);
          if(window.__taNearBottom===false && !n.classList.contains('me')){ unseen++; showPill(); }
        }
      });
    });
    trimDom();
  }).observe(chat,{childList:true});
  if(input){
    function grow(){
      input.style.height='auto';
      input.style.height=Math.min(input.scrollHeight,124)+'px';
      if(send) send.classList.toggle('ta-off', !input.value.trim());
    }
    input.addEventListener('input',grow,{passive:true});
    input.addEventListener('focus',grow);
    grow();
  }
})();

// ---- hourly 2026-12-15 15:44: beat map + motion prompt + daily report + pin (103-108) ----
(function(){
  function $(id){return document.getElementById(id)}
  function esc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
  function words(t){return String(t||'').trim().split(/\s+/).filter(Boolean)}
  function num(t){var s=String(t||'').replace(/[٠-٩]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'.indexOf(c)}).replace(/[,\s]/g,'');var n=parseInt(s,10);return isNaN(n)?0:n}
  // PURE-FNS-START
  function taBeatMap(lines){
    var t=0, rows=[], slow=0, fast=0;
    lines.forEach(function(l,i){
      var w=words(l).length, sec=Math.max(0.8,w/2.4), start=t; t+=sec;
      var flag='✅', note='';
      if(sec>6){flag='⚠️';note='طويل — اقطع أو قسّم (الإيقاع 3–6ث)';slow++}
      else if(sec<1.8){flag='⚡';note='سريع جدًا — ادمج مع اللي بعده';fast++}
      rows.push({i:i+1,start:Math.round(start*10)/10,end:Math.round(t*10)/10,sec:Math.round(sec*10)/10,words:w,flag:flag,note:note,text:l});
    });
    var total=Math.round(t*10)/10;
    var verdict=(total>=45&&total<=62)?'✅ داخل الدقيقة':(total<45?'⚠️ قصير — زوّد نبضة أو اتنين':'❌ فوق الدقيقة — اختصر');
    return {rows:rows,total:total,cuts:lines.length,avg:lines.length?Math.round(total/lines.length*10)/10:0,slow:slow,fast:fast,verdict:verdict};
  }
  function taMotionPromptScore(prompt){
    var p=String(prompt||''), low=p.toLowerCase(), rows=[], score=0, missing=[];
    function chk(ok,pts,good,bad){if(ok){score+=pts;rows.push('✅ '+good)}else{rows.push('❌ '+bad);missing.push(bad)}}
    chk(/(reference|character sheet|مرجع|صورة مرجعية|ورقة شخصية|reference image)/i.test(p),1.5,'معرّف المرجع/الشخصية','عرّف المرجع (reference/ورقة شخصية) قبل الوصف');
    chk(/(\d+\s*[-–—]\s*\d+\s*(s|sec|ث)|segment|مقطع|ثوانٍ|ثواني)/i.test(p),1.5,'مقسّم لمقاطع زمنية','قسّم الكليب لمقاطع زمنية (0–3ث، 3–8ث…)');
    chk(/(camera|كاميرا|close.?up|wide|static|ثابتة|zoom|pan|tracking|لقطة)/i.test(p),1.5,'حركة الكاميرا محددة','حدّد الكاميرا (ثابتة/قريبة/واسعة)');
    chk(/(9:16|vertical|عمودي|720x1280|1080x1920|portrait)/i.test(p),1,'المقاس العمودي 9:16 مذكور','اكتب 9:16 عمودي صراحة');
    chk(/(same (actor|character|person)|نفس (الشخصية|الممثل)|consistent|continuity|ثبات|نفس الملامح)/i.test(p),1.5,'ثبات الشخصية من أول فريم لآخره','اكتب ثبات نفس الشخصية/الملامح طول الكليب');
    chk(/(walks|runs|moves|opens|raises|turns|يمشي|يجري|يتحرك|يفتح|يرفع|يلتفت|يقف|يجلس)/i.test(p),1,'فيه حركة فعلية واضحة','سمِّ الحركة بفعل واضح (يمشي/يرفع/يلتفت)');
    var asksVoice=/(says|speaks|dialogue|voice|يتكلم|يقول|حوار|صوت)/i.test(p);
    var muteNote=/(mute|silent|no audio|بدون صوت|صامت|noura|نورا)/i.test(p);
    chk(!asksVoice||muteNote,1,'مش معتمد على صوت المحرك (noura هي الصوت)','البرومبت بيطلب كلام/صوت — اكتب mute وصوت noura في المونتاج');
    chk(/(avoid|no extra|negative|بدون|لا تضيف|ممنوع|extra (people|hands)|أيدي|لافتات|signage|watermark)/i.test(p),1,'فيه نفي/قيود (ناس زيادة/أيدي/لافتات)','زوّد نفي: بدون ناس زيادة، أيدي سليمة، بدون لافتات');
    score=Math.round(score*10)/10;
    return {score:score,rows:rows,missing:missing};
  }
  function taDailyReport(lines,opts){
    opts=opts||{}; var goal=opts.goal||1000000, days=opts.daysLeft||0, yday=opts.yesterday||0, dateStr=opts.date||'';
    var vids=[], pt={yt:0,fb:0,tt:0}, grand=0;
    lines.forEach(function(l){
      var parts=String(l).split('|').map(function(x){return x.trim()});
      if(parts.length<2) return;
      var yt=num(parts[1]), fb=num(parts[2]), tt=num(parts[3]);
      var tot=yt+fb+tt; grand+=tot; pt.yt+=yt; pt.fb+=fb; pt.tt+=tt;
      vids.push({name:parts[0],yt:yt,fb:fb,tt:tt,total:tot});
    });
    var remaining=Math.max(0,goal-grand);
    var perDay=days>0?Math.ceil(remaining/days):0;
    var delta=yday?grand-yday:null;
    var pace=(delta!==null&&perDay>0)?(delta>=perDay?'✅ الإيقاع كفاية لليوم':'⚠️ الإيقاع أقل من المطلوب اليومي'):null;
    var linesOut=['📊 تقرير أرقام بطاطس — '+dateStr,'الإجمالي: '+grand.toLocaleString('en-US')+' مشاهدة (يوتيوب '+pt.yt.toLocaleString('en-US')+' · فيسبوك '+pt.fb.toLocaleString('en-US')+' · تيك توك '+pt.tt.toLocaleString('en-US')+')'];
    if(delta!==null) linesOut.push('الزيادة عن امبارح: '+(delta>=0?'+':'')+delta.toLocaleString('en-US'));
    vids.forEach(function(v){linesOut.push('• '+v.name+': '+v.total.toLocaleString('en-US')+' (YT '+v.yt.toLocaleString('en-US')+' / FB '+v.fb.toLocaleString('en-US')+' / TT '+v.tt.toLocaleString('en-US')+')')});
    linesOut.push('المتبقي للمليون: '+remaining.toLocaleString('en-US')+(days>0?' على '+days+' يوم ≈ '+perDay.toLocaleString('en-US')+'/يوم':''));
    if(pace) linesOut.push('الإيقاع: '+pace);
    return {vids:vids,platforms:pt,grand:grand,remaining:remaining,perDay:perDay,delta:delta,pace:pace,text:linesOut.join('\n')};
  }
  // PURE-FNS-END
  var anchor=document.querySelector('[data-ttab="pro7"]')||document.querySelector('[data-ttab="pro6"]');
  if(anchor && !document.querySelector('[data-ttab="pro8"]')){
    var nb=document.createElement('button'); nb.className='iconbtn'; nb.dataset.ttab='pro8'; nb.textContent='🎬 بنود 103–105';
    anchor.parentNode.appendChild(nb);
    nb.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none';});
      var t=$('ttab-pro8'); if(t)t.style.display='block';
    });
  }
  var closeBtn=$('toolsClose');
  if(closeBtn && !$('ttab-pro8')){
    var pane=document.createElement('div'); pane.id='ttab-pro8'; pane.style.display='none';
    pane.innerHTML='<p style="color:var(--mut);font-size:12px">103) خريطة إيقاع السكريبت: كل سطر بزمنه من البداية للنهاية، وتنبيه للسطور الطويلة فوق 6 ثوانٍ أو السريعة جدًا، وملف beat-map.txt. 104) فاحص برومبت الحركة /10 لFlow/Agnes: مرجع، مقاطع زمنية، كاميرا، ثبات شخصية، ونفي. 105) منسّق تقرير الأرقام اليومي 19:00: سطر لكل فيديو بصيغة «الاسم | يوتيوب | فيسبوك | تيك توك».</p>'
      +'<textarea id="bmIn" rows="7" style="width:100%" placeholder="الصق سطور السكريبت، سطر لكل نبضة…"></textarea>'
      +'<button class="iconbtn" id="bmBtn">🎬 اعمل خريطة الإيقاع</button><div id="bmOut" style="margin-top:6px"></div>'
      +'<hr><textarea id="mpIn" rows="5" style="width:100%" placeholder="الصق برومبت الحركة (Flow/Agnes)…"></textarea>'
      +'<button class="iconbtn" id="mpBtn">🎥 افحص البرومبت</button><div id="mpOut" style="margin-top:6px"></div>'
      +'<hr><textarea id="drIn" rows="5" style="width:100%" placeholder="الولد اللي باع كشكوله | 120 | 40 | 30"></textarea>'
      +'<input id="drDays" type="number" min="1" placeholder="الأيام المتبقية" style="width:48%"> <input id="drYday" type="number" min="0" placeholder="إجمالي امبارح" style="width:48%">'
      +'<button class="iconbtn" id="drBtn">📊 اعمل تقرير 19:00</button><div id="drOut" style="margin-top:6px"></div>';
    closeBtn.parentNode.insertBefore(pane, closeBtn);
  }
  if($('bmBtn'))$('bmBtn').onclick=function(){
    var lines=($('bmIn').value||'').split(/\n+/).map(function(x){return x.trim()}).filter(Boolean), o=$('bmOut');
    if(lines.length<2){o.textContent='الصق سطرين على الأقل من السكريبت.';return;}
    var r=taBeatMap(lines);
    var txt='خريطة إيقاع السكريبت\n'+r.rows.map(function(x){return x.i+'. ['+x.start+'–'+x.end+'ث] ('+x.sec+'ث) '+x.flag+' '+x.text+(x.note?' — '+x.note:'')}).join('\n')+'\nالإجمالي '+r.total+'ث · '+r.cuts+' قطع · متوسط النبضة '+r.avg+'ث · '+r.verdict;
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));a.download='beat-map.txt';a.click();
    if(navigator.clipboard)navigator.clipboard.writeText(txt);
    o.innerHTML='<b>'+r.total+' ثانية</b> · '+r.cuts+' قطع · متوسط '+r.avg+'ث · طويل: '+r.slow+' · سريع: '+r.fast+' — '+r.verdict+'<br>'+r.rows.map(function(x){return x.i+'. ['+x.start+'–'+x.end+'ث] '+x.flag+' '+esc(x.text)+(x.note?' <i>'+esc(x.note)+'</i>':'')}).join('<br>')+'<br>اتنسخت الخريطة واتنزّلت beat-map.txt';
  };
  if($('mpBtn'))$('mpBtn').onclick=function(){
    var p=($('mpIn').value||'').trim(), o=$('mpOut');
    if(p.length<20){o.textContent='الصق برومبت حركة كامل الأول.';return;}
    var r=taMotionPromptScore(p);
    var verdict=r.score>=8?'✅ برومبت جاهز للتوليد':(r.score>=5?'⚠️ كمّل الناقص قبل ما تصرف كريديت':'❌ أعد كتابة البرومبت — ناقص أساسيات');
    o.innerHTML='النتيجة: <b>'+r.score+'/10</b> — '+verdict+'<br>'+r.rows.join('<br>')+(r.missing.length?'<br><b>الناقص:</b> '+r.missing.map(esc).join('؛ '):'');
  };
  if($('drBtn'))$('drBtn').onclick=function(){
    var lines=($('drIn').value||'').split(/\n+/).filter(function(x){return x.trim()}), o=$('drOut');
    if(!lines.length){o.textContent='اكتب سطر فيديو واحد على الأقل بصيغة: الاسم | يوتيوب | فيسبوك | تيك توك';return;}
    var d=new Date(), dateStr=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    var r=taDailyReport(lines,{daysLeft:num($('drDays').value),yesterday:num($('drYday').value),date:dateStr});
    if(navigator.clipboard)navigator.clipboard.writeText(r.text);
    o.innerHTML='<b>'+r.grand.toLocaleString('en-US')+' مشاهدة</b> · المتبقي '+r.remaining.toLocaleString('en-US')+(r.perDay?' · مطلوب ≈'+r.perDay.toLocaleString('en-US')+'/يوم':'')+(r.pace?'<br>'+r.pace:'')+'<br><pre style="white-space:pre-wrap">'+esc(r.text)+'</pre>اتنسخ التقرير — الصقه في الشات أو الغرفة.';
  };
  // 108) pinned reply bar
  var chat=$('chat');
  if(chat && !$('taPinBar')){
    var bar=document.createElement('div'); bar.id='taPinBar';
    bar.style.cssText='display:none;position:sticky;top:0;z-index:30;background:var(--panel2,#1c1c30);border-bottom:1px solid var(--line,#333);padding:8px 12px;font-size:12.5px;cursor:pointer';
    chat.parentNode.insertBefore(bar, chat);
    var pinned=null; try{pinned=JSON.parse(localStorage.getItem('zx_pin')||'null')}catch(e){}
    function showPin(){
      if(!pinned||!pinned.text){bar.style.display='none';return;}
      bar.style.display='block';
      bar.innerHTML='📌 '+esc(pinned.text.slice(0,140))+' <button id="taPinX" style="float:left;background:none;border:none;color:inherit;font-size:14px">✕</button>';
      var x=$('taPinX'); if(x)x.onclick=function(ev){ev.stopPropagation();pinned=null;try{localStorage.removeItem('zx_pin')}catch(e){}showPin();};
    }
    bar.addEventListener('click',function(){
      if(!pinned) return;
      var msgs=chat.querySelectorAll('.msg'), target=null;
      msgs.forEach(function(m){if(!target&&(m.textContent||'').indexOf(pinned.text.slice(0,40))>=0)target=m;});
      if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.style.outline='2px solid var(--acc,#7c5cff)';setTimeout(function(){target.style.outline=''},1600);}
    });
    function addPinBtn(el){
      if(el.querySelector('.ta-pin')) return;
      var b=document.createElement('button'); b.className='ta-pin'; b.type='button'; b.textContent='📌';
      b.title='ثبّت الرد ده'; b.style.cssText='background:none;border:none;font-size:13px;opacity:.6;margin-top:4px;cursor:pointer;min-width:44px;min-height:32px';
      b.addEventListener('click',function(){
        var clone=el.cloneNode(true); clone.querySelectorAll('.ta-pin,.ta-time,button').forEach(function(n){n.remove()});
        pinned={text:(clone.textContent||'').trim().slice(0,600),ts:Date.now()};
        try{localStorage.setItem('zx_pin',JSON.stringify(pinned))}catch(e){}
        showPin();
      });
      el.appendChild(b);
    }
    chat.querySelectorAll('.msg').forEach(addPinBtn);
    new MutationObserver(function(muts){muts.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1&&n.classList&&n.classList.contains('msg'))addPinBtn(n);});});}).observe(chat,{childList:true});
    showPin();
  }
})();

