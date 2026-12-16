// ta-pro45-v1 — hourly 2026-12-16: items 218-224
// 218 duplicate/near-duplicate script-line detector,
// 219 SRT cue-speed checker (chars/sec per cue),
// 220 per-platform title truncation preview,
// 221 digit-system consistency checker,
// 222 long bot-message collapse/expand,
// 223 single-message share (Web Share + copy fallback),
// 224 battery-saver visual throttle (pause heavy animation <20%).
(function () {
  'use strict';
  var L = {};

  function normLine(s) {
    return String(s || '').trim().replace(/\s+/g, ' ')
      .replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[.,،!?؟:؛"«»()\-–—]/g, '').toLowerCase();
  }
  function wordSet(s) {
    var m = {}, out = [];
    normLine(s).split(' ').forEach(function (w) { if (w && !m[w]) { m[w] = 1; out.push(w); } });
    return out;
  }
  function jaccard(a, b) {
    if (!a.length || !b.length) return 0;
    var setB = {}; b.forEach(function (w) { setB[w] = 1; });
    var inter = 0; a.forEach(function (w) { if (setB[w]) inter++; });
    return inter / (a.length + b.length - inter);
  }

  // 218) Duplicate lines in a script waste seconds and read as
  // inauthentic repetition. Exact (after Arabic normalization) and
  // near-duplicates (word overlap >= 0.8) are flagged with line numbers.
  L.dupLines = function (text) {
    var lines = String(text || '').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (lines.length < 2) return { ok: false, notes: ['الصق سطور النص (سطرين على الأقل)'] };
    var exact = [], near = [];
    var seen = {};
    lines.forEach(function (ln, i) {
      var k = normLine(ln);
      if (seen[k] != null) exact.push({ line: i + 1, of: seen[k] + 1 });
      else seen[k] = i;
    });
    var sets = lines.map(wordSet);
    for (var i = 0; i < lines.length; i++) {
      for (var j = i + 1; j < lines.length; j++) {
        if (normLine(lines[i]) === normLine(lines[j])) continue;
        var sim = jaccard(sets[i], sets[j]);
        if (sim >= 0.8) near.push({ a: i + 1, b: j + 1, sim: Math.round(sim * 100) });
      }
    }
    var notes = [];
    notes.push(lines.length + ' سطر — مكرر حرفيًا: ' + exact.length + '، شبه مكرر: ' + near.length);
    exact.slice(0, 6).forEach(function (d) { notes.push('سطر ' + d.line + ' = سطر ' + d.of + ' حرفيًا — احذف واحد'); });
    near.slice(0, 6).forEach(function (d) { notes.push('سطر ' + d.a + ' ≈ سطر ' + d.b + ' (تشابه ' + d.sim + '٪) — ادمج أو بدّل الصياغة'); });
    if (!exact.length && !near.length) notes.push('مفيش تكرار — النص نضيف ✓');
    var score = Math.max(0, 10 - exact.length * 2 - near.length);
    return { ok: true, score: score, exact: exact.length, near: near.length, notes: notes };
  };

  // 219) SRT cue speed: comfortable burned-subtitle reading is
  // <= 20 chars/sec (17 ideal). Parses standard SRT timing lines.
  function srtSec(t) {
    var m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(t || '');
    if (!m) return null;
    return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / 1000;
  }
  L.srtSpeed = function (srt) {
    var blocks = String(srt || '').split(/\n\s*\n/).map(function (b) { return b.trim(); }).filter(Boolean);
    var cues = [];
    blocks.forEach(function (b) {
      var ls = b.split(/\n/);
      var ti = -1;
      ls.forEach(function (ln, i) { if (ln.indexOf('-->') >= 0) ti = i; });
      if (ti < 0) return;
      var parts = ls[ti].split('-->');
      var a = srtSec(parts[0]), z = srtSec(parts[1]);
      var txt = ls.slice(ti + 1).join(' ').replace(/<[^>]+>/g, '').trim();
      if (a == null || z == null || z <= a || !txt) return;
      cues.push({ start: a, dur: Math.round((z - a) * 10) / 10, chars: txt.length, cps: Math.round(txt.length / (z - a) * 10) / 10 });
    });
    if (!cues.length) return { ok: false, notes: ['الصق ملف SRT بصيغته القياسية (رقم، توقيت -->، نص)'] };
    var fast = cues.filter(function (c) { return c.cps > 20; });
    var tight = cues.filter(function (c) { return c.cps > 17 && c.cps <= 20; });
    var maxCps = Math.max.apply(null, cues.map(function (c) { return c.cps; }));
    var notes = [];
    notes.push(cues.length + ' مقطع ترجمة — أسرع مقطع ' + maxCps + ' حرف/ثانية');
    if (fast.length) notes.push(fast.length + ' مقطع أسرع من 20 حرف/ثانية — المشاهد مش هيلحق يقرأ: قصّر النص أو مدّ التوقيت');
    if (tight.length) notes.push(tight.length + ' مقطع بين 17 و20 — مقبول بس على الحافة');
    if (!fast.length && !tight.length) notes.push('كل المقاطع ≤17 حرف/ثانية — سرعة قراءة مريحة ✓');
    fast.slice(0, 4).forEach(function (c) { notes.push('عند ' + c.start.toFixed(1) + 's: ' + c.chars + ' حرف في ' + c.dur + 's = ' + c.cps + '/s'); });
    var score = Math.max(0, 10 - fast.length * 2 - tight.length);
    return { ok: true, score: score, cues: cues.length, fast: fast.length, maxCps: maxCps, notes: notes };
  };

  // 220) Title truncation preview per platform: hard limit plus the
  // visible cut on mobile feeds (approx chars before ellipsis).
  L.titleFit = function (title) {
    var t = String(title || '').trim();
    if (!t) return { ok: false, notes: ['اكتب العنوان الأول'] };
    var plats = [
      { name: 'يوتيوب', hard: 100, vis: 50 },
      { name: 'فيسبوك', hard: 255, vis: 60 },
      { name: 'تيك توك', hard: 2200, vis: 40 },
      { name: 'إنستجرام', hard: 2200, vis: 40 }
    ];
    var notes = ['العنوان ' + t.length + ' حرف'];
    var score = 10;
    plats.forEach(function (p) {
      if (t.length > p.hard) { score -= 2; notes.push(p.name + ': فوق الحد الأقصى ' + p.hard + ' — هيترفض أو يتقص'); }
      else if (t.length > p.vis) notes.push(p.name + ': هيظهر «' + t.slice(0, p.vis) + '…» — خلّي الخطّاف قبل ' + p.vis + ' حرف');
      else notes.push(p.name + ': بيظهر كامل ✓');
    });
    if (t.length > 60) { score -= 1; notes.push('أطول من 60 حرف — الفضول بيضعف على الموبايل، قصّره'); }
    return { ok: true, score: Math.max(0, score), len: t.length, notes: notes };
  };

  // 221) Digit-system consistency: mixing Western (0-9) and
  // Arabic-Indic (٠-٩ / ۰-۹) digits in one text looks unprofessional
  // and breaks TTS number reading.
  L.digitMix = function (text) {
    var s = String(text || '');
    if (!s.trim()) return { ok: false, notes: ['الصق النص الأول'] };
    var west = (s.match(/[0-9]/g) || []).length;
    var arab = (s.match(/[٠-٩۰-۹]/g) || []).length;
    var pctMix = /٪/.test(s) && /%/.test(s);
    var notes = [];
    notes.push('أرقام غربية (0-9): ' + west + ' — أرقام عربية (٠-٩): ' + arab);
    var score = 10;
    if (west && arab) { score -= 4; notes.push('خلط نظامين في نفس النص — وحّد على نظام واحد (الغربي أوضح للأرقام الإحصائية)'); }
    else if (!west && !arab) notes.push('مفيش أرقام أصلًا — مفيش خلط ✓');
    else notes.push('نظام أرقام واحد — متسق ✓');
    if (pctMix) { score -= 1; notes.push('خلط ٪ و % — وحّد علامة النسبة كمان'); }
    if (/[0-9]٪|٪[0-9]/.test(s)) notes.push('تنبيه: ٪ مع أرقام غربية شكلها غريب — استخدم % مع الغربي');
    return { ok: true, score: Math.max(0, score), west: west, arab: arab, notes: notes };
  };

  // 222) Long-message collapse decision (pure): collapse bot replies
  // over 1200 chars behind an expand toggle; never collapse the
  // message currently streaming (marked with typing class upstream).
  L.shouldCollapse = function (len, isBot) { return !!isBot && Number(len) > 1200; };
  L.collapsePreview = function (text) {
    var s = String(text || '');
    if (s.length <= 1200) return s;
    var cut = s.lastIndexOf('\n', 600);
    if (cut < 300) cut = 600;
    return s.slice(0, cut).trim();
  };

  // 223) Share payload for a single message: title + body + stamp.
  L.sharePayload = function (text, stamp) {
    var body = String(text || '').trim();
    if (!body) return null;
    return { title: 'زيكو — مساعد تيفا', text: body + '\n\n— زيكو (' + (stamp || '') + ')' };
  };

  // 224) Battery-saver decision (pure): throttle heavy visuals only
  // when battery is low AND not charging; unknown battery = off.
  L.batterySaver = function (level, charging) {
    if (level == null || !isFinite(level)) return false;
    return level < 0.2 && !charging;
  };
  L.batteryCss = function (on) {
    return on ? '#avatarWrap,#taPandaWrap{animation:none!important}*{backdrop-filter:none!important}.msg{box-shadow:none!important}' : '';
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta45panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 218–224'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { wrap.classList.remove('open'); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.classList.remove('open'); });
  document.body.appendChild(wrap);

  function tool(title, build) {
    var s = el('div'); s.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:12px 0';
    s.appendChild(el('h4', null, title)); build(s); body.appendChild(s); return s;
  }
  function out(s) { var o = el('div'); o.style.cssText = 'font-size:13px;line-height:1.7;white-space:pre-wrap;margin-top:6px'; s.appendChild(o); return o; }
  function notesText(r) { return r.notes.map(function (n) { return '• ' + n; }).join('\n'); }

  tool('218) كاشف السطور المكررة في النص', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق سطور النص (سطر لكل جملة)'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'اكشف التكرار'); var o = out(s);
    b.onclick = function () {
      var r = L.dupLines(t.value);
      o.textContent = r.ok ? ('[' + r.score + '/10]\n' + notesText(r)) : notesText(r);
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('219) فاحص سرعة مقاطع الترجمة SRT', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق محتوى ملف SRT'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'قيس السرعة'); var o = out(s);
    b.onclick = function () {
      var r = L.srtSpeed(t.value);
      o.textContent = r.ok ? ('[' + r.score + '/10]\n' + notesText(r)) : notesText(r);
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('220) معاينة قصّ العنوان على المنصات', function (s) {
    var t = el('input'); t.placeholder = 'عنوان الفيديو';
    var b = el('button', 'ta22btn primary', 'عاين القصّ'); var o = out(s);
    b.onclick = function () {
      var r = L.titleFit(t.value);
      o.textContent = r.ok ? ('[' + r.score + '/10]\n' + notesText(r)) : notesText(r);
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('221) فاحص اتساق نظام الأرقام', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص اللي فيه أرقام'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'افحص الاتساق'); var o = out(s);
    b.onclick = function () {
      var r = L.digitMix(t.value);
      o.textContent = r.ok ? ('[' + r.score + '/10]\n' + notesText(r)) : notesText(r);
    };
    s.appendChild(t); s.appendChild(b);
  });

  // 222+223) Collapse long bot replies + share button per bot message.
  function armMessages() {
    if (window.__ta45msg) return; window.__ta45msg = 1;
    function stampNow() {
      try { return new Date().toLocaleTimeString('ar-EG', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' }); }
      catch (e) { return ''; }
    }
    function decorate(msg) {
      if (!msg || msg.dataset.ta45) return;
      if (!msg.classList.contains('bot')) return;
      var raw = msg.textContent || '';
      if (raw.length < 40) return;
      msg.dataset.ta45 = '1';
      var bar = el('div'); bar.style.cssText = 'margin-top:8px;display:flex;gap:6px;flex-wrap:wrap';
      var share = el('button', 'act', '📤 شارك');
      share.onclick = function () {
        var p = L.sharePayload((msg.dataset.ta45full || msg.textContent || '').replace(/📤 شارك|اقرأ المزيد|اقفل/g, '').trim(), stampNow());
        if (!p) return;
        if (navigator.share) navigator.share(p).catch(function () { copy(p.text, 'اتنسخت الرسالة ✓'); });
        else copy(p.text, 'اتنسخت الرسالة ✓');
      };
      bar.appendChild(share);
      if (L.shouldCollapse(raw.length, true)) {
        msg.dataset.ta45full = raw;
        var holder = el('span', null, L.collapsePreview(raw) + '…');
        var tog = el('button', 'act', 'اقرأ المزيد');
        var open = false;
        tog.onclick = function () {
          open = !open;
          holder.textContent = open ? raw : (L.collapsePreview(raw) + '…');
          tog.textContent = open ? 'اقفل' : 'اقرأ المزيد';
        };
        msg.textContent = '';
        msg.appendChild(holder);
        bar.appendChild(tog);
      }
      msg.appendChild(bar);
    }
    var chat = document.getElementById('chat');
    if (!chat) return;
    var mo = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1 && n.classList && n.classList.contains('msg')) decorate(n);
        });
      });
    });
    mo.observe(chat, { childList: true });
    chat.querySelectorAll('.msg.bot').forEach(decorate);
  }

  // 224) Battery saver: watch Battery API, throttle visuals <20%.
  function armBattery() {
    if (window.__ta45bat || !navigator.getBattery) return; window.__ta45bat = 1;
    var st = el('style'); st.id = 'ta45bat'; document.head.appendChild(st);
    navigator.getBattery().then(function (bat) {
      function apply() {
        var on = L.batterySaver(bat.level, bat.charging);
        st.textContent = L.batteryCss(on);
        if (on && window.__taToast) window.__taToast('وضع توفير البطارية اشتغل 🔋');
      }
      bat.addEventListener('levelchange', apply);
      bat.addEventListener('chargingchange', apply);
      apply();
    }).catch(function () {});
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta45drawerSec')) return;
    var sec = el('div'); sec.id = 'ta45drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 218–224'));
    var b = el('button', 'ta22btn', '🛠️ تكرار سطور + سرعة SRT + قصّ عنوان + اتساق أرقام');
    b.onclick = function () { wrap.classList.add('open'); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); armMessages(); armBattery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta45 = L;
})();
