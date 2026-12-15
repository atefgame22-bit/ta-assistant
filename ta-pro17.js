// ta-research-v1 — advanced research panel (Teva grant 2026-12-15 22:35)
// YouTube search/subtitles + GitHub read via /api/search actions; JSON save to room storage.
(function () {
  var css = [
    '#taResearchBtn{position:fixed;inset-inline-end:14px;bottom:150px;z-index:40;background:linear-gradient(135deg,var(--acc,#7c5cff),var(--acc2,#00d4ff));color:#fff;border:none;border-radius:999px;padding:11px 16px;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.35);min-height:44px}',
    '#taResearch{display:none;position:fixed;inset:0;z-index:58;background:rgba(4,4,12,.94);padding:14px;overflow-y:auto}',
    '#taResearch .card{max-width:640px;margin:8px auto;background:var(--panel,#10101f);border:1px solid var(--line,#262640);border-radius:20px;padding:18px;text-align:right}',
    '#taResearch h3{margin:0 0 10px;font-size:17px}',
    '.taRTabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}',
    '.taRTab{background:var(--panel2,#17172a);border:1px solid var(--line,#262640);color:var(--txt,#f2f2fa);border-radius:999px;padding:9px 14px;font-size:13.5px;cursor:pointer;min-height:44px}',
    '.taRTab.on{background:linear-gradient(135deg,var(--acc,#7c5cff),var(--acc2,#00d4ff));color:#fff;border-color:transparent}',
    '#taResearch input{width:100%;background:var(--panel2,#17172a);border:1px solid var(--line,#262640);color:var(--txt,#f2f2fa);border-radius:14px;padding:12px 14px;font-size:16px;margin-bottom:10px;font-family:inherit}',
    '.taRGo{width:100%;padding:13px;border:none;border-radius:14px;background:linear-gradient(135deg,var(--acc,#7c5cff),var(--acc2,#00d4ff));color:#fff;font-size:15px;font-weight:700;cursor:pointer;min-height:48px}',
    '.taRItem{background:var(--panel2,#17172a);border:1px solid var(--line,#262640);border-radius:14px;padding:11px 13px;margin-top:10px;font-size:14px;line-height:1.7;word-break:break-word}',
    '.taRItem a{color:var(--acc2,#00d4ff)}',
    '.taRMut{color:var(--mut,#9a9ab8);font-size:12.5px}',
    '.taRRow{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}',
    '.taRRow button{flex:1;min-height:44px;border-radius:12px;border:1px solid var(--line,#262640);background:var(--panel2,#17172a);color:var(--txt,#f2f2fa);font-size:13.5px;cursor:pointer;padding:10px}',
    '#taResearch pre{white-space:pre-wrap;word-break:break-word;background:#0a0a18;border:1px solid var(--line,#262640);border-radius:12px;padding:10px;font-size:12.5px;max-height:320px;overflow-y:auto}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function tok() { try { return localStorage.getItem('zx_token') || '' } catch (e) { return '' } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  async function api(body) {
    var r = await fetch('/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) });
    return r.json();
  }

  var btn = document.createElement('button');
  btn.id = 'taResearchBtn'; btn.textContent = '🔎 بحث متقدم';
  document.body.appendChild(btn);

  var wrap = document.createElement('div');
  wrap.id = 'taResearch';
  wrap.innerHTML = '<div class="card"><h3>🔎 بحث متقدم</h3>' +
    '<div class="taRTabs">' +
    '<button class="taRTab on" data-m="yt">بحث يوتيوب</button>' +
    '<button class="taRTab" data-m="sub">ترجمة فيديو</button>' +
    '<button class="taRTab" data-m="gh">قراءة GitHub</button></div>' +
    '<input id="taRIn" placeholder="اكتب كلمة البحث…">' +
    '<button class="taRGo" id="taRGo">ابحث</button>' +
    '<div id="taROut"></div>' +
    '<div class="taRRow"><button id="taRSave">💾 احفظ JSON في الغرفة</button><button id="taRCopy">📋 انسخ النتيجة</button><button id="taRClose">إغلاق</button></div>' +
    '<p class="taRMut" style="margin-top:10px">بحث وقراءة فقط — صفر نشر وصفر صرف. النتائج المحفوظة بتتخزن JSON في تخزين الغرفة.</p></div>';
  document.body.appendChild(wrap);

  var mode = 'yt', last = null;
  var inp = wrap.querySelector('#taRIn'), out = wrap.querySelector('#taROut');
  var placeholders = { yt: 'اكتب كلمة البحث في يوتيوب…', sub: 'حط رابط فيديو يوتيوب…', gh: 'حط رابط مستودع GitHub أو owner/repo…' };
  wrap.querySelectorAll('.taRTab').forEach(function (t) {
    t.addEventListener('click', function () {
      wrap.querySelectorAll('.taRTab').forEach(function (x) { x.classList.remove('on') });
      t.classList.add('on'); mode = t.dataset.m; inp.placeholder = placeholders[mode]; inp.value = ''; out.innerHTML = ''; last = null;
    });
  });
  btn.addEventListener('click', function () { wrap.style.display = 'block'; setTimeout(function () { inp.focus() }, 80); });
  wrap.querySelector('#taRClose').addEventListener('click', function () { wrap.style.display = 'none'; });

  async function run() {
    var v = inp.value.trim(); if (!v) { out.innerHTML = '<div class="taRItem">اكتب حاجة الأول.</div>'; return; }
    out.innerHTML = '<div class="taRItem">⏳ جاري البحث…</div>';
    try {
      var j;
      if (mode === 'yt') {
        j = await api({ action: 'youtube_search', query: v });
        if (!j.ok) throw new Error(j.error || 'فشل البحث');
        last = j;
        out.innerHTML = (j.results || []).map(function (r) {
          return '<div class="taRItem"><b>' + esc(r.title) + '</b><br><span class="taRMut">' + esc(r.channel) + ' · ' + esc(r.views) + ' · ' + esc(r.length) + '</span><br><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.url) + '</a></div>';
        }).join('') || '<div class="taRItem">مفيش نتائج.</div>';
      } else if (mode === 'sub') {
        j = await api({ action: 'youtube_subtitle', url: v });
        if (!j.ok) throw new Error(j.error || 'فشل جلب الترجمة');
        last = j;
        out.innerHTML = j.hasCaptions
          ? '<div class="taRItem">اللغة: ' + esc(j.lang) + (j.auto ? ' (تلقائية)' : '') + ' · ' + (j.chars || 0) + ' حرف</div><pre>' + esc(j.text) + '</pre>'
          : '<div class="taRItem">' + esc(j.note || 'الفيديو ده مالوش ترجمة متاحة.') + '</div>';
      } else {
        j = await api({ action: 'github_read', url: v });
        if (!j.ok) throw new Error(j.error || 'فشل قراءة المستودع');
        last = j;
        out.innerHTML = '<div class="taRItem"><b>' + esc(j.repo) + '</b> ⭐ ' + (j.stars || 0) + ' · ' + esc(j.language) + ' · ' + esc(j.license) + '<br>' + esc(j.description) + '<br><a href="' + esc(j.url) + '" target="_blank" rel="noopener">' + esc(j.url) + '</a></div><pre>' + esc(j.readme) + '</pre>';
      }
    } catch (e) { out.innerHTML = '<div class="taRItem">⚠️ ' + esc(e.message || e) + '</div>'; }
  }
  wrap.querySelector('#taRGo').addEventListener('click', run);
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });

  wrap.querySelector('#taRSave').addEventListener('click', async function () {
    if (!last) { out.insertAdjacentHTML('beforeend', '<div class="taRItem">ابحث الأول وبعدين احفظ.</div>'); return; }
    var j = await api({ action: 'save_json', data: last }).catch(function (e) { return { error: String(e) } });
    out.insertAdjacentHTML('beforeend', j.ok
      ? '<div class="taRItem">✅ اتحفظ: <a href="' + esc(j.url) + '" target="_blank" rel="noopener">' + esc(j.name) + '</a></div>'
      : '<div class="taRItem">⚠️ ' + esc(j.error || 'الحفظ فشل') + '</div>');
  });
  wrap.querySelector('#taRCopy').addEventListener('click', function () {
    if (!last) return;
    var txt = JSON.stringify(last, null, 2);
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    out.insertAdjacentHTML('beforeend', '<div class="taRItem">✅ اتنسخ.</div>');
  });

  window.__taResearch = { v: 'ta-research-v1', api: api };
})();
