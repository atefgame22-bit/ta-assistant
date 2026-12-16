// زيكو hourly 16:26 additions (109-115), loaded after ta-pro.js
// ---- hourly 2026-12-15 16:26: quality+tools+interface+browsing (109-115) ----
(function(){
  function $(id){return document.getElementById(id)}
  function esc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
  function words(t){return String(t||'').trim().split(/\s+/).filter(Boolean)}
  function num(t){var s=String(t||'').replace(/[٠-٩]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'.indexOf(c)}).replace(/[,،\s]/g,'');var n=parseFloat(s);return isNaN(n)?0:n}
  // PURE-FNS-START
  function taTitleScore(t){
    t=String(t||'').trim(); var score=0, rows=[];
    var curiosity=/(\?|؟|\.\.|…|\d|ليه|ازاي|إزاي|سر|مفاجأة|محدش|أقوى|أغرب|آخر|أول|فجأة|بس اللي|اللي حصل)/.test(t);
    if(curiosity){score+=3;rows.push('✅ خطاف فضول')}else rows.push('⚠️ مفيش خطاف فضول (سؤال/رقم/«اللي حصل»)');
    var burn=/(الأحلام مش للبيع|الصدق|الأمانة|العبرة|المغزى|الدرس|الخير بينتصر|الشر|النهاية السعيدة)/.test(t);
    if(!burn){score+=2;rows.push('✅ مش بيحرق العبرة')}else rows.push('❌ بيحرق العبرة — بيقفل الفضول');
    var L=t.length;
    if(L>=25&&L<=60){score+=2;rows.push('✅ الطول '+L+' حرف (مناسب للشورت)')}else if(L<25){score+=1;rows.push('⚠️ قصير '+L+' حرف — زوّد تفصيلة مشوّقة')}else rows.push('⚠️ طويل '+L+' حرف — اختصر لـ60 أو أقل');
    var incident=/(باع|يبيع|بيع|اشتر|خد|أخد|سرق|وقع|مات|هرب|كسر|فتح|قفل|صرخ|عيّط|بكى|ضاع|لقى|رجع|دخل|خرج)/.test(t);
    if(incident){score+=2;rows.push('✅ بيبدأ من الحادثة (فعل)}')}else rows.push('⚠️ مفيش فعل حادثة — ابدأ من اللحظة نفسها');
    var caps=(t.match(/[A-Z]{4,}/g)||[]).length, excl=(t.match(/!/g)||[]).length;
    if(caps===0&&excl<=1){score+=1;rows.push('✅ من غير صراخ بصري')}else rows.push('⚠️ صراخ بصري (CAPS/!!) بيقلل الثقة');
    return {score:score,rows:rows,len:L};
  }
  function taTitleAB(a,b){
    var ra=taTitleScore(a), rb=taTitleScore(b);
    var winner=ra.score===rb.score?'تعادل — جرّب نسخة تالتة بخطاف أقوى':(ra.score>rb.score?'العنوان الأول (A) يكسب':'العنوان التاني (B) يكسب');
    var diff=Math.abs(ra.score-rb.score);
    return {a:ra,b:rb,winner:winner,diff:diff};
  }
  function taPart2(o){
    o=o||{}; var v=num(o.views), likes=num(o.likes), comments=num(o.comments), ret=num(o.retention), hours=num(o.hours);
    var eng=v>0?Math.round((likes+comments)/v*1000)/10:0;
    var vph=hours>0?Math.round(v/hours*10)/10:0;
    var verdict, why;
    if(hours>0&&hours<24){verdict='⏳ استنى — التوزيع لسه بيبدأ';why='أقل من 24 ساعة، الحكم بدري (قاعدة القناة: البداية البطيئة توزيع مش حكم على الصيغة).';}
    else if(v>=1000&&(eng>=3||ret>=60)){verdict='✅ اعمل جزء تاني';why='مشاهدات عالية + تفاعل/احتفاظ قوي — القاعدة: لو القصة جابت مشاهدات عالية، جزء تاني.';}
    else if(v>=500&&(eng>=2||ret>=50)){verdict='🟡 جزء تاني مشروط';why='إشارة متوسطة — جزء تاني بس بهوك أقوى وسؤال مثبّت، وقارن بعد 24 ساعة.';}
    else{verdict='🔄 قصة جديدة';why='الإشارة ضعيفة بعد نافذة التوزيع — الطاقة في قصة جديدة أجدى من جزء تاني.';}
    return {engagement:eng,viewsPerHour:vph,verdict:verdict,why:why};
  }
  function taPinQs(topic,hero){
    topic=String(topic||'').trim()||'القصة'; hero=String(hero||'').trim()||'البطل';
    var qs=[
      'لو كنت مكان '+hero+' في '+topic+'، كنت هتعمل زيه ولا هتختار طريق تاني؟ وليه؟',
      'تتوقع إيه اللي حصل بعد آخر لحظة في '+topic+'؟ اكتب توقعك قبل الجزء الجاي 👇',
      'مين في رأيك كان على حق في '+topic+': '+hero+' ولا الطرف التاني؟ صوّت في التعليقات',
      'إيه أكتر لحظة شدّتك في '+topic+'؟ وليه اللحظة دي بالذات؟'
    ];
    var burn=/(الأحلام مش للبيع|العبرة|الدرس|المغزى)/;
    return qs.map(function(q,i){
      var score=0; if(q.indexOf('؟')>=0)score+=3; if(/(ولا|أم|مكان|تتوقع|مين|إيه)/.test(q))score+=3; if(q.length>=35&&q.length<=110)score+=2; if(!burn.test(q))score+=2;
      return {i:i+1,q:q,score:score};
    }).sort(function(x,y){return y.score-x.score});
  }
  function taChapters(lines){
    var rows=[], errors=[], prev=-1;
    (lines||[]).forEach(function(l,i){
      l=String(l||'').trim(); if(!l)return;
      var m=l.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s+(.+)$/);
      if(!m){errors.push('سطر '+(i+1)+': الصيغة لازم «mm:ss العنوان»');return;}
      var sec=m[3]!==undefined?(parseInt(m[1],10)*3600+parseInt(m[2],10)*60+parseInt(m[3],10)):(parseInt(m[1],10)*60+parseInt(m[2],10));
      if(sec<=prev)errors.push('سطر '+(i+1)+': الوقت لازم يزيد عن اللي قبله');
      if(prev>=0&&(sec-prev)<10)errors.push('سطر '+(i+1)+': فصل أقل من 10 ثوانٍ (يوتيوب بيرفضه)');
      prev=sec; rows.push({sec:sec,title:m[4].trim(),stamp:l.split(/\s+/)[0]});
    });
    if(rows.length&&rows[0].sec!==0)errors.push('أول فصل لازم يبدأ 00:00');
    if(rows.length<3)errors.push('يوتيوب محتاج 3 فصول على الأقل');
    var block=rows.map(function(r){return r.stamp+' '+r.title}).join('\n');
    return {rows:rows,errors:errors,ok:errors.length===0,block:block};
  }
  // PURE-FNS-END
  var anchor=document.querySelector('[data-ttab="pro8"]')||document.querySelector('[data-ttab="pro7"]');
  if(anchor && !document.querySelector('[data-ttab="pro9"]')){
    var nb=document.createElement('button'); nb.className='iconbtn'; nb.dataset.ttab='pro9'; nb.textContent='🏆 بنود 109–115';
    anchor.parentNode.appendChild(nb);
    nb.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none';});
      var t=$('ttab-pro9'); if(t)t.style.display='block';
    });
  }
  var closeBtn=$('toolsClose');
  if(closeBtn && !$('ttab-pro9')){
    var pane=document.createElement('div'); pane.id='ttab-pro9'; pane.style.display='none';
    pane.innerHTML='<p style="color:var(--mut);font-size:12px">109) مقارن عناوين A/B: قيّم عنوانين واعرف مين يكسب وليه. 110) قرار الجزء التاني: مشاهدات وتفاعل واحتفاظ → جزء تاني ولا قصة جديدة. 111) مولّد سؤال مثبّت: 4 أسئلة تعليقات مرتبة بالنقاط. 115) فاحص فصول الفيديو الطويل: 00:00 أولًا، 3 فصول على الأقل، وكل فصل 10 ثوانٍ أو أكثر.</p>'
      +'<input id="abA9" placeholder="العنوان A" style="width:100%"><input id="abB9" placeholder="العنوان B" style="width:100%">'
      +'<button class="iconbtn" id="abBtn9">🏆 قارن العناوين</button><div id="abOut9" style="margin-top:6px"></div>'
      +'<hr><input id="p2Views" type="number" placeholder="المشاهدات" style="width:48%"> <input id="p2Likes" type="number" placeholder="اللايكات" style="width:48%">'
      +'<input id="p2Comments" type="number" placeholder="التعليقات" style="width:48%"> <input id="p2Ret" type="number" placeholder="متوسط الاحتفاظ %" style="width:48%">'
      +'<input id="p2Hours" type="number" placeholder="ساعات من النشر" style="width:100%">'
      +'<button class="iconbtn" id="p2Btn">🎬 جزء تاني ولا قصة جديدة؟</button><div id="p2Out" style="margin-top:6px"></div>'
      +'<hr><input id="pqTopic" placeholder="موضوع القصة (مثال: بيع الكشكول)" style="width:100%"><input id="pqHero" placeholder="اسم البطل (مثال: عم رزق)" style="width:100%">'
      +'<button class="iconbtn" id="pqBtn">📌 ولّد أسئلة مثبّتة</button><div id="pqOut" style="margin-top:6px"></div>'
      +'<hr><textarea id="chIn9" rows="5" style="width:100%" placeholder="00:00 البداية&#10;01:30 الحادثة&#10;04:00 المواجهة"></textarea>'
      +'<button class="iconbtn" id="chBtn9">📑 افحص الفصول</button><div id="chOut9" style="margin-top:6px"></div>';
    closeBtn.parentNode.insertBefore(pane, closeBtn);
  }
  if($('abBtn9'))$('abBtn9').onclick=function(){
    var a=($('abA9').value||'').trim(), b=($('abB9').value||'').trim(), o=$('abOut9');
    if(a.length<5||b.length<5){o.textContent='اكتب العنوانين الأول (5 حروف على الأقل لكل واحد).';return;}
    var r=taTitleAB(a,b);
    o.innerHTML='<b>'+r.winner+'</b> (فرق '+r.diff+'/10)<br><b>A: '+r.a.score+'/10</b><br>'+r.a.rows.join('<br>')+'<br><b>B: '+r.b.score+'/10</b><br>'+r.b.rows.join('<br>');
  };
  if($('p2Btn'))$('p2Btn').onclick=function(){
    var o=$('p2Out');
    var r=taPart2({views:$('p2Views').value,likes:$('p2Likes').value,comments:$('p2Comments').value,retention:$('p2Ret').value,hours:$('p2Hours').value});
    o.innerHTML='<b>'+r.verdict+'</b><br>التفاعل '+r.engagement+'% · '+r.viewsPerHour+' مشاهدة/ساعة<br>'+esc(r.why);
  };
  if($('pqBtn'))$('pqBtn').onclick=function(){
    var o=$('pqOut'); var r=taPinQs($('pqTopic').value,$('pqHero').value);
    if(navigator.clipboard)navigator.clipboard.writeText(r[0].q);
    o.innerHTML=r.map(function(x){return '<b>'+x.score+'/10</b> '+esc(x.q)}).join('<br>')+'<br>اتنسخ الأعلى نقاطًا — الصقه كتعليق مثبّت.';
  };
  if($('chBtn9'))$('chBtn9').onclick=function(){
    var lines=($('chIn9').value||'').split(/\n+/), o=$('chOut9');
    var r=taChapters(lines);
    if(r.ok&&navigator.clipboard)navigator.clipboard.writeText(r.block);
    o.innerHTML=(r.ok?'✅ الفصول سليمة — اتنسخت كتلة الوصف جاهزة.':'❌ في مشاكل:<br>'+r.errors.map(esc).join('<br>'))+(r.rows.length?'<br><pre style="white-space:pre-wrap">'+esc(r.block)+'</pre>':'');
  };
  // 112) answer-style chips + 113) chat font size, above the composer
  var composer=$('composer'), input=$('input'), chat=$('chat');
  if(composer&&input&&!$('taStyleRow')){
    var row=document.createElement('div'); row.id='taStyleRow';
    row.style.cssText='display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:6px 2px;font-size:12px';
    var styles=['مختصر','متوازن','مفصّل','مصدر أولاً'];
    var styleBtns={};
    function paintStyle(){
      var cur=''; try{cur=localStorage.getItem('zx_style')||''}catch(e){}
      styles.forEach(function(n){ if(styleBtns[n]) styleBtns[n].style.outline=(n===cur?'2px solid #ffc83c':''); });
    }
    styles.forEach(function(n){
      var b=document.createElement('button'); b.type='button'; b.className='iconbtn'; b.textContent='✍️ '+n;
      b.style.cssText='min-height:36px;padding:4px 10px';
      b.addEventListener('click',function(){
        try{localStorage.setItem('zx_style',n)}catch(e){}
        paintStyle(); input.focus();
      });
      styleBtns[n]=b; row.appendChild(b);
    });
    paintStyle();
    // silent style: inject into /api/chat body, strip any legacy visible prefix
    if(!window.__taStyleHook){
      window.__taStyleHook=1;
      var _f=window.fetch;
      window.fetch=function(u,o){
        try{
          if(typeof u==='string'&&u.indexOf('/api/chat')>=0&&o&&o.body){
            var d=JSON.parse(o.body);
            var st=''; try{st=localStorage.getItem('zx_style')||''}catch(e){}
            if(st)d.style=st;
            if(d.messages&&d.messages.length){
              for(var k=d.messages.length-1;k>=0;k--){
                if(d.messages[k].role==='user'){ d.messages[k].content=String(d.messages[k].content||'').replace(/^\[(?:أسلوب الرد|ابحث)[^\]]*\]\s*/,''); break; }
              }
            }
            o=Object.assign({},o,{body:JSON.stringify(d)});
            return _f(u,o).then(function(r){
              if(r.status===502){
                return new Promise(function(res){ setTimeout(res,2500); }).then(function(){ return _f(u,o); });
              }
              return r;
            });
          }
        }catch(e){}
        return _f(u,o);
      };
    }/*ta-style-silent-v1*/
    var fs=15; try{fs=parseInt(localStorage.getItem('zx_font')||'15',10)||15}catch(e){}
    function applyFont(){ if(chat)chat.style.fontSize=fs+'px'; try{localStorage.setItem('zx_font',String(fs))}catch(e){} }
    [['A−',-1],['A+',1]].forEach(function(p){
      var b=document.createElement('button'); b.type='button'; b.className='iconbtn'; b.textContent=p[0]; b.title='حجم خط الشات';
      b.style.cssText='min-height:36px;min-width:44px;padding:4px 10px';
      b.addEventListener('click',function(){ fs=Math.max(13,Math.min(19,fs+p[1])); applyFont(); });
      row.appendChild(b);
    });
    composer.parentNode.insertBefore(row, composer);
    applyFont();
  }
  // 114) search history chips in the web-search panel
  var sGo=$('searchGo'), sQ=$('searchQ'), sOut=$('searchOut');
  if(sGo&&sQ&&sOut&&!$('taHistRow')){
    var hrow=document.createElement('div'); hrow.id='taHistRow'; hrow.style.cssText='margin-top:8px;display:flex;gap:6px;flex-wrap:wrap';
    sOut.parentNode.insertBefore(hrow, sOut);
    function histGet(){ try{return JSON.parse(localStorage.getItem('zx_searchhist')||'[]')}catch(e){return[]} }
    function histRender(){
      var h=histGet(); hrow.innerHTML=h.length?'<span style="color:var(--mut);font-size:12px">بحث سابق:</span>':'';
      h.forEach(function(q){
        var b=document.createElement('button'); b.type='button'; b.className='iconbtn'; b.textContent=q.slice(0,40);
        b.style.cssText='min-height:32px;padding:2px 8px;font-size:12px';
        b.addEventListener('click',function(){ sQ.value=q; sGo.click(); });
        hrow.appendChild(b);
      });
    }
    sGo.addEventListener('click',function(){
      var q=(sQ.value||'').trim(); if(!q)return;
      var h=histGet().filter(function(x){return x!==q}); h.unshift(q); h=h.slice(0,10);
      try{localStorage.setItem('zx_searchhist',JSON.stringify(h))}catch(e){}
      histRender();
    },true);
    histRender();
  }
})();
