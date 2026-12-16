// ta-pro30-v1 — Ziko production QA (Teva 2026-12-16): numeric technical QA
// checklist for بطاطس drafts. Draft measurement only — the final 9+ rating is
// Amelia's on the in-room file; Thiago publishes; Teva's publish word gates.
(function () {
  'use strict';
  var L = {};

  function num(v) {
    var s = String(v == null ? '' : v).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); }).replace(/−/g, '-').replace(/,/g, '.');
    var m = s.match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  }

  // Numeric QA score /10: LUFS 2 + TP 2 + duration 2 + first frame 1 +
  // 3s promise 1 + burned Fusha subtitles 1 + gold title 1.
  L.qaScore = function (m) {
    m = m || {};
    var score = 0, notes = [];
    var lufs = num(m.lufs);
    if (isFinite(lufs)) {
      var d = Math.abs(lufs + 16);
      if (d <= 1) { score += 2; notes.push('LUFS ' + lufs + ' ضمن الهدف −16±1 ✓'); }
      else if (d <= 2) { score += 1; notes.push('LUFS ' + lufs + ' قريب — ظبطه لـ −16'); }
      else notes.push('LUFS ' + lufs + ' بره الهدف −16±1');
    } else notes.push('LUFS مش مدخل — قيسه بـ loudnorm');

    var tp = num(m.tp);
    if (isFinite(tp)) {
      if (tp <= -1.5) { score += 2; notes.push('TP ' + tp + ' تحت سقف −1.5 dBTP ✓'); }
      else notes.push('TP ' + tp + ' أعلى من سقف −1.5 dBTP — نزّل الذروة');
    } else notes.push('TP مش مدخل');

    var dur = num(m.dur);
    if (isFinite(dur)) {
      if (dur >= 45 && dur <= 62) { score += 2; notes.push('المدة ' + dur + 'ث ضمن 45–62 ✓'); }
      else if (dur >= 40 && dur <= 66) { score += 1; notes.push('المدة ' + dur + 'ث بره 45–62 بشوية'); }
      else notes.push('المدة ' + dur + 'ث بره نافذة 45–62');
    } else notes.push('المدة مش مدخلة');

    if (m.firstFrame) { score += 1; notes.push('أول فريم هو الحادثة ✓'); }
    else notes.push('أول فريم مش الحادثة — القصة لازم تبدأ من لحظة الحدث');

    if (m.promise3s) { score += 1; notes.push('وعد واضح في أول 3 ثواني ✓'); }
    else notes.push('الوعد في أول 3 ثواني مش واضح');

    if (m.subs) { score += 1; notes.push('ترجمة فصحى محروقة مطابقة (Noto Naskh Arabic 44 / MarginV 330) ✓'); }
    else notes.push('الترجمة مش مطابقة: فصحى محروقة، Noto Naskh Arabic 44، MarginV 330');

    if (m.title) { score += 1; notes.push('عنوان ذهبي صغير ثابت مطابق (34 / FFC83C / MarginV 402) ✓'); }
    else notes.push('العنوان الذهبي مش مطابق: 34 / FFC83C / MarginV 402');

    var verdict = score >= 9 ? 'جاهز لقياس أميليا النهائي على الملف في الغرفة'
      : score >= 7 ? 'قريب — باتش للنقاط الناقصة بس، من غير إعادة بناء'
      : 'مش جاهز — صلّح النقاط الناقصة باتش-فقط وارجع قيس';
    return { score: score, notes: notes, verdict: verdict };
  };

  L.qaReport = function (name, m, r) {
    m = m || {}; r = r || L.qaScore(m);
    var lines = [
      '🔍 فحص جودة تقني — ' + (String(name || '').trim() || 'مسودة بدون اسم'),
      'LUFS: ' + (isFinite(num(m.lufs)) ? num(m.lufs) : '؟') + ' (هدف −16±1) | TP: ' + (isFinite(num(m.tp)) ? num(m.tp) : '؟') + ' dBTP (سقف −1.5) | المدة: ' + (isFinite(num(m.dur)) ? num(m.dur) + 'ث' : '؟') + ' (45–62)',
      'أول فريم حادثة: ' + (m.firstFrame ? 'أيوه' : 'لأ') + ' | وعد 3 ثواني: ' + (m.promise3s ? 'أيوه' : 'لأ') + ' | ترجمة فصحى محروقة: ' + (m.subs ? 'مطابقة' : 'لأ') + ' | عنوان ذهبي: ' + (m.title ? 'مطابق' : 'لأ'),
      'النتيجة الرقمية: ' + r.score + '/10 — ' + r.verdict,
      'النقاط: ' + r.notes.join('؛ '),
      '— زيكو (مسودة قياس تقني؛ التقييم النهائي 9+ لأميليا على الملف في الغرفة، والنشر لتياغو بكلمة تيفا)'
    ];
    return lines.join('\n');
  };

  // Prepared editing template workflows (CapCut / Adobe Express style),
  // options for Amelia to approve per video — never auto-applied to a publish.
  L.TEMPLATES = {
    hook: { name: 'قالب الخطاف (CapCut)', steps: ['أول فريم: لحظة الحادثة نفسها، نص محروق ≤7 كلمات', 'زوم سريع 0.3ث على وجه/يد الشخصية ثم ثبات', 'قصات كل 3–4 ثواني على إيقاع الجمل', 'ذروة ثابتة عند لحظة التوتر، ثم سؤال تعليق محروق في النهاية', 'loudnorm مرحلتين: −16 LUFS، سقف TP −1.5'] },
    ranking: { name: 'قالب الرانكينج (CapCut)', steps: ['ترتيب الأضعف للأقوى، رقم كبير ثابت لكل لحظة', 'انتقال موحد بين اللحظات (قطع مباشر)', 'رقم 1 في النهاية مع وقفة قبل الكشف', 'سؤال تعليق: أنهي نهاية وجعتك أكتر؟', 'كليباتنا الأصلية بس — ممنوع كليبات ناس تانية'] },
    horror: { name: 'قالب الرعب التشويقي (CapCut)', steps: ['إضاءة منخفضة ثابتة وصوت بيئة خفيف تحت السرد', 'صمت قصير قبل لحظة الكشف', 'نهاية معلقة + سؤال تعليق', 'ممنوع دم/عنف صريح — تشويق بس', 'ترجمة فصحى محروقة بنفس المواصفة'] },
    thumb: { name: 'قالب الصورة المصغرة (Adobe Express)', steps: ['وجه واحد كبير بتعبير واضح + 2–4 كلمات فضول', 'تباين عالٍ وخلفية بسيطة', 'ممنوع حرق المغزى في النص', 'نسختان A/B لمراجعة أميليا', 'تصدير 1080×1920 للشورت'] }
  };
  L.templateText = function (key, videoName) {
    var t = L.TEMPLATES[key]; if (!t) return '';
    return '🎬 قالب مونتاج مقترح — ' + t.name + ' لفيديو: ' + (String(videoName || '').trim() || 'بدون اسم') + '\n' +
      t.steps.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n') +
      '\n(خيار مجهز لاعتماد أميليا لكل فيديو — التنفيذ باتش-فقط وبعد قياسها) — زيكو';
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt) { if (navigator.clipboard) navigator.clipboard.writeText(txt); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta30panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🎬 فحص جودة الإنتاج — زيكو'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { wrap.classList.remove('open'); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.classList.remove('open'); });
  document.body.appendChild(wrap);

  function field(label, ph) {
    var w = el('div'); w.style.cssText = 'margin:8px 0';
    w.appendChild(el('label', null, label));
    var i = el('input'); i.placeholder = ph; i.style.cssText = 'width:100%';
    w.appendChild(i); body.appendChild(w); return i;
  }
  function check(label) {
    var w = el('label'); w.style.cssText = 'display:flex;gap:8px;align-items:center;margin:8px 0;font-size:14px';
    var c = el('input'); c.type = 'checkbox'; c.style.cssText = 'width:20px;height:20px';
    w.appendChild(c); w.appendChild(el('span', null, label)); body.appendChild(w); return c;
  }

  body.appendChild(el('p', null, 'قياس تقني رقمي لمسودة شورت قبل ما توصل لأميليا. التقييم النهائي 9+ لأميليا على الملف في الغرفة — ده فحص مساعد بس، وأي إصلاح باتش-فقط.'));
  var nameI = field('اسم المسودة/الملف', 'مثال: Short B v2');
  var lufsI = field('LUFS المقاس (هدف −16±1)', '-16.0');
  var tpI = field('TP المقاس dBTP (سقف −1.5)', '-1.8');
  var durI = field('المدة بالثواني (45–62)', '58');
  var ffC = check('أول فريم هو الحادثة');
  var p3C = check('وعد واضح في أول 3 ثواني');
  var subC = check('ترجمة فصحى محروقة (Noto Naskh 44 / MarginV 330)');
  var titC = check('عنوان ذهبي صغير ثابت (34 / FFC83C / MarginV 402)');
  var out = el('div'); out.style.cssText = 'font-size:14px;line-height:1.8;white-space:pre-wrap;margin-top:10px';
  var btn = el('button', 'ta22btn primary', '✅ احسب الفحص');
  btn.style.cssText = 'width:100%;margin-top:10px';
  var lastReport = '';
  btn.onclick = function () {
    var m = { lufs: lufsI.value, tp: tpI.value, dur: durI.value, firstFrame: ffC.checked, promise3s: p3C.checked, subs: subC.checked, title: titC.checked };
    var r = L.qaScore(m);
    lastReport = L.qaReport(nameI.value, m, r);
    out.textContent = 'النتيجة: ' + r.score + '/10 — ' + r.verdict + '\n' + r.notes.join('\n');
  };
  body.appendChild(btn); body.appendChild(out);
  var cp = el('button', 'ta22btn', '📋 انسخ تقرير الفحص للغرفة');
  cp.style.cssText = 'width:100%;margin-top:8px';
  cp.onclick = function () { if (lastReport) copy(lastReport); };
  body.appendChild(cp);
  var tplH = el('h4', null, 'قوالب مونتاج جاهزة (لاعتماد أميليا لكل فيديو)');
  tplH.style.cssText = 'margin-top:16px'; body.appendChild(tplH);
  var tplSel = el('select'); tplSel.style.cssText = 'width:100%;margin:6px 0';
  Object.keys(L.TEMPLATES).forEach(function (k) { var o = el('option', null, L.TEMPLATES[k].name); o.value = k; tplSel.appendChild(o); });
  body.appendChild(tplSel);
  var tplOut = el('div'); tplOut.style.cssText = 'font-size:14px;line-height:1.8;white-space:pre-wrap;margin-top:8px';
  function renderTpl() { tplOut.textContent = L.templateText(tplSel.value, nameI.value); }
  tplSel.onchange = renderTpl; nameI.addEventListener('input', renderTpl);
  body.appendChild(tplOut);
  var tplCopy = el('button', 'ta22btn', '📋 انسخ القالب للغرفة');
  tplCopy.style.cssText = 'width:100%;margin-top:8px';
  tplCopy.onclick = function () { copy(L.templateText(tplSel.value, nameI.value)); };
  body.appendChild(tplCopy);
  renderTpl();

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta30drawerSec')) return;
    var sec = el('div'); sec.id = 'ta30drawerSec';
    sec.appendChild(el('strong', null, '🎬 إنتاج بطاطس'));
    var b = el('button', 'ta22btn', '✅ فحص جودة الإنتاج');
    b.onclick = function () { wrap.classList.add('open'); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta30 = L;
})();
