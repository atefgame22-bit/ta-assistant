// زيكو hourly 18:26 additions (125-129), loaded after ta-pro10.js
// 123-124 are server-side in api/search.js (keyPoints, ogImage/canonical, suggestedQueries).
(function(){
  function $(id){return document.getElementById(id)}
  function esc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function tok(){try{return localStorage.getItem('zx_token')||''}catch(e){return ''}}
  // PURE-FNS-START
  function taExtractUrls(text,cap){
    cap=cap||3;
    var m=String(text||'').match(/https:\/\/[^\s<>"'،]+/g)||[];
    var seen={},out=[];
    m.forEach(function(u){
      u=u.replace(/[.,;:!?؟)\]]+$/,'');
      if(!seen[u]){seen[u]=1;out.push(u);}
    });
    return out.slice(0,cap);
  }
  function taLufs(lufs,tp){
    lufs=parseFloat(lufs); tp=parseFloat(tp);
    if(isNaN(lufs)) return {ok:false,rows:['❌ اكتب قيمة LUFS المقاسة (مثال: -18.5)'],cmd:''};
    var rows=[],score=0;
    var diff=Math.round((lufs+16)*10)/10;
    if(Math.abs(diff)<=1){score+=5;rows.push('✅ الصوت '+lufs+' LUFS — داخل الهدف −16 ±1');}
    else if(diff<0){score+=2;rows.push('⚠️ الصوت '+lufs+' LUFS — أوطى من الهدف بمقدار '+Math.abs(diff)+' dB، ارفعه');}
    else{score+=2;rows.push('⚠️ الصوت '+lufs+' LUFS — أعلى من الهدف بمقدار '+diff+' dB، وطّيه');}
    if(isNaN(tp)){rows.push('ℹ️ اكتب True Peak عشان أكمل الفحص (الهدف ≤ −1.5 dBTP)');}
    else if(tp<=-1.5){score+=5;rows.push('✅ True Peak '+tp+' dBTP — آمن من التشويش');}
    else{score+=1;rows.push('❌ True Peak '+tp+' dBTP — فوق −1.5، ممكن يشرّخ على المنصات');}
    var cmd='ffmpeg -i input.mp4 -af "loudnorm=I=-16:TP=-1.5:LRA=11" -c:v copy output.mp4';
    return {ok:true,score:score,rows:rows,cmd:cmd,diff:diff};
  }
  function taTrim(dur,start,target){
    dur=parseFloat(dur); start=parseFloat(start)||0; target=parseFloat(target);
    if(isNaN(dur)||isNaN(target)||dur<=0||target<=0) return {ok:false,rows:['❌ اكتب مدة الكليب والمدة المطلوبة بالثواني']};
    var rows=[];
    var end=Math.round((start+target)*100)/100;
    if(end>dur){rows.push('❌ البداية '+start+' + المطلوب '+target+' = '+end+' أكبر من مدة الكليب '+dur+' — قلّل البداية أو المدة');return {ok:false,rows:rows};}
    rows.push('✅ قص من '+start+' إلى '+end+' ثانية (مدة '+target+')');
    rows.push('🎞️ فريمات: بداية عند فريم '+Math.round(start*24)+' (24fps) / '+Math.round(start*30)+' (30fps) — نهاية '+Math.round(end*24)+' / '+Math.round(end*30));
    var cmd='ffmpeg -ss '+start+' -i input.mp4 -t '+target+' -c:v libx264 -c:a aac -movflags +faststart trimmed.mp4';
    return {ok:true,rows:rows,end:end,cmd:cmd};
  }
  function taNumClaims(text){
    var t=String(text||'');
    var sents=t.replace(/\s+/g,' ').split(/(?<=[.!?؟\n])\s*/).map(function(x){return x.trim()}).filter(Boolean);
    var flagged=[],clean=0,total=0;
    var SRC=/(مصدر|حسب|وفق|تقدير|تقريبًا|تقريبا|حوالي|رسمي|https?:\/\/|٪|%)/;
    sents.forEach(function(s){
      var nums=s.match(/[\d٠-٩][\d٠-٩.,]*/g);
      if(!nums) return;
      total+=nums.length;
      if(SRC.test(s)) clean+=nums.length;
      else flagged.push(s.slice(0,140));
    });
    return {total:total,clean:clean,flagged:flagged.slice(0,8)};
  }
  function taMedian(arr){
    if(!arr||!arr.length) return 0;
    var s=arr.slice().sort(function(a,b){return a-b});
    var mid=Math.floor(s.length/2);
    return s.length%2?s[mid]:Math.round((s[mid-1]+s[mid])/2);
  }
  function taHealth(ms,ok){
    if(!ok) return {dot:'🔴',label:'الاتصال واقف'};
    if(ms<800) return {dot:'🟢',label:'سريع'};
    if(ms<2000) return {dot:'🟡',label:'بطيء شوية'};
    return {dot:'🔴',label:'بطيء'};
  }
  // PURE-FNS-END
  // Tools pane pro11 (125-128)
  var anchor=document.querySelector('[data-ttab="pro10"]');
  if(anchor && !document.querySelector('[data-ttab="pro11"]')){
    var nb=document.createElement('button'); nb.className='iconbtn'; nb.dataset.ttab='pro11'; nb.textContent='⚡ بنود 125–128';
    anchor.parentNode.insertBefore(nb, anchor.nextSibling);
    nb.addEventListener('click',function(){
      document.querySelectorAll('[id^="ttab-"]').forEach(function(p){p.style.display='none'});
      var t=$('ttab-pro11'); if(t)t.style.display='block';
    });
  }
  var closeBtn=$('toolsClose');
  if(closeBtn && !$('ttab-pro11')){
    var pane=document.createElement('div'); pane.id='ttab-pro11'; pane.style.display='none';
    pane.innerHTML='<p style="color:var(--mut);font-size:12px">125) قارئ روابط متعدد: الصق لحد 3 روابط https وهيقرأهم ويلخّص نقاطهم الرقمية. 126) فاحص صوت LUFS (هدف −16) + أمر إصلاح ffmpeg. 127) حاسبة قص الكليبات + أمر ffmpeg. 128) فاحص أرقام بلا مصدر في المسودات.</p>'
      +'<textarea id="mlIn" rows="3" style="width:100%" placeholder="الصق روابط https (لحد 3)…"></textarea>'
      +'<button class="iconbtn" id="mlBtn">🌐 اقرأ الروابط</button><div id="mlOut" style="margin-top:6px"></div>'
      +'<hr><input id="luIn" placeholder="LUFS المقاس (مثال: -18.5)" style="width:100%"><input id="tpIn" placeholder="True Peak (مثال: -2.0)" style="width:100%">'
      +'<button class="iconbtn" id="luBtn">🔊 افحص الصوت</button><div id="luOut" style="margin-top:6px"></div>'
      +'<hr><input id="trDur" placeholder="مدة الكليب بالثواني" style="width:100%"><input id="trStart" placeholder="بداية القص بالثواني" style="width:100%"><input id="trTgt" placeholder="المدة المطلوبة بالثواني" style="width:100%">'
      +'<button class="iconbtn" id="trBtn11">✂️ احسب القص</button><div id="trOut11" style="margin-top:6px"></div>'
      +'<hr><textarea id="ncIn" rows="4" style="width:100%" placeholder="الصق مسودة رد أو سكريبت فيها أرقام…"></textarea>'
      +'<button class="iconbtn" id="ncBtn">🔢 افحص الأرقام</button><div id="ncOut" style="margin-top:6px"></div>';
    closeBtn.parentNode.insertBefore(pane, closeBtn);
  }
  if($('mlBtn'))$('mlBtn').onclick=async function(){
    var urls=taExtractUrls($('mlIn').value,3), o=$('mlOut');
    if(!urls.length){o.textContent='الصق رابط https واحد على الأقل.';return;}
    o.innerHTML='جارٍ قراءة '+urls.length+' رابط…';
    var parts=[];
    for(var i=0;i<urls.length;i++){
      try{
        var r=await fetch('/api/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:tok(),action:'fetch_url',url:urls[i]})});
        var d=await r.json();
        if(!r.ok||!d.ok){parts.push('❌ '+urls[i]+' — '+(d.error||r.status));continue;}
        var block='📌 '+(d.title||urls[i])+'\nالمصدر: '+(d.finalUrl||urls[i]);
        if(d.summary)block+='\nملخص: '+d.summary;
        if(d.keyPoints&&d.keyPoints.length)block+='\nنقاط رقمية:\n- '+d.keyPoints.join('\n- ');
        block+='\n('+d.words+' كلمة · '+d.readingMinutes+' دقيقة قراءة'+(d.cached?' · من الكاش ⚡':'')+')';
        parts.push(block);
      }catch(e){parts.push('❌ '+urls[i]+' — مشكلة اتصال');}
    }
    var txt=parts.join('\n\n');
    o.innerHTML='<pre style="white-space:pre-wrap;font-size:12px">'+esc(txt)+'</pre>';
    if(navigator.clipboard)navigator.clipboard.writeText(txt);
    var inp=$('input'); if(inp){inp.value='لخّص وقارن الصفحات دي بناءً على اللي قريته:\n'+txt.slice(0,1500);}
  };
  if($('luBtn'))$('luBtn').onclick=function(){
    var r=taLufs($('luIn').value,$('tpIn').value), o=$('luOut');
    o.innerHTML=(r.ok?'<b>'+r.score+'/10</b><br>':'')+r.rows.join('<br>')+(r.cmd?'<br><code style="direction:ltr;display:block;font-size:11px">'+esc(r.cmd)+'</code>':'');
    if(r.cmd&&navigator.clipboard)navigator.clipboard.writeText(r.cmd);
  };
  if($('trBtn11'))$('trBtn11').onclick=function(){
    var r=taTrim($('trDur').value,$('trStart').value,$('trTgt').value), o=$('trOut11');
    o.innerHTML=r.rows.join('<br>')+(r.cmd?'<br><code style="direction:ltr;display:block;font-size:11px">'+esc(r.cmd)+'</code>':'');
    if(r.cmd&&navigator.clipboard)navigator.clipboard.writeText(r.cmd);
  };
  if($('ncBtn'))$('ncBtn').onclick=function(){
    var r=taNumClaims($('ncIn').value), o=$('ncOut');
    if(!r.total){o.textContent='مفيش أرقام في النص.';return;}
    o.innerHTML='<b>'+r.total+' رقم</b> — '+r.clean+' بمصدر/تقدير واضح، '+r.flagged.length+' جملة محتاجة مصدر:'+(r.flagged.length?'<br>'+r.flagged.map(function(x){return '⚠️ '+esc(x)}).join('<br>'):'<br>✅ كل الأرقام مربوطة بمصدر أو تقدير.');
  };
  // 129) speed meter + health pill in composer area
  var composer=$('composer'), chat=$('chat');
  if(composer&&!$('taSpeed')){
    var bar=document.createElement('div'); bar.id='taSpeed';
    bar.style.cssText='font-size:12px;color:var(--mut,#9a9ab8);padding:4px 2px;display:flex;gap:10px;flex-wrap:wrap';
    bar.innerHTML='<span id="taHealth">⏳ الاتصال…</span><span id="taLat"></span>';
    composer.appendChild(bar);
    var lats=[]; try{lats=JSON.parse(localStorage.getItem('zx_lats')||'[]')}catch(e){lats=[]}
    function showLat(){
      var el=$('taLat'); if(!el)return;
      if(!lats.length){el.textContent='';return;}
      el.textContent='⚡ آخر رد: '+(lats[lats.length-1]/1000).toFixed(1)+'ث · الوسيط: '+(taMedian(lats)/1000).toFixed(1)+'ث ('+lats.length+' رد)';
    }
    showLat();
    var sendT=0;
    var sendBtn=$('send');
    if(sendBtn)sendBtn.addEventListener('click',function(){sendT=Date.now()});
    if(chat&&window.MutationObserver){
      var latQ=false;
      var obs=new MutationObserver(function(){
        if(!sendT||latQ)return; latQ=true;
        requestAnimationFrame(function(){ latQ=false;
        if(!sendT)return;
        var last=chat.lastElementChild;
        if(last&&!(last.classList&&last.classList.contains('bot'))){ var bots=chat.querySelectorAll('.msg.bot'); last=bots[bots.length-1]; }
        if(last&&last.textContent&&last.textContent.replace(/[.·\s]/g,'').length>3){
          var ms=Date.now()-sendT; sendT=0;
          if(ms>300&&ms<120000){lats.push(ms); if(lats.length>20)lats=lats.slice(-20); try{localStorage.setItem('zx_lats',JSON.stringify(lats))}catch(e){} showLat();}
        }
        });
      });
      obs.observe(chat,{childList:true,subtree:true});
    }
    async function ping(){
      if(document.hidden)return;
      var t0=Date.now(),ok=false;
      try{var r=await fetch('/version.json',{cache:'no-store'}); ok=r.ok;}catch(e){ok=false}
      var h=taHealth(Date.now()-t0,ok), el=$('taHealth');
      if(el)el.textContent=h.dot+' الاتصال: '+h.label+(ok?' ('+(Date.now()-t0)+'ms)':'');
    }
    ping(); setInterval(ping,60000);
  }
})();
