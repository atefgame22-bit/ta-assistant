// زيكو hourly 20:27 additions (137-143), loaded after ta-pro12.js
// Browsing + quality + production + mobile hour. Marker: ta-pro13-v1
(function(){
  function $(id){return document.getElementById(id)}
  function esc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  // PURE-FNS-START
  function taWords13(t){return String(t||'').trim().split(/\s+/).filter(Boolean)}
  function taDiscussionBrief(topic,question,needs){
    topic=String(topic||'').trim(); question=String(question||'').trim(); needs=String(needs||'').trim();
    if(!topic||!question) return {ok:false,rows:['❌ اكتب الموضوع والسؤال الأساسي']};
    var lines=['💬 موضوع للنقاش: '+topic,'❓ السؤال: '+question];
    if(needs) lines.push('🧰 اللي محتاجه عشان أكمّل: '+needs);
    lines.push('📌 مقترحي: أبدأ بالخطوة الأصغر القابلة للقياس، وأعرض النتيجة قبل أي توسّع.');
    lines.push('🙋 رأيكم؟ اكتبوا موافق/اعتراض + السبب في سطر.');
    var txt=lines.join('\n');
    return {ok:true,text:txt,rows:['✅ موجز جاهز للنسخ ('+txt.length+' حرف) — الصقه في الغرفة أو ابعته هنا']};
  }
  function taSourceTrust(url,text){
    url=String(url||'').trim(); text=String(text||'');
    var rows=[],score=0;
    if(!url) return {ok:false,rows:['❌ الصق رابط المصدر']};
    if(/^https:\/\//i.test(url)){score+=2;rows.push('✅ رابط https');} else rows.push('⚠️ الرابط مش https — خليك حذر');
    var m=url.match(/^https?:\/\/([^\/:?#]+)/i); var host=m?m[1].toLowerCase():'';
    if(/\.(gov|edu|org)$/.test(host)||/\.gov\./.test(host)){score+=3;rows.push('✅ نطاق رسمي/مؤسسي ('+host+')');}
    else if(host){score+=1;rows.push('• نطاق عام ('+host+') — قارنه بمصدر تاني');}
    if(/(20\d\d|19\d\d)[-\/]\d{1,2}([-\/]\d{1,2})?/.test(text)||/نُشر|تحديث|updated|published/i.test(text)){score+=2;rows.push('✅ فيه تاريخ نشر/تحديث في النص');}
    else rows.push('⚠️ مفيش تاريخ واضح — المعلومة ممكن تكون قديمة');
    var nums=text.match(/\d[\d,\.]*\s*(%|مليون|ألف|جنيه|دولار)?/g)||[];
    var sourced=/(حسب|وفق|المصدر|دراسة|تقرير|source|according)/i.test(text);
    if(nums.length&&sourced){score+=2;rows.push('✅ أرقام مربوطة بمصدر مذكور');}
    else if(nums.length){score+=0;rows.push('⚠️ '+nums.length+' رقم من غير مصدر مذكور — راجعهم قبل النشر');}
    else {score+=1;rows.push('• مفيش أرقام محتاجة تحقق');}
    if(/https?:\/\//.test(text)){score+=1;rows.push('✅ النص بيحيل لروابط/مراجع');}
    if(score>10)score=10;
    rows.push(score>=7?'🟢 مصدر يصلح كأساس مع مقارنة سريعة':(score>=4?'🟡 مصدر متوسط — أكّد المعلومة من مصدر تاني':'🔴 مصدر ضعيف — ما تبنيش عليه لوحده'));
    return {ok:true,score:score,rows:rows,host:host};
  }
  function taRetentionRisk(script){
    var lines=String(script||'').split(/\n/).map(function(x){return x.trim()}).filter(Boolean);
    if(lines.length<3) return {ok:false,rows:['❌ الصق السكريبت (3 سطور على الأقل)']};
    var rows=[],score=10,risks=[];
    var first=taWords13(lines[0]);
    if(first.length>9){score-=2;risks.push('⚠️ سطر 1 طويل ('+first.length+' كلمة) — الهوك لازم ≤9 كلمات');}
    var verbs=['وقع','سرق','اختفى','صرخ','مات','هرب','انكسر','ضرب','خد','لقي','فتح','قفل','رجع','سمع'];
    if(!verbs.some(function(v){return lines[0].indexOf(v)>=0})){score-=2;risks.push('⚠️ سطر 1 من غير فعل حدث — ابدأ بالحادثة نفسها');}
    lines.forEach(function(l,i){var w=taWords13(l).length; if(w>22){score-=1;risks.push('⚠️ سطر '+(i+1)+' طويل ('+w+' كلمة) — بيكسر الإيقاع');}});
    var mid=lines.slice(Math.floor(lines.length/3),Math.ceil(lines.length*2/3)).join(' ');
    if(!/(لكن|فجأة|إلا إن|وفي اللحظة|والمفاجأة|طلع إن)/.test(mid)){score-=2;risks.push('⚠️ مفيش تويست في النص التاني — زوّد «لكن/فجأة» في المنتصف');}
    var last=lines[lines.length-1];
    if(!/[؟?]/.test(last)&&!/(تفتكر|لو كنت|هتعمل|هيحصل)/.test(last)){score-=2;risks.push('⚠️ آخر سطر من غير سؤال/تشويق — اقفل بسؤال تعليق أو لوب');}
    if(score<0)score=0;
    rows.push(risks.length?('🔎 '+risks.length+' مخاطرة احتفاظ:'):'✅ مفيش مخاطر احتفاظ واضحة');
    rows=rows.concat(risks.length?risks:['✅ هوك قصير بفعل حدث + تويست في المنتصف + قفلة بسؤال']);
    return {ok:true,score:score,rows:rows,risks:risks.length};
  }
  function taDescPack(title,genre){
    title=String(title||'').trim(); genre=String(genre||'حكاية').trim()||'حكاية';
    if(!title) return {ok:false,rows:['❌ اكتب عنوان الشورت']};
    var tags=['#بطاطس','#حكايات','#قصص','#shorts','#قصة_قصيرة'];
    if(/رعب|خوف|شبح/.test(genre+title))tags.push('#رعب','#قصص_مرعبة');
    else if(/حب|رومانسي/.test(genre+title))tags.push('#حب','#قصة_حب');
    else if(/أكشن|مطاردة/.test(genre+title))tags.push('#أكشن','#تشويق');
    else tags.push('#حكاية_مصرية','#دراما');
    var lines=[title+' 👀','حكاية مصرية أصلية في دقيقة واحدة — النهاية هتغيّر نظرتك للبداية.','💬 لو كنت مكان البطل، كنت هتعمل إيه؟ اكتب رأيك في التعليقات.','🤖 المحتوى مُنتج بالذكاء الاصطناعي (إفصاح AI).',tags.join(' ')];
    var txt=lines.join('\n');
    return {ok:true,text:txt,rows:['✅ حزمة وصف جاهزة للنسخ ('+txt.length+' حرف، '+tags.length+' هاشتاج)']};
  }
  function taCleanLink(url){
    url=String(url||'').trim();
    if(!/^https?:\/\//i.test(url)) return {ok:false,rows:['❌ الصق رابط http/https']};
    try{
      var u=new URL(url); var before=u.searchParams.toString()?u.searchParams.toString().split('&').length:0;
      var drop=['utm_source','utm_medium','utm_campaign','utm_term','utm_content','fbclid','gclid','igshid','mc_cid','mc_eid','ref','si'];
      drop.forEach(function(k){u.searchParams.delete(k)});
      var after=u.searchParams.toString()?u.searchParams.toString().split('&').length:0;
      return {ok:true,clean:u.toString(),removed:before-after,rows:['✅ اتشال '+(before-after)+' باراميتر تتبع','🔗 '+u.toString()]};
    }catch(e){return {ok:false,rows:['❌ الرابط مش صالح']}}
  }
  function taDraftAdd(list,text,cap){
    cap=cap||5; text=String(text||'').trim();
    if(text.length<20) return list||[];
    list=(list||[]).filter(function(x){return x!==text});
    list.unshift(text);
    return list.slice(0,cap);
  }
  function taSavedAdd(list,item,cap){
    cap=cap||20;
    list=(list||[]).filter(function(x){return x.text!==item.text});
    list.unshift(item);
    return list.slice(0,cap);
  }
  // PURE-FNS-END
  // Tools pane pro13 (137-143)
  var anchor=document.querySelector('[data-ttab="pro12"]');
  if(anchor && !document.querySelector('[data-ttab="pro13"]')){
    var nb=document.createElement('button'); nb.className='iconbtn'; nb.dataset.ttab='pro13'; nb.textContent='🎬 بنود 137–143';
    anchor.parentNode.insertBefore(nb, anchor.nextSibling);
    nb.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none'});
      var t=$('ttab-pro13'); if(t)t.style.display='block';
    });
  }
  var closeBtn=$('toolsClose');
  if(closeBtn && !$('ttab-pro13')){
    var pane=document.createElement('div'); pane.id='ttab-pro13'; pane.style.display='none';
    pane.innerHTML='<p style="color:var(--mut);font-size:12px">137) موجز نقاش للفريق. 138) فاحص ثقة المصادر. 139) ماسح مخاطر الاحتفاظ سطر سطر. 140) حزمة وصف + هاشتاجات + إفصاح AI. 141) منظّف روابط التتبع. 142) سجل مسودات الشات. 143) إجابات محفوظة + زرار «راجع إجابتك».</p>'
      +'<input id="dbTopic" placeholder="موضوع النقاش" style="width:100%"><input id="dbQ" placeholder="السؤال الأساسي" style="width:100%"><input id="dbNeeds" placeholder="اللي محتاجه عشان تكمل (اختياري)" style="width:100%">'
      +'<button class="iconbtn" id="dbBtn13">💬 اعمل موجز نقاش</button><div id="dbOut13" style="margin-top:6px"></div>'
      +'<hr><input id="stUrl" placeholder="رابط المصدر https" style="width:100%"><textarea id="stText" rows="3" style="width:100%" placeholder="الصق نص المصدر أو مقتطف منه…"></textarea>'
      +'<button class="iconbtn" id="stBtn13">🛡️ افحص ثقة المصدر</button><div id="stOut13" style="margin-top:6px"></div>'
      +'<hr><textarea id="rrIn" rows="4" style="width:100%" placeholder="الصق السكريبت سطر سطر…"></textarea>'
      +'<button class="iconbtn" id="rrBtn">📉 امسح مخاطر الاحتفاظ</button><div id="rrOut" style="margin-top:6px"></div>'
      +'<hr><input id="dpTitle" placeholder="عنوان الشورت" style="width:100%"><input id="dpGenre" placeholder="النوع (رعب/حب/أكشن/حكاية)" style="width:100%">'
      +'<button class="iconbtn" id="dpBtn">📝 اعمل حزمة الوصف</button><div id="dpOut" style="margin-top:6px"></div>'
      +'<hr><input id="clIn13" placeholder="رابط مليان باراميترات تتبع…" style="width:100%">'
      +'<button class="iconbtn" id="clBtn13">🧹 نضّف الرابط</button><div id="clOut13" style="margin-top:6px"></div>'
      +'<hr><button class="iconbtn" id="drBtn13">🗂️ اعرض مسوداتي</button><div id="drOut13" style="margin-top:6px"></div>'
      +'<hr><button class="iconbtn" id="svBtn">⭐ احفظ آخر إجابة</button><div id="svOut" style="margin-top:6px"></div>';
    closeBtn.parentNode.insertBefore(pane, closeBtn);
  }
  if($('dbBtn13'))$('dbBtn13').onclick=function(){
    var r=taDiscussionBrief($('dbTopic').value,$('dbQ').value,$('dbNeeds').value),o=$('dbOut13');
    o.innerHTML=r.rows.map(esc).join('<br>')+(r.ok?'<pre style="white-space:pre-wrap;font-size:12px">'+esc(r.text)+'</pre>':'');
    if(r.ok&&navigator.clipboard)navigator.clipboard.writeText(r.text);
  };
  if($('stBtn13'))$('stBtn13').onclick=function(){
    var r=taSourceTrust($('stUrl').value,$('stText').value),o=$('stOut13');
    o.innerHTML=(r.ok?'<b>'+r.score+'/10</b><br>':'')+r.rows.map(esc).join('<br>');
  };
  if($('rrBtn'))$('rrBtn').onclick=function(){
    var r=taRetentionRisk($('rrIn').value),o=$('rrOut');
    o.innerHTML=(r.ok?'<b>'+r.score+'/10</b><br>':'')+r.rows.map(esc).join('<br>');
  };
  if($('dpBtn'))$('dpBtn').onclick=function(){
    var r=taDescPack($('dpTitle').value,$('dpGenre').value),o=$('dpOut');
    o.innerHTML=r.rows.map(esc).join('<br>')+(r.ok?'<pre style="white-space:pre-wrap;font-size:12px">'+esc(r.text)+'</pre>':'');
    if(r.ok&&navigator.clipboard)navigator.clipboard.writeText(r.text);
  };
  if($('clBtn13'))$('clBtn13').onclick=function(){
    var r=taCleanLink($('clIn13').value),o=$('clOut13');
    o.innerHTML=r.rows.map(esc).join('<br>');
    if(r.ok&&navigator.clipboard)navigator.clipboard.writeText(r.clean);
  };
  // 142) draft history: auto-save composer drafts (>=20 chars) every 20s when changed
  function drLoad(){try{return JSON.parse(localStorage.getItem('zx_drafts')||'[]')}catch(e){return[]}}
  function drShow(){
    var o=$('drOut13'); if(!o)return;
    var list=drLoad();
    if(!list.length){o.innerHTML='مفيش مسودات محفوظة لسه — اكتب رسالة طويلة وهتتحفظ لوحدها.';return;}
    o.innerHTML='<b>'+list.length+' مسودة</b><br>'+list.map(function(x,i){return (i+1)+'. '+esc(x.slice(0,60))+'… <button class="iconbtn" data-dr="'+i+'" style="padding:2px 8px">استرجع</button>'}).join('<br>');
    o.querySelectorAll('[data-dr]').forEach(function(b){b.onclick=function(){var inp=$('input'); if(inp){inp.value=drLoad()[parseInt(b.dataset.dr,10)]||''; inp.focus(); inp.dispatchEvent(new Event('input',{bubbles:true}));}};});
  }
  if($('drBtn13'))$('drBtn13').onclick=drShow;
  var lastDraft='';
  setInterval(function(){
    var inp=$('input'); if(!inp)return;
    var v=inp.value||'';
    if(v.trim().length>=20&&v!==lastDraft){lastDraft=v; try{localStorage.setItem('zx_drafts',JSON.stringify(taDraftAdd(drLoad(),v,5)))}catch(e){}}
  },20000);
  // 143) saved answers + verify chip
  function svLoad(){try{return JSON.parse(localStorage.getItem('zx_saved')||'[]')}catch(e){return[]}}
  function svShow(){
    var o=$('svOut'); if(!o)return;
    var list=svLoad();
    if(!list.length){o.innerHTML='مفيش إجابات محفوظة لسه.';return;}
    o.innerHTML='<b>'+list.length+' إجابة محفوظة</b><br>'+list.map(function(x,i){return (i+1)+'. '+esc(x.text.slice(0,60))+'… <button class="iconbtn" data-sv-copy="'+i+'" style="padding:2px 8px">نسخ</button> <button class="iconbtn" data-sv-del="'+i+'" style="padding:2px 8px">✕</button>'}).join('<br>');
    o.querySelectorAll('[data-sv-copy]').forEach(function(b){b.onclick=function(){if(navigator.clipboard)navigator.clipboard.writeText(svLoad()[parseInt(b.dataset.svCopy,10)].text);};});
    o.querySelectorAll('[data-sv-del]').forEach(function(b){b.onclick=function(){var l=svLoad();l.splice(parseInt(b.dataset.svDel,10),1);try{localStorage.setItem('zx_saved',JSON.stringify(l))}catch(e){} svShow();};});
  }
  if($('svBtn'))$('svBtn').onclick=function(){
    var msgs=document.querySelectorAll('#chat .msg.bot, #chat .msg[data-role="bot"]');
    var last=msgs.length?msgs[msgs.length-1]:null;
    if(!last){$('svOut').textContent='مفيش إجابة لسه في الشات.';return;}
    var text=(last.innerText||last.textContent||'').trim();
    if(text.length<10){$('svOut').textContent='آخر إجابة قصيرة أوي للحفظ.';return;}
    try{localStorage.setItem('zx_saved',JSON.stringify(taSavedAdd(svLoad(),{text:text,at:Date.now()},20)))}catch(e){}
    svShow();
  };
  svShow();
  var composer=$('composer');
  if(composer&&!$('taVerify13')){
    var bar=document.createElement('div'); bar.id='taVerify13';
    bar.style.cssText='display:flex;gap:6px;flex-wrap:wrap;padding:4px 2px';
    var vb=document.createElement('button'); vb.className='iconbtn'; vb.style.cssText='padding:6px 10px;font-size:12px'; vb.textContent='✅ راجع إجابتك';
    vb.onclick=function(){var inp=$('input'); if(inp){inp.value='راجع إجابتك اللي فاتت: أكّد كل رقم ومصدر، ولو فيه معلومة مش متأكد منها قولها صراحة، وصحّح أي غلطة.'; inp.focus(); inp.dispatchEvent(new Event('input',{bubbles:true}));}};
    bar.appendChild(vb);
    var sb=document.createElement('button'); sb.className='iconbtn'; sb.style.cssText='padding:6px 10px;font-size:12px'; sb.textContent='⭐ احفظ آخر إجابة';
    sb.onclick=function(){var b=$('svBtn'); if(b)b.click();};
    bar.appendChild(sb);
    composer.insertBefore(bar, composer.firstChild);
  }
})();
