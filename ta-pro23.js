// ta-extras-v1 — content manager, automation, scripts, sentiment, SEO, error log,
// stories DB, analytics/GA4/GTM, social panels, notifications, API tester,
// publish queue, channel numbers, weekly report, API registry, service health,
// telegram, localize, pipeline (Teva lists 2026-12-15 23:46-23:54 Cairo).
(function () {
  'use strict';
  function tok() { try { return localStorage.getItem('zx_token') || localStorage.getItem('ta_token') || sessionStorage.getItem('ta_token') || ''; } catch (e) { return ''; } }
  // ta-authfix-v1: 401 -> in-place re-login (panel inputs untouched), then retry once
  var _reloginP = null;
  function relogin() {
    if (_reloginP) return _reloginP;
    _reloginP = new Promise(function (resolve) {
      var wrap = el('div', 'ta22panel open'); wrap.style.zIndex = '9999';
      var card = el('div', 'ta22card');
      card.appendChild(el('h3', null, '🔐 سجّل دخولك تاني'));
      card.appendChild(el('p', null, 'جلستك انتهت — سجّل دخولك هنا وهنكمل من مكانك، واللي كتبته محفوظ.'));
      var ph = el('input'); ph.placeholder = 'رقم الموبايل'; ph.dir = 'ltr'; ph.inputMode = 'tel';
      try { ph.value = localStorage.getItem('zx_phone') || ''; } catch (e) {}
      var pn = el('input'); pn.placeholder = 'الرقم السري'; pn.type = 'password'; pn.dir = 'ltr'; pn.inputMode = 'numeric';
      var msg = el('p', 'ta22bad', '');
      var row = el('div', 'ta22row');
      var go = el('button', 'ta22btn primary', 'دخول');
      var cancel = el('button', 'ta22btn', 'إلغاء');
      function done(v) { wrap.remove(); _reloginP = null; resolve(v); }
      cancel.onclick = function () { done(false); };
      go.onclick = async function () {
        go.disabled = true; msg.textContent = 'بنحاول…';
        try {
          var r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: ph.value.trim(), pin: pn.value.trim() }) });
          var j = await r.json().catch(function () { return {}; });
          if (j && j.ok && j.token) {
            try { localStorage.setItem('zx_token', j.token); localStorage.setItem('ta_token', j.token); localStorage.setItem('zx_phone', ph.value.trim()); } catch (e) {}
            done(true);
          } else { msg.textContent = (j && j.error) || 'الدخول فشل — راجع الرقم والرمز'; go.disabled = false; }
        } catch (e) { msg.textContent = 'مشكلة اتصال — جرّب تاني'; go.disabled = false; }
      };
      row.appendChild(go); row.appendChild(cancel);
      card.appendChild(ph); card.appendChild(pn); card.appendChild(msg); card.appendChild(row);
      wrap.appendChild(card); document.body.appendChild(wrap);
      setTimeout(function () { (ph.value ? pn : ph).focus(); }, 50);
    });
    return _reloginP;
  }
  window.__taRelogin = relogin;
  async function api(path, body, _retried) {
    var r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) });
    var j = await r.json().catch(function () { return {}; });
    if (r.status === 401 && !_retried) {
      var ok = await relogin();
      if (ok) return api(path, body, true);
      j.error = 'سجّل دخولك تاني عشان تكمل — اللي كتبته محفوظ في مكانه';
    }
    return j;
  }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function makePanel(id, title) {
    var wrap = el('div', 'ta22panel'); wrap.id = id;
    var card = el('div', 'ta22card');
    var head = el('div', 'ta22row'); var h = el('h3', null, title); h.style.flex = '1';
    var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { wrap.classList.remove('open'); };
    head.appendChild(h); head.appendChild(x);
    var body = el('div'); body.id = id + 'Body';
    card.appendChild(head); card.appendChild(body); wrap.appendChild(card);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.classList.remove('open'); });
    document.body.appendChild(wrap);
    return { wrap: wrap, body: body };
  }
  function copyBtn(text, label) { var b = el('button', 'ta22btn', label || '📋 نسخ'); b.onclick = function () { try { navigator.clipboard.writeText(text); b.textContent = '✓ اتنسخ'; } catch (e) {} }; return b; }
  function errP(b, r) { b.appendChild(el('p', 'ta22bad', (r && r.error) || 'فشل — جرّب تاني')); }

  // ---------- error capture (own Sentry-equivalent) ----------
  var errQ = [];
  try { errQ = JSON.parse(localStorage.getItem('ta_errq') || '[]'); } catch (e) { errQ = []; }
  function queueErr(e) { errQ.unshift(e); errQ = errQ.slice(0, 50); try { localStorage.setItem('ta_errq', JSON.stringify(errQ)); } catch (x) {} }
  window.addEventListener('error', function (ev) { queueErr({ message: String(ev.message || 'خطأ').slice(0, 300), source: String(ev.filename || '') + ':' + (ev.lineno || ''), page: location.pathname, stack: ev.error && ev.error.stack ? String(ev.error.stack).slice(0, 600) : '' }); });
  window.addEventListener('unhandledrejection', function (ev) { queueErr({ message: 'وعد مرفوض: ' + String(ev.reason && ev.reason.message || ev.reason || '').slice(0, 250), source: 'promise', page: location.pathname }); });
  var _fetch = window.fetch;
  window.fetch = function () {
    var args = arguments;
    return _fetch.apply(this, args).then(function (r) {
      try { if (r && r.status >= 500 && String(args[0]).indexOf('/api/') >= 0) queueErr({ message: 'API ' + r.status + ' ' + String(args[0]).slice(0, 80), source: 'api', page: location.pathname }); } catch (e) {}
      return r;
    });
  };
  async function flushErrors() {
    if (!errQ.length || !tok()) return;
    var batch = errQ.slice(0, 20);
    var r = await api('/api/search', { action: 'errors_put', errors: batch }).catch(function () { return null; });
    if (r && r.ok) { errQ = errQ.slice(batch.length); try { localStorage.setItem('ta_errq', JSON.stringify(errQ)); } catch (e) {} }
  }
  setInterval(flushErrors, 30000); setTimeout(flushErrors, 4000);

  var cmP = makePanel('ta23content', '🗂️ إدارة المحتوى');
  var auP = makePanel('ta23auto', '🤖 الأتمتة');
  var scP = makePanel('ta23scripts', '▶️ سكربتات محفوظة');
  var seP = makePanel('ta23sentiment', '💬 تحليل مشاعر التعليقات');
  var soP = makePanel('ta23seo', '🔍 محلل العناوين');
  var erP = makePanel('ta23errors', '🐞 سجل الأخطاء');
  var stP = makePanel('ta23stories', '📚 قاعدة القصص');
  var anP = makePanel('ta23analytics', '📈 أداء القناة وGA4');
  var so2P = makePanel('ta23social', '📱 نشر اجتماعي');
  var ntP = makePanel('ta23notify', '🔔 الإشعارات');
  var atP = makePanel('ta23apitest', '🧪 مختبر APIs');
  var pqP = makePanel('ta23pubqueue', '🗓️ جدولة النشر');
  var nmP = makePanel('ta23numbers', '🔢 أرقام القناة');
  var rgP = makePanel('ta23registry', '🧾 سجل الخدمات');
  var tgP = makePanel('ta23telegram', '✈️ تيليجرام');
  var loP = makePanel('ta23localize', '🌐 نسخ بلغات تانية');
  var plP = makePanel('ta23pipeline', '🏭 خط إنتاج تلقائي');
  var lvP = makePanel('ta23live', '🔴 بث مباشر');

  // ---------- content manager ----------
  async function renderContent() {
    var b = cmP.body; b.innerHTML = '<p>بنحمّل ملفات الغرفة…</p>';
    var r = await api('/api/search', { action: 'content_list' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    var q = el('input'); q.placeholder = 'ابحث باسم الملف أو المجلد…';
    var list = el('div');
    function draw(files) {
      list.innerHTML = '';
      var byFolder = {};
      files.forEach(function (f) { (byFolder[f.folder] = byFolder[f.folder] || []).push(f); });
      Object.keys(byFolder).sort().forEach(function (fo) {
        list.appendChild(el('strong', null, '📁 ' + fo + ' (' + byFolder[fo].length + ')'));
        byFolder[fo].slice(0, 30).forEach(function (f) {
          var c = el('div', 'ta22item');
          c.appendChild(el('div', null, f.name + ' — ' + Math.round((f.size || 0) / 1024) + 'KB'));
          var row = el('div', 'ta22row');
          var pv = el('button', 'ta22btn', '👁️ معاينة'); pv.onclick = async function () {
            var p = await api('/api/search', { action: 'content_preview', name: f.name });
            if (p && p.ok && p.kind === 'image') { var im = el('img'); im.src = p.url; im.style.maxWidth = '100%'; c.appendChild(im); }
            else if (p && p.ok) c.appendChild(el('p', null, String(p.text || '').slice(0, 1500)));
            else errP(c, p);
          };
          var rn = el('button', 'ta22btn', '✏️ اسم جديد'); rn.onclick = async function () {
            var nn = prompt('الاسم الجديد:', f.name); if (!nn) return;
            var rr = await api('/api/search', { action: 'content_rename', name: f.name, newName: nn });
            if (rr && rr.ok) { c.appendChild(el('p', 'ta22ok', rr.note)); renderContent(); } else errP(c, rr);
          };
          row.appendChild(pv); row.appendChild(rn); row.appendChild(copyBtn(f.url, '🔗 الرابط'));
          if (f.own) { var del = el('button', 'ta22btn danger', '🗑️ حذف'); del.onclick = async function () { if (!confirm('احذف ' + f.name + '؟')) return; var d = await api('/api/search', { action: 'content_delete', name: f.name }); if (d && d.ok) renderContent(); else errP(c, d); }; row.appendChild(del); }
          c.appendChild(row); list.appendChild(c);
        });
      });
      if (!files.length) list.appendChild(el('p', null, 'مفيش ملفات مطابقة.'));
    }
    q.oninput = async function () { var rr = await api('/api/search', { action: 'content_list', q: q.value }); if (rr && rr.ok) draw(rr.files); };
    b.appendChild(q); b.appendChild(list); draw(r.files);
  }

  // ---------- automation ----------
  async function renderAuto() {
    var b = auP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'auto_get' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    b.appendChild(el('p', null, 'أتمتات مجدولة بتتنفذ مع كرون السيرفر (8:00 و18:30 و19:00 القاهرة) أو بزرار «شغّل المستحق». تذكير النشر 18:30 شغال افتراضيًا.'));
    var list = el('div');
    function draw(schedules) {
      list.innerHTML = '';
      schedules.forEach(function (sc, i) {
        var c = el('div', 'ta22item');
        c.appendChild(el('div', null, sc.title + ' — ' + sc.type + ' — الساعة ' + sc.hour + ':00 القاهرة'));
        var row = el('div', 'ta22row');
        var tg = el('button', 'ta22btn', sc.enabled ? '⏸️ وقّف' : '▶️ شغّل');
        tg.onclick = async function () { schedules[i].enabled = !schedules[i].enabled; var rr = await api('/api/search', { action: 'auto_put', schedules: schedules }); if (rr && rr.ok) draw(rr.schedules); };
        var run = el('button', 'ta22btn', '⚡ شغّل دلوقتي');
        run.onclick = async function () { var rr = await api('/api/search', { action: 'auto_run', forceId: sc.id }); c.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? 'اتنفذت: ' + JSON.stringify(rr.ran) : (rr && rr.error) || 'فشل')); };
        row.appendChild(tg); row.appendChild(run); c.appendChild(row); list.appendChild(c);
      });
    }
    draw(r.schedules || []);
    var type = el('select'); [['hub_summary', 'ملخص الغرفة'], ['translate_batch', 'ترجمة دفعات'], ['content_pack', 'حزمة محتوى'], ['competitor_scan', 'مسح منافسين']].forEach(function (t) { var o = el('option', null, t[1]); o.value = t[0]; type.appendChild(o); });
    var title = el('input'); title.placeholder = 'اسم الأتمتة';
    var hour = el('input'); hour.type = 'number'; hour.min = '0'; hour.max = '23'; hour.value = '8'; hour.placeholder = 'الساعة (القاهرة)';
    var input = el('textarea'); input.placeholder = 'النص/الموضوع (للترجمة أو الحزمة أو المسح)';
    var add = el('button', 'ta22btn primary', '➕ أضف أتمتة');
    add.onclick = async function () {
      var cur = (await api('/api/search', { action: 'auto_get' })).schedules || [];
      cur.push({ type: type.value, title: title.value || type.value, hour: +hour.value, input: input.value, enabled: true });
      var rr = await api('/api/search', { action: 'auto_put', schedules: cur });
      if (rr && rr.ok) draw(rr.schedules); else errP(b, rr);
    };
    var runDue = el('button', 'ta22btn', '⚡ شغّل المستحق دلوقتي');
    runDue.onclick = async function () { var rr = await api('/api/search', { action: 'auto_run' }); b.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? 'اتنفذ ' + (Array.isArray(rr.ran) ? rr.ran.length : 0) + ' أتمتة' : (rr && rr.error) || 'فشل')); };
    b.appendChild(list); b.appendChild(el('strong', null, 'أتمتة جديدة')); b.appendChild(type); b.appendChild(title); b.appendChild(hour); b.appendChild(input); b.appendChild(add); b.appendChild(runDue);
  }

  // ---------- saved scripts ----------
  var pyodideReady = null;
  function loadPyodide() {
    if (pyodideReady) return pyodideReady;
    pyodideReady = new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
      sc.onload = function () { window.loadPyodide().then(res).catch(rej); }; sc.onerror = rej;
      document.head.appendChild(sc);
    });
    return pyodideReady;
  }
  async function runScript(script) {
    var out = [];
    if (script.lang === 'python') {
      var py = await loadPyodide();
      py.setStdout({ batched: function (t) { out.push(t); } });
      py.setStderr({ batched: function (t) { out.push(t); } });
      await py.runPythonAsync(script.code);
    } else {
      var logs = [];
      var fn = new Function('console', script.code);
      fn({ log: function () { logs.push([].map.call(arguments, String).join(' ')); } });
      out = logs;
    }
    return out.join('\n') || '(مفيش مخرجات)';
  }
  async function renderScripts() {
    var b = scP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'scripts_get' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    var list = el('div');
    function draw(scripts) {
      list.innerHTML = '';
      scripts.forEach(function (sc) {
        var c = el('div', 'ta22item');
        c.appendChild(el('div', null, sc.name + ' (' + (sc.lang === 'python' ? 'Python' : 'JavaScript') + ')'));
        var out = el('p');
        var row = el('div', 'ta22row');
        var run = el('button', 'ta22btn primary', '▶️ شغّل');
        run.onclick = async function () {
          out.textContent = 'بيشتغل…';
          try { var res = await runScript(sc); out.textContent = res; await api('/api/search', { action: 'scripts_log', script: sc, output: res, ok: true }); }
          catch (e) { out.textContent = 'خطأ: ' + e.message; await api('/api/search', { action: 'scripts_log', script: sc, output: String(e.message), ok: false }); }
        };
        var del = el('button', 'ta22btn danger', '🗑️');
        del.onclick = async function () { var rr = await api('/api/search', { action: 'scripts_put', deleteId: sc.id }); if (rr && rr.ok) draw(rr.scripts); };
        row.appendChild(run); row.appendChild(del); c.appendChild(row); c.appendChild(out); list.appendChild(c);
      });
    }
    draw(Array.isArray(r.scripts) ? r.scripts : []);
    var name = el('input'); name.placeholder = 'اسم السكربت';
    var lang = el('select'); [['javascript', 'JavaScript'], ['python', 'Python']].forEach(function (t) { var o = el('option', null, t[1]); o.value = t[0]; lang.appendChild(o); });
    var code = el('textarea'); code.placeholder = 'الكود هنا…'; code.style.minHeight = '120px'; code.dir = 'ltr';
    var save = el('button', 'ta22btn primary', '💾 احفظ السكربت');
    save.onclick = async function () { var rr = await api('/api/search', { action: 'scripts_put', script: { name: name.value, lang: lang.value, code: code.value } }); if (rr && rr.ok) draw(Array.isArray(rr.scripts) ? rr.scripts : []); else errP(b, rr); };
    b.appendChild(list); b.appendChild(el('strong', null, 'سكربت جديد')); b.appendChild(name); b.appendChild(lang); b.appendChild(code); b.appendChild(save);
    if (r.logs && r.logs.length) { b.appendChild(el('strong', null, 'آخر التشغيلات')); r.logs.slice(0, 5).forEach(function (l) { b.appendChild(el('p', null, (l.ok ? '✓ ' : '✗ ') + l.name + ' — ' + String(l.output || '').slice(0, 120))); }); }
  }

  // ---------- sentiment ----------
  function renderSentiment() {
    var b = seP.body; b.innerHTML = '';
    b.appendChild(el('p', null, 'الصق التعليقات (كل تعليق في سطر) أو حط رابط فيديو يوتيوب وأنا أجيب تعليقاته.'));
    var url = el('input'); url.placeholder = 'رابط يوتيوب (اختياري)'; url.dir = 'ltr';
    var txt = el('textarea'); txt.placeholder = 'التعليقات هنا…'; txt.style.minHeight = '120px';
    var go = el('button', 'ta22btn primary', '💬 حلّل المشاعر');
    var out = el('div');
    go.onclick = async function () {
      out.innerHTML = '<p>بنحلّل…</p>';
      var r = await api('/api/search', { action: 'sentiment', comments: txt.value, url: url.value });
      out.innerHTML = '';
      if (!r || !r.ok) return errP(out, r);
      out.appendChild(el('p', 'ta22ok', 'إجمالي ' + r.total + ' تعليق — إيجابي ' + r.positive + '، سلبي ' + r.negative + '، أسئلة ' + r.questions + '، محايد ' + r.neutral));
      out.appendChild(el('p', null, r.summary || ''));
      (r.themes || []).forEach(function (t) { out.appendChild(el('p', null, '• ' + t.theme + ' (' + t.count + ') — ' + t.example)); });
      (r.replies || []).forEach(function (rp) { var c = el('div', 'ta22item'); c.appendChild(el('div', null, rp.for + ': ' + rp.reply)); c.appendChild(copyBtn(rp.reply)); out.appendChild(c); });
    };
    b.appendChild(url); b.appendChild(txt); b.appendChild(go); b.appendChild(out);
  }

  // ---------- SEO ----------
  function renderSeo() {
    var b = soP.body; b.innerHTML = '';
    var topic = el('input'); topic.placeholder = 'موضوع القصة (مثال: ولد باع كشكوله)';
    var go = el('button', 'ta22btn primary', '🔍 حلّل');
    var out = el('div');
    go.onclick = async function () {
      out.innerHTML = '<p>بندور على المنافسين ونحلل…</p>';
      var r = await api('/api/search', { action: 'seo_analyze', topic: topic.value });
      out.innerHTML = '';
      if (!r || !r.ok) return errP(out, r);
      out.appendChild(el('p', null, r.summary || ''));
      out.appendChild(el('strong', null, 'كلمات مفتاحية: ' + (r.keywords || []).join('، ')));
      (r.titles || []).forEach(function (t) { var c = el('div', 'ta22item'); c.appendChild(el('div', null, t.score + '/10 — ' + t.title)); c.appendChild(el('p', null, t.why)); c.appendChild(copyBtn(t.title)); out.appendChild(c); });
      out.appendChild(el('strong', null, 'عناوين منافسين')); (r.competitors || []).slice(0, 6).forEach(function (c) { out.appendChild(el('p', null, '• ' + c.title + ' (' + c.views + ')')); });
      if (r.avoid && r.avoid.length) out.appendChild(el('p', null, 'اتجنّب: ' + r.avoid.join('، ')));
    };
    b.appendChild(topic); b.appendChild(go); b.appendChild(out);
  }

  // ---------- errors ----------
  async function renderErrors() {
    var b = erP.body; b.innerHTML = '<p>بنحمّل…</p>';
    await flushErrors();
    var r = await api('/api/search', { action: 'errors_get' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    if (!r.errors.length) { b.appendChild(el('p', 'ta22ok', '✓ مفيش أخطاء مسجلة.')); return; }
    r.errors.forEach(function (e) { var c = el('div', 'ta22item'); c.appendChild(el('div', null, e.message)); c.appendChild(el('p', null, (e.at || '').slice(0, 19).replace('T', ' ') + ' — ' + (e.source || '') + ' — ' + (e.page || ''))); b.appendChild(c); });
  }

  // ---------- stories ----------
  var ST_LABEL = { idea: '💡 فكرة', script: '✍️ سكربت', voice: '🎙️ صوت', motion: '🎬 حركة', published: '✅ منشورة' };
  async function renderStories() {
    var b = stP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'stories_get' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    var q = el('input'); q.placeholder = 'ابحث في القصص…';
    var list = el('div');
    function draw(stories) {
      list.innerHTML = '';
      stories.forEach(function (st) {
        var c = el('div', 'ta22item');
        var v = st.viewsLog && st.viewsLog.length ? st.viewsLog[st.viewsLog.length - 1].views : 0;
        c.appendChild(el('div', null, st.title + ' — ' + (ST_LABEL[st.status] || st.status) + ' — مشاهدات: ' + v));
        if (st.ratings && st.ratings.final != null) c.appendChild(el('p', null, 'التقييم النهائي: ' + st.ratings.final + '/10'));
        var row = el('div', 'ta22row');
        var edit = el('button', 'ta22btn', '✏️ عدّل'); edit.onclick = function () { storyForm(st); };
        var del = el('button', 'ta22btn danger', '🗑️'); del.onclick = async function () { if (!confirm('احذف القصة؟')) return; var rr = await api('/api/search', { action: 'stories_put', deleteId: st.id }); if (rr && rr.ok) draw(rr.stories); };
        row.appendChild(edit); row.appendChild(del); c.appendChild(row); list.appendChild(c);
      });
      if (!stories.length) list.appendChild(el('p', null, 'مفيش قصص لسه — ضيف أول فكرة تحت.'));
    }
    var form = el('div');
    function storyForm(st) {
      form.innerHTML = '';
      st = st || { ratings: {}, links: {} };
      var title = el('input'); title.placeholder = 'عنوان القصة'; title.value = st.title || '';
      var script = el('textarea'); script.placeholder = 'السكريبت…'; script.value = st.script || ''; script.style.minHeight = '100px';
      var status = el('select'); Object.keys(ST_LABEL).forEach(function (k) { var o = el('option', null, ST_LABEL[k]); o.value = k; if (st.status === k) o.selected = true; status.appendChild(o); });
      var rating = el('input'); rating.type = 'number'; rating.step = '0.5'; rating.min = '0'; rating.max = '10'; rating.placeholder = 'التقييم النهائي /10'; rating.value = st.ratings && st.ratings.final != null ? st.ratings.final : '';
      var yt = el('input'); yt.placeholder = 'رابط يوتيوب'; yt.value = st.links && st.links.youtube || ''; yt.dir = 'ltr';
      var views = el('input'); views.type = 'number'; views.placeholder = 'مشاهدات النهاردة';
      var target = el('input'); target.type = 'date'; target.value = st.targetDate || '';
      var save = el('button', 'ta22btn primary', '💾 احفظ');
      save.onclick = async function () {
        var viewsLog = (st.viewsLog || []).slice();
        if (views.value) viewsLog.push({ at: new Date().toISOString().slice(0, 10), views: +views.value });
        var rr = await api('/api/search', { action: 'stories_put', story: { id: st.id, title: title.value, script: script.value, status: status.value, ratings: { final: rating.value === '' ? null : +rating.value }, links: { youtube: yt.value }, viewsLog: viewsLog, targetDate: target.value } });
        if (rr && rr.ok) { form.innerHTML = ''; draw(rr.stories); } else errP(form, rr);
      };
      [title, script, status, rating, yt, views, target, save].forEach(function (x) { form.appendChild(x); });
      form.scrollIntoView({ behavior: 'smooth' });
    }
    var add = el('button', 'ta22btn primary', '➕ قصة جديدة'); add.onclick = function () { storyForm(null); };
    q.oninput = async function () { var rr = await api('/api/search', { action: 'stories_get', q: q.value }); if (rr && rr.ok) draw(rr.stories); };
    b.appendChild(q); b.appendChild(list); b.appendChild(add); b.appendChild(form); draw(r.stories);
  }

  // ---------- analytics + GA4/GTM ----------
  async function renderAnalytics() {
    var b = anP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/deploy', { action: 'youtube_analytics' });
    var sc = await api('/api/deploy', { action: 'search_console' });
    var st = await api('/api/search', { action: 'settings_get' });
    b.innerHTML = '';
    b.appendChild(el('strong', null, '📺 يوتيوب (آخر 28 يوم)'));
    if (r && r.ok && r.videos) {
      b.appendChild(el('p', 'ta22ok', 'إجمالي: ' + r.totalViews + ' مشاهدة — ' + r.totalWatchMinutes + ' دقيقة مشاهدة'));
      r.videos.forEach(function (v) { b.appendChild(el('p', null, '• ' + v.title + ' — ' + v.views + ' مشاهدة، ' + v.watchMinutes + ' دقيقة')); });
    } else b.appendChild(el('p', null, (r && r.note) || 'التحليلات مش مربوطة.'));
    b.appendChild(el('strong', null, '🔎 ظهور البحث (Search Console)'));
    if (sc && sc.ok && sc.queries) {
      b.appendChild(el('p', null, 'الموقع: ' + sc.site));
      sc.queries.forEach(function (qq) { b.appendChild(el('p', null, '• ' + qq.query + ' — نقرات ' + qq.clicks + '، ظهور ' + qq.impressions + '، موضع ' + qq.position)); });
    } else b.appendChild(el('p', null, (sc && sc.note) || 'مش مربوط.'));
    b.appendChild(el('strong', null, '⚙️ GA4 وGTM للصفحات العامة'));
    b.appendChild(el('p', null, 'اعمل خاصية GA4 وحاوية GTM بنفسك على جوجل، وحط الأرقام هنا — بتتحقن في الصفحات العامة اللي زيكو بينشرها بس، مش في التطبيق الخاص.'));
    var ga = el('input'); ga.placeholder = 'G-XXXXXXXXXX'; ga.value = st && st.ga4Id || ''; ga.dir = 'ltr';
    var gt = el('input'); gt.placeholder = 'GTM-XXXXXXX'; gt.value = st && st.gtmId || ''; gt.dir = 'ltr';
    var save = el('button', 'ta22btn primary', '💾 احفظ');
    save.onclick = async function () { var rr = await api('/api/search', { action: 'settings_put', ga4Id: ga.value, gtmId: gt.value }); b.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتحفظ' : (rr && rr.error) || 'فشل')); };
    b.appendChild(ga); b.appendChild(gt); b.appendChild(save);
  }

  // ---------- social ----------
  function renderSocial() {
    var b = so2P.body; b.innerHTML = '';
    b.appendChild(el('p', null, 'حزم نسخ جاهزة لكل منصة + فتح صفحة الرفع. النشر بالـAPI محتاج مراجعة تطبيق من المنصات — القائمة جاهزة تحت. النشر الفعلي بعد بوابة 9+ وكلمة تيفا.'));
    var title = el('input'); title.placeholder = 'العنوان';
    var desc = el('textarea'); desc.placeholder = 'الوصف + سؤال التعليق + هاشتاجات';
    var out = el('div');
    var mk = el('button', 'ta22btn primary', '📦 جهّز الحزم');
    mk.onclick = function () {
      out.innerHTML = '';
      [['يوتيوب', 'https://studio.youtube.com'], ['تيك توك', 'https://www.tiktok.com/upload'], ['فيسبوك', 'https://www.facebook.com'], ['إنستجرام', 'https://www.instagram.com']].forEach(function (p) {
        var c = el('div', 'ta22item'); c.appendChild(el('div', null, p[0]));
        var row = el('div', 'ta22row');
        row.appendChild(copyBtn(title.value, '📋 العنوان')); row.appendChild(copyBtn(desc.value, '📋 الوصف'));
        var open = el('button', 'ta22btn', '↗️ افتح الرفع'); open.onclick = function () { window.open(p[1], '_blank'); };
        row.appendChild(open); c.appendChild(row); out.appendChild(c);
      });
    };
    var chk = el('button', 'ta22btn', '📋 قائمة مراجعة API');
    chk.onclick = async function () { var r = await api('/api/search', { action: 'social_checklist' }); out.appendChild(el('p', r && r.ok ? 'ta22ok' : 'ta22bad', r && r.ok ? 'القائمة اتحفظت: ' + r.url : (r && r.error) || 'فشل')); };
    b.appendChild(title); b.appendChild(desc); b.appendChild(mk); b.appendChild(chk); b.appendChild(out);
  }

  // ---------- notifications ----------
  async function renderNotify() {
    var b = ntP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'notifications' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    if (!Array.isArray(r.events) || !r.events.length) { b.appendChild(el('p', null, 'مفيش أحداث نشر أو تنبيهات لسه.')); return; }
    r.events.forEach(function (e) { var c = el('div', 'ta22item'); c.appendChild(el('div', null, e.text)); c.appendChild(el('p', null, e.sender + ' — ' + String(e.at || '').slice(0, 19).replace('T', ' '))); b.appendChild(c); });
  }

  // ---------- API tester ----------
  async function renderApiTest() {
    var b = atP.body; b.innerHTML = '';
    var method = el('select'); ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].forEach(function (m) { var o = el('option', null, m); o.value = m; method.appendChild(o); });
    var url = el('input'); url.placeholder = 'https://api.example.com/...'; url.dir = 'ltr';
    var headers = el('textarea'); headers.placeholder = 'هيدرز (سطر لكل واحد: Name: value)'; headers.dir = 'ltr';
    var body = el('textarea'); body.placeholder = 'جسم الطلب (JSON)'; body.dir = 'ltr';
    var out = el('div');
    var send = el('button', 'ta22btn primary', '🚀 ابعت');
    send.onclick = async function () {
      out.innerHTML = '<p>بنبعت…</p>';
      var r = await api('/api/search', { action: 'api_test', method: method.value, url: url.value, headers: headers.value, body: body.value });
      out.innerHTML = '';
      if (!r || !r.ok) return errP(out, r);
      out.appendChild(el('p', r.status < 400 ? 'ta22ok' : 'ta22bad', 'الحالة: ' + r.status + ' — ' + r.ms + 'ms'));
      var pre = el('p', null, String(r.body || '').slice(0, 4000)); pre.dir = 'ltr'; out.appendChild(pre);
    };
    var name = el('input'); name.placeholder = 'اسم الإعداد للحفظ';
    var save = el('button', 'ta22btn', '💾 احفظ كإعداد');
    save.onclick = async function () { var r = await api('/api/search', { action: 'api_presets_put', preset: { name: name.value, method: method.value, url: url.value, headers: headers.value, body: body.value } }); if (r && r.ok) renderApiTest(); };
    var pr = await api('/api/search', { action: 'api_presets_get' });
    var list = el('div');
    (pr && pr.presets || []).forEach(function (p) {
      var c = el('div', 'ta22item'); c.appendChild(el('div', null, p.name + ' — ' + p.method + ' ' + p.url));
      var load = el('button', 'ta22btn', '📂 حمّل'); load.onclick = function () { method.value = p.method; url.value = p.url; headers.value = p.headers; body.value = p.body; };
      c.appendChild(load); list.appendChild(c);
    });
    b.appendChild(method); b.appendChild(url); b.appendChild(headers); b.appendChild(body); b.appendChild(send); b.appendChild(out); b.appendChild(name); b.appendChild(save); b.appendChild(list);
  }

  // ---------- publish queue ----------
  async function renderPubQueue() {
    var b = pqP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'pubqueue_get' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    b.appendChild(el('p', null, 'الجدولة تجهيز وتذكير بس — التنفيذ بيعدي على بوابات النشر (9+ وكلمة تيفا). تذكير بيتبعت في الغرفة قبل الموعد بساعة.'));
    var list = el('div');
    function draw(queue) {
      list.innerHTML = '';
      queue.forEach(function (q) {
        var c = el('div', 'ta22item');
        c.appendChild(el('div', null, q.title + ' — ' + (q.platforms || []).join('، ') + ' — ' + q.at + ' — ' + q.status));
        var row = el('div', 'ta22row');
        var gate = el('button', 'ta22btn', '🚦 افحص البوابات');
        gate.onclick = async function () { var g = await api('/api/deploy', { action: 'publish_gate', video: q.videoName, title: q.title, description: q.description }); c.appendChild(el('p', g && g.ready ? 'ta22ok' : 'ta22bad', g && g.ready ? '✓ جاهز للنشر' : 'البوابات: ' + JSON.stringify(g && g.gates || {}))); };
        var done = el('button', 'ta22btn', '✓ اتنشر'); done.onclick = async function () { var rr = await api('/api/search', { action: 'pubqueue_put', doneId: q.id }); if (rr && rr.ok) draw(rr.queue); };
        var del = el('button', 'ta22btn danger', '🗑️'); del.onclick = async function () { var rr = await api('/api/search', { action: 'pubqueue_put', deleteId: q.id }); if (rr && rr.ok) draw(rr.queue); };
        row.appendChild(gate); row.appendChild(done); row.appendChild(del); c.appendChild(row); list.appendChild(c);
      });
    }
    draw(r.queue || []);
    var title = el('input'); title.placeholder = 'عنوان الفيديو';
    var video = el('input'); video.placeholder = 'اسم ملف الفيديو في الغرفة'; video.dir = 'ltr';
    var at = el('input'); at.type = 'datetime-local';
    var plats = el('div', 'ta22row');
    var checks = {};
    ['youtube', 'tiktok', 'facebook', 'instagram'].forEach(function (p) { var lab = el('label', null, p + ' '); var cb = el('input'); cb.type = 'checkbox'; cb.style.width = 'auto'; lab.appendChild(cb); plats.appendChild(lab); checks[p] = cb; });
    var desc = el('textarea'); desc.placeholder = 'الوصف (مع إفصاح الذكاء الاصطناعي)';
    var add = el('button', 'ta22btn primary', '➕ جدوِل');
    add.onclick = async function () {
      var rr = await api('/api/search', { action: 'pubqueue_put', item: { title: title.value, videoName: video.value, at: at.value, platforms: Object.keys(checks).filter(function (p) { return checks[p].checked; }), description: desc.value } });
      if (rr && rr.ok) draw(rr.queue); else errP(b, rr);
    };
    b.appendChild(list); b.appendChild(el('strong', null, 'جدولة جديدة')); b.appendChild(title); b.appendChild(video); b.appendChild(at); b.appendChild(plats); b.appendChild(desc); b.appendChild(add);
  }

  // ---------- channel numbers + weekly ----------
  async function renderNumbers() {
    var b = nmP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'stories_get' });
    var an = await api('/api/deploy', { action: 'youtube_analytics' });
    b.innerHTML = '';
    var total = 0;
    (r && r.stories || []).forEach(function (st) {
      var v = st.viewsLog && st.viewsLog.length ? st.viewsLog[st.viewsLog.length - 1].views : 0; total += v;
      var c = el('div', 'ta22item'); c.appendChild(el('div', null, st.title + ' — ' + v + ' مشاهدة'));
      if (st.links && st.links.youtube) c.appendChild(copyBtn(st.links.youtube, '🔗 يوتيوب'));
      b.appendChild(c);
    });
    b.appendChild(el('p', 'ta22ok', 'إجمالي المشاهدات المسجلة: ' + total));
    if (an && an.ok) b.appendChild(el('p', null, 'تحليلات يوتيوب (28 يوم): ' + an.totalViews + ' مشاهدة، ' + an.totalWatchMinutes + ' دقيقة'));
    else b.appendChild(el('p', null, 'تحليلات يوتيوب مش مربوطة — الأرقام اليدوية من قاعدة القصص هي المرجع.'));
    var wk = el('button', 'ta22btn primary', '📊 اعمل تقرير الأسبوع');
    var out = el('div');
    wk.onclick = async function () { out.innerHTML = '<p>بنجهّز التقرير…</p>'; var rr = await api('/api/search', { action: 'weekly_report' }); out.innerHTML = ''; if (rr && rr.ok) { out.appendChild(el('p', 'ta22ok', 'التقرير اتحفظ: ' + rr.name)); out.appendChild(el('p', null, rr.report)); } else errP(out, rr); };
    b.appendChild(wk); b.appendChild(out);
  }

  // ---------- registry + health ----------
  async function renderRegistry() {
    var b = rgP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'api_registry' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    b.appendChild(el('p', null, r.note || ''));
    (Array.isArray(r.services) ? r.services : []).forEach(function (sv) { var c = el('div', 'ta22item'); c.appendChild(el('div', null, (sv.configured ? '🟢 ' : '⚪ ') + sv.name)); c.appendChild(el('p', null, sv.endpoint + (sv.note ? ' — ' + sv.note : ''))); b.appendChild(c); });
    var health = el('button', 'ta22btn primary', '🩺 اختبر الخدمات دلوقتي');
    var out = el('div');
    health.onclick = async function () {
      out.innerHTML = '<p>بنختبر…</p>';
      var h = await api('/api/search', { action: 'service_health' });
      out.innerHTML = '';
      if (!h || !h.ok) return errP(out, h);
      h.results.forEach(function (x) { out.appendChild(el('p', x.ok ? 'ta22ok' : 'ta22bad', (x.ok ? '✓ ' : '✗ ') + x.name + (x.ms ? ' — ' + x.ms + 'ms' : '') + (x.note ? ' — ' + x.note : '') + (x.error ? ' — ' + x.error : ''))); });
    };
    b.appendChild(health); b.appendChild(out);
  }

  // ---------- telegram ----------
  async function renderTelegram() {
    var b = tgP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'telegram_settings' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    b.appendChild(el('p', r.tokenSet ? 'ta22ok' : 'ta22bad', r.tokenSet ? '✓ توكن البوت مضبوط على السيرفر' : 'توكن البوت مش مضبوط — حطه في متغيرات Vercel باسم TELEGRAM_BOT_TOKEN من شاشاتك'));
    b.appendChild(el('p', null, r.note || ''));
    var chatSt = el('p', r.chatDiscovered ? 'ta22ok' : null, r.chatDiscovered ? '✓ رقم المحادثة معروف (' + (r.discoveredFrom || '') + ') — الإشعارات هتوصلك على تيليجرام' : 'رقم المحادثة لسه مش معروف: ابعت /start للبوت في تيليجرام، وبعدين دوس «اكتشاف رقم المحادثة».');
    b.appendChild(chatSt);
    var tgOut = el('div');
    var disc = el('button', 'ta22btn primary', '🔍 اكتشاف رقم المحادثة');
    disc.onclick = async function () {
      tgOut.innerHTML = '<p>بنبحث في رسايل البوت…</p>';
      var dr = await api('/api/search', { action: 'telegram_discover' });
      tgOut.innerHTML = '';
      if (!dr || !dr.ok) return errP(tgOut, dr);
      if (!dr.configured) { tgOut.appendChild(el('p', 'ta22bad', dr.note)); return; }
      if (!dr.found) { tgOut.appendChild(el('p', 'ta22bad', dr.note)); return; }
      tgOut.appendChild(el('p', 'ta22ok', '✓ اتلقت المحادثة (' + (dr.from || '') + ') واتحفظت على السيرفر' + (dr.stored && dr.stored.env ? ' + متغيرات Vercel' : '') + ' — دوس «إرسال اختباري» للتأكيد'));
      chatSt.textContent = '✓ رقم المحادثة معروف (' + (dr.from || '') + ') — الإشعارات هتوصلك على تيليجرام'; chatSt.className = 'ta22ok';
    };
    var tst = el('button', 'ta22btn', '📨 إرسال اختباري');
    tst.onclick = async function () {
      tgOut.innerHTML = '<p>بنبعت رسالة اختبار…</p>';
      var tr = await api('/api/search', { action: 'telegram_test' });
      tgOut.innerHTML = '';
      tgOut.appendChild(el('p', tr && tr.ok ? 'ta22ok' : 'ta22bad', tr && tr.ok ? '✅ وصلت رسالة الاختبار لتيليجرام' : (tr && tr.error) || 'الاختبار فشل'));
    };
    b.appendChild(disc); b.appendChild(tst); b.appendChild(tgOut);
    var ch = el('input'); ch.placeholder = '@channel أو رقم القناة'; ch.value = r.channelId || ''; ch.dir = 'ltr';
    var save = el('button', 'ta22btn', '💾 احفظ القناة');
    save.onclick = async function () { var rr = await api('/api/search', { action: 'telegram_settings', channelId: ch.value }); b.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتحفظ' : 'فشل')); };
    var txt = el('textarea'); txt.placeholder = 'نص إعلان النشر…';
    var send = el('button', 'ta22btn primary', '✈️ ابعت الإعلان');
    send.onclick = async function () { var rr = await api('/api/search', { action: 'telegram_announce', channelId: ch.value, text: txt.value }); b.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتبعت (رسالة ' + rr.messageId + ')' : (rr && rr.error) || 'فشل')); };
    b.appendChild(ch); b.appendChild(save); b.appendChild(txt); b.appendChild(send);
  }

  // ---------- localize ----------
  function renderLocalize() {
    var b = loP.body; b.innerHTML = '';
    b.appendChild(el('p', null, 'ترجم السكربت واعمل ملف ترجمة SRT جاهز للتجميع (ترجمة محروقة).'));
    var to = el('select'); [['en', 'English'], ['fr', 'Français'], ['de', 'Deutsch'], ['es', 'Español'], ['tr', 'Türkçe']].forEach(function (t) { var o = el('option', null, t[1]); o.value = t[0]; to.appendChild(o); });
    var script = el('textarea'); script.placeholder = 'السكريبت (سطر لكل جملة)…'; script.style.minHeight = '120px';
    var go = el('button', 'ta22btn primary', '🌐 ترجم واعمل SRT');
    var out = el('div');
    go.onclick = async function () {
      out.innerHTML = '<p>بنترجم…</p>';
      var r = await api('/api/search', { action: 'script_localize', script: script.value, to: to.value });
      out.innerHTML = '';
      if (!r || !r.ok) return errP(out, r);
      out.appendChild(el('p', 'ta22ok', 'خلص — المدة التقريبية ' + r.totalSeconds + ' ثانية'));
      out.appendChild(el('p', null, (r.lines || []).join('\n')));
      if (r.srtUrl) out.appendChild(copyBtn(r.srtUrl, '🔗 رابط SRT'));
      out.appendChild(copyBtn(r.srt || '', '📋 نسخ SRT'));
    };
    b.appendChild(to); b.appendChild(script); b.appendChild(go); b.appendChild(out);
  }

  // ---------- pipeline ----------
  async function renderPipeline() {
    var b = plP.body; b.innerHTML = '';
    b.appendChild(el('p', null, 'فكرة أو نص (أو سجّل فويس نوت من الشات والصق النص) → سكريبت → حزمة نشر في قاعدة القصص + إشعار في الغرفة. النشر نفسه بعد بوابة 9+ وكلمة تيفا — الخط ما بينشرش لوحده أبدًا.'));
    var tgl = await api('/api/search', { action: 'pipeline_toggle' });
    var tg = el('button', 'ta22btn', tgl && tgl.enabled ? '⏸️ وقّف التشغيل اليومي 19:00' : '▶️ شغّل التشغيل اليومي 19:00');
    tg.onclick = async function () { var rr = await api('/api/search', { action: 'pipeline_toggle', enabled: !(tgl && tgl.enabled) }); tgl = rr; tg.textContent = rr && rr.enabled ? '⏸️ وقّف التشغيل اليومي 19:00' : '▶️ شغّل التشغيل اليومي 19:00'; };
    var idea = el('textarea'); idea.placeholder = 'فكرة القصة…'; idea.style.minHeight = '100px';
    var go = el('button', 'ta22btn primary', '🏭 شغّل الخط');
    var out = el('div');
    go.onclick = async function () {
      out.innerHTML = '<p>الخط شغال…</p>';
      var r = await api('/api/search', { action: 'pipeline_run', idea: idea.value });
      out.innerHTML = '';
      if (!r || !r.ok) return errP(out, r);
      out.appendChild(el('p', 'ta22ok', '✓ الحزمة جاهزة: ' + ((r.story && r.story.title) || 'قصة جديدة')));
      out.appendChild(el('strong', null, 'السكريبت')); out.appendChild(el('p', null, r.script));
      out.appendChild(el('strong', null, 'التغليف')); out.appendChild(el('p', null, r.pack));
      out.appendChild(el('p', null, r.note || ''));
    };
    b.appendChild(tg); b.appendChild(idea); b.appendChild(go); b.appendChild(out);
  }

  // ---------- live ----------
  async function renderLive() {
    var b = lvP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/deploy', { action: 'youtube_live' });
    b.innerHTML = '';
    b.appendChild(el('p', null, 'البث لازم يكون مفعّل على القناة من إعدادات يوتيوب (خطوة تيفا)، وبدء البث بضغطته في YouTube Studio — زيكو بيجهّز بس.'));
    if (r && r.ok) {
      (r.broadcasts || []).forEach(function (x) { b.appendChild(el('p', null, '• ' + x.title + ' — ' + x.status + ' — ' + x.scheduledStartTime)); });
      if (!r.broadcasts || !r.broadcasts.length) b.appendChild(el('p', null, 'مفيش بثوث مجدولة.'));
    } else b.appendChild(el('p', null, (r && (r.note || r.error)) || 'البث مش مربوط.'));
    var title = el('input'); title.placeholder = 'عنوان البث';
    var when = el('input'); when.type = 'datetime-local';
    var create = el('button', 'ta22btn primary', '🔴 جهّز بث (خاص)');
    create.onclick = async function () {
      var rr = await api('/api/deploy', { action: 'youtube_live', mode: 'create', title: title.value, scheduledStartTime: when.value ? new Date(when.value).toISOString() : undefined });
      b.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتجهّز: ' + ((rr.broadcast && rr.broadcast.title) || title.value || 'بث خاص') : (rr && (rr.error || rr.note)) || 'فشل'));
    };
    b.appendChild(title); b.appendChild(when); b.appendChild(create);
  }

  // ---------- pro translation mode note ----------
  function proTranslateNote() {
    var trBody = document.getElementById('ta22translateBody');
    if (!trBody || document.getElementById('ta23proNote')) return;
    var note = el('p', 'ta22ok', '🎯 وضع «ترجمة احترافية» شغال: Gemini بالمصطلحات الثابتة + نبرة قابلة للضبط، ولو وقع بيكمل LibreTranslate المجاني تلقائيًا.');
    note.id = 'ta23proNote';
    var tone = el('select'); tone.id = 'ta23tone';
    [['', 'نبرة: عادية'], ['رسمية', 'نبرة: رسمية'], ['عامية مصرية خفيفة', 'نبرة: عامية مصرية'], ['أدبية', 'نبرة: أدبية'], ['تسويقية', 'نبرة: تسويقية']].forEach(function (t) { var o = el('option', null, t[1]); o.value = t[0]; tone.appendChild(o); });
    trBody.insertBefore(tone, trBody.firstChild); trBody.insertBefore(note, trBody.firstChild);
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta23drawerSec')) return;
    var sec = el('div'); sec.id = 'ta23drawerSec';
    sec.appendChild(el('strong', null, '🧰 أدوات إضافية'));
    var defs = [
      ['🗂️ إدارة المحتوى', function () { cmP.wrap.classList.add('open'); renderContent(); }],
      ['🤖 الأتمتة', function () { auP.wrap.classList.add('open'); renderAuto(); }],
      ['▶️ سكربتات محفوظة', function () { scP.wrap.classList.add('open'); renderScripts(); }],
      ['💬 مشاعر التعليقات', function () { seP.wrap.classList.add('open'); renderSentiment(); }],
      ['🔍 محلل العناوين', function () { soP.wrap.classList.add('open'); renderSeo(); }],
      ['🐞 سجل الأخطاء', function () { erP.wrap.classList.add('open'); renderErrors(); }],
      ['📚 قاعدة القصص', function () { stP.wrap.classList.add('open'); renderStories(); }],
      ['📈 أداء القناة وGA4', function () { anP.wrap.classList.add('open'); renderAnalytics(); }],
      ['📱 نشر اجتماعي', function () { so2P.wrap.classList.add('open'); renderSocial(); }],
      ['🔔 الإشعارات', function () { ntP.wrap.classList.add('open'); renderNotify(); }],
      ['🧪 مختبر APIs', function () { atP.wrap.classList.add('open'); renderApiTest(); }],
      ['🗓️ جدولة النشر', function () { pqP.wrap.classList.add('open'); renderPubQueue(); }],
      ['🔢 أرقام القناة', function () { nmP.wrap.classList.add('open'); renderNumbers(); }],
      ['🧾 سجل الخدمات', function () { rgP.wrap.classList.add('open'); renderRegistry(); }],
      ['✈️ تيليجرام', function () { tgP.wrap.classList.add('open'); renderTelegram(); }],
      ['🌐 نسخ بلغات تانية', function () { loP.wrap.classList.add('open'); renderLocalize(); }],
      ['🏭 خط إنتاج تلقائي', function () { plP.wrap.classList.add('open'); renderPipeline(); }],
      ['🔴 بث مباشر', function () { lvP.wrap.classList.add('open'); renderLive(); }]
    ];
    defs.forEach(function (d) { var b = el('button', 'ta22btn', d[0]); b.onclick = d[1]; sec.appendChild(b); });
    drawer.appendChild(sec);
    proTranslateNote();
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta23 = { mark: 'ta-extras-v1 ta-content-mgr-v1 ta-automation-v1 ta-scripts-v1 ta-sentiment-v1 ta-seo-v1 ta-errorlog-v1 ta-stories-v1 ta-ga4-v1 ta-gtm-v1 ta-social-v1 ta-notify-v1 ta-apitester-v1 ta-pubqueue-v1 ta-yt-analytics-v1 ta-searchconsole-v1 ta-apiregistry-v1 ta-health-v1 ta-telegram-v1 ta-localize-v1 ta-pipeline-v1 ta-live-v1 ta-weekly-v1 ta-authfix-v1' };
})();
