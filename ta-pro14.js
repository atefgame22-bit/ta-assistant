// زيكو hourly additions (144-150), loaded after ta-pro13.js
// Speed + quality + production tools hour. Marker: ta-pro14-v1
(function(){
  function $(id){return document.getElementById(id)}
  function esc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  // PURE-FNS-START
  function taWords14(t){return String(t||'').trim().split(/\s+/).filter(Boolean)}
  // 144: hashtag optimizer
  function taHashtagCheck(input){
    var raw=String(input||'');
    var tags=raw.match(/#[^\s#]+/g)||[];
    if(!tags.length) return {ok:false,rows:['❌ اكتب الهاشتاجات بصيغة #كلمة']};
    var seen={},clean=[],dups=0;
    tags.forEach(function(t){var k=t.toLowerCase(); if(seen[k]){dups++;} else {seen[k]=1; clean.push(t);}});
    var rows=[],score=10;
    if(clean.length>12){score-=3;rows.push('⚠️ '+clean.length+' هاشتاج — أكثر من 12 بيضعف الوصول، قلّلهم');}
    else if(clean.length>=4){rows.push('✅ العدد '+clean.length+' في المنطقة الآمنة (4–12)');}
    else {score-=2;rows.push('⚠️ '+clean.length+' هاشتاج بس — زوّد لحد 4–8');}
    if(dups){score-=1;rows.push('⚠️ '+dups+' مكرر اتشال من النسخة النضيفة');}
    var spam=['#f4f','#followforfollow','#likeforlike','#spam','#viralvideo','#fypシ','#foryoupage'];
    var hit=clean.filter(function(t){return spam.indexOf(t.toLowerCase())>=0});
    if(hit.length){score-=2;rows.push('⚠️ هاشتاجات سبام ممكن تقلل التوزيع: '+hit.join(' '));}
    var ar=clean.filter(function(t){return /[\u0600-\u06FF]/.test(t)}).length;
    if(ar&&ar<clean.length) rows.push('✅ مزيج عربي/إنجليزي ('+ar+' عربي) — كويس للجمهورين');
    else if(!ar){score-=1;rows.push('• كلها إنجليزي — ضيف 2–3 عربي لجمهور القناة');}
    var long=clean.filter(function(t){return t.length>24});
    if(long.length){score-=1;rows.push('⚠️ هاشتاجات طويلة أوي: '+long.join(' '));}
    if(score<0)score=0;
    var text=clean.slice(0,12).join(' ');
    rows.push('📋 النسخة النضيفة اتنسخت ('+Math.min(clean.length,12)+' هاشتاج)');
    return {ok:true,score:score,rows:rows,text:text,count:clean.length,dups:dups};
  }
  // 145: TTS pause/pacing text checker
  function taTtsPacing(text){
    var lines=String(text||'').split(/\n/).map(function(x){return x.trim()}).filter(Boolean);
    if(!lines.length) return {ok:false,rows:['❌ الصق سطور الصوت']};
    var rows=[],score=10,totalWords=0,issues=0;
    lines.forEach(function(l,i){
      var w=taWords14(l).length; totalWords+=w;
      var pauses=(l.match(/[،,.؛;:!?؟…]/g)||[]).length;
      if(w>18&&pauses===0){score-=1;issues++;rows.push('⚠️ سطر '+(i+1)+': '+w+' كلمة من غير علامة وقفة — الصوت هيجري، ضيف فاصلة');}
      if(/[!؟]{2,}/.test(l)){score-=1;issues++;rows.push('⚠️ سطر '+(i+1)+': علامات مكررة — ممكن تتلخبط في النطق');}
      if(l.length>90){score-=1;issues++;rows.push('⚠️ سطر '+(i+1)+': '+l.length+' حرف — قسّمه لحد 90');}
    });
    var secs=Math.round(totalWords/2.4);
    if(!issues) rows.push('✅ كل السطور جاهزة للنطق — وقفات موجودة وطول آمن');
    rows.push('⏱️ '+totalWords+' كلمة ≈ '+secs+' ثانية عند 2.4 كلمة/ثانية');
    if(secs>=45&&secs<=62) rows.push('🟢 المدة في نطاق الشورت الكامل (45–62 ث)');
    else if(secs<45) rows.push('🟡 أقصر من 45 ث — الشورت ناقصه لحم');
    else rows.push('🔴 أطول من 62 ث — اختصر');
    if(score<0)score=0;
    return {ok:true,score:score,rows:rows,seconds:secs,words:totalWords,issues:issues};
  }
  // 146: Hub handoff namer
  function taHandoffName(title,version,kind){
    title=String(title||'').trim(); version=String(version||'v1').trim(); kind=String(kind||'short').trim();
    if(!title) return {ok:false,rows:['❌ اكتب عنوان العمل']};
    var slug=title.replace(/[^\u0600-\u06FFa-zA-Z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'work';
    var fname='batatas-'+kind+'-'+slug+'-'+version+'.mp4';
    var msg='📦 تسليم: '+title+' ('+version+')\n📁 الملف: '+fname+'\n📐 1080×1920 · صوت noura/aisha · ترجمة فصحى محروقة\n✅ جاهز لقياس أميليا قبل النشر (9+ للنشر الفوري)';
    return {ok:true,file:fname,text:msg,rows:['✅ اسم ملف موحّد + رسالة تسليم جاهزة للنسخ في الغرفة']};
  }
  // 147: skim summary for pasted text
  function taSkimSummary(text){
    var t=String(text||'').trim();
    if(t.length<200) return {ok:false,rows:['❌ الصق نص أطول (200 حرف على الأقل)']};
    var sents=t.split(/(?<=[.!؟?])\s+/).map(function(x){return x.trim()}).filter(function(x){return x.length>25});
    if(sents.length<3) return {ok:false,rows:['❌ النص محتاج جمل أكتر']};
    var stop={'في':1,'من':1,'على':1,'إلى':1,'أن':1,'ما':1,'هو':1,'هي':1,'كان':1,'مع':1,'هذا':1,'هذه':1,'the':1,'and':1,'for':1,'with':1,'that':1,'this':1,'from':1,'are':1,'was':1};
    var freq={};
    taWords14(t.toLowerCase()).forEach(function(w){w=w.replace(/[^\u0600-\u06FFa-z0-9]/g,''); if(w.length>2&&!stop[w])freq[w]=(freq[w]||0)+1;});
    var scored=sents.map(function(s,i){
      var sc=0; taWords14(s.toLowerCase()).forEach(function(w){w=w.replace(/[^\u0600-\u06FFa-z0-9]/g,''); if(freq[w])sc+=freq[w];});
      return {s:s,sc:sc,i:i};
    }).sort(function(a,b){return b.sc-a.sc}).slice(0,3).sort(function(a,b){return a.i-b.i});
    var words=taWords14(t).length;
    var readMin=Math.max(1,Math.round(words/180));
    var sum=scored.map(function(x){return x.s}).join(' ');
    return {ok:true,text:sum,words:words,readMin:readMin,rows:['⏱️ '+words+' كلمة — قراءة ≈ '+readMin+' دقيقة','📌 أهم 3 جمل (اتنسخ الملخص):']};
  }
  // 148: daily slate checklist
  function taDailyChecklist(titles){
    var list=String(titles||'').split(/\n/).map(function(x){return x.trim()}).filter(Boolean);
    var rows=[],lines=['🗓️ خطة اليوم — قناة بطاطس'];
    for(var i=0;i<5;i++){
      var t=list[i]||('شورت '+(i+1)+' (عنوان لسه)');
      lines.push((i+1)+') 🎬 '+t+' — سكريبت☐ صوت☐ فريمات☐ تجميع☐ قياس 9+☐ تغليف☐ نشر☐');
    }
    lines.push('6) 🎞️ فيديو طويل: '+(list[5]||'(عنوان لسه)')+' — سكريبت☐ صوت☐ مشاهد☐ قياس☐ تغليف☐ نشر☐');
    lines.push('📊 19:00 تقرير الأرقام · 📌 سؤال تعليق مثبت لكل فيديو · 🤖 إفصاح AI على كل نشر');
    var filled=list.length;
    rows.push(filled>=6?'✅ الخطة كاملة: 5 شورت + 1 طويل — اتنسخت':'⚠️ '+filled+'/6 عناوين بس — كمّل الباقي، الخطة اتنسخت برضه');
    return {ok:true,text:lines.join('\n'),rows:rows,filled:Math.min(filled,6)};
  }
  // 149: storage quota meter (pure part)
  function taStorageMeter(entries){
    var total=0,rows=[];
    (entries||[]).forEach(function(e){total+=e.bytes; rows.push('• '+e.key+': '+Math.round(e.bytes/1024)+' KB');});
    var mb=(total/1048576).toFixed(2);
    var pct=Math.min(100,Math.round(total/5242880*100));
    rows.unshift('💾 مساحة محلية مستخدمة: '+mb+' MB ('+pct+'% من حد ~5MB)');
    if(pct>=80) rows.push('🔴 قربت تملى — امسح المسودات والإجابات القديمة من الزرار تحت');
    else if(pct>=50) rows.push('🟡 نص المساحة — نضّف كل فترة');
    else rows.push('🟢 المساحة مرتاحة');
    return {ok:true,total:total,pct:pct,rows:rows};
  }
  // PURE-FNS-END
  // Tools pane pro14 (144-150)
  var anchor=document.querySelector('[data-ttab="pro13"]');
  if(anchor && !document.querySelector('[data-ttab="pro14"]')){
    var nb=document.createElement('button'); nb.className='iconbtn'; nb.dataset.ttab='pro14'; nb.textContent='⚡ بنود 144–150';
    anchor.parentNode.insertBefore(nb, anchor.nextSibling);
    nb.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none'});
      var t=$('ttab-pro14'); if(t)t.style.display='block';
    });
  }
  var closeBtn=$('toolsClose');
  if(closeBtn && !$('ttab-pro14')){
    var pane=document.createElement('div'); pane.id='ttab-pro14'; pane.style.display='none';
    pane.innerHTML='<p style="color:var(--mut);font-size:12px">144) محفّز هاشتاجات. 145) فاحص وقفات النطق. 146) مولّد اسم ملف + رسالة تسليم. 147) ملخص تصفح سريع. 148) خطة اليوم 5+1. 149) عدّاد مساحة + تنظيف. 150) نسخ بنقرتين على أي إجابة.</p>'
      +'<textarea id="htIn14" rows="2" style="width:100%" placeholder="#بطاطس #حكايات #قصص…"></textarea>'
      +'<button class="iconbtn" id="htBtn14">🏷️ حسّن الهاشتاجات</button><div id="htOut14" style="margin-top:6px"></div>'
      +'<hr><textarea id="tpIn14" rows="4" style="width:100%" placeholder="الصق سطور الصوت سطر سطر…"></textarea>'
      +'<button class="iconbtn" id="tpBtn">🎙️ افحص وقفات النطق</button><div id="tpOut" style="margin-top:6px"></div>'
      +'<hr><input id="hnTitle" placeholder="عنوان العمل" style="width:100%"><input id="hnVer" placeholder="الإصدار v1" style="width:100%">'
      +'<button class="iconbtn" id="hnBtn">📦 اعمل اسم ملف + تسليم</button><div id="hnOut" style="margin-top:6px"></div>'
      +'<hr><textarea id="skIn" rows="4" style="width:100%" placeholder="الصق مقال أو نص طويل للتلخيص السريع…"></textarea>'
      +'<button class="iconbtn" id="skBtn">📌 لخّص بسرعة</button><div id="skOut" style="margin-top:6px"></div>'
      +'<hr><textarea id="dcIn14" rows="6" style="width:100%" placeholder="عناوين اليوم سطر سطر (5 شورت + 1 طويل)…"></textarea>'
      +'<button class="iconbtn" id="dcBtn14">🗓️ اعمل خطة اليوم</button><div id="dcOut14" style="margin-top:6px"></div>'
      +'<hr><button class="iconbtn" id="smBtn">💾 اعرض المساحة</button> <button class="iconbtn" id="smClean">🧹 نضّف القديم</button><div id="smOut" style="margin-top:6px"></div>';
    closeBtn.parentNode.insertBefore(pane, closeBtn);
  }
  if($('htBtn14'))$('htBtn14').onclick=function(){
    var r=taHashtagCheck($('htIn14').value),o=$('htOut14');
    o.innerHTML=(r.ok?'<b>'+r.score+'/10</b><br>':'')+r.rows.map(esc).join('<br>')+(r.ok?'<pre style="white-space:pre-wrap;font-size:12px">'+esc(r.text)+'</pre>':'');
    if(r.ok&&navigator.clipboard)navigator.clipboard.writeText(r.text);
  };
  if($('tpBtn'))$('tpBtn').onclick=function(){
    var r=taTtsPacing($('tpIn14').value),o=$('tpOut');
    o.innerHTML=(r.ok?'<b>'+r.score+'/10</b><br>':'')+r.rows.map(esc).join('<br>');
  };
  if($('hnBtn'))$('hnBtn').onclick=function(){
    var r=taHandoffName($('hnTitle').value,$('hnVer').value||'v1','short'),o=$('hnOut');
    o.innerHTML=r.rows.map(esc).join('<br>')+(r.ok?'<pre style="white-space:pre-wrap;font-size:12px">'+esc(r.text)+'</pre>':'');
    if(r.ok&&navigator.clipboard)navigator.clipboard.writeText(r.text);
  };
  if($('skBtn'))$('skBtn').onclick=function(){
    var r=taSkimSummary($('skIn').value),o=$('skOut');
    o.innerHTML=r.rows.map(esc).join('<br>')+(r.ok?'<pre style="white-space:pre-wrap;font-size:12px">'+esc(r.text)+'</pre>':'');
    if(r.ok&&navigator.clipboard)navigator.clipboard.writeText(r.text);
  };
  if($('dcBtn14'))$('dcBtn14').onclick=function(){
    var r=taDailyChecklist($('dcIn14').value),o=$('dcOut14');
    o.innerHTML=r.rows.map(esc).join('<br>')+'<pre style="white-space:pre-wrap;font-size:12px">'+esc(r.text)+'</pre>';
    if(navigator.clipboard)navigator.clipboard.writeText(r.text);
  };
  function smEntries(){
    var out=[]; try{ for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i); var v=localStorage.getItem(k)||''; out.push({key:k,bytes:(k.length+v.length)*2});} }catch(e){}
    return out.sort(function(a,b){return b.bytes-a.bytes});
  }
  if($('smBtn'))$('smBtn').onclick=function(){
    var r=taStorageMeter(smEntries()); $('smOut').innerHTML=r.rows.map(esc).join('<br>');
  };
  if($('smClean'))$('smClean').onclick=function(){
    try{
      var d=JSON.parse(localStorage.getItem('zx_drafts')||'[]'); if(Array.isArray(d)&&d.length>2)localStorage.setItem('zx_drafts',JSON.stringify(d.slice(0,2)));
      var s=JSON.parse(localStorage.getItem('zx_saved')||'[]'); if(Array.isArray(s)&&s.length>10)localStorage.setItem('zx_saved',JSON.stringify(s.slice(0,10)));
      localStorage.removeItem('zx_chatq');
    }catch(e){}
    var r=taStorageMeter(smEntries()); $('smOut').innerHTML='🧹 اتنضّف: المسودات آخر 2، المحفوظات آخر 10، طابور الأوفلاين اتفضّى.<br>'+r.rows.map(esc).join('<br>');
  };
  // 150: double-tap / double-click a bot message to copy it (mobile-friendly)
  var chat=$('chat');
  if(chat && !chat.dataset.taCopy14){
    chat.dataset.taCopy14='1';
    chat.addEventListener('dblclick',function(ev){
      var m=ev.target.closest?ev.target.closest('.msg.bot'):null;
      if(!m)return;
      var text=(m.innerText||m.textContent||'').trim();
      if(text&&navigator.clipboard){navigator.clipboard.writeText(text); if(navigator.vibrate)navigator.vibrate(30); m.style.outline='2px solid var(--acc2)'; setTimeout(function(){m.style.outline=''},600);}
    });
  }
})();
