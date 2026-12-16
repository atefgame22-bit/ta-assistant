// ta-media-v1 — design studio, logo maker, image tools, stock, weather, news,
// trends, hashtags, dialect, interactive questions, video tools (ffmpeg.wasm),
// kanban, A/B tracker, share links, guide, retention, story review, music
// generator, weekly plan, deploy status, export (items 52-300, 2026-12-15/16).
(function () {
  'use strict';
  function tok() { try { return localStorage.getItem('zx_token') || localStorage.getItem('ta_token') || sessionStorage.getItem('ta_token') || ''; } catch (e) { return ''; } }
  async function api(path, body, _retried) {
    var r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) });
    var j = await r.json().catch(function () { return {}; });
    if (r.status === 401 && !_retried && window.__taRelogin) {
      var ok = await window.__taRelogin();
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
  function fileToB64(file) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(String(fr.result).split(',')[1] || ''); }; fr.onerror = rej; fr.readAsDataURL(file); }); }
  function download(name, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }

  // ---------- ffmpeg.wasm (classic 0.11 API) ----------
  var ffReady = null;
  function loadFF() {
    if (ffReady) return ffReady;
    ffReady = new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.11.6/dist/ffmpeg.min.js';
      sc.onload = function () { try { var ff = window.FFmpeg.createFFmpeg({ log: false, corePath: 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.11.0/dist/ffmpeg-core.js' }); ff.load().then(function () { res(ff); }).catch(rej); } catch (e) { rej(e); } };
      sc.onerror = rej; document.head.appendChild(sc);
    });
    return ffReady;
  }
  async function ffRun(file, args, outName, mime) {
    var ff = await loadFF();
    var buf = new Uint8Array(await file.arrayBuffer());
    ff.FS('writeFile', 'in' + (file.name.match(/\.\w+$/) || ['.mp4'])[0], buf);
    var inName = 'in' + (file.name.match(/\.\w+$/) || ['.mp4'])[0];
    await ff.run.apply(ff, ['-i', inName].concat(args).concat([outName]));
    var data = ff.FS('readFile', outName);
    return new Blob([data.buffer], { type: mime || 'application/octet-stream' });
  }

  var dsP = makePanel('ta24design', '🎨 استوديو التصميم');
  var mdP = makePanel('ta24media', '🖼️ أدوات الصور والميديا');
  var vdP = makePanel('ta24video', '🎬 أدوات الفيديو والصوت');
  var kbP = makePanel('ta24kanban', '📋 لوحة الإنتاج');
  var abP = makePanel('ta24ab', '🧪 اختبار العناوين A/B');
  var rtP = makePanel('ta24retention', '📉 الاحتفاظ والديموغرافيا');
  var rvP = makePanel('ta24review', '📝 مراجعة القصص');
  var gdP = makePanel('ta24guide', '📖 دليل زيكو');
  var wkP = makePanel('ta24week', '🗓️ مخطط الأسبوع والتصدير');
  var dpP = makePanel('ta24deploy', '🚀 حالة النشر');

  // ---------- design studio ----------
  function renderDesign() {
    var b = dsP.body; b.innerHTML = '';
    var cv = el('canvas'); cv.width = 720; cv.height = 1280; cv.style.width = '100%'; cv.style.maxWidth = '320px'; cv.style.border = '1px solid #888';
    var ctx = cv.getContext('2d');
    var bgImg = null;
    var tpl = el('select');
    [['gold', 'ذهبي بطاطس'], ['night', 'ليلي'], ['fire', 'ناري'], ['plain', 'أبيض نظيف']].forEach(function (t) { var o = el('option', null, t[1]); o.value = t[0]; tpl.appendChild(o); });
    var title = el('input'); title.placeholder = 'نص الصورة المصغرة (سطرين بالكتير)';
    var sub = el('input'); sub.placeholder = 'سطر فرعي (اختياري)';
    var bgFile = el('input'); bgFile.type = 'file'; bgFile.accept = 'image/*';
    bgFile.onchange = function () { var f = bgFile.files[0]; if (!f) return; var im = new Image(); im.onload = function () { bgImg = im; draw(); }; im.src = URL.createObjectURL(f); };
    function draw() {
      var W = cv.width, H = cv.height;
      if (bgImg) { var s = Math.max(W / bgImg.width, H / bgImg.height); ctx.drawImage(bgImg, (W - bgImg.width * s) / 2, (H - bgImg.height * s) / 2, bgImg.width * s, bgImg.height * s); }
      else { var g = ctx.createLinearGradient(0, 0, 0, H); var cols = { gold: ['#3a2a00', '#8a6a00'], night: ['#0a0a2e', '#1a1a5e'], fire: ['#3a0000', '#a52a00'], plain: ['#f5f5f5', '#dddddd'] }[tpl.value]; g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
      ctx.textAlign = 'center'; ctx.direction = 'rtl';
      ctx.font = 'bold 92px Arial'; ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(0,0,0,.85)';
      var lines = String(title.value || '').split('\n').slice(0, 3);
      lines.forEach(function (ln, i) { var y = H * 0.42 + i * 115; ctx.strokeText(ln, W / 2, y); ctx.fillStyle = tpl.value === 'plain' ? '#111' : '#ffd700'; ctx.fillText(ln, W / 2, y); });
      if (sub.value) { ctx.font = 'bold 52px Arial'; ctx.lineWidth = 8; ctx.strokeText(sub.value, W / 2, H * 0.42 + lines.length * 115 + 20); ctx.fillStyle = '#fff'; ctx.fillText(sub.value, W / 2, H * 0.42 + lines.length * 115 + 20); }
      ctx.font = 'bold 40px Arial'; ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillText('بطاطس | حكايات', W / 2, H - 60);
    }
    tpl.onchange = draw; title.oninput = draw; sub.oninput = draw;
    var exp = el('button', 'ta22btn primary', '⬇️ نزّل PNG (720×1280)');
    exp.onclick = function () { cv.toBlob(function (bl) { download('thumbnail.png', bl); }); };
    var seo = el('button', 'ta22btn', '🔍 فحص SEO للصورة');
    var seoOut = el('div');
    seo.onclick = async function () {
      seoOut.innerHTML = '<p>بنفحص…</p>';
      var r = await api('/api/search', { action: 'thumb_seo', title: title.value, image: cv.toDataURL('image/png').split(',')[1] });
      seoOut.innerHTML = '';
      if (!r || !r.ok) return errP(seoOut, r);
      seoOut.appendChild(el('p', r.score >= 7 ? 'ta22ok' : 'ta22bad', 'الدرجة: ' + r.score + '/10 — مقروء: ' + (r.readable ? '✓' : '✗') + '، تباين: ' + (r.contrast ? '✓' : '✗') + '، كلمة مفتاحية: ' + (r.keywordMatch ? '✓' : '✗')));
      (r.fixes || []).forEach(function (f) { seoOut.appendChild(el('p', null, '• ' + f)); });
      seoOut.appendChild(el('p', null, r.note || ''));
    };
    // background removal
    b.appendChild(el('strong', null, 'صورة مصغرة 9:16'));
    b.appendChild(tpl); b.appendChild(title); b.appendChild(sub); b.appendChild(bgFile); b.appendChild(cv); b.appendChild(exp); b.appendChild(seo); b.appendChild(seoOut);
    b.appendChild(el('strong', null, '✂️ إزالة خلفية صورة'));
    var bgIn = el('input'); bgIn.type = 'file'; bgIn.accept = 'image/*';
    var bgOut = el('div');
    var bgGo = el('button', 'ta22btn', '✂️ شيل الخلفية');
    bgGo.onclick = async function () {
      var f = bgIn.files[0]; if (!f) return;
      bgOut.innerHTML = '<p>بنعالج…</p>';
      try {
        var mod = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm');
        var blob = await mod.removeBackground(f);
        var im = el('img'); im.src = URL.createObjectURL(blob); im.style.maxWidth = '100%'; bgOut.innerHTML = ''; bgOut.appendChild(im);
        var dl = el('button', 'ta22btn', '⬇️ نزّل PNG شفاف'); dl.onclick = function () { download('no-bg.png', blob); }; bgOut.appendChild(dl);
      } catch (e) {
        // chroma fallback: remove near-white/green
        var im2 = new Image(); im2.onload = function () {
          var c2 = el('canvas'); c2.width = im2.width; c2.height = im2.height; var x2 = c2.getContext('2d'); x2.drawImage(im2, 0, 0);
          var d = x2.getImageData(0, 0, c2.width, c2.height);
          for (var i = 0; i < d.data.length; i += 4) { var r = d.data[i], g = d.data[i + 1], bl2 = d.data[i + 2]; if ((r > 235 && g > 235 && bl2 > 235) || (g > 120 && g > r * 1.4 && g > bl2 * 1.4)) d.data[i + 3] = 0; }
          x2.putImageData(d, 0, 0);
          bgOut.innerHTML = ''; bgOut.appendChild(el('p', null, 'اتعملت بالطريقة الاحتياطية (أبيض/أخضر) — المكتبة الأساسية ما حملتش.'));
          c2.toBlob(function (bl3) { var im3 = el('img'); im3.src = URL.createObjectURL(bl3); im3.style.maxWidth = '100%'; bgOut.appendChild(im3); var dl2 = el('button', 'ta22btn', '⬇️ نزّل'); dl2.onclick = function () { download('no-bg.png', bl3); }; bgOut.appendChild(dl2); });
        }; im2.src = URL.createObjectURL(f);
      }
    };
    b.appendChild(bgIn); b.appendChild(bgGo); b.appendChild(bgOut);
    // logo maker
    b.appendChild(el('strong', null, '🏷️ صانع لوجو'));
    var lg = el('canvas'); lg.width = 800; lg.height = 800; lg.style.width = '100%'; lg.style.maxWidth = '260px'; lg.style.border = '1px solid #888';
    var lgCtx = lg.getContext('2d');
    var lgText = el('input'); lgText.placeholder = 'نص اللوجو'; lgText.value = 'بطاطس';
    var lgIcon = el('select'); [['🥔', 'بطاطس'], ['📖', 'كتاب'], ['🎬', 'سينما'], ['⭐', 'نجمة']].forEach(function (t) { var o = el('option', null, t[1]); o.value = t[0]; lgIcon.appendChild(o); });
    var lgColor = el('input'); lgColor.type = 'color'; lgColor.value = '#8a6a00';
    function drawLogo() {
      lgCtx.clearRect(0, 0, 800, 800);
      lgCtx.fillStyle = lgColor.value; lgCtx.beginPath(); lgCtx.arc(400, 400, 380, 0, Math.PI * 2); lgCtx.fill();
      lgCtx.font = '300px Arial'; lgCtx.textAlign = 'center'; lgCtx.fillText(lgIcon.value, 400, 430);
      lgCtx.font = 'bold 110px Arial'; lgCtx.fillStyle = '#fff'; lgCtx.direction = 'rtl'; lgCtx.fillText(lgText.value || 'بطاطس', 400, 650);
    }
    lgText.oninput = drawLogo; lgIcon.onchange = drawLogo; lgColor.oninput = drawLogo;
    var lgExp = el('button', 'ta22btn primary', '⬇️ نزّل اللوجو PNG');
    lgExp.onclick = function () { lg.toBlob(function (bl) { download('logo.png', bl); }); };
    b.appendChild(lgText); b.appendChild(lgIcon); b.appendChild(lgColor); b.appendChild(lg); b.appendChild(lgExp);
    draw(); drawLogo();
  }

  // ---------- media tools ----------
  function renderMedia() {
    var b = mdP.body; b.innerHTML = '';
    var out = el('div');
    // image generation
    b.appendChild(el('strong', null, '🖼️ توليد صورة'));
    var prompt = el('textarea'); prompt.placeholder = 'وصف الصورة (مشهد قصة عمودي 9:16)…';
    var gen = el('button', 'ta22btn primary', '🎨 ولّد');
    gen.onclick = async function () { out.innerHTML = '<p>بنولّد…</p>'; var r = await api('/api/search', { action: 'image_gen', prompt: prompt.value, aspect: '9:16' }); out.innerHTML = ''; if (r && r.ok) { var im = el('img'); im.src = r.url; im.style.maxWidth = '100%'; out.appendChild(im); out.appendChild(copyBtn(r.url, '🔗 الرابط')); } else errP(out, r); };
    b.appendChild(prompt); b.appendChild(gen);
    // OCR / tag / colorize
    b.appendChild(el('strong', null, '🔎 تحليل صورة'));
    var imgFile = el('input'); imgFile.type = 'file'; imgFile.accept = 'image/*';
    var row = el('div', 'ta22row');
    function imgAction(action, label) { var btn = el('button', 'ta22btn', label); btn.onclick = async function () { var f = imgFile.files[0]; if (!f) { out.innerHTML = '<p class="ta22bad">اختار صورة الأول</p>'; return; } out.innerHTML = '<p>بنعالج…</p>'; var r = await api('/api/search', { action: action, image: await fileToB64(f) }); out.innerHTML = ''; if (!r || !r.ok) return errP(out, r); if (r.url) { var im = el('img'); im.src = r.url; im.style.maxWidth = '100%'; out.appendChild(im); } if (r.text) out.appendChild(el('p', null, r.text)); if (r.keywords) out.appendChild(el('p', null, 'كلمات: ' + r.keywords.join('، '))); if (r.thumbText) out.appendChild(el('p', null, 'نص مصغرة مقترح: ' + r.thumbText)); if (r.note) out.appendChild(el('p', null, r.note)); }; return btn; }
    row.appendChild(imgAction('ocr', '📄 استخراج نص')); row.appendChild(imgAction('image_tag', '🏷️ كلمات مفتاحية')); row.appendChild(imgAction('colorize', '🎨 تلوين'));
    b.appendChild(imgFile); b.appendChild(row);
    // stock
    b.appendChild(el('strong', null, '📦 ميديا مجانية (Openverse)'));
    var sq = el('input'); sq.placeholder = 'ابحث صور/موسيقى مجانية…';
    var kind = el('select'); [['images', 'صور'], ['audio', 'موسيقى/صوت']].forEach(function (t) { var o = el('option', null, t[1]); o.value = t[0]; kind.appendChild(o); });
    var sgo = el('button', 'ta22btn', '🔍 ابحث');
    sgo.onclick = async function () { out.innerHTML = '<p>بندور…</p>'; var r = await api('/api/search', { action: 'stock_search', q: sq.value, kind: kind.value }); out.innerHTML = ''; if (!r || !r.ok) return errP(out, r); (r.results || []).forEach(function (x) { var c = el('div', 'ta22item'); c.appendChild(el('div', null, x.title + ' — ' + x.license)); if (x.thumb) { var im = el('img'); im.src = x.thumb; im.style.maxWidth = '160px'; c.appendChild(im); } c.appendChild(copyBtn(x.url, '🔗 الرابط')); out.appendChild(c); }); };
    b.appendChild(sq); b.appendChild(kind); b.appendChild(sgo);
    // weather + places
    b.appendChild(el('strong', null, '🌤️ الطقس والأماكن'));
    var city = el('input'); city.placeholder = 'المدينة (القاهرة افتراضيًا)';
    var places = el('div');
    city.oninput = async function () { if (city.value.length < 2) return; var r = await api('/api/search', { action: 'places', q: city.value }); places.innerHTML = ''; (r && r.places || []).forEach(function (p) { var btn = el('button', 'ta22btn', p.name + ' — ' + p.country); btn.onclick = function () { city.value = p.name; getWeather(p.lat, p.lon); }; places.appendChild(btn); }); };
    async function getWeather(lat, lon) { var r = await api('/api/search', { action: 'weather', lat: lat, lon: lon }); out.innerHTML = ''; if (r && r.ok) out.appendChild(el('p', null, 'الحرارة ' + r.temp + '° — ' + r.desc + ' — رطوبة ' + r.humidity + '% — رياح ' + r.wind + ' كم/س')); else errP(out, r); }
    var wgo = el('button', 'ta22btn', '🌤️ هات الطقس'); wgo.onclick = function () { getWeather(); };
    b.appendChild(city); b.appendChild(places); b.appendChild(wgo);
    // news ideas + trends
    b.appendChild(el('strong', null, '📰 أفكار من الأخبار والترند'));
    var news = el('button', 'ta22btn', '📰 أخبار مصرية');
    news.onclick = async function () { out.innerHTML = '<p>بنجيب…</p>'; var r = await api('/api/search', { action: 'news_ideas' }); out.innerHTML = ''; if (!r || !r.ok) return errP(out, r); (r.items || []).forEach(function (n) { var c = el('div', 'ta22item'); c.appendChild(el('div', null, n.title)); var cv2 = el('button', 'ta22btn', 'حوّل لفكرة قصة'); cv2.onclick = async function () { var rr = await api('/api/search', { action: 'pipeline_run', idea: n.title }); c.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ الحزمة في قاعدة القصص: ' + rr.story.title : (rr && rr.error) || 'فشل')); }; c.appendChild(cv2); out.appendChild(c); }); };
    var trends = el('button', 'ta22btn', '📈 ترند مصر');
    trends.onclick = async function () { out.innerHTML = '<p>بنجيب…</p>'; var r = await api('/api/search', { action: 'trends' }); out.innerHTML = ''; if (!r || !r.ok) return errP(out, r); (r.items || []).forEach(function (t) { out.appendChild(el('p', null, '• ' + t.title + (t.traffic ? ' (' + t.traffic + ')' : ''))); }); };
    b.appendChild(news); b.appendChild(trends);
    // hashtags + dialect + interactive
    b.appendChild(el('strong', null, '✍️ نصوص'));
    var storyTxt = el('textarea'); storyTxt.placeholder = 'نص القصة/السكريبت…'; storyTxt.style.minHeight = '100px';
    var rrow = el('div', 'ta22row');
    var htag = el('button', 'ta22btn', '#️⃣ هاشتاجات'); htag.onclick = async function () { out.innerHTML = '<p>بنولّد…</p>'; var r = await api('/api/search', { action: 'hashtags', text: storyTxt.value }); out.innerHTML = ''; if (r && r.ok) { out.appendChild(el('p', null, (r.hashtags || []).map(function (h) { return h.tag; }).join(' '))); out.appendChild(copyBtn((r.hashtags || []).map(function (h) { return h.tag; }).join(' '))); } else errP(out, r); };
    var dial = el('button', 'ta22btn', '🗣️ عامية ↔ فصحى'); dial.onclick = async function () { out.innerHTML = '<p>بنحوّل…</p>'; var r = await api('/api/search', { action: 'dialect_convert', text: storyTxt.value, direction: 'toFusha' }); out.innerHTML = ''; if (r && r.ok) { out.appendChild(el('p', null, r.text)); out.appendChild(copyBtn(r.text)); } else errP(out, r); };
    var inter = el('button', 'ta22btn', '❓ أسئلة تفاعلية'); inter.onclick = async function () { out.innerHTML = '<p>بنولّد…</p>'; var r = await api('/api/search', { action: 'interactive_q', script: storyTxt.value }); out.innerHTML = ''; if (!r || !r.ok) return errP(out, r); (r.commentQuestions || []).forEach(function (q) { var c = el('div', 'ta22item'); c.appendChild(el('div', null, q)); c.appendChild(copyBtn(q, '📋 للتعليق المثبت')); out.appendChild(c); }); if (r.poll) out.appendChild(el('p', null, 'استطلاع: ' + r.poll.question + ' — ' + (r.poll.options || []).join(' / '))); (r.quiz || []).forEach(function (q, i) { out.appendChild(el('p', null, 'س' + (i + 1) + ': ' + q.q + ' — الإجابة: ' + (q.options && q.options[q.answer] || ''))); }); };
    rrow.appendChild(htag); rrow.appendChild(dial); rrow.appendChild(inter);
    b.appendChild(storyTxt); b.appendChild(rrow); b.appendChild(out);
  }

  // ---------- video & audio tools ----------
  function srtTime(s) { var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = Math.floor(s % 60), ms = Math.round((s % 1) * 1000); function p(n, l) { return String(n).padStart(l || 2, '0'); } return p(h) + ':' + p(m) + ':' + p(sec) + ',' + p(ms, 3); }
  var PS = { lufs: -16, truePeak: -1.5, silenceDb: -45, silenceGap: 0.3, subSize: 44, subMargin: 220 };
  async function renderVideo() {
    var b = vdP.body; b.innerHTML = '';
    var psr = await api('/api/search', { action: 'prod_settings' }).catch(function () { return null; });
    if (psr && psr.settings) PS = psr.settings;
    var out = el('div');
    b.appendChild(el('strong', null, '🎙️ فيديو/صوت إلى نص + SRT'));
    var vf = el('input'); vf.type = 'file'; vf.accept = 'video/*,audio/*';
    var tr = el('button', 'ta22btn primary', '📝 فرّغ النص');
    tr.onclick = async function () {
      var f = vf.files[0]; if (!f) return;
      out.innerHTML = '<p>بنفرّغ (Whisper)…</p>';
      var r = await api('/api/transcribe', { audio: await fileToB64(f), name: f.name });
      out.innerHTML = '';
      if (!r || !r.ok) return errP(out, r);
      out.appendChild(el('p', null, r.text || ''));
      if (r.segments && r.segments.length) {
        var srt = r.segments.map(function (sg, i) { return (i + 1) + '\n' + srtTime(sg.start) + ' --> ' + srtTime(sg.end) + '\n' + sg.text; }).join('\n\n');
        var dl = el('button', 'ta22btn', '⬇️ نزّل SRT'); dl.onclick = function () { download('subtitles.srt', new Blob([srt], { type: 'text/plain' })); }; out.appendChild(dl);
      }
    };
    b.appendChild(vf); b.appendChild(tr);
    // audio cleanup + voice tone
    b.appendChild(el('strong', null, '🎚️ تحسين الصوت ونبرة الصوت'));
    var af = el('input'); af.type = 'file'; af.accept = 'audio/*,video/*';
    var pitch = el('input'); pitch.type = 'range'; pitch.min = '-6'; pitch.max = '6'; pitch.step = '1'; pitch.value = '0';
    var pitchL = el('p', null, 'طبقة الصوت: 0 نصف نغمة'); pitch.oninput = function () { pitchL.textContent = 'طبقة الصوت: ' + pitch.value + ' نصف نغمة'; };
    var tempo = el('input'); tempo.type = 'range'; tempo.min = '0.85'; tempo.max = '1.15'; tempo.step = '0.01'; tempo.value = '1';
    var tempoL = el('p', null, 'السرعة: 1.00x'); tempo.oninput = function () { tempoL.textContent = 'السرعة: ' + (+tempo.value).toFixed(2) + 'x'; };
    var clean = el('button', 'ta22btn primary', '✨ نظّف الصوت + طبّق النبرة');
    clean.onclick = async function () {
      var f = af.files[0]; if (!f) return;
      out.innerHTML = '<p>بنعالج الصوت (ffmpeg)…</p>';
      try {
        var st = +pitch.value, rate = Math.pow(2, st / 12);
        var chain = 'afftdn=nf=-25,loudnorm=I=' + PS.lufs + ':TP=' + PS.truePeak + ':LRA=11';
        if (st !== 0) chain = 'asetrate=44100*' + rate.toFixed(4) + ',aresample=44100,atempo=' + (1 / rate).toFixed(4) + ',' + chain;
        if (+tempo.value !== 1) chain += ',atempo=' + tempo.value;
        var blob = await ffRun(f, ['-vn', '-af', chain, '-c:a', 'libmp3lame', '-b:a', '192k'], 'clean.mp3', 'audio/mpeg');
        out.innerHTML = ''; var au = el('audio'); au.controls = true; au.src = URL.createObjectURL(blob); out.appendChild(au);
        var dl = el('button', 'ta22btn', '⬇️ نزّل'); dl.onclick = function () { download('clean.mp3', blob); }; out.appendChild(dl);
      } catch (e) { out.innerHTML = '<p class="ta22bad">المعالجة فشلت: ' + e.message + '</p>'; }
    };
    var trimGaps = el('button', 'ta22btn', '✂️ قصّ فجوات الصمت');
    trimGaps.onclick = async function () { var f = af.files[0]; if (!f) return; out.innerHTML = '<p>بنقص الفجوات…</p>'; try { var blob = await ffRun(f, ['-vn', '-af', 'silenceremove=start_periods=1:start_threshold=' + PS.silenceDb + 'dB:start_silence=' + PS.silenceGap + ':stop_periods=-1:stop_threshold=' + PS.silenceDb + 'dB:stop_silence=' + PS.silenceGap + ',loudnorm=I=' + PS.lufs + ':TP=' + PS.truePeak + ':LRA=11', '-c:a', 'libmp3lame', '-b:a', '192k'], 'nogaps.mp3', 'audio/mpeg'); out.innerHTML = ''; var au = el('audio'); au.controls = true; au.src = URL.createObjectURL(blob); out.appendChild(au); var dl = el('button', 'ta22btn', '⬇️ نزّل'); dl.onclick = function () { download('nogaps.mp3', blob); }; out.appendChild(dl); } catch (e) { out.innerHTML = '<p class="ta22bad">فشل: ' + e.message + '</p>'; } };
    b.appendChild(af); b.appendChild(pitchL); b.appendChild(pitch); b.appendChild(tempoL); b.appendChild(tempo); b.appendChild(clean); b.appendChild(trimGaps);
    // video bg removal
    b.appendChild(el('strong', null, '🎬 إزالة خلفية فيديو'));
    var bf = el('input'); bf.type = 'file'; bf.accept = 'video/*';
    var mode = el('select'); [['chroma', 'كروما (أخضر)'], ['blur', 'خلفية مموّهة']].forEach(function (t) { var o = el('option', null, t[1]); o.value = t[0]; mode.appendChild(o); });
    var bgo = el('button', 'ta22btn', '🎬 عالِج');
    bgo.onclick = async function () {
      var f = bf.files[0]; if (!f) return;
      out.innerHTML = '<p>بنعالج الفيديو…</p>';
      try {
        var args = mode.value === 'chroma' ? ['-vf', 'chromakey=0x00FF00:0.12:0.05,format=yuva420p', '-c:v', 'libvpx-vp9', '-b:v', '1M'] : ['-filter_complex', '[0:v]split[a][b];[a]scale=180:320,boxblur=20:5[bg];[b]scale=720:1280[fg];[bg]scale=720:1280[bg2];[bg2][fg]overlay=0:0', '-c:v', 'libx264', '-preset', 'veryfast'];
        var blob = await ffRun(f, args, mode.value === 'chroma' ? 'nobg.webm' : 'blur.mp4', mode.value === 'chroma' ? 'video/webm' : 'video/mp4');
        out.innerHTML = ''; var v = el('video'); v.controls = true; v.src = URL.createObjectURL(blob); v.style.maxWidth = '100%'; out.appendChild(v);
        var dl = el('button', 'ta22btn', '⬇️ نزّل'); dl.onclick = function () { download(mode.value === 'chroma' ? 'nobg.webm' : 'blur.mp4', blob); }; out.appendChild(dl);
      } catch (e) { out.innerHTML = '<p class="ta22bad">فشل: ' + e.message + '</p>'; }
    };
    b.appendChild(bf); b.appendChild(mode); b.appendChild(bgo);
    // auto-tags + analysis
    b.appendChild(el('strong', null, '🏷️ وسوم وتحليل فيديو'));
    var tf = el('input'); tf.type = 'file'; tf.accept = 'video/*';
    async function framesOf(f) {
      var ff = await loadFF(); var buf = new Uint8Array(await f.arrayBuffer()); ff.FS('writeFile', 'v.mp4', buf);
      await ff.run('-i', 'v.mp4', '-vf', 'fps=1/10', '-frames:v', '3', 'fr%d.jpg');
      var frames = [];
      for (var i = 1; i <= 3; i++) { try { var d = ff.FS('readFile', 'fr' + i + '.jpg'); var bin = ''; d.forEach(function (byte) { bin += String.fromCharCode(byte); }); frames.push(btoa(bin)); } catch (e) {} }
      return frames;
    }
    var tagBtn = el('button', 'ta22btn', '🏷️ وسوم تلقائية');
    tagBtn.onclick = async function () { var f = tf.files[0]; if (!f) return; out.innerHTML = '<p>بنستخرج فريمات ونحلّل…</p>'; try { var fr = await framesOf(f); var r = await api('/api/search', { action: 'auto_tags', frames: fr }); out.innerHTML = ''; if (r && r.ok) { out.appendChild(el('p', null, r.metadata || '')); out.appendChild(copyBtn(r.metadata || '', '📋 نسخ الحزمة')); } else errP(out, r); } catch (e) { out.innerHTML = '<p class="ta22bad">فشل: ' + e.message + '</p>'; } };
    var anaBtn = el('button', 'ta22btn', '🔬 تحليل فيديو');
    anaBtn.onclick = async function () { var f = tf.files[0]; if (!f) return; out.innerHTML = '<p>بنحلّل…</p>'; try { var fr = await framesOf(f); var trr = await api('/api/transcribe', { audio: await fileToB64(f), name: f.name }); var r = await api('/api/search', { action: 'video_analysis', frames: fr, transcript: trr && trr.text || '' }); out.innerHTML = ''; if (r && r.ok) out.appendChild(el('p', null, r.report || '')); else errP(out, r); } catch (e) { out.innerHTML = '<p class="ta22bad">فشل: ' + e.message + '</p>'; } };
    b.appendChild(tf); b.appendChild(tagBtn); b.appendChild(anaBtn);
    // text-to-video
    b.appendChild(el('strong', null, '🎞️ فيديو من نص'));
    var story = el('textarea'); story.placeholder = 'النص (سطر لكل جملة) — صوت noura + صور + ترجمة محروقة 1080×1920'; story.style.minHeight = '100px';
    var ttv = el('button', 'ta22btn primary', '🎞️ اعمل الفيديو');
    ttv.onclick = async function () {
      var lines = story.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 12);
      if (!lines.length) return;
      out.innerHTML = '<p>بنجهّز الصوت والصور…</p>';
      try {
        var ff = await loadFF();
        var parts = [];
        for (var i = 0; i < lines.length; i++) {
          var tts = await api('/api/chat', { action: 'tts', text: lines[i], voice: lines[i].length < 25 ? 'aisha' : 'noura' });
          if (!tts || !tts.audio) throw new Error('الصوت فشل في السطر ' + (i + 1));
          ff.FS('writeFile', 'a' + i + '.mp3', Uint8Array.from(atob(tts.audio), function (c) { return c.charCodeAt(0); }));
          var img = await api('/api/search', { action: 'image_gen', prompt: 'مشهد قصة مصرية عمودي: ' + lines[i], aspect: '9:16' });
          if (!img || !img.url) throw new Error('الصورة فشلت في السطر ' + (i + 1));
          var ib = new Uint8Array(await (await fetch(img.url)).arrayBuffer()); ff.FS('writeFile', 'i' + i + '.jpg', ib);
          await ff.run('-loop', '1', '-i', 'i' + i + '.jpg', '-i', 'a' + i + '.mp3', '-vf', "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,drawtext=text='" + lines[i].replace(/[':]/g, ' ') + "':fontsize=44:fontcolor=white:borderw=3:x=(w-text_w)/2:y=h-220", '-c:v', 'libx264', '-tune', 'stillimage', '-c:a', 'aac', '-shortest', '-pix_fmt', 'yuv420p', 'p' + i + '.mp4');
          parts.push('p' + i + '.mp4');
        }
        ff.FS('writeFile', 'list.txt', new TextEncoder().encode(parts.map(function (p) { return "file '" + p + "'"; }).join('\n')));
        await ff.run('-f', 'concat', '-safe', '0', '-i', 'list.txt', '-af', 'loudnorm=I=' + PS.lufs + ':TP=' + PS.truePeak + ':LRA=11', '-c:v', 'copy', '-c:a', 'aac', 'final.mp4');
        var data = ff.FS('readFile', 'final.mp4');
        var blob = new Blob([data.buffer], { type: 'video/mp4' });
        out.innerHTML = ''; var v = el('video'); v.controls = true; v.src = URL.createObjectURL(blob); v.style.maxWidth = '100%'; out.appendChild(v);
        var dl = el('button', 'ta22btn', '⬇️ نزّل الفيديو'); dl.onclick = function () { download('story.mp4', blob); }; out.appendChild(dl);
        out.appendChild(el('p', null, 'الفيديو جاهز للمراجعة — النشر بعد بوابة 9+ وكلمة تيفا.'));
      } catch (e) { out.innerHTML = '<p class="ta22bad">فشل: ' + e.message + '</p>'; }
    };
    b.appendChild(story); b.appendChild(ttv);
    // text-based audio edit
    b.appendChild(el('strong', null, '✂️ تحرير الصوت بالنص'));
    var ef = el('input'); ef.type = 'file'; ef.accept = 'audio/*,video/*';
    var eout = el('div');
    var eGo = el('button', 'ta22btn', '📝 فرّغ وحرّر');
    eGo.onclick = async function () {
      var f = ef.files[0]; if (!f) return;
      eout.innerHTML = '<p>بنفرّغ…</p>';
      var r = await api('/api/transcribe', { audio: await fileToB64(f), name: f.name });
      eout.innerHTML = '';
      if (!r || !r.ok || !r.segments) return errP(eout, r);
      var editors = r.segments.map(function (sg) { var t = el('textarea'); t.value = sg.text; t.dataset.orig = sg.text; eout.appendChild(t); return t; });
      var rebuild = el('button', 'ta22btn primary', '🔁 أعد بناء الصوت');
      rebuild.onclick = async function () {
        eout.appendChild(el('p', null, 'بنعيد توليد السطور المعدّلة ونركّب…'));
        try {
          var ff = await loadFF(); var buf = new Uint8Array(await f.arrayBuffer()); ff.FS('writeFile', 'orig' + (f.name.match(/\.\w+$/) || ['.mp3'])[0], buf);
          var orig = 'orig' + (f.name.match(/\.\w+$/) || ['.mp3'])[0];
          var pieces = [];
          for (var i = 0; i < r.segments.length; i++) {
            var sg = r.segments[i], txt = editors[i].value.trim();
            if (txt === sg.text.trim()) { await ff.run('-i', orig, '-ss', String(sg.start), '-to', String(sg.end), '-c:a', 'libmp3lame', 'seg' + i + '.mp3'); }
            else { var tts = await api('/api/chat', { action: 'tts', text: txt, voice: txt.length < 25 ? 'aisha' : 'noura' }); if (!tts || !tts.audio) throw new Error('الصوت فشل'); ff.FS('writeFile', 'seg' + i + '.mp3', Uint8Array.from(atob(tts.audio), function (c) { return c.charCodeAt(0); })); }
            pieces.push('seg' + i + '.mp3');
          }
          ff.FS('writeFile', 'elist.txt', new TextEncoder().encode(pieces.map(function (p) { return "file '" + p + "'"; }).join('\n')));
          await ff.run('-f', 'concat', '-safe', '0', '-i', 'elist.txt', '-af', 'loudnorm=I=' + PS.lufs + ':TP=' + PS.truePeak + ':LRA=11', '-c:a', 'libmp3lame', 'edited.mp3');
          var data = ff.FS('readFile', 'edited.mp3'); var blob = new Blob([data.buffer], { type: 'audio/mpeg' });
          var au = el('audio'); au.controls = true; au.src = URL.createObjectURL(blob); eout.appendChild(au);
          var dl = el('button', 'ta22btn', '⬇️ نزّل'); dl.onclick = function () { download('edited.mp3', blob); }; eout.appendChild(dl);
        } catch (e) { eout.appendChild(el('p', 'ta22bad', 'فشل: ' + e.message)); }
      };
      eout.appendChild(rebuild);
    };
    b.appendChild(ef); b.appendChild(eGo); b.appendChild(eout);
    // music generator
    b.appendChild(el('strong', null, '🎵 مولّد موسيقى خلفية'));
    var mood = el('select'); [['calm', 'هادي'], ['horror', 'رعب'], ['sad', 'حزين'], ['epic', 'حماسي']].forEach(function (t) { var o = el('option', null, t[1]); o.value = t[0]; mood.appendChild(o); });
    var dur = el('input'); dur.type = 'number'; dur.value = '30'; dur.min = '5'; dur.max = '120';
    var mgo = el('button', 'ta22btn primary', '🎵 ولّد الموسيقى');
    mgo.onclick = async function () {
      out.innerHTML = '<p>بنولّد…</p>';
      var seconds = Math.max(5, Math.min(120, +dur.value || 30));
      var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) { out.textContent = '⚠️ المتصفح ده ما بيدعمش توليد الصوت أوفلاين.'; return; } var sr = 44100, off = new OAC(2, sr * seconds, sr);
      var scales = { calm: [261.6, 329.6, 392, 523.3], horror: [110, 116.5, 164.8, 220], sad: [220, 261.6, 329.6, 440], epic: [130.8, 196, 261.6, 392] }[mood.value];
      var master = off.createGain(); master.gain.value = 0.12; master.connect(off.destination);
      scales.forEach(function (f, i) { var o = off.createOscillator(); o.type = mood.value === 'horror' ? 'sawtooth' : 'sine'; o.frequency.value = f; var g = off.createGain(); g.gain.value = 0.25 / (i + 1); var lfo = off.createOscillator(); lfo.frequency.value = 0.1 + i * 0.07; var lg2 = off.createGain(); lg2.gain.value = 0.1; lfo.connect(lg2); lg2.connect(g.gain); o.connect(g); g.connect(master); o.start(); lfo.start(); });
      var buf = await off.startRendering();
      var wav = wavEncode(buf);
      out.innerHTML = ''; var au = el('audio'); au.controls = true; au.src = URL.createObjectURL(wav); out.appendChild(au);
      var dl = el('button', 'ta22btn', '⬇️ نزّل WAV'); dl.onclick = function () { download('music-' + mood.value + '.wav', wav); }; out.appendChild(dl);
      out.appendChild(el('p', null, 'مستوى الخرج منخفض جاهز للدكينج تحت الصوت (≈ −20 LUFS) — راجع بسماعك قبل الاستخدام.'));
    };
    b.appendChild(mood); b.appendChild(dur); b.appendChild(mgo); b.appendChild(out);
  }
  function wavEncode(buf) {
    var nCh = buf.numberOfChannels, sr = buf.sampleRate, len = buf.length * nCh * 2 + 44;
    var ab = new ArrayBuffer(len), v = new DataView(ab);
    function ws(off, s) { for (var i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); }
    ws(0, 'RIFF'); v.setUint32(4, len - 8, true); ws(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nCh, true); v.setUint32(24, sr, true); v.setUint32(28, sr * nCh * 2, true); v.setUint16(32, nCh * 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, len - 44, true);
    var off = 44, chans = []; for (var c = 0; c < nCh; c++) chans.push(buf.getChannelData(c));
    for (var i = 0; i < buf.length; i++) for (var c2 = 0; c2 < nCh; c2++) { var s = Math.max(-1, Math.min(1, chans[c2][i])); v.setInt16(off, s * 32767, true); off += 2; }
    return new Blob([ab], { type: 'audio/wav' });
  }

  // ---------- kanban ----------
  var COLS = [['idea', '💡 فكرة'], ['script', '✍️ سكريبت'], ['voice', '🎙️ صوت'], ['frames', '🖼️ فريمات'], ['motion', '🎬 حركة'], ['assembly', '🧩 تجميع'], ['review', '🔍 مراجعة'], ['published', '✅ منشور']];
  async function renderKanban() {
    var b = kbP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'stories_get' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    var stories = r.stories || [];
    COLS.forEach(function (col, ci) {
      b.appendChild(el('strong', null, col[1] + ' (' + stories.filter(function (s) { return s.status === col[0]; }).length + ')'));
      stories.filter(function (s) { return s.status === col[0]; }).forEach(function (st) {
        var c = el('div', 'ta22item'); c.appendChild(el('div', null, st.title + (st.ratings && st.ratings.final != null ? ' — ' + st.ratings.final + '/10' : '')));
        var row = el('div', 'ta22row');
        if (ci > 0) { var prev = el('button', 'ta22btn', '◀ رجوع'); prev.onclick = async function () { await api('/api/search', { action: 'stories_put', story: Object.assign({}, st, { status: COLS[ci - 1][0] }) }); renderKanban(); }; row.appendChild(prev); }
        if (ci < COLS.length - 1) { var next = el('button', 'ta22btn primary', 'تقديم ▶'); next.onclick = async function () { await api('/api/search', { action: 'stories_put', story: Object.assign({}, st, { status: COLS[ci + 1][0] }) }); renderKanban(); }; row.appendChild(next); }
        c.appendChild(row); b.appendChild(c);
      });
    });
  }

  // ---------- A/B tracker ----------
  async function renderAb() {
    var b = abP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'ab_get' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    var list = el('div');
    function draw(tests) {
      tests = Array.isArray(tests) ? tests : [];
      list.innerHTML = '';
      tests.forEach(function (t) {
        var c = el('div', 'ta22item');
        c.appendChild(el('div', null, t.video));
        c.appendChild(el('p', null, 'A: ' + t.a.title + ' | CTR ' + t.a.ctr + '% | مشاهدات ' + t.a.views));
        c.appendChild(el('p', null, 'B: ' + t.b.title + ' | CTR ' + t.b.ctr + '% | مشاهدات ' + t.b.views));
        c.appendChild(el('p', 'ta22ok', t.verdict || 'لسه مفيش حكم'));
        list.appendChild(c);
      });
    }
    draw(r.tests || []);
    var video = el('input'); video.placeholder = 'اسم/رابط الفيديو';
    function variantFields(label) {
      var wrap = el('div'); wrap.appendChild(el('strong', null, label));
      var title = el('input'); title.placeholder = 'العنوان';
      var thumb = el('input'); thumb.placeholder = 'اسم ملف المصغرة';
      var imp = el('input'); imp.type = 'number'; imp.placeholder = 'مرات الظهور';
      var ctr = el('input'); ctr.type = 'number'; ctr.step = '0.1'; ctr.placeholder = 'CTR %';
      var views = el('input'); views.type = 'number'; views.placeholder = 'المشاهدات';
      [title, thumb, imp, ctr, views].forEach(function (x) { wrap.appendChild(x); });
      return { wrap: wrap, get: function () { return { title: title.value, thumb: thumb.value, impressions: +imp.value, ctr: +ctr.value, views: +views.value }; } };
    }
    var va = variantFields('النسخة A'), vb = variantFields('النسخة B');
    var verdict = el('input'); verdict.placeholder = 'الحكم (فاضي = تلقائي من CTR)';
    var save = el('button', 'ta22btn primary', '💾 احفظ الاختبار');
    save.onclick = async function () { var rr = await api('/api/search', { action: 'ab_put', test: { video: video.value, a: va.get(), b: vb.get(), verdict: verdict.value } }); if (rr && rr.ok) draw(Array.isArray(rr.tests) ? rr.tests : []); else errP(b, rr); };
    b.appendChild(list); b.appendChild(el('strong', null, 'اختبار جديد')); b.appendChild(video); b.appendChild(va.wrap); b.appendChild(vb.wrap); b.appendChild(verdict); b.appendChild(save);
  }

  // ---------- retention + demographics + GA4 RT ----------
  async function renderRetention() {
    var b = rtP.body; b.innerHTML = '';
    var vid = el('input'); vid.placeholder = 'رقم فيديو يوتيوب'; vid.dir = 'ltr';
    var title = el('input'); title.placeholder = 'عنوان الفيديو';
    var go = el('button', 'ta22btn primary', '📉 هات الاحتفاظ');
    var out = el('div');
    go.onclick = async function () {
      out.innerHTML = '<p>بنجيب…</p>';
      var r = await api('/api/deploy', { action: 'youtube_retention', videoId: vid.value });
      if (r && r.ok) {
        var sug = await api('/api/search', { action: 'retention_suggest', points: r.points, title: title.value });
        out.innerHTML = '';
        if (sug && sug.ok) { out.appendChild(el('p', 'ta22ok', 'بداية ' + ((sug.summary && sug.summary.startWatch) || 0) + '% — نهاية ' + ((sug.summary && sug.summary.endWatch) || 0) + '% — متوسط ' + ((sug.summary && sug.summary.avgWatch) || 0) + '%')); (sug.summary && Array.isArray(sug.summary.dropoffs) ? sug.summary.dropoffs : []).forEach(function (d) { out.appendChild(el('p', 'ta22bad', 'هبوط عند ' + d.at + '% من الفيديو (−' + d.drop + '%)')); }); out.appendChild(el('p', null, sug.suggestions)); }
      } else { out.innerHTML = ''; out.appendChild(el('p', null, (r && r.note) || 'مش مربوط — استخدم الإدخال اليدوي تحت.')); }
    };
    b.appendChild(vid); b.appendChild(title); b.appendChild(go); b.appendChild(out);
    b.appendChild(el('strong', null, 'إدخال يدوي (من YouTube Studio)'));
    var manual = el('textarea'); manual.placeholder = 'مثال: أول 3 ثواني 80%، نص الفيديو 45%، النهاية 20%، متوسط المشاهدة 0:32';
    var mgo = el('button', 'ta22btn', '💡 اقترح تحسينات');
    mgo.onclick = async function () { var r = await api('/api/search', { action: 'retention_suggest', points: [], title: title.value, manual: manual.value }); out.innerHTML = ''; if (r && r.ok) out.appendChild(el('p', null, r.suggestions)); else errP(out, r); };
    b.appendChild(manual); b.appendChild(mgo);
    b.appendChild(el('strong', null, '👥 الديموغرافيا'));
    var demo = el('button', 'ta22btn', '👥 هات الديموغرافيا');
    demo.onclick = async function () { out.innerHTML = '<p>بنجيب…</p>'; var r = await api('/api/deploy', { action: 'youtube_demographics' }); out.innerHTML = ''; if (!r || !r.ok) { out.appendChild(el('p', null, (r && r.note) || 'مش مربوط')); return; } out.appendChild(el('strong', null, 'عمر/جنس')); (r.ageGender || []).forEach(function (x) { out.appendChild(el('p', null, '• ' + x.key + ': ' + x.value + '%')); }); out.appendChild(el('strong', null, 'جغرافيا')); (r.geography || []).forEach(function (x) { out.appendChild(el('p', null, '• ' + x.key + ': ' + x.value + ' مشاهدة')); }); };
    b.appendChild(demo);
    b.appendChild(el('strong', null, '⚡ GA4 لحظي'));
    var prop = el('input'); prop.placeholder = 'GA4 Property ID (رقم)'; prop.dir = 'ltr';
    var rt = el('button', 'ta22btn', '⚡ هات اللحظي');
    rt.onclick = async function () { out.innerHTML = '<p>بنجيب…</p>'; var r = await api('/api/deploy', { action: 'ga4_realtime', propertyId: prop.value }); out.innerHTML = ''; if (r && r.ok) { out.appendChild(el('p', 'ta22ok', 'مستخدمين نشطين دلوقتي: ' + r.activeUsers)); (r.topPages || []).forEach(function (p) { out.appendChild(el('p', null, '• ' + p.page + ': ' + p.users)); }); } else out.appendChild(el('p', null, (r && r.note) || (r && r.error) || 'مش مربوط')); };
    b.appendChild(prop); b.appendChild(rt);
  }

  // ---------- story review ----------
  async function renderReview() {
    var b = rvP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'stories_get' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    var STAGES = [['script', 'سكريبت'], ['voice', 'صوت'], ['frames', 'فريمات'], ['motion', 'حركة'], ['assembly', 'تجميع'], ['review', 'مراجعة'], ['published', 'نشر']];
    (r.stories || []).forEach(function (st) {
      var c = el('div', 'ta22item');
      c.appendChild(el('strong', null, st.title + ' — ' + st.status));
      var idx = STAGES.findIndex(function (s) { return s[0] === st.status; });
      STAGES.forEach(function (sg, i) { c.appendChild(el('p', i <= idx ? 'ta22ok' : null, (i <= idx ? '✓ ' : '○ ') + sg[1])); });
      if (st.script) c.appendChild(el('p', null, 'السكريبت: ' + String(st.script).slice(0, 300) + '…'));
      if (st.ratings && st.ratings.final != null) c.appendChild(el('p', null, 'التقييم: ' + st.ratings.final + '/10'));
      if (st.links && st.links.youtube) c.appendChild(copyBtn(st.links.youtube, '🔗 يوتيوب'));
      if (st.review) c.appendChild(el('p', null, 'آخر مراجعة: ' + (st.review.verdict === 'approved' ? 'معتمدة' : 'تعديلات') + ' — ' + (st.review.note || '')));
      var note = el('input'); note.placeholder = 'ملاحظة المراجعة';
      var row = el('div', 'ta22row');
      var ap = el('button', 'ta22btn primary', '✅ اعتمد');
      ap.onclick = async function () { var rr = await api('/api/search', { action: 'story_review', id: st.id, verdict: 'approve', note: note.value }); c.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتبعت للغرفة' : 'فشل')); };
      var ch = el('button', 'ta22btn', '🔧 اطلب تعديل');
      ch.onclick = async function () { var rr = await api('/api/search', { action: 'story_review', id: st.id, verdict: 'changes', note: note.value }); c.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتبعت للغرفة' : 'فشل')); };
      row.appendChild(ap); row.appendChild(ch); c.appendChild(note); c.appendChild(row); b.appendChild(c);
    });
    var refresh = el('button', 'ta22btn', '🔄 حدّث الحالة'); refresh.onclick = renderReview; b.appendChild(refresh);
  }

  // ---------- guide ----------
  var GUIDE = [
    ['🗂️ إدارة المحتوى', 'تصفح ملفات الغرفة، معاينة، إعادة تسمية، حذف ملفات زيكو، وروابط مشاركة مؤقتة.'],
    ['🤖 الأتمتة', 'جدول ملخصات وترجمات وحزم محتوى ومسح منافسين — بتتنفذ مع كرون السيرفر.'],
    ['▶️ سكربتات محفوظة', 'احفظ كود Python/JavaScript وشغّله بضغطة، والمخرجات بتتسجل.'],
    ['💬 مشاعر التعليقات', 'الصق تعليقات أو رابط يوتيوب: تصنيف + مواضيع + ردود مقترحة.'],
    ['🔍 محلل العناوين', 'موضوع → عناوين منافسين + كلمات مفتاحية + 3 عناوين محسّنة.'],
    ['🐞 سجل الأخطاء', 'أخطاء المتصفح والسيرفر بتتجمع هنا تلقائيًا.'],
    ['📚 قاعدة القصص', 'كل قصة: سكريبت، حالة، تقييم، روابط، مشاهدات.'],
    ['📋 لوحة الإنتاج', 'كانبان بمراحل الإنتاج — حرّك البطاقات بأسهم.'],
    ['📝 مراجعة القصص', 'اعتمد أو اطلب تعديل — بيتبعت للغرفة.'],
    ['📈 أداء القناة وGA4', 'مشاهدات يوتيوب + Search Console + إعدادات GA4/GTM.'],
    ['📉 الاحتفاظ والديموغرافيا', 'منحنى الاحتفاظ ونقاط الهبوط + عمر/جنس/جغرافيا + GA4 لحظي.'],
    ['🧪 اختبار العناوين A/B', 'نسختين عنوان/مصغرة + CTR + حكم تلقائي.'],
    ['📱 نشر اجتماعي', 'حزم نسخ جاهزة + فتح صفحات الرفع + قائمة مراجعة API.'],
    ['🗓️ جدولة النشر', 'طابور نشر بتذكيرات — التنفيذ بعد بوابات 9+ وكلمة تيفا.'],
    ['🔔 الإشعارات', 'أحداث النشر والتنبيهات من الغرفة.'],
    ['🎨 استوديو التصميم', 'مصغرات 9:16، إزالة خلفية، لوجو، فحص SEO للمصغرة.'],
    ['🖼️ أدوات الصور والميديا', 'توليد صور، OCR، وسوم، تلوين، ميديا مجانية، طقس، أخبار، ترند، هاشتاجات، أسئلة تفاعلية.'],
    ['🎬 أدوات الفيديو والصوت', 'تفريغ+SRT، تنظيف صوت، نبرة صوت، إزالة خلفية فيديو، وسوم تلقائية، فيديو من نص، تحليل، موسيقى خلفية.'],
    ['🏭 خط إنتاج تلقائي', 'فكرة → سكريبت → حزمة نشر في قاعدة القصص. ما بينشرش لوحده.'],
    ['🌐 نسخ بلغات تانية', 'ترجمة سكريبت + SRT جاهز للتجميع.'],
    ['✈️ تيليجرام', 'إعلانات نشر لقناة تيليجرام (التوكن من الخزنة).'],
    ['🧾 سجل الخدمات', 'حالة كل خدمة مربوطة + اختبار صحة بضغطة.'],
    ['💻 RSCode', 'VS Code أعيد بناؤه بـ Rust: تحميل رسمي لكل الأنظمة + تحذير النطاقات المزيفة + استخدام الفريق.'],
    ['🧪 مختبر APIs', 'ابعت طلبات GET/POST واحفظ إعدادات.'],
    ['🔢 أرقام القناة', 'مشاهدات كل قصة + تقرير أسبوعي.'],
    ['🗓️ مخطط الأسبوع والتصدير', 'خطة 7 أيام من الطابور + تصدير CSV/JSON + مزامنة Sheets.'],
    ['🚀 حالة النشر', 'آخر تشغيلات GitHub Actions + تطابق النسخة الحية مع الريبو.'],
    ['🔴 بث مباشر', 'جهّز بث يوتيوب (خاص) — البدء بضغطة تيفا في Studio.']
  ];
  function renderGuide() {
    var b = gdP.body; b.innerHTML = '';
    var q = el('input'); q.placeholder = 'ابحث في الدليل…';
    var list = el('div');
    function draw(items) { list.innerHTML = ''; items.forEach(function (g) { var c = el('div', 'ta22item'); c.appendChild(el('div', null, g[0])); c.appendChild(el('p', null, g[1])); list.appendChild(c); }); }
    q.oninput = function () { draw(GUIDE.filter(function (g) { return (g[0] + g[1]).indexOf(q.value) >= 0; })); };
    b.appendChild(q); b.appendChild(list); draw(GUIDE);
  }

  // ---------- weekly plan + export ----------
  async function renderWeek() {
    var b = wkP.body; b.innerHTML = '';
    var out = el('div');
    var plan = el('button', 'ta22btn primary', '🗓️ اعمل خطة الأسبوع');
    plan.onclick = async function () { out.innerHTML = '<p>بنخطط…</p>'; var r = await api('/api/search', { action: 'weekly_plan', toHub: true }); out.innerHTML = ''; if (r && r.ok) { out.appendChild(el('p', null, r.text)); out.appendChild(copyBtn(r.text)); out.appendChild(el('p', 'ta22ok', 'اتبعتت للغرفة كمان.')); } else errP(out, r); };
    var expCsv = el('button', 'ta22btn', '⬇️ تصدير CSV');
    expCsv.onclick = async function () { var r = await api('/api/search', { action: 'export_data' }); if (r && r.ok) download('stories.csv', new Blob(['\ufeff' + r.csv], { type: 'text/csv' })); };
    var expJson = el('button', 'ta22btn', '⬇️ تصدير JSON');
    expJson.onclick = async function () { var r = await api('/api/search', { action: 'export_data' }); if (r && r.ok) download('stories.json', new Blob([r.json], { type: 'application/json' })); };
    var sheets = el('button', 'ta22btn', '📊 مزامنة Google Sheets');
    sheets.onclick = async function () { out.innerHTML = '<p>بنمزامن…</p>'; var r = await api('/api/search', { action: 'export_data' }); var rows = [['id', 'title', 'status', 'rating', 'youtube', 'views']]; try { JSON.parse(r.json).stories.forEach(function (s) { rows.push([s.id, s.title, s.status, s.ratings && s.ratings.final != null ? s.ratings.final : '', s.links && s.links.youtube || '', s.viewsLog && s.viewsLog.length ? s.viewsLog[s.viewsLog.length - 1].views : 0]); }); } catch (e) {} var rr = await api('/api/deploy', { action: 'sheets_sync', rows: rows }); out.innerHTML = ''; if (rr && rr.ok) { out.appendChild(el('p', 'ta22ok', '✓ اتزامن')); out.appendChild(copyBtn(rr.url, '🔗 الشيت')); } else out.appendChild(el('p', null, (rr && rr.note) || (rr && rr.error) || 'فشل')); };
    b.appendChild(plan); b.appendChild(expCsv); b.appendChild(expJson); b.appendChild(sheets); b.appendChild(out);
  }

  // ---------- deploy status ----------
  async function renderDeploy() {
    var b = dpP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/deploy', { action: 'deploy_status' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    b.appendChild(el('p', r.parity ? 'ta22ok' : 'ta22bad', 'النسخة الحية: ' + r.liveVersion + ' — الريبو: ' + r.repoVersion + (r.parity ? ' — متطابقين ✓' : ' — فيه فرق ⚠️')));
    (r.runs || []).forEach(function (w) { var c = el('div', 'ta22item'); c.appendChild(el('div', null, w.name + ' — ' + w.status + (w.conclusion ? ' / ' + w.conclusion : ''))); c.appendChild(el('p', null, String(w.at || '').slice(0, 19).replace('T', ' '))); b.appendChild(c); });
  }


  // share-link buttons injected into the content manager
  setInterval(function () {
    var body = document.getElementById('ta23contentBody');
    if (!body) return;
    body.querySelectorAll('.ta22item').forEach(function (item) {
      if (item.dataset.shareDone) return; item.dataset.shareDone = '1';
      var nameEl = item.querySelector('div');
      var name = nameEl ? nameEl.textContent.split(' — ')[0].trim() : '';
      if (!name) return;
      var row = el('div', 'ta22row');
      [1, 24, 168].forEach(function (h) {
        var btn = el('button', 'ta22btn', '🔗 رابط ' + (h === 1 ? 'ساعة' : h === 24 ? 'يوم' : 'أسبوع'));
        btn.onclick = async function () { var r = await api('/api/search', { action: 'share_link', name: name, hours: h }); if (r && r.ok) { try { await navigator.clipboard.writeText(r.url); btn.textContent = '✓ اتنسخ'; } catch (e) { btn.textContent = r.url; } } };
        row.appendChild(btn);
      });
      item.appendChild(row);
    });
  }, 1500);

  var plP2 = makePanel('ta24playlists', '📺 قوائم التشغيل');
  var svP = makePanel('ta24surveys', '📊 استبيانات الجمهور');
  var mtP = makePanel('ta24meetings', '📅 حجز اجتماع');
  var styP = makePanel('ta24style', '✍️ أسلوب بطاطس');
  var crmP = makePanel('ta24crm', '🤝 عملائي');

  async function renderPlaylists() {
    var b = plP2.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/deploy', { action: 'youtube_playlists' });
    var st = await api('/api/search', { action: 'stories_get' });
    b.innerHTML = '';
    if (r && r.ok) {
      (r.playlists || []).forEach(function (p) { b.appendChild(el('p', null, '• ' + p.title + ' (' + p.count + ' فيديو)')); });
      var title = el('input'); title.placeholder = 'اسم قائمة جديدة (رعب/حب/أكشن)';
      var create = el('button', 'ta22btn primary', '➕ اعمل قائمة');
      create.onclick = async function () { var rr = await api('/api/deploy', { action: 'youtube_playlists', mode: 'create', title: title.value }); b.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتعملت' : (rr && rr.error) || 'فشل')); };
      var pid = el('input'); pid.placeholder = 'رقم القائمة'; pid.dir = 'ltr';
      var vid = el('input'); vid.placeholder = 'رقم الفيديو'; vid.dir = 'ltr';
      var add = el('button', 'ta22btn', '➕ ضيف فيديو للقائمة');
      add.onclick = async function () { var rr = await api('/api/deploy', { action: 'youtube_playlists', mode: 'add', playlistId: pid.value, videoId: vid.value }); b.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتضاف' : (rr && rr.error) || 'فشل')); };
      b.appendChild(title); b.appendChild(create); b.appendChild(pid); b.appendChild(vid); b.appendChild(add);
    } else b.appendChild(el('p', null, (r && r.note) || 'يوتيوب مش مربوط — التجميع المحلي تحت.'));
    b.appendChild(el('strong', null, 'تجميع محلي حسب النوع'));
    var groups = {};
    (st && st.stories || []).filter(function (s) { return s.status === 'published'; }).forEach(function (s) { var g = /رعب|بكاء|خوف/.test(s.title) ? 'رعب' : /حب|قلب/.test(s.title) ? 'حب' : 'أكشن/عام'; (groups[g] = groups[g] || []).push(s.title); });
    Object.keys(groups).forEach(function (g) { b.appendChild(el('p', null, g + ': ' + groups[g].join('، '))); });
  }

  async function renderSurveys() {
    var b = svP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'survey_list' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    (r.surveys || []).forEach(function (sv) {
      var c = el('div', 'ta22item'); c.appendChild(el('div', null, sv.title + ' — ' + (sv.responses || []).length + ' رد'));
      c.appendChild(copyBtn(location.origin + '/survey.html?id=' + sv.id, '🔗 رابط الاستبيان'));
      (sv.questions || []).forEach(function (q, qi) {
        c.appendChild(el('strong', null, q.q));
        (q.options || []).forEach(function (opt) {
          var n = (sv.responses || []).filter(function (x) { return x.answers && x.answers[qi] === opt; }).length;
          var pct = sv.responses && sv.responses.length ? Math.round(n / sv.responses.length * 100) : 0;
          var bar = el('div'); bar.style.cssText = 'background:#d4a017;height:14px;width:' + pct + '%;min-width:2px;border-radius:4px';
          c.appendChild(el('p', null, opt + ' — ' + n + ' (' + pct + '%)')); c.appendChild(bar);
        });
      });
      b.appendChild(c);
    });
    var title = el('input'); title.placeholder = 'عنوان الاستبيان';
    var qs = el('textarea'); qs.placeholder = 'كل سطر: السؤال | خيار1 | خيار2 | خيار3'; qs.style.minHeight = '100px';
    var save = el('button', 'ta22btn primary', '💾 انشر الاستبيان');
    save.onclick = async function () { var questions = qs.value.split('\n').filter(Boolean).map(function (ln) { var parts = ln.split('|').map(function (x) { return x.trim(); }); return { q: parts[0], options: parts.slice(1) }; }); var rr = await api('/api/search', { action: 'survey_put', survey: { title: title.value, questions: questions } }); if (rr && rr.ok) renderSurveys(); else errP(b, rr); };
    b.appendChild(el('strong', null, 'استبيان جديد')); b.appendChild(title); b.appendChild(qs); b.appendChild(save);
  }

  async function renderMeetings() {
    var b = mtP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'meeting_list' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    b.appendChild(copyBtn(location.origin + '/book.html', '🔗 رابط الحجز العام'));
    b.appendChild(el('strong', null, 'الحجوزات'));
    (r.bookings || []).forEach(function (x) { b.appendChild(el('p', null, '• ' + x.name + ' — ' + x.slot + (x.note ? ' — ' + x.note : ''))); });
    var slots = el('textarea'); slots.placeholder = 'مواعيد متاحة (سطر لكل موعد، مثال: السبت 20:00)'; slots.value = (r.availability || []).join('\n'); slots.style.minHeight = '100px';
    var save = el('button', 'ta22btn primary', '💾 احفظ المواعيد');
    save.onclick = async function () { var rr = await api('/api/search', { action: 'meeting_put', availability: slots.value.split('\n').filter(Boolean) }); b.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتحفظ' : 'فشل')); };
    b.appendChild(el('strong', null, 'المواعيد المتاحة')); b.appendChild(slots); b.appendChild(save);
  }

  async function renderStyle() {
    var b = styP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'style_get' });
    b.innerHTML = '';
    var p = (r && r.profile) || {};
    b.appendChild(el('p', null, 'الدليل والأمثلة دي بتوجّه كل توليد قصص في خط الإنتاج.'));
    var guide = el('textarea'); guide.placeholder = 'دليل الأسلوب: صوت الراوي، إيقاع، كلمات ممنوعة…'; guide.value = p.guide || ''; guide.style.minHeight = '120px';
    var examples = el('textarea'); examples.placeholder = 'سكريبتات معتمدة (افصل بينها بسطر ---)'; examples.value = (p.examples || []).join('\n---\n'); examples.style.minHeight = '120px';
    var horror = el('input'); horror.placeholder = 'ملاحظات الرعب'; horror.value = p.genres && p.genres.horror || '';
    var love = el('input'); love.placeholder = 'ملاحظات الحب'; love.value = p.genres && p.genres.love || '';
    var action = el('input'); action.placeholder = 'ملاحظات الأكشن'; action.value = p.genres && p.genres.action || '';
    var save = el('button', 'ta22btn primary', '💾 احفظ الأسلوب');
    save.onclick = async function () { var rr = await api('/api/search', { action: 'style_put', profile: { guide: guide.value, examples: examples.value.split('---').map(function (x) { return x.trim(); }).filter(Boolean), genres: { horror: horror.value, love: love.value, action: action.value } } }); b.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتحفظ — هيتطبق على التوليد الجاي' : 'فشل')); };
    b.appendChild(guide); b.appendChild(examples); b.appendChild(horror); b.appendChild(love); b.appendChild(action); b.appendChild(save);
  }

  async function renderCrm() {
    var b = crmP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var r = await api('/api/search', { action: 'crm_get' });
    b.innerHTML = '';
    if (!r || !r.ok) return errP(b, r);
    var LABELS = { lead: 'عميل محتمل', active: 'شغال', review: 'مراجعة', done: 'خلص' };
    var list = el('div');
    function draw(clients) {
      list.innerHTML = '';
      clients.forEach(function (c) {
        var card = el('div', 'ta22item');
        card.appendChild(el('div', null, c.name + ' — ' + (LABELS[c.status] || c.status) + (c.followUp ? ' — متابعة: ' + c.followUp : '')));
        card.appendChild(el('p', null, (c.project || '') + ' | ' + (c.contact || '') + ' | ' + (c.notes || '')));
        var del = el('button', 'ta22btn danger', '🗑️'); del.onclick = async function () { var rr = await api('/api/search', { action: 'crm_put', deleteId: c.id }); if (rr && rr.ok) draw(rr.clients); };
        card.appendChild(del); list.appendChild(card);
      });
    }
    draw(r.clients || []);
    var name = el('input'); name.placeholder = 'اسم العميل';
    var contact = el('input'); contact.placeholder = 'وسيلة التواصل';
    var project = el('input'); project.placeholder = 'المشروع';
    var status = el('select'); Object.keys(LABELS).forEach(function (k) { var o = el('option', null, LABELS[k]); o.value = k; status.appendChild(o); });
    var followUp = el('input'); followUp.type = 'date';
    var notes = el('textarea'); notes.placeholder = 'ملاحظات';
    var save = el('button', 'ta22btn primary', '💾 أضف عميل');
    save.onclick = async function () { var rr = await api('/api/search', { action: 'crm_put', client: { name: name.value, contact: contact.value, project: project.value, status: status.value, followUp: followUp.value, notes: notes.value } }); if (rr && rr.ok) draw(rr.clients); else errP(b, rr); };
    b.appendChild(list); b.appendChild(el('strong', null, 'عميل جديد')); b.appendChild(name); b.appendChild(contact); b.appendChild(project); b.appendChild(status); b.appendChild(followUp); b.appendChild(notes); b.appendChild(save);
    b.appendChild(el('p', null, 'تذكير المتابعة بيتبعت في الغرفة صباح يوم المتابعة.'));
  }

  var smP = makePanel('ta24smart', '🧠 أدوات ذكية');
  var lnP = makePanel('ta24links', '🔗 روابط وإعدادات إنتاج');
  var pinP = makePanel('ta24pinterest', '📌 Pinterest');

  function renderSmart() {
    var b = smP.body; b.innerHTML = '';
    var out = el('div');
    b.appendChild(el('strong', null, '🛡️ فحص أمان المحتوى (تنبيهات بس — القرار لتيفا وأميليا)'));
    var script = el('textarea'); script.placeholder = 'السكريبت…'; script.style.minHeight = '90px';
    var desc = el('textarea'); desc.placeholder = 'الوصف…';
    var thumb = el('input'); thumb.type = 'file'; thumb.accept = 'image/*';
    var sf = el('button', 'ta22btn primary', '🛡️ افحص');
    sf.onclick = async function () { out.innerHTML = '<p>بنفحص…</p>'; var body = { action: 'safety_check', script: script.value, description: desc.value }; if (thumb.files[0]) body.image = await fileToB64(thumb.files[0]); var r = await api('/api/search', body); out.innerHTML = ''; if (!r || !r.ok) return errP(out, r); out.appendChild(el('p', r.overall === 'آمن' ? 'ta22ok' : 'ta22bad', 'الحالة العامة: ' + r.overall)); (r.flags || []).forEach(function (f) { out.appendChild(el('p', null, '⚠️ ' + f.type + ' (' + f.severity + '): ' + f.detail + ' — إصلاح: ' + f.fix)); }); out.appendChild(el('p', null, r.note || '')); };
    b.appendChild(script); b.appendChild(desc); b.appendChild(thumb); b.appendChild(sf);
    b.appendChild(el('strong', null, '✨ تحسين القصة'));
    var imp = el('button', 'ta22btn', '✨ حسّن السكريبت');
    imp.onclick = async function () { out.innerHTML = '<p>بنراجع…</p>'; var r = await api('/api/search', { action: 'story_improve', script: script.value }); out.innerHTML = ''; if (r && r.ok) out.appendChild(el('p', null, r.critique)); else errP(out, r); };
    b.appendChild(imp);
    b.appendChild(el('strong', null, '🔑 كلمات طويلة الذيل'));
    var topic = el('input'); topic.placeholder = 'موضوع القصة';
    var lt = el('button', 'ta22btn', '🔑 ولّد');
    lt.onclick = async function () { out.innerHTML = '<p>بنولّد…</p>'; var r = await api('/api/search', { action: 'longtail', topic: topic.value }); out.innerHTML = ''; if (r && r.ok) (r.keywords || []).forEach(function (k) { out.appendChild(el('p', null, '• ' + k.kw + ' — ' + k.intent)); }); else errP(out, r); };
    b.appendChild(topic); b.appendChild(lt);
    b.appendChild(el('strong', null, '📧 تحليل إيميل تعاون'));
    var email = el('textarea'); email.placeholder = 'الصق الإيميل…';
    var ep = el('button', 'ta22btn', '📧 حلّل واحفظ في العملاء');
    ep.onclick = async function () { out.innerHTML = '<p>بنحلّل…</p>'; var r = await api('/api/search', { action: 'email_parse', text: email.value }); out.innerHTML = ''; if (!r || !r.ok) return errP(out, r); r.lead = r.lead || {}; out.appendChild(el('p', null, (r.lead.name || 'عميل') + ' — ' + (r.lead.offer || '') + ' — ' + (r.lead.contact || '') + ' — موعد: ' + (r.lead.deadline || '—') + ' — ميزانية: ' + (r.lead.budget || '—'))); var save = el('button', 'ta22btn primary', '💾 احفظ كعميل'); save.onclick = async function () { var rr = await api('/api/search', { action: 'crm_put', client: { name: r.lead.name, contact: r.lead.contact, project: r.lead.offer, status: 'lead', notes: 'موعد: ' + r.lead.deadline + ' | ميزانية: ' + r.lead.budget } }); out.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتحفظ في «عملائي»' : 'فشل')); }; out.appendChild(save); };
    b.appendChild(email); b.appendChild(ep); b.appendChild(out);
  }

  function renderPinterest() {
    var b = pinP.body; b.innerHTML = '';
    var cv = el('canvas'); cv.width = 1000; cv.height = 1500; cv.style.width = '100%'; cv.style.maxWidth = '260px'; cv.style.border = '1px solid #888';
    var ctx = cv.getContext('2d'); var bg = null;
    var f = el('input'); f.type = 'file'; f.accept = 'image/*';
    f.onchange = function () { var im = new Image(); im.onload = function () { bg = im; draw(); }; im.src = URL.createObjectURL(f.files[0]); };
    var title = el('input'); title.placeholder = 'عنوان الـPin';
    var desc = el('textarea'); desc.placeholder = 'وصف الـPin';
    var link = el('input'); link.placeholder = 'رابط الوجهة (يوتيوب)'; link.dir = 'ltr';
    function draw() { if (bg) { var s = Math.max(1000 / bg.width, 1500 / bg.height); ctx.drawImage(bg, (1000 - bg.width * s) / 2, (1500 - bg.height * s) / 2, bg.width * s, bg.height * s); } else { ctx.fillStyle = '#3a2a00'; ctx.fillRect(0, 0, 1000, 1500); } ctx.textAlign = 'center'; ctx.direction = 'rtl'; ctx.font = 'bold 84px Arial'; ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(title.value || '', 500, 300); ctx.fillStyle = '#ffd700'; ctx.fillText(title.value || '', 500, 300); }
    title.oninput = draw;
    var exp = el('button', 'ta22btn primary', '⬇️ نزّل صورة الـPin');
    exp.onclick = function () { cv.toBlob(function (bl) { download('pin.png', bl); }); };
    var open = el('button', 'ta22btn', '↗️ افتح Pinterest');
    open.onclick = function () { window.open('https://www.pinterest.com/pin-builder/', '_blank'); };
    b.appendChild(f); b.appendChild(title); b.appendChild(desc); b.appendChild(link); b.appendChild(cv); b.appendChild(exp); b.appendChild(copyBtn(title.value, '📋 العنوان')); b.appendChild(open); draw();
  }

  async function renderLinks() {
    var b = lnP.body; b.innerHTML = '';
    var out = el('div');
    b.appendChild(el('strong', null, '🔗 روابط قصيرة'));
    var url = el('input'); url.placeholder = 'https://…'; url.dir = 'ltr';
    var mk = el('button', 'ta22btn primary', '🔗 قصّر');
    mk.onclick = async function () { var r = await api('/api/search', { action: 'shortlink_create', url: url.value }); out.innerHTML = ''; if (r && r.ok) { out.appendChild(el('p', 'ta22ok', r.short)); out.appendChild(copyBtn(r.short)); } else errP(out, r); };
    var listBtn = el('button', 'ta22btn', '📋 روابطي ونقراتها');
    listBtn.onclick = async function () { var r = await api('/api/search', { action: 'shortlink_list' }); out.innerHTML = ''; (r && r.links || []).forEach(function (l) { out.appendChild(el('p', null, l.code + ' — ' + l.clicks + ' نقرة — ' + l.url)); }); };
    b.appendChild(url); b.appendChild(mk); b.appendChild(listBtn);
    b.appendChild(el('strong', null, '📥 صندوق تيليجرام'));
    var inbox = el('button', 'ta22btn', '📥 هات الرسايل');
    inbox.onclick = async function () { out.innerHTML = '<p>بنجيب…</p>'; var r = await api('/api/search', { action: 'telegram_inbox' }); out.innerHTML = ''; if (!r || !r.ok) return errP(out, r); if (!r.configured) { out.appendChild(el('p', null, r.note)); return; } (r.tickets || []).forEach(function (t) { var c = el('div', 'ta22item'); c.appendChild(el('div', null, t.from + ': ' + t.text + (t.replied ? ' ✓' : ''))); var reply = el('input'); reply.placeholder = 'ردك…'; var send = el('button', 'ta22btn', '✈️ رد'); send.onclick = async function () { var rr = await api('/api/search', { action: 'telegram_reply', chatId: t.chatId, text: reply.value }); c.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتبعت' : 'فشل')); }; c.appendChild(reply); c.appendChild(send); out.appendChild(c); }); };
    b.appendChild(inbox);
    b.appendChild(el('strong', null, '🎛️ إعدادات الإنتاج'));
    var ps = await api('/api/search', { action: 'prod_settings' });
    var st = (ps && ps.settings) || {};
    function numField(label, key) { var wrap = el('div'); wrap.appendChild(el('p', null, label)); var inp = el('input'); inp.type = 'number'; inp.step = 'any'; inp.value = st[key]; inp.dataset.key = key; wrap.appendChild(inp); return { wrap: wrap, inp: inp }; }
    var fields = [numField('هدف LUFS', 'lufs'), numField('سقف True Peak', 'truePeak'), numField('حجم الترجمة', 'subSize'), numField('هامش الترجمة', 'subMargin'), numField('عتبة الصمت dB', 'silenceDb'), numField('فجوة الصمت (ثواني)', 'silenceGap'), numField('حجم العنوان الذهبي', 'goldSize')];
    fields.forEach(function (f) { b.appendChild(f.wrap); });
    var gold = el('input'); gold.placeholder = 'نص العنوان الذهبي'; gold.value = st.goldTitle || '';
    var savePs = el('button', 'ta22btn primary', '💾 احفظ الإعدادات');
    savePs.onclick = async function () { var settings = { goldTitle: gold.value }; fields.forEach(function (f) { settings[f.inp.dataset.key] = +f.inp.value; }); var r = await api('/api/search', { action: 'prod_settings', settings: settings }); out.appendChild(el('p', r && r.ok ? 'ta22ok' : 'ta22bad', r && r.ok ? '✓ اتحفظت — الأدوات هتستخدمها' : 'فشل')); };
    b.appendChild(gold); b.appendChild(savePs);
    b.appendChild(el('strong', null, '✏️ تعديل بيانات يوتيوب (بكلمة تيفا)'));
    var vid = el('input'); vid.placeholder = 'رقم الفيديو'; vid.dir = 'ltr';
    var ntitle = el('input'); ntitle.placeholder = 'العنوان الجديد';
    var approval = el('input'); approval.placeholder = 'كلمة تيفا المسجلة (إلزامي)';
    var edit = el('button', 'ta22btn', '✏️ طبّق التعديل');
    edit.onclick = async function () { var r = await api('/api/deploy', { action: 'yt_metadata_edit', videoId: vid.value, title: ntitle.value, tevaApproval: approval.value }); out.innerHTML = ''; if (r && r.ok) out.appendChild(el('p', 'ta22ok', '✓ اتعدّل واتسجل: ' + ((r.log && r.log.old && r.log.old.title) || '') + ' ← ' + ((r.log && r.log.new && r.log.new.title) || ''))); else errP(out, r); };
    b.appendChild(vid); b.appendChild(ntitle); b.appendChild(approval); b.appendChild(edit); b.appendChild(out);
    b.appendChild(el('strong', null, '🔎 بحث القصص وRSS'));
    b.appendChild(copyBtn(location.origin + '/search.html', '🔗 صفحة البحث العامة'));
    b.appendChild(copyBtn(location.origin + '/api/search?action=rss_feed', '🔗 رابط RSS'));
  }

  var nlP = makePanel('ta24newsletter', '📬 النشرة والجمهور');
  var secP = makePanel('ta24security', '🛡️ الأمان والمراقبة');

  async function renderNewsletter() {
    var b = nlP.body; b.innerHTML = '<p>بنحمّل…</p>';
    var dash = await api('/api/search', { action: 'analytics_dash' });
    var subs = await api('/api/search', { action: 'newsletter_list' });
    var st = await api('/api/search', { action: 'settings_get' });
    b.innerHTML = '';
    var out = el('div');
    b.appendChild(el('strong', null, '📊 تحليلات الخصوصية (تجميعي — من غير كوكيز)'));
    if (dash && dash.ok) {
      b.appendChild(el('p', 'ta22ok', 'مشاهدات صفحات: ' + dash.pageviews + ' خلال ' + dash.days + ' يوم'));
      (dash.topPages || []).forEach(function (p) { b.appendChild(el('p', null, '• ' + p.key + ': ' + p.count)); });
      b.appendChild(el('strong', null, 'خريطة النقرات'));
      var heat = el('div'); heat.style.cssText = 'display:grid;grid-template-columns:repeat(10,1fr);gap:2px;max-width:300px';
      var max = 1; Object.values(dash.heat || {}).forEach(function (v) { max = Math.max(max, v); });
      for (var gy = 0; gy < 10; gy++) for (var gx = 0; gx < 10; gx++) { var v = (dash.heat || {})[gx + ',' + gy] || 0; var cell = el('div'); cell.style.cssText = 'height:18px;border-radius:3px;background:rgba(212,160,23,' + (v / max).toFixed(2) + ')'; cell.title = v; heat.appendChild(cell); }
      b.appendChild(heat);
    }
    b.appendChild(el('strong', null, '📬 نشرة بطاطس'));
    b.appendChild(el('p', null, 'مشتركين مؤكدين: ' + (subs && subs.subscribers || []).filter(function (x) { return x.confirmed; }).length + ' — الاشتراك بتأكيد مزدوج من الصفحات العامة.'));
    var subject = el('input'); subject.placeholder = 'عنوان النشرة';
    var html = el('textarea'); html.placeholder = 'محتوى النشرة (قصص مختارة وروابط)…'; html.style.minHeight = '100px';
    var send = el('button', 'ta22btn primary', '📤 ابعت النشرة');
    send.onclick = async function () { if (!confirm('ابعت النشرة لكل المشتركين المؤكدين؟')) return; out.innerHTML = '<p>بنبعت على دفعات…</p>'; var r = await api('/api/search', { action: 'newsletter_send', subject: subject.value, html: html.value, tevaTap: 'ابعت' }); out.innerHTML = ''; if (r && r.ok) out.appendChild(el('p', 'ta22ok', '✓ اتبعت ' + r.sent + ' — فشل ' + r.failed)); else errP(out, r); };
    b.appendChild(subject); b.appendChild(html); b.appendChild(send);
    b.appendChild(el('strong', null, '💌 رسايل الترحيب (3)'));
    var drip = await api('/api/search', { action: 'drip_get' });
    var dripFields = [];
    (drip && drip.messages || []).forEach(function (m, i) { var t = el('input'); t.placeholder = 'عنوان الرسالة ' + (i + 1); t.value = m.subject; var bd = el('textarea'); bd.value = m.body; var dd = el('input'); dd.type = 'number'; dd.value = m.delayDays; dd.placeholder = 'بعد كام يوم'; b.appendChild(t); b.appendChild(bd); b.appendChild(dd); dripFields.push({ t: t, bd: bd, dd: dd }); });
    var saveDrip = el('button', 'ta22btn', '💾 احفظ الترحيب');
    saveDrip.onclick = async function () { var r = await api('/api/search', { action: 'drip_put', messages: dripFields.map(function (f) { return { subject: f.t.value, body: f.bd.value, delayDays: +f.dd.value }; }) }); out.appendChild(el('p', r && r.ok ? 'ta22ok' : 'ta22bad', r && r.ok ? '✓ اتحفظ' : 'فشل')); };
    b.appendChild(saveDrip);
    b.appendChild(el('strong', null, '📢 شريط إعلانات الصفحات العامة'));
    var bn = await api('/api/search', { action: 'banners_get' });
    (bn && bn.banners || []).forEach(function (x) { b.appendChild(el('p', null, '• ' + x.text + ' (' + x.kind + ')')); });
    var btext = el('input'); btext.placeholder = 'نص الشريط';
    var blink = el('input'); blink.placeholder = 'رابط (اختياري)'; blink.dir = 'ltr';
    var bsave = el('button', 'ta22btn', '💾 أضف شريط');
    bsave.onclick = async function () { var r = await api('/api/search', { action: 'banners_put', banner: { text: btext.value, link: blink.value, kind: 'story' } }); if (r && r.ok) renderNewsletter(); };
    b.appendChild(btext); b.appendChild(blink); b.appendChild(bsave);
    b.appendChild(el('strong', null, '🎯 بكسلات وAdSense وإشعارات'));
    var mp = el('input'); mp.placeholder = 'Meta Pixel ID'; mp.value = st && st.metaPixel || ''; mp.dir = 'ltr';
    var tp = el('input'); tp.placeholder = 'TikTok Pixel ID'; tp.value = st && st.tiktokPixel || ''; tp.dir = 'ltr';
    var pt = el('input'); pt.placeholder = 'Pinterest Tag ID'; pt.value = st && st.pinterestTag || ''; pt.dir = 'ltr';
    var ad = el('input'); ad.placeholder = 'AdSense Publisher ID (أرقام)'; ad.value = st && st.adsenseId || ''; ad.dir = 'ltr';
    var adOn = el('label', null, 'تفعيل AdSense '); var adCb = el('input'); adCb.type = 'checkbox'; adCb.style.width = 'auto'; adCb.checked = !!(st && st.adsenseEnabled); adOn.appendChild(adCb);
    var saveSet = el('button', 'ta22btn primary', '💾 احفظ');
    saveSet.onclick = async function () { var r = await api('/api/search', { action: 'settings_put', ga4Id: st.ga4Id, gtmId: st.gtmId, ga4PropertyId: st.ga4PropertyId, metaPixel: mp.value, tiktokPixel: tp.value, pinterestTag: pt.value, adsenseId: ad.value, adsenseEnabled: adCb.checked }); out.appendChild(el('p', r && r.ok ? 'ta22ok' : 'ta22bad', r && r.ok ? '✓ اتحفظ — بيتحقن في الصفحات العامة عند النشر' : (r && r.error) || 'فشل')); };
    var adsTxt = el('button', 'ta22btn', '📄 اعمل ads.txt');
    adsTxt.onclick = async function () { var r = await api('/api/search', { action: 'adsense_txt' }); out.appendChild(el('p', r && r.ok ? 'ta22ok' : 'ta22bad', r && r.ok ? '✓ ' + r.url : (r && r.error) || 'فشل')); };
    var vapid = el('button', 'ta22btn', '🔑 مفاتيح إشعارات Push');
    vapid.onclick = async function () { var r = await api('/api/search', { action: 'vapid_gen' }); out.innerHTML = ''; if (r && r.ok) { out.appendChild(el('p', null, 'VAPID_PUBLIC_KEY: ' + r.publicKey)); out.appendChild(copyBtn(r.publicKey, '📋 العام')); out.appendChild(el('p', 'ta22bad', 'الخاص (مرة واحدة — حطه في إعدادات السيرفر): ' + r.privateKey)); out.appendChild(copyBtn(r.privateKey, '📋 الخاص')); } else errP(out, r); };
    b.appendChild(mp); b.appendChild(tp); b.appendChild(pt); b.appendChild(ad); b.appendChild(adOn); b.appendChild(saveSet); b.appendChild(adsTxt); b.appendChild(vapid); b.appendChild(out);
  }

  async function renderSecurity() {
    var b = secP.body; b.innerHTML = '';
    var out = el('div');
    b.appendChild(el('strong', null, '📡 مراقبة التوفر'));
    var upBtn = el('button', 'ta22btn', '📡 افحص دلوقتي');
    upBtn.onclick = async function () { out.innerHTML = '<p>بنفحص…</p>'; var r = await api('/api/search', { action: 'uptime_check' }); out.innerHTML = ''; if (r && r.ok) r.results.forEach(function (x) { out.appendChild(el('p', x.ok ? 'ta22ok' : 'ta22bad', x.name + ': ' + x.status + ' — ' + x.ms + 'ms')); }); else errP(out, r); };
    var upHist = el('button', 'ta22btn', '📜 السجل');
    upHist.onclick = async function () { var r = await api('/api/search', { action: 'uptime_get' }); out.innerHTML = ''; (r && r.checks || []).slice(0, 10).forEach(function (c) { out.appendChild(el('p', null, String(c.at).slice(0, 19).replace('T', ' ') + ' — ' + c.results.map(function (x) { return x.name + ' ' + x.status; }).join('، '))); }); };
    b.appendChild(upBtn); b.appendChild(upHist);
    b.appendChild(el('strong', null, '🔒 هيدرز الأمان'));
    var hurl = el('input'); hurl.value = 'https://zx-assistant-thigo3.vercel.app'; hurl.dir = 'ltr';
    var hBtn = el('button', 'ta22btn', '🔒 افحص الهيدرز');
    hBtn.onclick = async function () { out.innerHTML = '<p>بنفحص…</p>'; var r = await api('/api/search', { action: 'headers_check', url: hurl.value }); out.innerHTML = ''; if (r && r.ok) { out.appendChild(el('p', 'ta22ok', 'النتيجة: ' + r.score)); (Array.isArray(r.checks) ? r.checks : []).forEach(function (c) { out.appendChild(el('p', c.pass ? 'ta22ok' : 'ta22bad', (c.pass ? '✓ ' : '✗ ') + c.header)); }); } else errP(out, r); };
    b.appendChild(hurl); b.appendChild(hBtn);
    b.appendChild(el('strong', null, '🧬 ثغرات التبعيات وبوابة النشر'));
    var vuln = el('button', 'ta22btn', '🧬 افحص الثغرات');
    vuln.onclick = async function () { out.innerHTML = '<p>بنفحص…</p>'; var r = await api('/api/search', { action: 'vuln_scan' }); out.innerHTML = ''; if (r && r.ok) { out.appendChild(el('p', r.total ? 'ta22bad' : 'ta22ok', 'إجمالي: ' + r.total + (r.severity ? ' — حرجة ' + r.severity.critical + '، عالية ' + r.severity.high : ''))); (r.vulns || []).forEach(function (v) { out.appendChild(el('p', null, '• ' + v.pkg + ': ' + v.id)); }); if (r.note) out.appendChild(el('p', null, r.note)); } else errP(out, r); };
    var gate = el('button', 'ta22btn primary', '🛡️ شغّل بوابة الأمان');
    gate.onclick = async function () { out.innerHTML = '<p>البوابة بتفحص الملفات…</p>'; var r = await api('/api/search', { action: 'security_gate' }); out.innerHTML = ''; if (r && r.ok) { out.appendChild(el('p', r.pass ? 'ta22ok' : 'ta22bad', r.pass ? '✓ البوابة عدّت' : '🛑 النشر متوقف: ' + r.critical + ' حرجة')); (r.findings || []).forEach(function (f) { out.appendChild(el('p', f.severity === 'critical' ? 'ta22bad' : null, '• ' + f.file + ': ' + f.issue)); }); out.appendChild(el('p', null, r.note)); } else errP(out, r); };
    b.appendChild(vuln); b.appendChild(gate);
    b.appendChild(el('strong', null, '🧾 سجل الأمان'));
    var filter = el('select'); [['', 'الكل'], ['login_fail', 'دخول فاشل'], ['rate_limit', 'حد معدل'], ['deploy_gate', 'بوابة نشر']].forEach(function (t) { var o = el('option', null, t[1]); o.value = t[0]; filter.appendChild(o); });
    var logBtn = el('button', 'ta22btn', '🧾 هات السجل');
    logBtn.onclick = async function () { var r = await api('/api/search', { action: 'security_log', filter: filter.value }); out.innerHTML = ''; (r && r.timeline || []).forEach(function (x) { out.appendChild(el('p', null, String(x.at).slice(0, 19).replace('T', ' ') + ' — ' + x.kind + ': ' + x.detail)); }); };
    b.appendChild(filter); b.appendChild(logBtn); b.appendChild(out);
  }

  // hooks: hold queue buttons, PDF, backup ZIP, GA4 events, weekly->Sheets, image transforms
  setInterval(function () {
    var pq = document.getElementById('ta23pubqueueBody');
    if (pq) pq.querySelectorAll('.ta22item').forEach(function (item) {
      if (item.dataset.holdDone) return; item.dataset.holdDone = '1';
      var title = item.querySelector('div') ? item.querySelector('div').textContent : '';
      var row = el('div', 'ta22row');
      var hold = el('button', 'ta22btn', '⏸️ علّق قبل النشر');
      hold.onclick = async function () { var q = await api('/api/search', { action: 'pubqueue_get' }); var it = (q.queue || []).find(function (x) { return title.indexOf(x.title) >= 0; }); if (!it) return; var r = await api('/api/search', { action: 'pubqueue_put', holdId: it.id, holdHours: 2 }); item.appendChild(el('p', r && r.ok ? 'ta22ok' : 'ta22bad', r && r.ok ? '⏸️ متعلق — الإفراج يدوي بس' : 'فشل')); };
      var rel = el('button', 'ta22btn primary', '▶️ إفراج يدوي');
      rel.onclick = async function () { var who = prompt('اسم المفرج (أميليا/تيفا):'); if (!who) return; var q = await api('/api/search', { action: 'pubqueue_get' }); var it = (q.queue || []).find(function (x) { return title.indexOf(x.title) >= 0; }); if (!it) return; var r = await api('/api/search', { action: 'pubqueue_put', releaseId: it.id, releasedBy: who }); item.appendChild(el('p', r && r.ok ? 'ta22ok' : 'ta22bad', r && r.ok ? '✓ اتفرج' : (r && r.error) || 'فشل')); };
      row.appendChild(hold); row.appendChild(rel); item.appendChild(row);
    });
    var nm = document.getElementById('ta23numbersBody');
    if (nm && !document.getElementById('ta24pdfBtn')) {
      var pdf = el('button', 'ta22btn', '🖨️ تقرير PDF'); pdf.id = 'ta24pdfBtn';
      pdf.onclick = async function () { var r = await api('/api/search', { action: 'weekly_report' }); if (!r || !r.ok) return; var w = window.open('', '_blank'); if (!w) { var _a = document.createElement('a'); _a.href = URL.createObjectURL(new Blob([String(r.report)], { type: 'text/plain;charset=utf-8' })); _a.download = 'weekly-report.txt'; _a.click(); return; } w.document.write('<html dir="rtl"><head><meta charset="utf-8"><title>تقرير بطاطس الأسبوعي</title><style>body{font-family:Arial;padding:30px;white-space:pre-wrap}</style></head><body>' + String(r.report).replace(/</g, '&lt;') + '</body></html>'); w.document.close(); if (w.print) w.print(); };
      nm.appendChild(pdf);
      var sh = el('button', 'ta22btn', '📊 التقرير إلى Sheets');
      sh.onclick = async function () { var r = await api('/api/search', { action: 'weekly_report' }); if (!r || !r.ok) return; var rows = String(r.report).split('\n').map(function (ln) { return [ln]; }); var rr = await api('/api/deploy', { action: 'sheets_sync', rows: rows }); nm.appendChild(el('p', rr && rr.ok ? 'ta22ok' : 'ta22bad', rr && rr.ok ? '✓ اتزامن' : (rr && rr.note) || 'فشل')); };
      nm.appendChild(sh);
    }
    var rv = document.getElementById('ta24reviewBody');
    if (rv) rv.querySelectorAll('.ta22item').forEach(function (item) {
      if (item.dataset.zipDone) return; item.dataset.zipDone = '1';
      var zip = el('button', 'ta22btn', '📦 نسخة احتياطية ZIP');
      zip.onclick = async function () {
        var title = item.querySelector('strong') ? item.querySelector('strong').textContent.split(' — ')[0] : 'story';
        var st = await api('/api/search', { action: 'stories_get', q: title });
        var story = st && st.stories && st.stories[0];
        if (!story) return;
        var mod = await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm');
        var zipF = new mod.default();
        zipF.file('script.txt', story.script || '');
        zipF.file('story.json', JSON.stringify(story, null, 1));
        var blob = await zipF.generateAsync({ type: 'blob' });
        download('backup-' + story.id + '.zip', blob);
      };
      item.appendChild(zip);
    });
    var rt = document.getElementById('ta24retentionBody');
    if (rt && !document.getElementById('ta24ga4ev')) {
      var ev = el('button', 'ta22btn', '🎯 أحداث GA4'); ev.id = 'ta24ga4ev';
      ev.onclick = async function () { var r = await api('/api/deploy', { action: 'ga4_events' }); var p = el('p', r && r.ok ? 'ta22ok' : 'ta22bad', r && r.ok ? (r.events || []).map(function (e) { return e.name + ': ' + e.count; }).join('، ') : (r && r.note) || 'مش مربوط'); rt.appendChild(p); };
      rt.appendChild(ev);
    }
    var md = document.getElementById('ta24mediaBody');
    if (md && !document.getElementById('ta24transform')) {
      var sec = el('div'); sec.id = 'ta24transform';
      sec.appendChild(el('strong', null, '🔄 تحويلات صورة فورية'));
      var tf = el('input'); tf.type = 'file'; tf.accept = 'image/*';
      var tw = el('input'); tw.type = 'number'; tw.placeholder = 'العرض'; tw.value = '720';
      var fmt = el('select'); [['image/webp', 'WebP'], ['image/png', 'PNG'], ['image/jpeg', 'JPG']].forEach(function (t) { var o = el('option', null, t[1]); o.value = t[0]; fmt.appendChild(o); });
      var ql = el('input'); ql.type = 'range'; ql.min = '0.3'; ql.max = '1'; ql.step = '0.05'; ql.value = '0.85';
      var go = el('button', 'ta22btn primary', '🔄 حوّل');
      var tout = el('div');
      go.onclick = function () { var f = tf.files[0]; if (!f) return; var im = new Image(); im.onload = function () { var w = Math.max(16, +tw.value || 720); var h = Math.round(im.height * w / im.width); var c = el('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); c.toBlob(function (bl) { tout.innerHTML = ''; var im2 = el('img'); im2.src = URL.createObjectURL(bl); im2.style.maxWidth = '100%'; tout.appendChild(im2); var dl = el('button', 'ta22btn', '⬇️ نزّل النسخة'); dl.onclick = function () { download('variant.' + fmt.value.split('/')[1], bl); }; tout.appendChild(dl); }, fmt.value, +ql.value); }; im.src = URL.createObjectURL(f); };
      sec.appendChild(tf); sec.appendChild(tw); sec.appendChild(fmt); sec.appendChild(ql); sec.appendChild(go); sec.appendChild(tout);
      md.appendChild(sec);
    }
  }, 2000);
  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta24drawerSec')) return;
    var sec = el('div'); sec.id = 'ta24drawerSec';
    sec.appendChild(el('strong', null, '🎨 ميديا وإنتاج'));
    var defs = [
      ['🎨 استوديو التصميم', function () { dsP.wrap.classList.add('open'); renderDesign(); }],
      ['🖼️ أدوات الصور والميديا', function () { mdP.wrap.classList.add('open'); renderMedia(); }],
      ['🎬 أدوات الفيديو والصوت', function () { vdP.wrap.classList.add('open'); renderVideo(); }],
      ['📋 لوحة الإنتاج', function () { kbP.wrap.classList.add('open'); renderKanban(); }],
      ['📝 مراجعة القصص', function () { rvP.wrap.classList.add('open'); renderReview(); }],
      ['🧪 اختبار العناوين A/B', function () { abP.wrap.classList.add('open'); renderAb(); }],
      ['📉 الاحتفاظ والديموغرافيا', function () { rtP.wrap.classList.add('open'); renderRetention(); }],
      ['🗓️ مخطط الأسبوع والتصدير', function () { wkP.wrap.classList.add('open'); renderWeek(); }],
      ['🚀 حالة النشر', function () { dpP.wrap.classList.add('open'); renderDeploy(); }],
      ['📖 دليل زيكو', function () { gdP.wrap.classList.add('open'); renderGuide(); }],
      ['📺 قوائم التشغيل', function () { plP2.wrap.classList.add('open'); renderPlaylists(); }],
      ['📊 استبيانات الجمهور', function () { svP.wrap.classList.add('open'); renderSurveys(); }],
      ['📅 حجز اجتماع', function () { mtP.wrap.classList.add('open'); renderMeetings(); }],
      ['✍️ أسلوب بطاطس', function () { styP.wrap.classList.add('open'); renderStyle(); }],
      ['🤝 عملائي', function () { crmP.wrap.classList.add('open'); renderCrm(); }],
      ['🧠 أدوات ذكية', function () { smP.wrap.classList.add('open'); renderSmart(); }],
      ['📌 Pinterest', function () { pinP.wrap.classList.add('open'); renderPinterest(); }],
      ['🔗 روابط وإعدادات إنتاج', function () { lnP.wrap.classList.add('open'); renderLinks(); }],
      ['📬 النشرة والجمهور', function () { nlP.wrap.classList.add('open'); renderNewsletter(); }],
      ['🛡️ الأمان والمراقبة', function () { secP.wrap.classList.add('open'); renderSecurity(); }]
    ];
    defs.forEach(function (d) { var b = el('button', 'ta22btn', d[0]); b.onclick = d[1]; sec.appendChild(b); });
    drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta24 = { mark: 'ta-media-v1 ta-design-v1 ta-logo-v1 ta-bgrm-v1 ta-thumbseo-v1 ta-ocr-v1 ta-stock-v1 ta-weather-v1 ta-places-v1 ta-news-v1 ta-trends-v1 ta-hashtags-v1 ta-dialect-v1 ta-interactive-v1 ta-videotext-v1 ta-audioclean-v1 ta-voicetone-v1 ta-videobg-v1 ta-autotags-v1 ta-text2video-v1 ta-videoanalysis-v1 ta-textaudioedit-v1 ta-musicgen-v1 ta-kanban-v1 ta-abtest-v1 ta-retention-v1 ta-demographics-v1 ta-ga4rt-v1 ta-storyreview-v1 ta-guide-v1 ta-weekplan-v1 ta-export-v1 ta-sheets-v1 ta-deploystatus-v1 ta-sharelink-v1 ta-playlists-v1 ta-survey-v1 ta-meeting-v1 ta-style-v1 ta-crm-v1 ta-safety-v1 ta-improve-v1 ta-longtail-v1 ta-emailparse-v1 ta-shortlink-v1 ta-tginbox-v1 ta-prodsettings-v1 ta-ytmeta-v1 ta-pinterest-v1 ta-holdqueue-v1 ta-imgtransform-v1 ta-storysearch-v1 ta-rss-v1 ta-ga4events-v1 ta-pdfreport-v1 ta-backup-v1 ta-analytics-v1 ta-newsletter-v1 ta-drip-v1 ta-push-v1 ta-banners-v1 ta-pixels-v1 ta-adsense-v1 ta-uptime-v1 ta-heatmap-v1 ta-vuln-v1 ta-headers-v1 ta-loginsec-v1 ta-secgate-v1 ta-seclog-v1 ta-ratelimit-v1' };
})();
