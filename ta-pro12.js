// زيكو hourly 19:26 additions (130-136), loaded after ta-pro11.js
// Quality + production + mobile hour. Marker: ta-pro12-v1
(function(){
  function $(id){return document.getElementById(id)}
  function esc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  // PURE-FNS-START
  function taWords(t){return String(t||'').trim().split(/\s+/).filter(Boolean)}
  function taContinuity(namesText,script){
    var names=String(namesText||'').split(/[,،\n]/).map(function(x){return x.trim()}).filter(Boolean);
    var s=String(script||'');
    var lines=s.split(/\n/).map(function(x){return x.trim()}).filter(Boolean);
    var scenes=lines.filter(function(l){return /^مشهد/.test(l)}).length;
    var rows=[],score=0;
    if(!names.length) return {ok:false,rows:['❌ اكتب أسماء الشخصيات مفصولة بفاصلة']};
    var counts=names.map(function(n){var c=s.split(n).length-1;return {n:n,c:c}});
    var missing=counts.filter(function(x){return x.c===0});
    counts.forEach(function(x){rows.push((x.c>0?'✅ ':'❌ ')+x.n+': '+x.c+' مرة');});
    if(!missing.length)score+=4; else rows.push('⚠️ أسماء مش موجودة في السكريبت: '+missing.map(function(x){return x.n}).join('، '));
    if(scenes>=3){score+=3;rows.push('✅ '+scenes+' مشاهد معلّمة');}
    else if(scenes>0){score+=1;rows.push('⚠️ '+scenes+' مشهد بس — علّم كل مشهد بسطر «مشهد N»');}
    else rows.push('❌ مفيش علامات مشاهد — اكتب «مشهد 1» قبل كل مشهد');
    var drag=lines.filter(function(l){return taWords(l).length>22}).length;
    if(drag===0){score+=3;rows.push('✅ مفيش سطور طويلة بتسحب الإيقاع (>22 كلمة)');}
    else rows.push('⚠️ '+drag+' سطر أطول من 22 كلمة — قصّرهم أو قسّمهم');
    rows.push('📄 '+lines.length+' سطر · '+taWords(s).length+' كلمة');
    return {ok:true,score:score,rows:rows,counts:counts,scenes:scenes,drag:drag};
  }
  function taLoopCheck(first,last){
    var BURN=['الأحلام مش للبيع','العبرة','الدرس المستفاد','في النهاية تعلمنا','المغزى'];
    var f=taWords(first), l=taWords(last);
    var rows=[],score=0;
    if(f.length<2||l.length<2) return {ok:false,rows:['❌ اكتب أول سطر وآخر سطر']};
    var lset={}; l.forEach(function(w){lset[w.replace(/[^\u0600-\u06FFa-zA-Z0-9]/g,'')]=1});
    var overlap=f.filter(function(w){return lset[w.replace(/[^\u0600-\u06FFa-zA-Z0-9]/g,'')]}).length;
    var ratio=Math.round(overlap/Math.max(f.length,1)*100);
    if(ratio>=20){score+=4;rows.push('✅ النهاية بترجع لبداية الحكاية (تطابق '+ratio+'%) — اللوب شغال');}
    else if(ratio>0){score+=2;rows.push('⚠️ تطابق ضعيف '+ratio+'% — قرّب آخر سطر من أول سطر عشان اللوب يقفل');}
    else rows.push('❌ مفيش أي ربط بين أول وآخر سطر — المشاهد مش هيرجع يعيد');
    if(/[؟?]/.test(last)){score+=3;rows.push('✅ آخر سطر فيه سؤال — بيفتح تعليقات');}
    else rows.push('⚠️ آخر سطر من غير سؤال — زوّد سؤال تعليق في الآخر');
    var burn=BURN.filter(function(b){return String(last).indexOf(b)>=0});
    if(!burn.length){score+=3;rows.push('✅ مفيش حرق للعبرة في النهاية');}
    else rows.push('❌ النهاية بتحرق العبرة («'+burn[0]+'») — سيب المشاهد يستنتج');
    return {ok:true,score:score,rows:rows,ratio:ratio};
  }
  function taPacing(text){
    var lines=String(text||'').split(/\n/).map(function(x){return x.trim()}).filter(Boolean);
    if(!lines.length) return {ok:false,rows:['❌ الصق سطور الصوت، كل سطر في خط']};
    var total=0,flags=[],detail=[];
    lines.forEach(function(l,i){
      var sec=Math.round((taWords(l).length/2.4)*10)/10;
      var pause=(i<lines.length-1)?0.35:0;
      total+=sec+pause;
      detail.push('سطر '+(i+1)+': '+sec+'ث');
      if(sec>6)flags.push('⚠️ سطر '+(i+1)+' طويل ('+sec+'ث) — قسّمه على نفسين');
    });
    total=Math.round(total*10)/10;
    var rows=['⏱️ الإجمالي بالوقفات: '+total+' ثانية ('+lines.length+' سطر)'];
    if(total>=45&&total<=62)rows.push('✅ داخل هدف الشورت (45–62ث) — الباقي للصمت البصري');
    else if(total<45)rows.push('⚠️ قصير عن الهدف — زوّد مشهد أو وسّع الوقفات');
    else rows.push('⚠️ أطول من 62ث — قصّر سطور أو سرّع الإلقاء');
    rows=rows.concat(flags.length?flags:['✅ مفيش سطر أطول من 6 ثواني']);
    return {ok:true,total:total,rows:rows,detail:detail,flags:flags.length};
  }
  function taCaptionBreak(text,limit){
    limit=limit||42;
    var words=taWords(text);
    if(!words.length) return {ok:false,lines:[]};
    var lines=[],cur='';
    words.forEach(function(w){
      if(!cur){cur=w;return;}
      if((cur+' '+w).length<=limit)cur+=' '+w;
      else{lines.push(cur);cur=w;}
    });
    if(cur)lines.push(cur);
    return {ok:true,lines:lines,count:lines.length,longest:Math.max.apply(null,lines.map(function(x){return x.length}))};
  }
  function taPublishAdvisor(platform,hour){
    hour=parseInt(hour,10);
    var WIN={'youtube':[19,21],'facebook':[20,22],'tiktok':[19,23],'instagram':[18,21]};
    var names={'youtube':'يوتيوب شورتس','facebook':'فيسبوك ريلز','tiktok':'تيك توك','instagram':'إنستجرام'};
    if(isNaN(hour)||hour<0||hour>23||!WIN[platform]) return {ok:false,rows:['❌ اختار المنصة واكتب الساعة بتوقيت القاهرة (0–23)']};
    var w=WIN[platform],rows=[];
    var inside=hour>=w[0]&&hour<=w[1];
    if(inside){rows.push('✅ '+hour+':00 داخل نافذة '+names[platform]+' القوية ('+w[0]+'–'+w[1]+') — انشر');}
    else{
      var wait=hour<w[0]?(w[0]-hour):(24-hour+w[0]);
      rows.push('⚠️ '+hour+':00 بره النافذة القوية ('+w[0]+'–'+w[1]+') — الأفضل تستنى '+wait+' ساعة لحد '+w[0]+':00');
    }
    rows.push('📌 قبل النشر: شغّل فاحص التغليف وقائمة ما قبل النشر (بنود 88 و91)');
    rows.push('📊 قيس بعد 24 ساعة بنفس الساعة — أرقام قبل كده توزيع لسه بيبدأ');
    return {ok:true,inside:inside,rows:rows,window:w};
  }
  function taReadlistAdd(list,item,cap){
    cap=cap||20;
    list=(list||[]).filter(function(x){return x.url!==item.url});
    list.unshift(item);
    return list.slice(0,cap);
  }
  // PURE-FNS-END
  // Tools pane pro12 (130-134)
  var anchor=document.querySelector('[data-ttab="pro11"]');
  if(anchor && !document.querySelector('[data-ttab="pro12"]')){
    var nb=document.createElement('button'); nb.className='iconbtn'; nb.dataset.ttab='pro12'; nb.textContent='🎬 بنود 130–136';
    anchor.parentNode.insertBefore(nb, anchor.nextSibling);
    nb.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none'});
      var t=$('ttab-pro12'); if(t)t.style.display='block';
    });
  }
  var closeBtn=$('toolsClose');
  if(closeBtn && !$('ttab-pro12')){
    var pane=document.createElement('div'); pane.id='ttab-pro12'; pane.style.display='none';
    pane.innerHTML='<p style="color:var(--mut);font-size:12px">130) فاحص استمرارية السكريبت. 131) فاحص اللوب (أول/آخر سطر). 132) مخطط إيقاع الصوت. 133) مكسّر سطور ترجمة محروقة (42 حرف). 134) مستشار وقت النشر. 135) قائمة قراءة محفوظة. 136) وضع القراءة + أزرار سريعة فوق الشات.</p>'
      +'<input id="ctNames" placeholder="أسماء الشخصيات (مفصولة بفاصلة)" style="width:100%"><textarea id="ctScript" rows="4" style="width:100%" placeholder="الصق السكريبت (علّم المشاهد بـ مشهد 1…)"></textarea>'
      +'<button class="iconbtn" id="ctBtn">🧩 افحص الاستمرارية</button><div id="ctOut" style="margin-top:6px"></div>'
      +'<hr><input id="lpFirst" placeholder="أول سطر في الشورت" style="width:100%"><input id="lpLast" placeholder="آخر سطر في الشورت" style="width:100%">'
      +'<button class="iconbtn" id="lpBtn">🔁 افحص اللوب</button><div id="lpOut" style="margin-top:6px"></div>'
      +'<hr><textarea id="pcIn12" rows="4" style="width:100%" placeholder="سطور الصوت، كل سطر في خط…"></textarea>'
      +'<button class="iconbtn" id="pcBtn12">🎙️ احسب الإيقاع</button><div id="pcOut12" style="margin-top:6px"></div>'
      +'<hr><textarea id="cbIn" rows="3" style="width:100%" placeholder="نص الترجمة المحروقة…"></textarea>'
      +'<button class="iconbtn" id="cbBtn">💬 كسّر السطور</button><div id="cbOut" style="margin-top:6px"></div>'
      +'<hr><select id="paPlat" style="width:100%"><option value="youtube">يوتيوب شورتس</option><option value="facebook">فيسبوك ريلز</option><option value="tiktok">تيك توك</option><option value="instagram">إنستجرام</option></select><input id="paHour" placeholder="الساعة بتوقيت القاهرة (0-23)" style="width:100%">'
      +'<button class="iconbtn" id="paBtn">🕐 انشر دلوقتي؟</button><div id="paOut" style="margin-top:6px"></div>'
      +'<hr><input id="rlTitle" placeholder="عنوان الصفحة" style="width:100%"><input id="rlUrl" placeholder="رابط https" style="width:100%"><input id="rlNote" placeholder="ملحوظة قصيرة (اختياري)" style="width:100%">'
      +'<button class="iconbtn" id="rlBtn">🔖 احفظ في قائمة القراءة</button><div id="rlOut" style="margin-top:6px"></div>';
    closeBtn.parentNode.insertBefore(pane, closeBtn);
  }
  if($('ctBtn'))$('ctBtn').onclick=function(){
    var r=taContinuity($('ctNames').value,$('ctScript').value),o=$('ctOut');
    o.innerHTML=(r.ok?'<b>'+r.score+'/10</b><br>':'')+r.rows.map(esc).join('<br>');
  };
  if($('lpBtn'))$('lpBtn').onclick=function(){
    var r=taLoopCheck($('lpFirst').value,$('lpLast').value),o=$('lpOut');
    o.innerHTML=(r.ok?'<b>'+r.score+'/10</b><br>':'')+r.rows.map(esc).join('<br>');
  };
  if($('pcBtn12'))$('pcBtn12').onclick=function(){
    var r=taPacing($('pcIn12').value),o=$('pcOut12');
    o.innerHTML=r.rows.map(esc).join('<br>')+(r.ok?'<br><span style="color:var(--mut)">'+esc(r.detail.join(' · '))+'</span>':'');
  };
  if($('cbBtn'))$('cbBtn').onclick=function(){
    var r=taCaptionBreak($('cbIn').value,42),o=$('cbOut');
    if(!r.ok){o.textContent='الصق نص الترجمة الأول.';return;}
    var txt=r.lines.join('\n');
    o.innerHTML='<b>'+r.count+' سطر</b> — أطول سطر '+r.longest+' حرف<pre style="white-space:pre-wrap;font-size:12px">'+esc(txt)+'</pre>';
    if(navigator.clipboard)navigator.clipboard.writeText(txt);
  };
  if($('paBtn'))$('paBtn').onclick=function(){
    var r=taPublishAdvisor($('paPlat').value,$('paHour').value),o=$('paOut');
    o.innerHTML=r.rows.map(esc).join('<br>');
  };
  function rlLoad(){try{return JSON.parse(localStorage.getItem('zx_readlist')||'[]')}catch(e){return[]}}
  function rlShow(){
    var o=$('rlOut'); if(!o)return;
    var list=rlLoad();
    if(!list.length){o.innerHTML='قائمة القراءة فاضية.';return;}
    o.innerHTML='<b>'+list.length+' محفوظ</b><br>'+list.map(function(x,i){return (i+1)+'. <a href="'+esc(x.url)+'" target="_blank" rel="noopener" style="color:var(--acc2)">'+esc(x.title||x.url)+'</a>'+(x.note?' — '+esc(x.note):'')+' <button class="iconbtn" data-rl-del="'+i+'" style="padding:2px 8px">✕</button>'}).join('<br>');
    o.querySelectorAll('[data-rl-del]').forEach(function(b){b.onclick=function(){var l=rlLoad();l.splice(parseInt(b.dataset.rlDel,10),1);try{localStorage.setItem('zx_readlist',JSON.stringify(l))}catch(e){} rlShow();};});
  }
  if($('rlBtn'))$('rlBtn').onclick=function(){
    var url=($('rlUrl').value||'').trim();
    if(!/^https:\/\//.test(url)){$('rlOut').textContent='الرابط لازم يبدأ بـ https://';return;}
    var list=taReadlistAdd(rlLoad(),{title:($('rlTitle').value||'').trim(),url:url,note:($('rlNote').value||'').trim()},20);
    try{localStorage.setItem('zx_readlist',JSON.stringify(list))}catch(e){}
    rlShow();
  };
  rlShow();
  // 136) reading mode + quick action chips
  var composer=$('composer');
  if(composer&&!$('taQuick12')){
    var bar=document.createElement('div'); bar.id='taQuick12';
    bar.style.cssText='display:flex;gap:6px;flex-wrap:wrap;padding:4px 2px';
    var quick=[['📝 لخّص','لخّص النص ده في 3 نقط:\n'],['🔢 راجع الأرقام','راجع كل رقم في النص ده وقلّي مصدره أو إنه تقدير:\n'],['🗣️ حوّل لفصحى','حوّل النص ده لترجمة فصحى محروقة قصيرة:\n'],['💬 سؤال تعليق','اعمل 4 أسئلة تعليق مثبّت للقصة دي ورتّبهم:\n']];
    quick.forEach(function(q){
      var b=document.createElement('button'); b.className='iconbtn'; b.style.cssText='padding:6px 10px;font-size:12px'; b.textContent=q[0];
      b.onclick=function(){var inp=$('input'); if(inp){inp.value=q[1]+inp.value; inp.focus(); inp.dispatchEvent(new Event('input',{bubbles:true}));}};
      bar.appendChild(b);
    });
    var rm=document.createElement('button'); rm.className='iconbtn'; rm.style.cssText='padding:6px 10px;font-size:12px'; rm.textContent='📖 وضع القراءة';
    function applyRM(on){
      var chat=$('chat'); if(chat){chat.style.lineHeight=on?'2.05':'';}
      document.querySelectorAll('.msg').forEach(function(m){m.style.lineHeight=on?'2.05':'';});
      var av=$('avatarWrap'); if(av)av.style.display=on?'none':'';
      rm.classList.toggle('on',!!on);
    }
    var rmOn=false; try{rmOn=localStorage.getItem('zx_readmode')==='1'}catch(e){}
    applyRM(rmOn);
    rm.onclick=function(){rmOn=!rmOn; try{localStorage.setItem('zx_readmode',rmOn?'1':'0')}catch(e){} applyRM(rmOn);};
    bar.appendChild(rm);
    composer.insertBefore(bar, composer.firstChild);
  }
})();
