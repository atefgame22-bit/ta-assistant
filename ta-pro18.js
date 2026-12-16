// زيكو hourly additions (158-167), loaded after ta-pro17.js
// Quality + production + browsing + speed + mobile hour. Marker: ta-pro18-v1
(function(){
  function $(id){return document.getElementById(id)}
  function esc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  // PURE-FNS-START
  function taW18(t){return String(t||'').trim().split(/\s+/).filter(Boolean)}
  function taNormWord18(w){return String(w||'').toLowerCase().replace(/[^\u0600-\u06FFa-z0-9]/g,'')}
  // 158: originality self-check — 4-word shingle overlap of my script vs a reference text
  function taOriginality(mine, ref){
    var a=taW18(mine).map(taNormWord18).filter(Boolean), b=taW18(ref).map(taNormWord18).filter(Boolean);
    if(a.length<12||b.length<12) return {ok:false,rows:['❌ الصق السكريبت والنص المرجعي (12 كلمة على الأقل لكل واحد)']};
    function shingles(w){var s={}; for(var i=0;i+4<=w.length;i++) s[w.slice(i,i+4).join(' ')]=1; return s;}
    var sa=shingles(a), sb=shingles(b), keys=Object.keys(sa), hit=0, examples=[];
    keys.forEach(function(k){ if(sb[k]){hit++; if(examples.length<3)examples.push(k);} });
    var pct=keys.length?Math.round(hit/keys.length*1000)/10:0;
    var rows=['🔍 تطابق عبارات (4 كلمات متتالية): '+hit+'/'+keys.length+' = '+pct+'%'];
    if(pct<5) rows.push('🟢 أصالة كويسة — التشابه في حدود العبارات الشائعة');
    else if(pct<15) rows.push('🟡 تشابه متوسط — أعد صياغة المقاطع المتطابقة قبل التوليد');
    else rows.push('🔴 تشابه عالٍ — خطر محتوى غير أصيل، أعد كتابة السكريبت من الفكرة مش من النص');
    examples.forEach(function(e){rows.push('⚠️ عبارة متطابقة: «'+e+'»')});
    return {ok:true,pct:pct,hit:hit,total:keys.length,examples:examples,rows:rows};
  }
  // 159: hook variants from a premise (incident / question / number / cliffhanger), each scored /10
  function taHookScore18(h){
    var w=taW18(h), s=0, why=[];
    if(w.length<=9){s+=3;why.push('قصير')} else if(w.length<=12){s+=1;why.push('طويل شوية')}
    if(/(سرق|خد|باع|هرب|وقع|مات|صرخ|فتح|لقي|اكتشف|اختفى|ضرب|كسر|رجع|دخل|طلع|مسك|وقع|انكسر|اتخطف|اتسرق)/.test(h)){s+=3;why.push('فيه حدث')}
    if(/[؟?]/.test(h)||/(ليه|إزاي|مين|إيه اللي|ماذا|كيف)/.test(h)){s+=2;why.push('يفتح فضول')}
    if(/\d/.test(h)){s+=1;why.push('فيه رقم')}
    if(/(الأحلام مش للبيع|الطمع|الدرس|العبرة|المغزى|لازم نتعلم)/.test(h)){s-=3;why.push('بيحرق المغزى')}
    if(!/(الأحلام مش للبيع|الطمع|الدرس|العبرة|المغزى|لازم نتعلم)/.test(h)) s+=1;
    return {score:Math.max(0,Math.min(10,s)),why:why};
  }
  function taHookVariants(premise){
    var p=String(premise||'').trim();
    if(taW18(p).length<3) return {ok:false,rows:['❌ اكتب فكرة القصة في سطر (3 كلمات على الأقل)']};
    var core=p.replace(/[.!؟?]+$/,'');
    var hooks=[
      {kind:'حدث مباشر',text:core+'… بس اللي حصل بعدها محدش توقّعه'},
      {kind:'سؤال فضول',text:'ليه '+core+'؟ الإجابة في آخر ثانية'},
      {kind:'رقم + صدمة',text:'في 3 ثواني بس: '+core},
      {kind:'نهاية معلّقة',text:core+'… ولسه الحكاية مخلصتش'}
    ];
    hooks.forEach(function(h){var r=taHookScore18(h.text); h.score=r.score; h.why=r.why;});
    hooks.sort(function(x,y){return y.score-x.score});
    var text=hooks.map(function(h,i){return (i+1)+') ['+h.score+'/10] '+h.kind+': '+h.text}).join('\n');
    var rows=['🎣 4 هوكات جاهزة — الأقوى اتنسخ ('+hooks[0].score+'/10)'];
    hooks.forEach(function(h){rows.push(h.score+'/10 — '+h.kind+': '+h.text+' ('+h.why.join('، ')+')')});
    return {ok:true,text:text,best:hooks[0],hooks:hooks,rows:rows};
  }
  // 160: dialogue balance — per-speaker lines/words, dominance + longest monologue
  function taDialogueBalance(text){
    var lines=String(text||'').split(/\n+/).map(function(x){return x.trim()}).filter(Boolean);
    var sp={}, order=[], total=0, longest={who:'',words:0};
    lines.forEach(function(l){
      var m=l.match(/^([^:：]{1,24})[:：]\s*(.+)$/);
      var who, body;
      if(m){who=m[1].trim(); body=m[2];}
      else {who='راوي'; body=l;}
      var w=taW18(body).length; total+=w;
      if(!sp[who]){sp[who]={lines:0,words:0}; order.push(who);}
      sp[who].lines++; sp[who].words+=w;
      if(w>longest.words) longest={who:who,words:w};
    });
    if(!lines.length||total<10) return {ok:false,rows:['❌ الصق سكريبت فيه حوار (سطر لكل متكلم بصيغة «الاسم: الكلام»)']};
    var rows=['🎭 توازن الحوار: '+lines.length+' سطر، '+total+' كلمة، '+order.length+' متكلم'];
    var dom=null;
    order.forEach(function(who){
      var pct=Math.round(sp[who].words/total*100);
      rows.push('• '+who+': '+sp[who].lines+' سطر، '+sp[who].words+' كلمة ('+pct+'%)');
      if(pct>65) dom=who;
    });
    if(dom) rows.push('🟡 «'+dom+'» مهيمن على الحوار — وزّع كلام أكتر على الباقيين عشان الإيقاع ميبقاش رتيب');
    else rows.push('🟢 التوزيع متوازن — مفيش متكلم مهيمن');
    if(longest.words>22) rows.push('⚠️ أطول مونولوج: '+longest.words+' كلمة ('+longest.who+') — قسّمه بلقطة أو رد قصير');
    else rows.push('✅ أطول مونولوج '+longest.words+' كلمة — في الحدود');
    return {ok:true,speakers:sp,totalWords:total,longest:longest,dom:dom,rows:rows};
  }
  // 161: two-source number compare — shared vs one-sided numbers
  function taNums18(t){
    var m=String(t||'').match(/\d[\d,]*(?:\.\d+)?%?/g)||[];
    var out=[]; m.forEach(function(x){var v=x.replace(/,/g,''); if(out.indexOf(v)<0)out.push(v);});
    return out;
  }
  function taSourceCompare(a,b){
    if(String(a||'').trim().length<30||String(b||'').trim().length<30) return {ok:false,rows:['❌ الصق نصين للمقارنة (30 حرف على الأقل لكل واحد)']};
    var na=taNums18(a), nb=taNums18(b);
    var shared=na.filter(function(x){return nb.indexOf(x)>=0});
    var onlyA=na.filter(function(x){return nb.indexOf(x)<0});
    var onlyB=nb.filter(function(x){return na.indexOf(x)<0});
    var rows=['🔢 مصدر أ: '+na.length+' رقم · مصدر ب: '+nb.length+' رقم · مشترك: '+shared.length];
    if(shared.length) rows.push('🟢 أرقام متفقة: '+shared.join('، '));
    if(onlyA.length) rows.push('🟡 في أ بس: '+onlyA.join('، '));
    if(onlyB.length) rows.push('🟡 في ب بس: '+onlyB.join('، '));
    if(onlyA.length||onlyB.length) rows.push('⚠️ الأرقام غير المشتركة محتاجة مصدر تالت قبل الاعتماد عليها');
    else if(shared.length) rows.push('✅ المصدرين متفقين رقميًا');
    else rows.push('ℹ️ مفيش أرقام للمقارنة أصلاً');
    return {ok:true,shared:shared,onlyA:onlyA,onlyB:onlyB,rows:rows};
  }
  // 162: number normalizer — Arabic-Indic/Eastern digits + thousand separators + ٪
  function taNormalizeNumbers(text){
    var t=String(text||'');
    if(!t.trim()) return {ok:false,rows:['❌ الصق النص الأول']};
    var count=0;
    var out=t.replace(/[٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹]/g,function(c){
      count++;
      var code=c.charCodeAt(0);
      if(code>=0x660&&code<=0x669) return String(code-0x660);
      return String(code-0x6F0);
    });
    out=out.replace(/٪/g,function(){count++; return '%';});
    out=out.replace(/\d{1,3}(?:,\d{3})+/g,function(x){count++; return x.replace(/,/g,'');});
    var rows=[count?('✅ اتطبّع '+count+' رقم/علامة — النسخة الموحّدة اتنسخت'):'✅ الأرقام موحّدة أصلاً — مفيش حاجة تتطبّع'];
    return {ok:true,text:out,count:count,rows:rows};
  }
  // 163: lite mode (speed) — CSS that kills animations/transitions/blur on weak phones
  function taLiteCss(on){
    if(!on) return '';
    return '*{animation:none!important;transition:none!important}body{background:#070812!important}.msg,.iconbtn,.chip{box-shadow:none!important}#avatar{animation:none!important}';
  }
  // 164: drawer swipe-close rule (mobile one-hand UX)
  function taSwipeClose(dx,dy){
    return Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.5;
  }
  // 165: JSON validate + pretty/minify stats (room JSON saves)
  function taJsonTool(text){
    var t=String(text||'').trim();
    if(!t) return {ok:false,rows:['❌ الصق JSON الأول']};
    try{
      var v=JSON.parse(t);
      function depth(x){ if(x&&typeof x==='object'){var m=0; Object.keys(x).forEach(function(k){m=Math.max(m,depth(x[k]))}); return m+1;} return 0; }
      function keys(x){ if(x&&typeof x==='object'){var n=Array.isArray(x)?0:Object.keys(x).length; Object.keys(x).forEach(function(k){n+=keys(x[k])}); return n;} return 0; }
      var pretty=JSON.stringify(v,null,2), mini=JSON.stringify(v);
      var rows=['✅ JSON سليم — '+keys(v)+' مفتاح، عمق '+depth(v),'📏 منسّق: '+pretty.length+' حرف · مضغوط: '+mini.length+' حرف (وفّرت '+(pretty.length-mini.length)+')','📋 النسخة المنسّقة اتنسخت'];
      return {ok:true,pretty:pretty,mini:mini,keys:keys(v),depth:depth(v),rows:rows};
    }catch(e){
      var pos=(String(e&&e.message||'').match(/position\s+(\d+)/)||[])[1];
      return {ok:false,rows:['❌ JSON غير سليم: '+String(e&&e.message||e)+(pos?(' — راجع حوالين الحرف '+pos):'')]};
    }
  }
  // 166: aspect/resolution calculator for 9:16 Shorts
  function taAspect(w,h){
    w=Math.round(Number(w)||0); h=Math.round(Number(h)||0);
    if(w<16||h<16) return {ok:false,rows:['❌ اكتب العرض والارتفاع بالبكسل (16 على الأقل)']};
    function gcd(a,b){return b?gcd(b,a%b):a;}
    var g=gcd(w,h), ratio=(w/g)+':'+(h/g);
    var is916=Math.abs(w/h-9/16)<0.01;
    var cropW=w, cropH=h;
    if(w/h>9/16){cropW=Math.round(h*9/16);} else {cropH=Math.round(w*16/9);}
    var up=Math.round(1080/Math.max(1,cropW)*100)/100;
    var rows=['📐 الأبعاد '+w+'×'+h+' — النسبة '+ratio];
    if(is916) rows.push('🟢 9:16 جاهزة للشورتس من غير قص');
    else rows.push('✂️ القص لـ 9:16: '+cropW+'×'+cropH+' (من النص، راجع وشوش الشخصيات)');
    if(cropW>=1080) rows.push('✅ الدقة تكفي 1080×1920 من غير تكبير');
    else rows.push('⬆️ محتاج تكبير ×'+up+' عشان توصل 1080×1920 — شغّل Real-ESRGAN قبل الحكم النهائي');
    return {ok:true,ratio:ratio,is916:is916,cropW:cropW,cropH:cropH,upscale:up,rows:rows};
  }
  // 167: batch link cleaner — extract, strip tracking params, dedupe
  function taBatchLinks(text){
    var m=String(text||'').match(/https?:\/\/[^\s<>"'\)\]]+/gi)||[];
    if(!m.length) return {ok:false,rows:['❌ مفيش روابط في النص']};
    var seen={}, out=[], removed=0;
    m.forEach(function(u){
      u=u.replace(/[.,;!?؟،]+$/,'');
      var clean=u;
      try{
        var url=new URL(u);
        var drop=[];
        url.searchParams.forEach(function(v,k){ if(/^(utm_|fbclid|gclid|igshid|si|ref|feature|mc_cid|mc_eid)/i.test(k)) drop.push(k); });
        drop.forEach(function(k){url.searchParams.delete(k); removed++;});
        clean=url.toString();
      }catch(e){}
      if(!seen[clean]){seen[clean]=1; out.push(clean);}
    });
    var text2=out.map(function(u,i){return (i+1)+'. '+u}).join('\n');
    var rows=['🔗 '+out.length+' رابط نضيف (من '+m.length+') — اتشال '+removed+' باراميتر تتبّع','📋 القائمة اتنسخت'];
    return {ok:true,text:text2,links:out,removed:removed,rows:rows};
  }
  // PURE-FNS-END
  // Tools pane pro18 (158-167)
  var anchor=document.querySelector('[data-ttab="pro15"]')||document.querySelector('[data-ttab="pro14"]');
  if(anchor && !document.querySelector('[data-ttab="pro18"]')){
    var nb=document.createElement('button'); nb.className='iconbtn'; nb.dataset.ttab='pro18'; nb.textContent='🚀 بنود 158–167';
    anchor.parentNode.insertBefore(nb, anchor.nextSibling);
    nb.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none'});
      var t=$('ttab-pro18'); if(t)t.style.display='block';
    });
  }
  var closeBtn=$('toolsClose');
  if(closeBtn && !$('ttab-pro18')){
    var pane=document.createElement('div'); pane.id='ttab-pro18'; pane.style.display='none';
    pane.innerHTML='<p style="color:var(--mut);font-size:12px">158) فحص أصالة السكريبت ضد نص مرجعي. 159) 4 هوكات من فكرة القصة. 160) توازن الحوار. 161) مقارنة أرقام مصدرين. 162) تطبيع الأرقام العربية. 163) وضع خفيف للسرعة. 164) قفل درج الأدوات بالسحب أو Esc. 165) فحص وتنسيق JSON. 166) حاسبة أبعاد 9:16. 167) تنضيف روابط بالجملة.</p>'
      +'<textarea id="ogMine" rows="3" style="width:100%" placeholder="سكريبتك…"></textarea><textarea id="ogRef" rows="3" style="width:100%" placeholder="النص المرجعي للمقارنة…"></textarea>'
      +'<button class="iconbtn" id="ogBtn">🔍 افحص الأصالة</button><div id="ogOut" style="margin-top:6px"></div>'
      +'<hr><input id="hkIn18" style="width:100%" placeholder="فكرة القصة في سطر…"><button class="iconbtn" id="hkBtn18">🎣 اعمل 4 هوكات</button><div id="hkOut18" style="margin-top:6px"></div>'
      +'<hr><textarea id="dbIn" rows="4" style="width:100%" placeholder="الحوار سطر سطر بصيغة: الاسم: الكلام"></textarea><button class="iconbtn" id="dbBtn18">🎭 افحص توازن الحوار</button><div id="dbOut18" style="margin-top:6px"></div>'
      +'<hr><textarea id="scA" rows="3" style="width:100%" placeholder="مصدر أ…"></textarea><textarea id="scB" rows="3" style="width:100%" placeholder="مصدر ب…"></textarea><button class="iconbtn" id="scBtn18">🔢 قارن أرقام المصدرين</button><div id="scOut18" style="margin-top:6px"></div>'
      +'<hr><textarea id="nnIn" rows="3" style="width:100%" placeholder="نص فيه أرقام عربية ١٢٣…"></textarea><button class="iconbtn" id="nnBtn">🔢 طبّع الأرقام</button><div id="nnOut" style="margin-top:6px"></div>'
      +'<hr><button class="iconbtn" id="liteBtn">⚡ الوضع الخفيف: إيقاف</button><div id="liteOut" style="margin-top:6px"></div>'
      +'<hr><textarea id="jsIn" rows="4" style="width:100%" placeholder="الصق JSON…"></textarea><button class="iconbtn" id="jsBtn">🧾 افحص ونسّق JSON</button><div id="jsOut" style="margin-top:6px"></div>'
      +'<hr><input id="asW" type="number" style="width:48%" placeholder="العرض px"> <input id="asH" type="number" style="width:48%" placeholder="الارتفاع px"><button class="iconbtn" id="asBtn">📐 احسب أبعاد 9:16</button><div id="asOut" style="margin-top:6px"></div>'
      +'<hr><textarea id="blIn" rows="3" style="width:100%" placeholder="الصق نص فيه روابط…"></textarea><button class="iconbtn" id="blBtn">🔗 نضّف الروابط بالجملة</button><div id="blOut" style="margin-top:6px"></div>';
    closeBtn.parentNode.insertBefore(pane, closeBtn);
  }
  function show(id,r,copyText){
    var o=$(id); if(!o)return;
    o.innerHTML=r.rows.map(esc).join('<br>')+(r.ok&&copyText?'<pre style="white-space:pre-wrap;font-size:12px">'+esc(copyText)+'</pre>':'');
    if(r.ok&&copyText&&navigator.clipboard)navigator.clipboard.writeText(copyText);
  }
  if($('ogBtn'))$('ogBtn').onclick=function(){show('ogOut',taOriginality($('ogMine').value,$('ogRef').value));};
  if($('hkBtn18'))$('hkBtn18').onclick=function(){var r=taHookVariants($('hkIn18').value); show('hkOut',r,r.ok?r.best.text:'');};
  if($('dbBtn18'))$('dbBtn18').onclick=function(){show('dbOut',taDialogueBalance($('dbIn').value));};
  if($('scBtn18'))$('scBtn18').onclick=function(){show('scOut',taSourceCompare($('scA').value,$('scB').value));};
  if($('nnBtn'))$('nnBtn').onclick=function(){var r=taNormalizeNumbers($('nnIn').value); show('nnOut',r,r.ok?r.text:'');};
  if($('jsBtn'))$('jsBtn').onclick=function(){var r=taJsonTool($('jsIn').value); show('jsOut',r,r.ok?r.pretty:'');};
  if($('asBtn'))$('asBtn').onclick=function(){show('asOut',taAspect($('asW').value,$('asH').value));};
  if($('blBtn'))$('blBtn').onclick=function(){var r=taBatchLinks($('blIn').value); show('blOut',r,r.ok?r.text:'');};
  // 163: lite mode toggle (persisted)
  var liteOn=false; try{liteOn=localStorage.getItem('zx_lite')==='1'}catch(e){}
  var liteStyle=document.createElement('style'); liteStyle.id='taLiteStyle'; document.head.appendChild(liteStyle);
  function applyLite(){
    liteStyle.textContent=taLiteCss(liteOn);
    var b=$('liteBtn'); if(b)b.textContent=liteOn?'⚡ الوضع الخفيف: شغال':'⚡ الوضع الخفيف: إيقاف';
    var o=$('liteOut'); if(o)o.textContent=liteOn?'الوضع الخفيف شغال — الحركات والظلال واقفة عشان الموبايل الضعيف يفضل سريع':'الوضع الخفيف واقف — الشكل الكامل شغال';
  }
  if($('liteBtn'))$('liteBtn').onclick=function(){liteOn=!liteOn; try{localStorage.setItem('zx_lite',liteOn?'1':'0')}catch(e){} applyLite();};
  applyLite();
  // 164: close tools drawer by swipe or Escape (works with ta-pro16 drawer + tools panel)
  document.addEventListener('keydown',function(e){
    if(e.key!=='Escape')return;
    if(window.__taKbFix&&window.__taKbFix.openDrawer)window.__taKbFix.openDrawer(false);
    var tp=$('toolsPanel'); if(tp)tp.style.display='none';
  });
  var drawer=$('taDrawer');
  if(drawer){
    var sx=0,sy=0;
    drawer.addEventListener('touchstart',function(e){var t=e.touches[0]; sx=t.clientX; sy=t.clientY;},{passive:true});
    drawer.addEventListener('touchend',function(e){
      var t=e.changedTouches[0];
      if(taSwipeClose(t.clientX-sx,t.clientY-sy)&&window.__taKbFix)window.__taKbFix.openDrawer(false);
    },{passive:true});
  }
  window.__taPro18={v:'ta-pro18-v1',taOriginality:taOriginality,taHookVariants:taHookVariants,taDialogueBalance:taDialogueBalance,taSourceCompare:taSourceCompare,taNormalizeNumbers:taNormalizeNumbers,taLiteCss:taLiteCss,taSwipeClose:taSwipeClose,taJsonTool:taJsonTool,taAspect:taAspect,taBatchLinks:taBatchLinks};
})();
