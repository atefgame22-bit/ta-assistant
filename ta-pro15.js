// زيكو hourly additions (151-157), loaded after ta-pro14.js
// Browsing + quality + production + interface hour. Marker: ta-pro15-v1
(function(){
  function $(id){return document.getElementById(id)}
  function esc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  // PURE-FNS-START
  function taWords15(t){return String(t||'').trim().split(/\s+/).filter(Boolean)}
  // 151: find https URLs in composer text
  function taFindUrls15(text){
    var m=String(text||'').match(/https?:\/\/[^\s<>"'\)\]]+/gi)||[];
    var seen={},out=[];
    m.forEach(function(u){u=u.replace(/[.,;!?؟،]+$/,''); var k=u.toLowerCase(); if(!seen[k]){seen[k]=1;out.push(u);}});
    return out;
  }
  // 152: Arabic punctuation / spacing fixer
  function taFixPunct(text){
    var t=String(text||'');
    if(!t.trim()) return {ok:false,rows:['❌ الصق النص الأول']};
    var changes=0;
    function rep(rx,to){ var n=t.replace(rx,to); if(n!==t){changes++; t=n;} }
    rep(/[ \t]+/g,' ');
    rep(/ +([،.؛:!؟?])/g,'$1');
    rep(/([،.؛:!؟?])(?=[^\s\n])/g,'$1 ');
    rep(/\(\s+/g,'('); rep(/\s+\)/g,')');
    rep(/«\s+/g,'«'); rep(/\s+»/g,'»');
    rep(/([.!؟?])\1{2,}/g,'$1$1');
    rep(/\n{3,}/g,'\n\n');
    t=t.split('\n').map(function(l){return l.replace(/^ +| +$/g,'')}).join('\n').trim();
    var rows=[changes?('✅ اتصلح '+changes+' نوع مشكلة ترقيم/مسافات — النسخة النضيفة اتنسخت'):'✅ النص نضيف أصلاً — مفيش ترقيم محتاج إصلاح'];
    return {ok:true,text:t,changes:changes,rows:rows};
  }
  // 153: scene time allocator (weights: hook & ending get a floor)
  function taSceneAlloc(totalSec, lines){
    totalSec=Math.round(Number(totalSec)||60);
    var ls=(lines||[]).map(function(x){return String(x||'').trim()}).filter(Boolean);
    if(totalSec<10) return {ok:false,rows:['❌ المدة الكلية لازم 10 ثواني على الأقل']};
    if(!ls.length) return {ok:false,rows:['❌ اكتب المشاهد سطر سطر']};
    var weights=ls.map(function(l){return Math.max(1,taWords15(l).length)});
    var sum=weights.reduce(function(a,b){return a+b},0);
    var secs=weights.map(function(w){return Math.max(1.5, Math.round(totalSec*w/sum*10)/10)});
    // renormalise to total
    var s2=secs.reduce(function(a,b){return a+b},0);
    secs=secs.map(function(s){return Math.round(s*totalSec/s2*10)/10});
    var t=0, out=[];
    ls.forEach(function(l,i){
      var st=t; t=Math.round((t+secs[i])*10)/10;
      out.push({i:i+1,start:st,end:t,sec:secs[i],label:l.slice(0,60)});
    });
    var text=out.map(function(o){return 'مشهد '+o.i+': '+o.start.toFixed(1)+'–'+o.end.toFixed(1)+'ث ('+o.sec.toFixed(1)+'ث) — '+o.label}).join('\n');
    var slow=out.filter(function(o){return o.sec>8}).length;
    var rows=['✅ اتوزعت '+totalSec+' ثانية على '+ls.length+' مشهد — الجدول اتنسخ'];
    if(slow) rows.push('⚠️ '+slow+' مشهد أطول من 8 ثواني — قسّمه أو اختصر كلامه');
    if(out[0].sec>5) rows.push('⚠️ أول مشهد '+out[0].sec.toFixed(1)+'ث — الهوك لازم يخطف في أول 3 ثواني');
    else rows.push('✅ أول مشهد سريع ('+out[0].sec.toFixed(1)+'ث) — هوك كويس');
    return {ok:true,text:text,scenes:out,rows:rows};
  }
  // 154: starred messages store helpers (pure)
  function taStarAdd(list, text, ts){
    var arr=Array.isArray(list)?list.slice():[];
    var clean=String(text||'').trim().slice(0,2000);
    if(!clean) return {ok:false,list:arr,rows:['❌ مفيش نص يتنجّم']};
    if(arr.some(function(x){return x.text===clean})) return {ok:true,list:arr,dup:true,rows:['⭐ الرسالة دي متنجّمة أصلاً']};
    arr.unshift({text:clean,ts:ts||0});
    if(arr.length>20) arr=arr.slice(0,20);
    return {ok:true,list:arr,rows:['⭐ اتنجّمت ('+arr.length+'/20) — تلاقيها في بنود 151–157']};
  }
  // 155: jump-button visibility rule (pure)
  function taJumpState(scrollTop, scrollHeight, clientHeight){
    var max=Math.max(0,scrollHeight-clientHeight);
    return {showTop:scrollTop>260, showBottom:(max-scrollTop)>260, max:max};
  }
  // 155b: gradual step target — one message per tap, capped at 85% of the
  // viewport so a tall message never leaps in a single tap (Teva 2026-12-16).
  function taStepTarget(tops, scrollTop, dir, viewH, max){
    var cap=Math.max(120, Math.round(viewH*0.85)), target;
    if(dir<0){
      target=0;
      for(var i=0;i<tops.length;i++){ if(tops[i]<scrollTop-8) target=tops[i]; }
      if(scrollTop-target>cap) target=scrollTop-cap;
    }else{
      target=max;
      for(var j=tops.length-1;j>=0;j--){ if(tops[j]>scrollTop+8) target=tops[j]; }
      if(target-scrollTop>cap) target=scrollTop+cap;
    }
    return Math.max(0, Math.min(max, Math.round(target)));
  }
  // 156: numbered voice-line exporter
  function taVoiceLines(text){
    var raw=String(text||'').trim();
    if(!raw) return {ok:false,rows:['❌ الصق السكريبت']};
    var parts=raw.split(/\n+/).map(function(x){return x.trim()}).filter(Boolean);
    if(parts.length===1) parts=raw.split(/(?<=[.!؟?])\s+/).map(function(x){return x.trim()}).filter(Boolean);
    var lines=[];
    parts.forEach(function(p){
      var cur=p;
      while(cur.length>90){
        var cut=cur.lastIndexOf(' ',90); if(cut<30)cut=90;
        lines.push(cur.slice(0,cut).trim()); cur=cur.slice(cut).trim();
      }
      if(cur)lines.push(cur);
    });
    if(!lines.length) return {ok:false,rows:['❌ مفيش سطور صالحة']};
    var totalWords=0;
    var out=lines.map(function(l,i){
      var w=taWords15(l).length; totalWords+=w;
      var id='L'+String(i+1).padStart(2,'0');
      return id+' | '+l+' | ≈'+(Math.round(w/2.4*10)/10)+'ث';
    });
    var secs=Math.round(totalWords/2.4);
    var rows=['✅ '+lines.length+' سطر مرقّم جاهز للتوليد — اتنسخ، والتنزيل من الزرار','⏱️ المدة الكلية ≈ '+secs+' ثانية'];
    if(secs>=45&&secs<=62) rows.push('🟢 في نطاق الشورت الكامل (45–62 ث)');
    else if(secs<45) rows.push('🟡 أقصر من 45 ث');
    else rows.push('🔴 أطول من 62 ث — اختصر قبل التوليد');
    return {ok:true,text:out.join('\n'),count:lines.length,seconds:secs,rows:rows};
  }
  // 157: claim -> search query mapper
  function taClaimQueries(text){
    var t=String(text||'').trim();
    if(t.length<40) return {ok:false,rows:['❌ الصق إجابة أو نص فيه أرقام/ادعاءات']};
    var sents=t.split(/(?<=[.!؟?\n])\s*/).map(function(x){return x.trim()}).filter(function(x){return x.length>20});
    var stop={'في':1,'من':1,'على':1,'إلى':1,'أن':1,'ما':1,'هو':1,'هي':1,'كان':1,'مع':1,'هذا':1,'هذه':1,'عند':1,'بعد':1,'قبل':1,'the':1,'and':1,'for':1,'with':1,'that':1,'this':1,'from':1,'are':1,'was':1,'has':1,'have':1};
    var claims=[];
    sents.forEach(function(s){
      if(!/\d/.test(s)) return;
      var hasSource=/(https?:\/\/|مصدر|وفق|حسب|تقرير|دراسة|إحصائ)/.test(s);
      var words=taWords15(s.toLowerCase()).map(function(w){return w.replace(/[^\u0600-\u06FFa-z0-9]/g,'')}).filter(function(w){return w.length>2&&!stop[w]&&!/^\d+$/.test(w)});
      var q=words.slice(0,8).join(' ');
      if(q) claims.push({claim:s.slice(0,120),query:q,hasSource:hasSource});
    });
    if(!claims.length) return {ok:false,rows:['✅ مفيش ادعاءات رقمية في النص — مش محتاج تحقق']};
    var need=claims.filter(function(c){return !c.hasSource}).length;
    var text2=claims.map(function(c,i){return (i+1)+') '+(c.hasSource?'✅ بمصدر':'⚠️ بلا مصدر')+' — «'+c.claim+'»\n   🔎 ابحث: '+c.query}).join('\n');
    var rows=['📌 '+claims.length+' ادعاء رقمي — '+need+' منهم بلا مصدر ظاهر','📋 قائمة التحقق اتنسخت — الصق أي استعلام في بحث الويب'];
    return {ok:true,text:text2,claims:claims,need:need,rows:rows};
  }
  // PURE-FNS-END
  // Tools pane pro15 (151-157)
  var anchor=document.querySelector('[data-ttab="pro14"]');
  if(anchor && !document.querySelector('[data-ttab="pro15"]')){
    var nb=document.createElement('button'); nb.className='iconbtn'; nb.dataset.ttab='pro15'; nb.textContent='🧭 بنود 151–157';
    anchor.parentNode.insertBefore(nb, anchor.nextSibling);
    nb.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none'});
      var t=$('ttab-pro15'); if(t)t.style.display='block';
    });
  }
  var closeBtn=$('toolsClose');
  if(closeBtn && !$('ttab-pro15')){
    var pane=document.createElement('div'); pane.id='ttab-pro15'; pane.style.display='none';
    pane.innerHTML='<p style="color:var(--mut);font-size:12px">151) الصق رابط في خانة الكتابة وهيظهر زرار قراءة فورية. 152) مصحّح ترقيم ومسافات عربي. 153) موزّع زمن المشاهد. 154) نجّم أي إجابة بـ⭐ وارجعلها هنا. 155) أزرار تنقّل تدريجي رسالة-برسالة (ضغطة طويلة = أول/آخر الشات). 156) مصدّر سطور صوت مرقّمة. 157) حوّل الادعاءات الرقمية لاستعلامات تحقق.</p>'
      +'<textarea id="fpIn" rows="4" style="width:100%" placeholder="الصق نص محتاج تنضيف ترقيم…"></textarea>'
      +'<button class="iconbtn" id="fpBtn">✏️ صلّح الترقيم</button><div id="fpOut" style="margin-top:6px"></div>'
      +'<hr><input id="saTotal" type="number" value="60" style="width:100%" placeholder="المدة الكلية بالثواني"><textarea id="saIn" rows="5" style="width:100%" placeholder="المشاهد سطر سطر…"></textarea>'
      +'<button class="iconbtn" id="saBtn">⏱️ وزّع زمن المشاهد</button><div id="saOut" style="margin-top:6px"></div>'
      +'<hr><button class="iconbtn" id="stBtn15">⭐ اعرض المنجّمات</button> <button class="iconbtn" id="stClear15">🗑️ امسح الكل</button><div id="stOut15" style="margin-top:6px"></div>'
      +'<hr><textarea id="vlIn" rows="5" style="width:100%" placeholder="الصق السكريبت كامل…"></textarea>'
      +'<button class="iconbtn" id="vlBtn15">🎙️ رقّم سطور الصوت</button> <button class="iconbtn" id="vlDl">⬇️ نزّل noura-lines.txt</button><div id="vlOut15" style="margin-top:6px"></div>'
      +'<hr><textarea id="cqIn" rows="4" style="width:100%" placeholder="الصق إجابة فيها أرقام للتحقق منها…"></textarea>'
      +'<button class="iconbtn" id="cqBtn">🔎 اعمل استعلامات تحقق</button><div id="cqOut" style="margin-top:6px"></div>';
    closeBtn.parentNode.insertBefore(pane, closeBtn);
  }
  if($('fpBtn'))$('fpBtn').onclick=function(){
    var r=taFixPunct($('fpIn').value),o=$('fpOut');
    o.innerHTML=r.rows.map(esc).join('<br>')+(r.ok?'<pre style="white-space:pre-wrap;font-size:12px">'+esc(r.text)+'</pre>':'');
    if(r.ok&&navigator.clipboard)navigator.clipboard.writeText(r.text);
  };
  if($('saBtn'))$('saBtn').onclick=function(){
    var r=taSceneAlloc($('saTotal').value, $('saIn').value.split(/\n/)),o=$('saOut');
    o.innerHTML=r.rows.map(esc).join('<br>')+(r.ok?'<pre style="white-space:pre-wrap;font-size:12px">'+esc(r.text)+'</pre>':'');
    if(r.ok&&navigator.clipboard)navigator.clipboard.writeText(r.text);
  };
  function stLoad(){ try{return JSON.parse(localStorage.getItem('zx_stars')||'[]')}catch(e){return[]} }
  function stSave(a){ try{localStorage.setItem('zx_stars',JSON.stringify(a))}catch(e){} }
  function stRender(){
    var a=stLoad(),o=$('stOut15'); if(!o)return;
    if(!a.length){o.innerHTML='⭐ مفيش منجّمات لسه — دوس ⭐ على أي إجابة في الشات';return;}
    o.innerHTML=a.map(function(x,i){return '<div style="border:1px solid var(--line);border-radius:10px;padding:8px;margin:6px 0;font-size:12px">'+esc(x.text.slice(0,300))+'<br><button class="iconbtn" data-stcopy="'+i+'">📋 انسخ</button> <button class="iconbtn" data-stdel="'+i+'">🗑️</button></div>'}).join('');
    o.querySelectorAll('[data-stcopy]').forEach(function(b){b.onclick=function(){var a2=stLoad(); if(a2[+b.dataset.stcopy]&&navigator.clipboard)navigator.clipboard.writeText(a2[+b.dataset.stcopy].text);};});
    o.querySelectorAll('[data-stdel]').forEach(function(b){b.onclick=function(){var a2=stLoad(); a2.splice(+b.dataset.stdel,1); stSave(a2); stRender();};});
  }
  if($('stBtn15'))$('stBtn15').onclick=stRender;
  if($('stClear15'))$('stClear15').onclick=function(){stSave([]);stRender();};
  var vlLast='';
  if($('vlBtn15'))$('vlBtn15').onclick=function(){
    var r=taVoiceLines($('vlIn').value),o=$('vlOut15');
    o.innerHTML=r.rows.map(esc).join('<br>')+(r.ok?'<pre style="white-space:pre-wrap;font-size:12px">'+esc(r.text)+'</pre>':'');
    if(r.ok){vlLast=r.text; if(navigator.clipboard)navigator.clipboard.writeText(r.text);}
  };
  if($('vlDl'))$('vlDl').onclick=function(){
    if(!vlLast){var r=taVoiceLines($('vlIn').value); if(r.ok)vlLast=r.text;}
    if(!vlLast)return;
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([vlLast],{type:'text/plain;charset=utf-8'})); a.download='noura-lines.txt'; a.click(); setTimeout(function(){URL.revokeObjectURL(a.href)},2000);
  };
  if($('cqBtn'))$('cqBtn').onclick=function(){
    var r=taClaimQueries($('cqIn').value),o=$('cqOut');
    o.innerHTML=r.rows.map(esc).join('<br>')+(r.ok?'<pre style="white-space:pre-wrap;font-size:12px">'+esc(r.text)+'</pre>':'');
    if(r.ok&&navigator.clipboard)navigator.clipboard.writeText(r.text);
  };
  // 154b: star button on every bot message (observer, idempotent)
  var chat=$('chat');
  function addStars(){
    if(!chat)return;
    chat.querySelectorAll('.msg.bot:not([data-star15])').forEach(function(m){
      m.dataset.star15='1';
      var b=document.createElement('button'); b.className='copybtn'; b.style.insetInlineEnd='30px'; b.textContent='⭐'; b.title='نجّم الإجابة';
      b.onclick=function(ev){ev.stopPropagation(); var r=taStarAdd(stLoad(), m.innerText||m.textContent||'', Date.now()); stSave(r.list); b.textContent=r.dup?'🌟':'⭐'; if(navigator.vibrate)navigator.vibrate(25);};
      m.appendChild(b);
    });
  }
  if(chat && window.MutationObserver){ new MutationObserver(function(muts){ var need=false; muts.forEach(function(m){ m.addedNodes.forEach(function(n){ if(n.nodeType===1&&n.classList&&n.classList.contains('msg'))need=true; }); }); if(need)addStars(); }).observe(chat,{childList:true}); addStars(); }
  // 155: floating jump buttons
  if(chat && !$('taJump15')){
    var wrap=document.createElement('div'); wrap.id='taJump15';
    wrap.style.cssText='position:fixed;inset-inline-end:12px;bottom:120px;display:flex;flex-direction:column;gap:8px;z-index:6';
    wrap.innerHTML='<button class="iconbtn" id="taJumpTop" style="display:none">⬆️</button><button class="iconbtn" id="taJumpBot" style="display:none">⬇️</button>';
    document.body.appendChild(wrap);
    var jt=$('taJumpTop'), jb=$('taJumpBot');
    jt.title='رسالة لفوق — ضغطة طويلة: أول الشات'; jb.title='رسالة لتحت — ضغطة طويلة: آخر الشات';
    function msgTops(){
      var cr=chat.getBoundingClientRect(), st=chat.scrollTop, out=[];
      chat.querySelectorAll('.msg').forEach(function(m){ out.push(Math.round(m.getBoundingClientRect().top-cr.top+st)); });
      return out;
    }
    function step(dir){
      var max=Math.max(0,chat.scrollHeight-chat.clientHeight);
      var t=taStepTarget(msgTops(), chat.scrollTop, dir, chat.clientHeight, max);
      chat.scrollTo({top:t,behavior:'smooth'});
    }
    function edge(dir){ chat.scrollTo({top:dir<0?0:chat.scrollHeight,behavior:'smooth'}); }
    function bindStep(btn,dir){
      var timer=null, longFired=false;
      btn.addEventListener('pointerdown',function(){ longFired=false; timer=setTimeout(function(){ longFired=true; edge(dir); if(navigator.vibrate)navigator.vibrate(20); },450); });
      ['pointerup','pointerleave','pointercancel'].forEach(function(ev){ btn.addEventListener(ev,function(){ if(timer){clearTimeout(timer); timer=null;} }); });
      btn.addEventListener('click',function(){ if(longFired){ longFired=false; return; } step(dir); });
      btn.addEventListener('dblclick',function(){ edge(dir); });
    }
    bindStep(jt,-1); bindStep(jb,1);
    chat.addEventListener('scroll',function(){
      var s=taJumpState(chat.scrollTop,chat.scrollHeight,chat.clientHeight);
      jt.style.display=s.showTop?'block':'none'; jb.style.display=s.showBottom?'block':'none';
    },{passive:true});
  }
  // 151: composer link reader chip
  var input=$('input'), composer=$('composer');
  if(input && composer && !$('taLinkChip15')){
    var chip=document.createElement('div'); chip.id='taLinkChip15'; chip.style.display='none';
    chip.innerHTML='<button class="iconbtn" id="taLinkRead15">🔗 اقرأ الرابط دلوقتي</button> <span id="taLinkMsg15" style="font-size:12px;color:var(--mut)"></span><div id="taLinkOut15" style="font-size:12px;margin-top:6px"></div>';
    composer.insertBefore(chip, composer.firstChild);
    input.addEventListener('input',function(){
      var urls=taFindUrls15(input.value);
      chip.style.display=urls.length?'block':'none';
      if(urls.length)$('taLinkMsg15').textContent=urls[0].slice(0,60);
    });
    $('taLinkRead15').onclick=async function(){
      var urls=taFindUrls15(input.value); if(!urls.length)return;
      var out=$('taLinkOut15'); out.textContent='⏳ بقرأ الصفحة…';
      try{
        var token=''; try{token=localStorage.getItem('zx_token')||''}catch(e){}
        var r=await fetch('/api/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:token,action:'fetch_url',url:urls[0]})});
        var d=await r.json();
        if(!d||!d.ok){out.textContent='⚠️ القراءة فشلت — جرّب بحث الويب أو ابعت الرابط في الشات';return;}
        var kp=(d.keyPoints||[]).slice(0,3).map(function(k){return '• '+esc(k)}).join('<br>');
        out.innerHTML='<b>'+esc(d.title||urls[0])+'</b> · '+esc(String(d.words||''))+' كلمة · '+esc(String(d.readingMinutes||1))+' دقيقة قراءة<br>'+esc(d.summary||d.excerpt||'')+(kp?'<br>'+kp:'')+'<br><button class="iconbtn" id="taLinkAsk15">💬 اسأل زيكو عن الصفحة</button>';
        var ask=$('taLinkAsk15');
        if(ask)ask.onclick=function(){input.value='اشرح لي الصفحة دي باختصار وراجع أرقامها: '+urls[0]; input.focus();};
      }catch(e){out.textContent='⚠️ القراءة فشلت — جرّب بحث الويب أو ابعت الرابط في الشات';}
    };
  }
})();
