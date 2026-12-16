// ta-auditfix-v1 — full audit repairs (Teva order 2026-12-16 23:21 «إصلاحات لكل حاجة عند زيكو»).
// Revives the orphaned static panels + id-chips, solid panel cards, install prompt.
(function () {
  'use strict';
  var MARK = 'ta-auditfix-v1';
  function $(id) { return document.getElementById(id); }
  function tok() { try { return localStorage.getItem('zx_token') || ''; } catch (e) { return ''; } }
  async function api(path, body) {
    if (typeof window.api === 'function') return window.api(path, body);
    try {
      var b = Object.assign({}, body || {}); b.token = tok();
      var r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
      return await r.json().catch(function () { return {}; });
    } catch (e) { return { ok: false, error: 'مشكلة اتصال' }; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function show(id) { var el = $(id); if (el) el.style.display = 'block'; }
  function hide(id) { var el = $(id); if (el) el.style.display = 'none'; }
  function say(txt) { try { if (typeof addMsg === 'function') addMsg('bot', txt); } catch (e) {} }
  function sendText(txt) {
    var inp = $('input'); if (!inp) return;
    inp.value = txt;
    try { if (typeof send === 'function') { send(); return; } } catch (e) {}
    inp.focus();
  }
  function openTools(tab) {
    show('toolsPanel');
    if (tab) {
      var b = document.querySelector('[data-ttab="' + tab + '"]');
      if (b) b.click();
    }
  }
  function openDrawerPanel(keys) {
    var drawer = $('taDrawer');
    if (drawer) {
      var btns = drawer.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        for (var k = 0; k < keys.length; k++) {
          if ((btns[i].textContent || '').indexOf(keys[k]) >= 0) { btns[i].click(); return true; }
        }
      }
    }
    return false;
  }

  // ---------- CSS: solid cards + scrollable static panels ----------
  var css = document.createElement('style');
  css.textContent = [
    '.card,.ta21card{background:#12122a!important}',
    '.ta22card{background:#10101f!important}',
    '[id$="Panel"] .card{max-height:92dvh;overflow-y:auto}',
    '.ta21panel .ta21card{max-height:92dvh;overflow-y:auto}',
    '#toolsPanel .card{max-height:92dvh;overflow-y:auto}',
    '#vidCanvas{width:100%;max-width:320px;height:auto;border-radius:14px;border:1px solid var(--line,#333);display:block;margin:10px auto}'
  ].join('\n');
  document.head.appendChild(css);

  // ---------- GitHub panel ----------
  async function ghCall(body, out) {
    out.textContent = '⏳ لحظة…';
    var r = await api('/api/github', body);
    return r;
  }
  function bindGh() {
    var out = $('ghOut'); if (!out) return;
    var create = $('ghCreate'), pub = $('ghPublish'), list = $('ghList');
    if (create) create.onclick = async function () {
      var name = (($('ghRepo') || {}).value || '').trim().replace(/[^a-zA-Z0-9._-]/g, '-');
      if (!name) { out.textContent = 'اكتب اسم المستودع الأول (إنجليزي).'; return; }
      var r = await ghCall({ action: 'create_repo', repo: name }, out);
      out.innerHTML = r && r.ok ? '✅ اتعمل المستودع: <a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.url) + '</a>' : '⚠️ ' + esc((r && r.error) || 'فشل الإنشاء');
    };
    if (list) list.onclick = async function () {
      var r = await ghCall({ action: 'list' }, out);
      if (!r || !r.ok) { out.textContent = '⚠️ ' + ((r && r.error) || 'فشل الجلب'); return; }
      var repos = Array.isArray(r.repos) ? r.repos : [];
      out.innerHTML = repos.length ? repos.map(function (x) { return '• <a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.name) + '</a>' + (x.pages ? ' (Pages شغالة)' : ''); }).join('<br>') : 'مفيش مستودعات لسه.';
    };
    if (pub) pub.onclick = async function () {
      var html = '';
      try { html = (typeof lastSite !== 'undefined' && lastSite) || ''; } catch (e) {}
      if (!html) { out.textContent = 'صمّم موقع الأول من الشات (زرار «صمّم موقع») وبعدين انشره من هنا.'; return; }
      var name = (($('ghRepo') || {}).value || '').trim().replace(/[^a-zA-Z0-9._-]/g, '-') || 'ta-site';
      out.textContent = '⏳ بنشر…';
      var r1 = await api('/api/github', { action: 'put_file', repo: name, path: 'index.html', content: html });
      if (!r1 || !r1.ok) { out.textContent = '⚠️ رفع الملف فشل: ' + ((r1 && r1.error) || ''); return; }
      var r2 = await api('/api/github', { action: 'enable_pages', repo: name });
      out.innerHTML = r2 && r2.ok ? '✅ اتنشر: <a href="' + esc(r2.url) + '" target="_blank" rel="noopener">' + esc(r2.url) + '</a>' : 'اترفع الملف، وتفعيل Pages فشل: ' + esc((r2 && r2.error) || '');
    };
    var close = $('ghClose'); if (close) close.onclick = function () { hide('ghPanel'); };
  }

  // ---------- Image panel ----------
  function bindImg() {
    var out = $('imgOut'); if (!out) return;
    var go = $('genImg');
    if (go) go.onclick = async function () {
      var prompt = (($('imgPrompt') || {}).value || '').trim();
      if (!prompt) { out.textContent = 'اكتب وصف الصورة الأول.'; return; }
      out.textContent = '🎨 بولّد الصورة…';
      var r = await api('/api/search', { action: 'image_gen', prompt: prompt, preset: '9:16' });
      if (r && r.ok && r.url) {
        out.innerHTML = '<img src="' + esc(r.url) + '" alt="صورة مولدة" style="width:100%;border-radius:14px;margin-top:8px"><br><a href="' + esc(r.url) + '" download target="_blank" rel="noopener">⬇️ نزّل الصورة</a>';
      } else out.textContent = '⚠️ ' + ((r && r.error) || 'توليد الصورة فشل — جرّب وصف تاني');
    };
    var close = $('imgClose'); if (close) close.onclick = function () { hide('imgPanel'); };
  }

  // ---------- Hub panel ----------
  async function loadHub() {
    var box = $('hubMsgs'); if (!box) return;
    box.textContent = 'بنجيب آخر الرسائل…';
    var r = await api('/api/hub', { action: 'read' });
    var msgs = (r && Array.isArray(r.messages)) ? r.messages : [];
    box.innerHTML = msgs.length ? msgs.map(function (m) { return '<div style="margin:6px 0"><b>' + esc(m.sender || '') + ':</b> ' + esc(String(m.body || '').slice(0, 400)) + '</div>'; }).join('') : 'مفيش رسائل ظاهرة دلوقتي.';
    box.scrollTop = box.scrollHeight;
  }
  function bindHub() {
    var send = $('hubSend');
    if (send) send.onclick = async function () {
      var txt = (($('hubText') || {}).value || '').trim();
      if (!txt) return;
      send.disabled = true;
      var r = await api('/api/hub', { action: 'post', body: txt, text: txt });
      send.disabled = false;
      if (r && r.ok) { $('hubText').value = ''; loadHub(); }
      else say('⚠️ إرسال الغرفة فشل: ' + ((r && r.error) || ''));
    };
    var close = $('hubClose'); if (close) close.onclick = function () { hide('hubPanel'); };
  }

  // ---------- Gmail panel ----------
  async function loadGmail() {
    var box = $('gmailList'), st = $('gmailStatus'); if (!box) return;
    box.textContent = 'بنجيب آخر الرسائل…';
    var r = await api('/api/gmail', { action: 'list' });
    if (!r || !r.ok) { box.textContent = ''; if (st) st.textContent = (r && r.error) || 'Gmail مش مربوط بعد.'; return; }
    if (st) st.textContent = 'آخر الرسائل الواردة:';
    var msgs = Array.isArray(r.messages) ? r.messages : [];
    box.innerHTML = msgs.length ? msgs.map(function (m) { return '<div style="margin:6px 0"><b>' + esc(m.from || '') + '</b> — ' + esc(m.subject || '(من غير عنوان)') + '<br><span style="opacity:.7">' + esc(String(m.date || '').slice(0, 25)) + '</span></div>'; }).join('') : 'مفيش رسائل.';
  }
  function bindGmail() {
    var ref = $('gmailRefresh'); if (ref) ref.onclick = loadGmail;
    var close = $('gmailClose'); if (close) close.onclick = function () { hide('gmailPanel'); };
  }

  // ---------- Memory panel ----------
  async function loadMem() {
    var box = $('memList'); if (!box) return;
    box.textContent = 'بنجيب الذاكرة…';
    var r = await api('/api/memory', { action: 'list' });
    var facts = (r && Array.isArray(r.facts)) ? r.facts : [];
    box.innerHTML = '';
    if (!facts.length) { box.textContent = 'لسه ما حفظتش معلومات. علّمني من تحت.'; return; }
    facts.forEach(function (f, i) {
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:8px;align-items:center;margin:6px 0';
      var span = document.createElement('span'); span.textContent = '• ' + f; span.style.flex = '1';
      var del = document.createElement('button'); del.textContent = '🗑️'; del.className = 'iconbtn';
      del.onclick = async function () { await api('/api/memory', { action: 'delete', index: i }); loadMem(); };
      row.appendChild(span); row.appendChild(del); box.appendChild(row);
    });
  }
  function bindMem() {
    var add = $('memAdd');
    if (add) add.onclick = async function () {
      var v = (($('memNew') || {}).value || '').trim();
      if (!v) return;
      var r = await api('/api/memory', { action: 'add', fact: v });
      if (r && r.ok) { $('memNew').value = ''; loadMem(); }
      else say('⚠️ حفظ الذاكرة فشل: ' + ((r && r.error) || ''));
    };
    var close = $('memClose'); if (close) close.onclick = function () { hide('memPanel'); };
  }

  // ---------- Tasks panel ----------
  async function loadTasks() {
    var box = $('tasksList'); if (!box) return;
    box.textContent = 'بنجيب المهام…';
    var r = await api('/api/tasks', { action: 'list' });
    var tasks = (r && Array.isArray(r.tasks)) ? r.tasks : [];
    box.innerHTML = '';
    if (!tasks.length) { box.textContent = 'مفيش مهام لسه.'; return; }
    tasks.forEach(function (t) {
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:8px;align-items:center;margin:6px 0';
      var cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!t.done;
      cb.onchange = async function () { await api('/api/tasks', { action: 'toggle', id: t.id }); loadTasks(); };
      var span = document.createElement('span');
      span.textContent = t.title + (t.due ? ' — ' + String(t.due).replace('T', ' ').slice(0, 16) : '');
      span.style.flex = '1'; if (t.done) span.style.textDecoration = 'line-through';
      var del = document.createElement('button'); del.textContent = '🗑️'; del.className = 'iconbtn';
      del.onclick = async function () { await api('/api/tasks', { action: 'delete', id: t.id }); loadTasks(); };
      row.appendChild(cb); row.appendChild(span); row.appendChild(del); box.appendChild(row);
    });
  }
  function bindTasks() {
    var add = $('taskAdd');
    if (add) add.onclick = async function () {
      var title = (($('taskTitle') || {}).value || '').trim();
      if (!title) return;
      var r = await api('/api/tasks', { action: 'add', title: title, due: ($('taskDue') || {}).value || null });
      if (r && r.ok) { $('taskTitle').value = ''; loadTasks(); }
      else say('⚠️ إضافة المهمة فشلت: ' + ((r && r.error) || ''));
    };
    var close = $('tasksClose'); if (close) close.onclick = function () { hide('tasksPanel'); };
  }

  // ---------- Vault (YouTube link) ----------
  async function renderVault() {
    var box = $('vaultList'); if (!box) return;
    box.textContent = 'بنشوف حالة الربط…';
    var r = await api('/api/deploy', { action: 'google_status' });
    if (!r || !r.ok) { box.textContent = '⚠️ ' + ((r && r.error) || 'فحص الربط فشل'); return; }
    box.innerHTML = [
      (r.linked ? '🟢' : '⚪') + ' يوتيوب/جوجل: ' + (r.linked ? 'مربوط' : 'مش مربوط — دوس «ربط يوتيوب» ووافق مرة واحدة'),
      (r.clientReady ? '🟢' : '⚪') + ' عميل جوجل: ' + (r.clientReady ? 'جاهز' : 'ناقص إعداد من تيفا'),
      (r.gmailAppPassword ? '🟢' : '⚪') + ' Gmail: ' + (r.gmailAppPassword ? 'مربوط بكلمة مرور تطبيقات' : 'مش مربوط')
    ].join('<br>');
  }
  function bindVault() {
    var yt = $('ytAuthBtn');
    if (yt) yt.onclick = async function () {
      var box = $('vaultList');
      var r = await api('/api/deploy', { action: 'youtube_auth_url' });
      if (r && r.ok && r.url) {
        if (box) box.innerHTML = 'بنودّيك لصفحة موافقة جوجل… لو ما اتحركتش دوس: <a href="' + esc(r.url) + '">🔗 افتح موافقة جوجل</a>';
        setTimeout(function () { try { window.location.assign(r.url); } catch (e) {} }, 400);
      } else if (box) box.textContent = '⚠️ ' + ((r && r.error) || 'رابط الموافقة فشل');
    };
    var close = $('vaultClose'); if (close) close.onclick = function () { hide('vaultPanel'); };
  }

  // ---------- Search: ask about page ----------
  function bindAskPage() {
    var b = $('askPage'); if (!b) return;
    b.onclick = function () {
      var out = $('searchOut');
      var link = out ? out.querySelector('a') : null;
      var q = (($('searchQ') || {}).value || '').trim();
      var target = (link && link.href) || q;
      hide('searchPanel');
      sendText('اقرأ الصفحة دي واشرحهالي ببساطة: ' + target);
    };
  }

  // ---------- Video studio ----------
  function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
    var words = String(text || '').split(/\s+/).filter(Boolean);
    var lines = [], line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
      else line = test;
    });
    if (line) lines.push(line);
    lines = lines.slice(0, maxLines || 4);
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    return lines.length;
  }
  function b64ToBuf(b64) {
    var bin = atob(String(b64 || '').replace(/^data:[^,]+,/, ''));
    var buf = new ArrayBuffer(bin.length); var v = new Uint8Array(buf);
    for (var i = 0; i < bin.length; i++) v[i] = bin.charCodeAt(i);
    return buf;
  }
  function dlBlob(name, blob) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 4000);
  }
  async function buildVideo() {
    var prog = $('vidProg'), canvas = $('vidCanvas');
    var topic = (($('vidTopic') || {}).value || '').trim();
    var title = (($('vidTitle') || {}).value || '').trim() || topic;
    if (!topic) { prog.textContent = 'اكتب موضوع القصة الأول.'; return; }
    var go = $('vidGo'); if (go) go.disabled = true;
    try {
      prog.textContent = '✍️ بكتب السكريبت…';
      var chat = await api('/api/chat', { messages: [{ role: 'user', content: 'اكتب سكريبت فيديو قصصي مصري قصير (60 ثانية) عن: ' + topic + '\nقسّمه 6 مشاهد بالضبط. كل مشهد سطر واحد بصيغة: وصف بصري للمشهد | سطر التعليق الصوتي بصوت راوية (جملة قصيرة). أول مشهد هو الحادثة نفسها، وآخر سطر سؤال للتعليقات. من غير عناوين أو ترقيم.' }], stream: false });
      var reply = (chat && (chat.reply || chat.text)) || '';
      var scenes = reply.split('\n').map(function (l) { return l.trim(); }).filter(function (l) { return l.indexOf('|') > 0; }).slice(0, 6).map(function (l) {
        var parts = l.split('|'); return { visual: parts[0].trim(), line: parts.slice(1).join('|').trim() };
      }).filter(function (s) { return s.line; });
      if (!scenes.length) {
        var sents = reply.split(/[.。!؟?\n]+/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 6);
        scenes = sents.map(function (s) { return { visual: topic, line: s }; });
      }
      if (!scenes.length) { prog.textContent = '⚠️ السكريبت ما رجعش — جرّب موضوع أوضح.'; return; }
      prog.textContent = '🎨 بولّد صور المشاهد (' + scenes.length + ')…';
      for (var i = 0; i < scenes.length; i++) {
        var im = await api('/api/search', { action: 'image_gen', prompt: 'Egyptian story scene, same characters, cinematic: ' + scenes[i].visual, preset: '9:16' });
        scenes[i].imgUrl = (im && im.ok && im.url) || '';
        prog.textContent = '🎨 صورة ' + (i + 1) + '/' + scenes.length + (scenes[i].imgUrl ? ' ✓' : ' (هتتعمل خلفية ملونة)');
      }
      prog.textContent = '🎙️ بسجّل الصوت (نورة/عائشة)…';
      var AC = window.AudioContext || window.webkitAudioContext;
      var actx = AC ? new AC() : null;
      for (var j = 0; j < scenes.length; j++) {
        var voice = scenes[j].line.length <= 45 ? 'aisha' : 'noura';
        var tts = await api('/api/transcribe', { action: 'tts', text: scenes[j].line, voice: voice });
        scenes[j].dur = 4;
        if (tts && tts.ok && tts.audio && actx) {
          try { scenes[j].buf = await actx.decodeAudioData(b64ToBuf(tts.audio)); scenes[j].dur = Math.max(2, scenes[j].buf.duration + 0.3); } catch (e) {}
        }
        prog.textContent = '🎙️ صوت ' + (j + 1) + '/' + scenes.length + (scenes[j].buf ? ' ✓' : ' (من غير صوت للمشهد ده)');
      }
      // SRT
      var tcur = 0, srt = '';
      function ts(s) { var m = Math.floor(s / 60), ss = (s % 60).toFixed(3).padStart(6, '0'); return '00:' + String(m).padStart(2, '0') + ':' + ss.replace('.', ','); }
      scenes.forEach(function (s, i) { srt += (i + 1) + '\n' + ts(tcur) + ' --> ' + ts(tcur + s.dur) + '\n' + s.line + '\n\n'; tcur += s.dur; });
      dlBlob('batatas_video.srt', new Blob([srt], { type: 'text/plain;charset=utf-8' }));
      if (!canvas || !canvas.captureStream || typeof MediaRecorder === 'undefined') {
        prog.textContent = '✅ السكريبت والترجمة نزلوا. المتصفح ده ما بيدعمش تسجيل الفيديو — الصور والصوت جاهزين في الشات للتجميع.';
        say('🎬 جهزت سكريبت وترجمة «' + title + '» (' + scenes.length + ' مشاهد) — مسودة للمراجعة، التقييم النهائي عند أميليا.');
        return;
      }
      prog.textContent = '🎬 بجمّع الفيديو…';
      var ctx = canvas.getContext('2d');
      var imgs = await Promise.all(scenes.map(function (s) {
        return new Promise(function (res) {
          if (!s.imgUrl) return res(null);
          var settled = false;
          var done = function (v) { if (!settled) { settled = true; res(v); } };
          setTimeout(function () { done(null); }, 4000);
          var im = new Image(); im.crossOrigin = 'anonymous';
          im.onload = function () { done(im); }; im.onerror = function () { done(null); };
          im.src = s.imgUrl;
        });
      }));
      var stream = canvas.captureStream(30);
      var dest = null;
      if (actx) {
        dest = actx.createMediaStreamDestination();
        dest.stream.getAudioTracks().forEach(function (tr) { stream.addTrack(tr); });
      }
      var rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm' });
      var chunks = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      var done = new Promise(function (res) { rec.onstop = res; });
      rec.start(250);
      for (var k = 0; k < scenes.length; k++) {
        var s = scenes[k], img = imgs[k];
        var startAt = actx ? actx.currentTime : 0;
        if (s.buf && actx && dest) {
          var src = actx.createBufferSource(); src.buffer = s.buf;
          var g = actx.createGain(); g.gain.value = 1;
          src.connect(g); g.connect(dest); src.start();
        }
        var t0 = performance.now();
        await new Promise(function (res) {
          (function frame() {
            var el = (performance.now() - t0) / 1000;
            var p = Math.min(1, el / s.dur);
            ctx.fillStyle = '#0f1420'; ctx.fillRect(0, 0, 720, 1280);
            if (img) {
              var sc = Math.max(720 / img.width, 1280 / img.height) * (1 + 0.08 * p);
              var w = img.width * sc, h = img.height * sc;
              ctx.drawImage(img, (720 - w) / 2, (1280 - h) / 2, w, h);
            } else {
              var gr = ctx.createLinearGradient(0, 0, 0, 1280);
              gr.addColorStop(0, '#1b1e3a'); gr.addColorStop(1, '#0f1420');
              ctx.fillStyle = gr; ctx.fillRect(0, 0, 720, 1280);
            }
            ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, 720, 120);
            ctx.fillStyle = '#ffc83c'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
            wrapText(ctx, title, 360, 58, 660, 40, 2);
            ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 1010, 720, 270);
            ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif';
            wrapText(ctx, s.line, 360, 1080, 640, 52, 4);
            if (el < s.dur) requestAnimationFrame(frame); else res();
          })();
        });
        prog.textContent = '🎬 مشهد ' + (k + 1) + '/' + scenes.length + ' اتجمّع';
      }
      rec.stop(); await done;
      dlBlob('batatas_video.webm', new Blob(chunks, { type: 'video/webm' }));
      prog.textContent = '✅ الفيديو نزل (WebM 720×1280 + ترجمة SRT) — مسودة، التقييم النهائي عند أميليا قبل أي نشر.';
      say('🎬 عملت فيديو مسودة «' + title + '»: ' + scenes.length + ' مشاهد بصوت وصور وترجمة محروقة — نزل عندك، والتقييم النهائي عند أميليا.');
    } catch (e) {
      prog.textContent = '⚠️ حصل خطأ: ' + String((e && e.message) || e).slice(0, 160);
    } finally { if (go) go.disabled = false; }
  }
  function bindVid() {
    var go = $('vidGo'); if (go) go.onclick = buildVideo;
    var close = $('vidClose'); if (close) close.onclick = function () { hide('vidPanel'); };
  }

  // ---------- Upload chips ----------
  function pickFile(accept, onFile) {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept;
    inp.onchange = function () { if (inp.files && inp.files[0]) onFile(inp.files[0]); };
    inp.click();
  }
  function fileToB64(f) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result)); };
      fr.onerror = rej;
      fr.readAsDataURL(f);
    });
  }

  // ---------- Install prompt ----------
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferredInstall = e;
    var b = $('installBtn'); if (b) b.style.display = '';
  });

  // ---------- Chip router ----------
  var CHIPS = {
    ghChip: function () { show('ghPanel'); },
    imgChip: function () { show('imgPanel'); },
    hubChip: function () { show('hubPanel'); loadHub(); },
    gmailChip: function () { show('gmailPanel'); loadGmail(); },
    memChip: function () { show('memPanel'); loadMem(); },
    tasksChip: function () { show('tasksPanel'); loadTasks(); },
    deployChip: function () { if (!openDrawerPanel(['نشر موقع', 'النشر', 'نشر'])) openTools('srv'); },
    studioBtn: function () { openTools('vid'); },
    editSiteBtn: function () {
      try { if (typeof siteMode !== 'undefined' && !siteMode) { var sc = document.querySelector('[data-mode="site"]'); if (sc) sc.click(); } } catch (e) {}
      var inp = $('input'); if (inp) { inp.value = 'عدّل موقعي: '; inp.focus(); }
    },
    ytBtn: function () { show('vaultPanel'); renderVault(); },
    vidStudioBtn: function () { show('vidPanel'); },
    agnesBtn: function () {
      show('vidPanel');
      var p = $('vidProg');
      if (p) p.textContent = '🎞️ حركة Agnes: جهّز المشاهد والصور هنا، وحرّكها من Flow/Agnes بنافذة مصرح بها — الصرف بقرار تيفا.';
    },
    upImgBtn: function () {
      pickFile('image/*', async function (f) {
        say('🖼️ بحلّل الصورة…');
        var dataUrl = await fileToB64(f);
        var r = await api('/api/vision', { image: dataUrl, prompt: 'اوصف الصورة دي بالتفصيل بالعربية: إيه اللي فيها، النصوص الظاهرة، والألوان والعناصر المهمة.' });
        say(r && (r.reply || r.text) ? '🖼️ ' + (r.reply || r.text) : '⚠️ تحليل الصورة فشل: ' + ((r && r.error) || ''));
      });
    },
    upAudBtn: function () {
      pickFile('audio/*', async function (f) {
        say('🎙️ بفرّغ الصوت…');
        var dataUrl = await fileToB64(f);
        var r = await api('/api/transcribe', { action: 'hear', audio: String(dataUrl).split(',')[1] || '', mime: f.type || 'audio/mpeg' });
        say(r && r.ok ? '🎙️ التفريغ: ' + (r.text || '') + (r.understanding ? '\nالفهم: ' + r.understanding : '') : '⚠️ التفريغ فشل: ' + ((r && r.error) || ''));
      });
    },
    installBtn: async function () {
      if (deferredInstall) { deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch (e) {} deferredInstall = null; }
      else say('📲 التثبيت من قائمة المتصفح: «إضافة إلى الشاشة الرئيسية».');
    },
    vaultBtn: function () {
      if (!openDrawerPanel(['الخزنة الآمنة', 'خزنة'])) {
        var v = $('ta21vault'); if (v) v.classList.add('open');
      }
    }
  };
  document.addEventListener('click', function (e) {
    var c = e.target && e.target.closest ? e.target.closest('.chip') : null;
    if (!c || !c.id) return;
    var fn = CHIPS[c.id];
    if (fn) { e.stopPropagation(); e.preventDefault(); fn(); }
  }, true);

  function init() {
    bindGh(); bindImg(); bindHub(); bindGmail(); bindMem(); bindTasks(); bindVault(); bindAskPage(); bindVid();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.__ta69 = { mark: MARK, loadHub: loadHub, loadGmail: loadGmail, loadMem: loadMem, loadTasks: loadTasks, renderVault: renderVault, buildVideo: buildVideo, chips: Object.keys(CHIPS) };
})();
