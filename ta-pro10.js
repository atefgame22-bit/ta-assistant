// زيكو hourly 17:26 additions (116-122), loaded after ta-pro9.js
(function(){
  function $(id){return document.getElementById(id)}
  function esc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
  function words(t){return String(t||'').trim().split(/\s+/).filter(Boolean)}
  // PURE-FNS-START
  var FUSHA_MAP={'عايز':'يريد','عاوز':'يريد','كده':'هكذا','ليه':'لماذا','ازاي':'كيف','إزاي':'كيف','دلوقتي':'الآن','علشان':'لأن','عشان':'لأن','مش':'ليس','مفيش':'لا يوجد','اوي':'جدًا','أوي':'جدًا','خالص':'تمامًا','لسه':'ما زال','كمان':'أيضًا','بس':'لكن','اهو':'ها هو','راح':'ذهب','جه':'جاء','شاف':'رأى','قاله':'قال له','عمله':'فعل به','خد':'أخذ','اداله':'أعطاه','ادّاله':'أعطاه','بقى':'أصبح','يبقى':'يصبح','عنده':'لديه','معاه':'معه','فيه':'فيه','ده':'هذا','دي':'هذه','دول':'هؤلاء','اللي':'الذي','ايه':'ماذا','إيه':'ماذا','فين':'أين','امتى':'متى','إمتى':'متى','مين':'من','ازيك':'كيف حالك','عامل':'كيف','حاجة':'شيء','شوية':'قليلًا','كتير':'كثيرًا','قوي':'جدًا','بسرعة':'بسرعة'};
  function taFushaHints(text){
    var ws=words(text), hits=[], out=[];
    ws.forEach(function(w){
      var clean=w.replace(/[.,،؟?!:؛"«»()]/g,'');
      if(FUSHA_MAP[clean]){hits.push(clean+' ← '+FUSHA_MAP[clean]); out.push(FUSHA_MAP[clean]);}
      else out.push(w);
    });
    var uniq=[]; hits.forEach(function(h){if(uniq.indexOf(h)<0)uniq.push(h)});
    return {hits:uniq, converted:out.join(' '), density:ws.length?Math.round(uniq.length/ws.length*1000)/10:0, total:ws.length};
  }
  function taFirstFrame(text){
    var t=String(text||'').trim(), ws=words(t), score=0, rows=[];
    if(ws.length>0&&ws.length<=7){score+=3;rows.push('✅ '+ws.length+' كلمات — تتقرأ في ثانية')}else if(ws.length<=10){score+=2;rows.push('⚠️ '+ws.length+' كلمات — اختصر لـ7 أو أقل')}else rows.push('❌ '+ws.length+' كلمات — طويل على أول فريم');
    if(/(باع|يبيع|بيع|اشتر|سرق|وقع|مات|هرب|كسر|فتح|صرخ|ضاع|لقى|رجع|دخل|خرج|خد|أخد|بكى|عيّط|اختفى|ظهر)/.test(t)){score+=3;rows.push('✅ بيبدأ من الحادثة (فعل)')}else rows.push('⚠️ مفيش فعل حادثة — أول فريم = الحادثة نفسها');
    if(/(؟|\?|\.\.|…|ليه|ازاي|إزاي|مين|إيه|ايه|سر|محدش|فجأة|بس اللي)/.test(t)){score+=2;rows.push('✅ فضول مفتوح (سؤال/تشويق)')}else rows.push('⚠️ مفيش فضول — سؤال أو «بس اللي حصل»');
    if(!/(الأحلام مش للبيع|العبرة|المغزى|الدرس|الصدق|الأمانة|الخير بينتصر)/.test(t)){score+=2;rows.push('✅ مش بيحرق العبرة')}else rows.push('❌ بيحرق العبرة من أول فريم');
    return {score:score,rows:rows,words:ws.length};
  }
  function taSlate(lines){
    var titles=(lines||[]).map(function(x){return String(x||'').trim()}).filter(Boolean).slice(0,7);
    var gates=['سكريبت','صوت','إطارات','حركة','تجميع','تغليف','نشر'];
    var out='جدول الأسبوع — قناة بطاطس (هدف: 5 شورت + 1 طويل)\n';
    titles.forEach(function(t,i){
      out+=(i+1)+') '+t+'\n   '+gates.map(function(g){return '☐ '+g}).join('  ')+'\n   ☐ تشيك التغليف قبل النشر: عنوان يفتح فضول + وصف + سؤال مثبّت\n';
    });
    out+='قواعد: نشر فقط عند 9+ وبكلمة تيفا عند اللزوم · تياغو الناشر الوحيد · أرقام 19:00 بتوقيت القاهرة.';
    return {text:out,count:titles.length,missing:Math.max(0,6-titles.length)};
  }
  function taReplies(comment,title){
    comment=String(comment||'').trim(); title=String(title||'').trim()||'القصة';
    var negative=/(وحش|زفت|ملل|ممل|سيئ|ضعيف|مش حلو|خايب)/.test(comment);
    var question=/(؟|\?|ليه|ازاي|إزاي|مين|فين|امتى|إمتى)/.test(comment);
    var praise=/(حلو|جميل|رائع|تحفة|عجبني|ممتاز|برافو|استمر|كمل)/.test(comment);
    var r=[];
    if(negative)r.push('شكرًا لصراحتك 🙏 رأيك مهم لينا — إيه أكتر لحظة ضعّفت «'+title+'» من وجهة نظرك؟ هنصلّحها في اللي جاي.');
    else if(question)r.push('سؤال حلو! 👀 الإجابة مخبّية في تفصيلة صغيرة في «'+title+'» — لو لقيتها اكتبها، وأحلى إجابة هنثبّتها.');
    else if(praise)r.push('كلامك أسعدنا ❤️ «'+title+'» اتعملت بحب — استنى اللي جاي، فيه مفاجأة أكبر.');
    else r.push('شكرًا إنك شفت «'+title+'» وعلّقت 🙏 وجودك بيفرق معانا.');
    r.push('لو كنت مكان بطل «'+title+'»، كنت هتتصرف إزاي؟ 👇 أكتر إجابة مقنعة هنثبّتها.');
    r.push('القصة الجاية قربت… تفتكر هتكون عن إيه؟ اكتب توقعك 🎬');
    return r;
  }
  function taScriptMeter(text){
    var ws=words(text).length, sec=Math.round(ws/2.4*10)/10;
    var verdict=sec===0?'':(sec<45?'قصير عن دقيقة — زوّد مشهد أو جملة حوار':(sec<=62?'✅ في نطاق الدقيقة (45–62 ثانية)':'طويل عن دقيقة — اختصر أو اقسمه جزئين'));
    return {words:ws,seconds:sec,verdict:verdict};
  }
  // PURE-FNS-END
  var anchor=document.querySelector('[data-ttab="pro9"]');
  if(anchor && !document.querySelector('[data-ttab="pro10"]')){
    var nb=document.createElement('button'); nb.className='iconbtn'; nb.dataset.ttab='pro10'; nb.textContent='🧩 بنود 116–119';
    anchor.parentNode.insertBefore(nb, anchor.nextSibling);
    nb.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none'});
      var t=$('ttab-pro10'); if(t)t.style.display='block';
    });
  }
  var closeBtn=$('toolsClose');
  if(closeBtn && !$('ttab-pro10')){
    var pane=document.createElement('div'); pane.id='ttab-pro10'; pane.style.display='none';
    pane.innerHTML='<p style="color:var(--mut);font-size:12px">116) محوّل فصحى للترجمة المحروقة: بيكشف الكلمات العامية ويقترح فصحاها. 117) فاحص نص أول فريم /10. 118) باني جدول الأسبوع (5 شورت + طويل) ببوابات الإنتاج وتشيك التغليف. 119) ردود تعليقات جاهزة (3 نبرات) حسب نوع التعليق.</p>'
      +'<textarea id="fuIn" rows="4" style="width:100%" placeholder="الصق سطر الترجمة العامي…"></textarea>'
      +'<button class="iconbtn" id="fuBtn">🔤 افحص الفصحى</button><div id="fuOut" style="margin-top:6px"></div>'
      +'<hr><input id="ffIn" placeholder="نص أول فريم (مثال: راح يبيع كشكوله.. بس اللي حصل؟)" style="width:100%">'
      +'<button class="iconbtn" id="ffBtn">🎬 افحص أول فريم</button><div id="ffOut" style="margin-top:6px"></div>'
      +'<hr><textarea id="slIn" rows="6" style="width:100%" placeholder="عنوان شورت في كل سطر (5 شورت + الطويل)"></textarea>'
      +'<button class="iconbtn" id="slBtn">🗓️ ابني جدول الأسبوع</button><div id="slOut" style="margin-top:6px"></div>'
      +'<hr><input id="rpTitle" placeholder="عنوان الفيديو" style="width:100%"><textarea id="rpIn" rows="2" style="width:100%" placeholder="الصق تعليق المشاهد…"></textarea>'
      +'<button class="iconbtn" id="rpBtn">💬 ولّد ردود</button><div id="rpOut" style="margin-top:6px"></div>';
    closeBtn.parentNode.insertBefore(pane, closeBtn);
  }
  if($('fuBtn'))$('fuBtn').onclick=function(){
    var r=taFushaHints($('fuIn').value), o=$('fuOut');
    if(!r.total){o.textContent='الصق نص الترجمة الأول.';return;}
    o.innerHTML=(r.hits.length?'<b>'+r.hits.length+' كلمة عامية ('+r.density+'%)</b><br>'+r.hits.map(esc).join('<br>'):'✅ مفيش عامية مكتشفة — النص فصيح.')+'<br><b>نسخة مقترحة:</b> '+esc(r.converted);
    if(navigator.clipboard)navigator.clipboard.writeText(r.converted);
  };
  if($('ffBtn'))$('ffBtn').onclick=function(){
    var r=taFirstFrame($('ffIn').value);
    $('ffOut').innerHTML='<b>'+r.score+'/10</b><br>'+r.rows.join('<br>');
  };
  if($('slBtn'))$('slBtn').onclick=function(){
    var r=taSlate(($('slIn').value||'').split(/\n+/)), o=$('slOut');
    if(!r.count){o.textContent='اكتب عنوانًا في كل سطر.';return;}
    if(navigator.clipboard)navigator.clipboard.writeText(r.text);
    o.innerHTML='✅ الجدول اتنسخ ('+r.count+' عناوين'+(r.missing?(' — ناقص '+r.missing+' للهدف 5+1'):' — الهدف كامل')+').<pre style="white-space:pre-wrap;font-size:12px">'+esc(r.text)+'</pre>';
  };
  if($('rpBtn'))$('rpBtn').onclick=function(){
    var r=taReplies($('rpIn').value,$('rpTitle').value);
    $('rpOut').innerHTML=r.map(function(x,i){return '<b>'+(i+1)+')</b> '+esc(x)}).join('<br>');
    if(navigator.clipboard)navigator.clipboard.writeText(r[0]);
  };
  // 120) live script meter under composer + 121) redo-last-answer chip
  var input=$('input'), composer=$('composer');
  if(input&&composer&&!$('taMeter')){
    var m=document.createElement('div'); m.id='taMeter';
    m.style.cssText='font-size:12px;color:var(--mut,#9a9ab8);padding:4px 2px;display:none';
    composer.appendChild(m);
    input.addEventListener('input',function(){
      var r=taScriptMeter(input.value||'');
      if(r.words>=20){m.style.display='block'; m.textContent='📝 '+r.words+' كلمة ≈ '+r.seconds+' ثانية نطق (2.4 كلمة/ث) — '+r.verdict;}
      else m.style.display='none';
    });
  }
  var styleRow=$('taStyleRow');
  if(styleRow&&input&&!$('taRedoBtn')){
    var rb=document.createElement('button'); rb.type='button'; rb.className='iconbtn'; rb.id='taRedoBtn'; rb.textContent='🔁 رد مختلف';
    rb.style.cssText='min-height:36px;padding:4px 10px';
    rb.addEventListener('click',function(){
      input.value='أعد صياغة ردّك الأخير بشكل مختلف وأدق، وراجع أي أرقام أو حقائق فيه قبل ما تبعت.';
      input.focus();
    });
    styleRow.appendChild(rb);
  }
  // 122) pause avatar animation when tab hidden (battery/speed on mobile)
  document.addEventListener('visibilitychange',function(){
    var av=$('avatar'); if(!av)return;
    av.style.animationPlayState=document.hidden?'paused':'';
    av.querySelectorAll('*').forEach(function(el){el.style.animationPlayState=document.hidden?'paused':''});
  });
})();
