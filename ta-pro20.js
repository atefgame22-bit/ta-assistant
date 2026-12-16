// زيكو hourly additions (168-174), loaded after ta-pro19.js
// Browsing + quality + production + speed/mobile hour. Marker: ta-pro20-v1
(function(){
  function $(id){return document.getElementById(id)}
  function esc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  // PURE-FNS-START
  function taW20(t){return String(t||'').trim().split(/\s+/).filter(Boolean)}
  // 168: retention simulator — estimates viewer retention at 3/15/30/60s from script structure
  function taRetentionSim(text){
    var lines=String(text||'').split(/\n+/).map(function(x){return x.trim()}).filter(Boolean);
    var words=taW20(text).length;
    if(lines.length<3||words<20) return {ok:false,rows:['❌ الصق سكريبت 3 سطور على الأقل (20 كلمة)']};
    var first=taW20(lines[0]).length;
    var incident=/(سرق|خد|باع|هرب|وقع|مات|صرخ|فتح|لقي|اكتشف|اختفى|ضرب|كسر|رجع|دخل|مسك|اتخطف|اتسرق|جرى)/.test(lines[0]);
    var hook=0;
    if(first<=9)hook+=4; else if(first<=12)hook+=2;
    if(incident)hook+=4;
    if(/[؟?]/.test(lines[0]))hook+=2;
    hook=Math.min(10,hook);
    var twistAt=-1, drag=0, cum=0, twistSec=0;
    lines.forEach(function(l,i){
      cum+=taW20(l).length;
      if(taW20(l).length>22)drag++;
      if(twistAt<0&&i>0&&/(لكن|فجأة|بس اللي|اكتشف|طلع إن|المفاجأة|في الحقيقة|اتضح)/.test(l)){twistAt=i; twistSec=Math.round(cum/2.4);}
    });
    var endQ=/[؟?]/.test(lines[lines.length-1]);
    var r3=Math.min(92,52+hook*4);
    var r15=Math.max(18,r3-14-drag*3);
    var r30=Math.max(12,r15-12+(twistAt>=0&&twistSec<=32?7:0)-drag*2);
    var r60=Math.max(8,r30-9+(endQ?5:0)+(twistAt>=0?3:0));
    var totalSec=Math.round(words/2.4);
    var rows=['📉 محاكاة الاحتفاظ (تقدير من بنية السكريبت، '+totalSec+' ثانية):',
      '• عند 3 ثوانٍ: ~'+r3+'% (قوة الهوك '+hook+'/10)',
      '• عند 15 ثانية: ~'+r15+'%',
      '• عند 30 ثانية: ~'+r30+'%'+(twistAt>=0?(' — التويست عند ~'+twistSec+' ثانية'):' — ⚠️ مفيش تويست واضح'),
      '• عند 60 ثانية: ~'+r60+'%'+(endQ?' — النهاية بسؤال/لوب ✅':' — ⚠️ النهاية من غير سؤال تعليق')];
    if(drag)rows.push('⚠️ '+drag+' سطر تقيل (>22 كلمة) بيوقع الاحتفاظ — قسّمهم');
    if(hook<6)rows.push('🔴 الهوك ضعيف: أول سطر لازم يكون الحدث نفسه في ≤9 كلمات');
    else if(r60>=35)rows.push('🟢 بنية قوية — الاحتفاظ المتوقع يعدّي تلت المشاهدين لآخر ثانية');
    else rows.push('🟡 بنية متوسطة — قرّب التويست وختم بسؤال');
    var table='الاحتفاظ المتوقع: 3ث '+r3+'% · 15ث '+r15+'% · 30ث '+r30+'% · 60ث '+r60+'% (هوك '+hook+'/10)';
    return {ok:true,hook:hook,r3:r3,r15:r15,r30:r30,r60:r60,twistSec:twistSec,drag:drag,text:table,rows:rows};
  }
  // 169: dialect consistency — Egyptian vs Fusha marker balance per script
  function taDialectCheck(text){
    var t=String(text||'');
    if(taW20(t).length<15) return {ok:false,rows:['❌ الصق نص 15 كلمة على الأقل']};
    var eg=['عايز','عاوزة','كده','أوي','مش','إيه','ليه','عشان','دلوقتي','خالص','برضه','لسه','هيبقى','هروح','هعمل','يا عم','بقى','أهو','ده','دي','دول','اللي','مفيش','فيه','ازاي','إزاي','مين','فين','امتى','كمان','بس','يعني','طيب','خلاص','تمام','جدع','حاجة'];
    var fs=['لقد','سوف','يجب','هذا','هذه','الذي','التي','لم يكن','لن','إنّ','أنّ','حيث','لذا','إذن','بينما','لذلك','أيضًا','جدًا','حقًا','ماذا','كيف','أين','متى','لماذا','يوجد','يستطيع','يريد','الآن','هكذا'];
    function count(list,s){var n=0; list.forEach(function(w){var i=-1; while((i=s.indexOf(w,i+1))>=0)n++;}); return n;}
    var e=count(eg,t), f=count(fs,t), tot=e+f;
    var lines=t.split(/\n+/).filter(function(x){return x.trim()});
    var mixed=0;
    lines.forEach(function(l){ if(count(eg,l)>=2&&count(fs,l)>=2)mixed++; });
    var pct=tot?Math.round(e/tot*100):0;
    var rows=['🗣️ علامات مصرية: '+e+' · فصحى: '+f+' · نسبة المصري '+pct+'%'];
    if(!tot)rows.push('ℹ️ مفيش علامات لهجة واضحة — النص محايد، الحكم بأذن تيفا');
    else if(pct>=70)rows.push('🟢 مصري واضح — مناسب لتعليق قصص بطاطس');
    else if(pct<=30)rows.push('🔵 فصحى غالبة — مناسب للترجمة المحروقة، تقيل على التعليق الصوتي');
    else rows.push('🟡 خلط بين المصري والفصحى — وحّد السجل قبل التسجيل');
    if(mixed)rows.push('⚠️ '+mixed+' سطر مخلوط (مصري وفصحى معًا) — راجعهم سطر سطر');
    else rows.push('✅ مفيش سطور مخلوطة بشكل واضح');
    return {ok:true,eg:e,fs:f,pct:pct,mixed:mixed,rows:rows};
  }
  // 170: URL safety pre-check before opening a link
  function taUrlSafety(raw){
    var u=String(raw||'').trim();
    if(!u) return {ok:false,rows:['❌ الصق الرابط الأول']};
    var url;
    try{ url=new URL(/^https?:\/\//i.test(u)?u:'https://'+u); }
    catch(e){ return {ok:false,rows:['❌ ده مش رابط صالح: '+u.slice(0,60)]}; }
    var host=url.hostname.toLowerCase(), s=0, rows=[];
    if(url.protocol==='https:'){s+=3; rows.push('🟢 HTTPS مشفّر');}
    else rows.push('🔴 HTTP من غير تشفير — متدخلش أي بيانات');
    var isIp=/^\d{1,3}(\.\d{1,3}){3}$/.test(host);
    if(isIp){s-=3; rows.push('🔴 المضيف عنوان IP مباشر — علامة خطر');}
    var shorteners=['bit.ly','tinyurl.com','t.co','goo.gl','rb.gy','cutt.ly','is.gd','shorturl.at','tiny.cc','rebrand.ly'];
    if(shorteners.indexOf(host)>=0){s-=2; rows.push('🟡 رابط مختصر — الوجهة الحقيقية مخفية، افتحه بحذر');}
    if(host.indexOf('xn--')>=0){s-=2; rows.push('🟡 نطاق Punycode — ممكن يكون تقليد بصري لموقع معروف');}
    var subs=host.split('.').length-2;
    if(subs>2){s-=1; rows.push('🟡 نطاقات فرعية كتير ('+subs+') — راجع النطاق الأساسي');}
    if(/\.(xyz|top|click|zip|mov|work|buzz|gq|tk|ml|cf)$/.test(host)){s-=2; rows.push('🟡 امتداد نطاق عالي المخاطر إحصائيًا');}
    if(u.length>140){s-=1; rows.push('🟡 رابط طويل جدًا ('+u.length+' حرف) — ممكن يكون مموّه');}
    if(url.username){s-=3; rows.push('🔴 الرابط فيه اسم مستخدم قبل المضيف — خدعة توجيه معروفة');}
    if(!isIp&&shorteners.indexOf(host)<0&&url.protocol==='https:')s+=2;
    if(/\.(gov|edu|org)$/.test(host)||/\.gov\./.test(host)||/\.edu\./.test(host)){s+=2; rows.push('🟢 نطاق رسمي/تعليمي/منظمة');}
    s=Math.max(0,Math.min(10,s));
    rows.unshift('🔗 فحص أمان الرابط: '+s+'/10 — '+host);
    rows.push(s>=7?'✅ آمن للفتح والقراءة':(s>=4?'🟡 افتح للقراءة بس، من غير تسجيل دخول أو تحميل':'🔴 متفتحش — أو افتحه في متصفح معزول'));
    return {ok:true,score:s,host:host,rows:rows};
  }
  // 171: search query builder — 3 refined queries from a question
  function taQueryBuilder(q){
    var t=String(q||'').trim();
    if(taW20(t).length<2) return {ok:false,rows:['❌ اكتب سؤالك أو موضوع البحث (كلمتين على الأقل)']};
    var stop=['ما','ماذا','كيف','لماذا','متى','أين','من','هل','هو','هي','في','على','إلى','عن','أن','إن','the','what','how','why','when','where','is','are','of','to','in','a','an','عايز','اعرف','عاوز','ابحث','دور','قولي','يعني','ايه','إيه','ليه','ازاي','إزاي','فين','امتى','مين'];
    var kw=taW20(t.replace(/[؟?.,،؛:()«»"']/g,' ')).filter(function(w){return stop.indexOf(w.toLowerCase())<0&&w.length>1});
    if(!kw.length)kw=taW20(t);
    var core=kw.slice(0,6).join(' ');
    var isAr=/[\u0600-\u06FF]/.test(t);
    var phrase=kw.slice(0,3).join(' ');
    var queries=[core, core+(isAr?' مصدر رسمي':' official source'), '"'+phrase+'" 2026'];
    var text=queries.map(function(x,i){return (i+1)+'. '+x}).join('\n');
    var rows=['🔎 3 استعلامات جاهزة — اتنسخت، الصق أي واحد في بحث الويب:'].concat(queries.map(function(x,i){return (i+1)+') '+x}));
    rows.push('💡 التالت بالعبارة بين علامتين للنتائج الدقيقة، والتاني للمصادر الرسمية');
    return {ok:true,queries:queries,text:text,rows:rows};
  }
  // 172: long-text chunk splitter — keeps pastes under model limits, splits on sentence boundaries
  function taChunkSplitter(text,limit){
    var t=String(text||'').trim(); limit=Math.max(500,Math.min(8000,Number(limit)||3500));
    if(!t) return {ok:false,rows:['❌ الصق النص الأول']};
    if(t.length<=limit) return {ok:true,chunks:[t],text:t,rows:['✅ النص '+t.length+' حرف — يدخل في رسالة واحدة من غير تقسيم']};
    var parts=t.split(/(?<=[.!؟?\n])\s+/).filter(function(x){return x.trim()});
    var chunks=[], cur='';
    parts.forEach(function(p){
      if(p.length>limit){
        if(cur){chunks.push(cur); cur='';}
        for(var i=0;i<p.length;i+=limit)chunks.push(p.slice(i,i+limit));
        return;
      }
      if(cur&&cur.length+1+p.length>limit){chunks.push(cur); cur=p;}
      else cur=cur?cur+' '+p:p;
    });
    if(cur)chunks.push(cur);
    var text2=chunks.map(function(c,i){return '--- جزء '+(i+1)+' من '+chunks.length+' ('+c.length+' حرف) ---\n'+c}).join('\n\n');
    var rows=['✂️ النص '+t.length+' حرف اتقسّم '+chunks.length+' جزء (حد '+limit+' للجزء) — اتنسخ كله',
      '📋 ابعت كل جزء لوحده وقول «كمّل» بينهم، أو الصقهم في أدوات الإنتاج جزء جزء'];
    chunks.forEach(function(c,i){rows.push('• جزء '+(i+1)+': '+c.length+' حرف')});
    return {ok:true,chunks:chunks,text:text2,rows:rows};
  }
  // 173: silence-trim planner — trimmed duration vs the 60s Short rule + ffmpeg command
  function taSilencePlan(totalSec,gapsText){
    var total=Number(totalSec)||0;
    if(total<5) return {ok:false,rows:['❌ اكتب مدة الفيديو الكلية بالثواني (5 على الأقل)']};
    var gaps=[], sil=0;
    String(gapsText||'').split(/[,،\n]+/).forEach(function(g){
      var m=g.trim().match(/(\d+(?:\.\d+)?)\s*[-–:]\s*(\d+(?:\.\d+)?)/);
      if(m){var d=Math.max(0,Number(m[2])-Number(m[1])); gaps.push({from:Number(m[1]),to:Number(m[2]),d:Math.round(d*10)/10}); sil+=d;}
      else {var n=Number(g.trim()); if(n>0){gaps.push({from:null,to:null,d:n}); sil+=n;}}
    });
    sil=Math.round(sil*10)/10;
    var trimmed=Math.round((total-sil)*10)/10;
    var rows=['✂️ الكلي '+total+'ث − صمت '+sil+'ث ('+gaps.length+' فجوة) = بعد القص '+trimmed+'ث'];
    if(trimmed>=58&&trimmed<=62)rows.push('🟢 '+trimmed+'ث — في نطاق الدقيقة الكاملة للشورت');
    else if(trimmed<58)rows.push('🟡 '+trimmed+'ث — أقصر من الدقيقة: الشورت لازم دقيقة كاملة، زوّد لقطة أو أعد فجوة أخيرة');
    else rows.push('🟡 '+trimmed+'ث — أطول من الدقيقة: قصّ لقطات إضافية أو سرّع الإيقاع');
    var cmd='ffmpeg -i in.mp4 -af "silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_threshold=-45dB:stop_duration=0.35" -c:v copy out.mp4';
    rows.push('🔧 أمر قصّ الصمت (اتنسخ): '+cmd);
    return {ok:true,silence:sil,trimmed:trimmed,gaps:gaps,text:cmd,rows:rows};
  }
  // 174: one-hand mobile mode CSS (bigger thumb targets, send reachable)
  function taOneHandCss(on){
    if(!on) return '';
    return '.cbtn{width:56px!important;height:56px!important;font-size:22px!important}'
      +'#input{font-size:17px!important;padding:14px!important}'
      +'#row{gap:10px!important}'
      +'#taDrawerBtn{bottom:calc(104px + env(safe-area-inset-bottom,0px))!important}'
      +'.iconbtn{min-height:48px!important}';
  }
  // PURE-FNS-END
  // Tools pane pro20 (168-174)
  var anchor=document.querySelector('[data-ttab="pro18"]')||document.querySelector('[data-ttab="pro15"]');
  if(anchor && !document.querySelector('[data-ttab="pro20"]')){
    var nb=document.createElement('button'); nb.className='iconbtn'; nb.dataset.ttab='pro20'; nb.textContent='🚀 بنود 168–174';
    anchor.parentNode.insertBefore(nb, anchor.nextSibling);
    nb.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none'});
      var t=$('ttab-pro20'); if(t)t.style.display='block';
    });
  }
  var closeBtn=$('toolsClose');
  if(closeBtn && !$('ttab-pro20')){
    var pane=document.createElement('div'); pane.id='ttab-pro20'; pane.style.display='none';
    pane.innerHTML='<p style="color:var(--mut);font-size:12px">168) محاكاة احتفاظ المشاهدين من بنية السكريبت. 169) فحص اتساق اللهجة (مصري/فصحى). 170) فحص أمان رابط قبل فتحه. 171) بناء 3 استعلامات بحث من سؤالك. 172) تقسيم نص طويل لأجزاء آمنة. 173) خطة قصّ الصمت لحد الدقيقة. 174) وضع اليد الواحدة للموبايل.</p>'
      +'<textarea id="rsIn" rows="5" style="width:100%" placeholder="سكريبت الشورت سطر سطر…"></textarea><button class="iconbtn" id="rsBtn">📉 حاكي الاحتفاظ</button><div id="rsOut" style="margin-top:6px"></div>'
      +'<hr><textarea id="dcIn20" rows="4" style="width:100%" placeholder="نص التعليق أو الترجمة…"></textarea><button class="iconbtn" id="dcBtn20">🗣️ افحص اللهجة</button><div id="dcOut20" style="margin-top:6px"></div>'
      +'<hr><input id="usIn" style="width:100%" placeholder="https://…"><button class="iconbtn" id="usBtn">🔗 افحص أمان الرابط</button><div id="usOut" style="margin-top:6px"></div>'
      +'<hr><input id="qbIn" style="width:100%" placeholder="سؤالك أو موضوع البحث…"><button class="iconbtn" id="qbBtn">🔎 اعمل 3 استعلامات</button><div id="qbOut" style="margin-top:6px"></div>'
      +'<hr><textarea id="csIn" rows="4" style="width:100%" placeholder="نص طويل للتقسيم…"></textarea><button class="iconbtn" id="csBtn">✂️ قسّم النص</button><div id="csOut" style="margin-top:6px"></div>'
      +'<hr><input id="spTotal" type="number" style="width:100%" placeholder="مدة الفيديو الكلية بالثواني"><input id="spGaps" style="width:100%" placeholder="فجوات الصمت: 12.5-14.0, 30-31"><button class="iconbtn" id="spBtn">✂️ احسب قصّ الصمت</button><div id="spOut" style="margin-top:6px"></div>'
      +'<hr><button class="iconbtn" id="ohBtn">🤚 وضع اليد الواحدة: إيقاف</button><div id="ohOut" style="margin-top:6px"></div>';
    closeBtn.parentNode.insertBefore(pane, closeBtn);
  }
  function show(id,r,copyText){
    var o=$(id); if(!o)return;
    o.innerHTML=r.rows.map(esc).join('<br>')+(r.ok&&copyText?'<pre style="white-space:pre-wrap;font-size:12px">'+esc(copyText)+'</pre>':'');
    if(r.ok&&copyText&&navigator.clipboard)navigator.clipboard.writeText(copyText);
  }
  if($('rsBtn'))$('rsBtn').onclick=function(){var r=taRetentionSim($('rsIn').value); show('rsOut',r,r.ok?r.text:'');};
  if($('dcBtn20'))$('dcBtn20').onclick=function(){show('dcOut',taDialectCheck($('dcIn20').value));};
  if($('usBtn'))$('usBtn').onclick=function(){show('usOut',taUrlSafety($('usIn').value));};
  if($('qbBtn'))$('qbBtn').onclick=function(){var r=taQueryBuilder($('qbIn').value); show('qbOut',r,r.ok?r.text:'');};
  if($('csBtn'))$('csBtn').onclick=function(){var r=taChunkSplitter($('csIn').value); show('csOut',r,r.ok?r.text:'');};
  if($('spBtn'))$('spBtn').onclick=function(){var r=taSilencePlan($('spTotal').value,$('spGaps').value); show('spOut',r,r.ok?r.text:'');};
  // 174: one-hand mode toggle (persisted)
  var ohOn=false; try{ohOn=localStorage.getItem('zx_onehand')==='1'}catch(e){}
  var ohStyle=document.createElement('style'); ohStyle.id='taOneHandStyle'; document.head.appendChild(ohStyle);
  function applyOh(){
    ohStyle.textContent=taOneHandCss(ohOn);
    var b=$('ohBtn'); if(b)b.textContent=ohOn?'🤚 وضع اليد الواحدة: شغال':'🤚 وضع اليد الواحدة: إيقاف';
    var o=$('ohOut'); if(o)o.textContent=ohOn?'الأزرار أكبر (56px) وزر الأدوات قريب من صباعك — إرسال وميك من غير ما تمد إيدك':'وضع اليد الواحدة واقف — الأحجام العادية شغالة';
  }
  if($('ohBtn'))$('ohBtn').onclick=function(){ohOn=!ohOn; try{localStorage.setItem('zx_onehand',ohOn?'1':'0')}catch(e){} applyOh();};
  applyOh();
  window.__taPro20={v:'ta-pro20-v1',taRetentionSim:taRetentionSim,taDialectCheck:taDialectCheck,taUrlSafety:taUrlSafety,taQueryBuilder:taQueryBuilder,taChunkSplitter:taChunkSplitter,taSilencePlan:taSilencePlan,taOneHandCss:taOneHandCss};
})();
