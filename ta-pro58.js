// ta-pro58-v1 — file understanding + project memory (Teva order 2026-12-16
// 20:15: «ارفع له ملفات فيفهم من الملف الدنيا في إيه» + standing awareness
// of his projects, e.g. OneForma: follow the account, work on it, report
// what was done and what remains).
// 1) File understanding: Teva uploads a file (txt/md/csv/json full; docx via
//    zip extraction; pdf best-effort text-stream extraction) -> Ziko extracts
//    a structured brief (what it is, key facts, tasks, deadlines, numbers)
//    and answers in chat «فهمت من الملف: ...». Secrets are redacted from
//    every stored brief before anything is saved.
// 2) Project memory: persistent per-project store (localStorage zx_projects
//    + server sync ta_projects.json via /api/search proj_get/proj_put):
//    goal, site, status, done[], open[], nextStep, updatedAt, briefs[].
//    «عامل إيه في X؟» is answered from the store; unknown status is stated
//    honestly as «لسه ما اتسجلش» — never fabricated.
// 3) File->project linking: keyword match suggests a project; Teva confirms
//    with one tap, then the brief attaches and its tasks join open[].
// 4) Chat awareness: /api/chat bodies carry a compact projects context so
//    the model answers from the store and asks for a file when context is
//    missing instead of guessing.
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-projmem-v1';
  L.UNKNOWN = 'لسه ما اتسجلش';

  function nowIso() { return new Date().toISOString(); }
  function uid(p) { return (p || 'p') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function s(v, n) { return String(v == null ? '' : v).slice(0, n || 300); }

  // ---------- secret redaction (runs before ANY storage) ----------
  var SECRET_LABEL_RE = /(password|passwd|pwd|otp|token|secret|api[_-]?key|access[_-]?key|pin|كلمة\s*السر|كلمه\s*السر|الباسورد|الرقم\s*السري|رمز\s*التحقق|كود\s*التحقق)\s*[:=：]?\s*([A-Za-z0-9_\-\.!@#$%^*]{3,})/gi;
  var TOKEN_SHAPE_RE = /\b(sk-[A-Za-z0-9]{8,}|ghp_[A-Za-z0-9]{8,}|github_pat_[A-Za-z0-9_]{8,}|xox[baprs]-[A-Za-z0-9-]{8,}|AKIA[A-Z0-9]{12,}|AIza[A-Za-z0-9_\-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,})\b/g;
  var LONG_MIXED_RE = /\b(?=[A-Za-z0-9_\-]{24,}\b)(?=.*\d)(?=.*[A-Za-z])[A-Za-z0-9_\-]+\b/g;
  var OTP_DIGITS_RE = /((?:كود|رمز|code|otp)[^\d\n]{0,14})(\d{4,8})/gi;
  var CARD_RE = /\b(?:\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{4}|\d{16})\b/g;

  L.redactSecrets = function (text) {
    var t = String(text || '');
    var count = 0;
    t = t.replace(SECRET_LABEL_RE, function (m, label) { count++; return label + ': [محذوف — سر]'; });
    t = t.replace(TOKEN_SHAPE_RE, function () { count++; return '[محذوف — سر]'; });
    t = t.replace(LONG_MIXED_RE, function () { count++; return '[محذوف — سر]'; });
    t = t.replace(OTP_DIGITS_RE, function (m, pre) { count++; return pre + '[محذوف — سر]'; });
    t = t.replace(CARD_RE, function () { count++; return '[محذوف — سر]'; });
    return { text: t, count: count };
  };

  // ---------- file parsing ----------
  L.detectKind = function (name, text) {
    var n = String(name || '').toLowerCase();
    if (/\.csv$/.test(n)) return 'csv';
    if (/\.json$/.test(n)) return 'json';
    if (/\.md$/.test(n)) return 'md';
    if (/\.pdf$/.test(n)) return 'pdf';
    if (/\.docx$/.test(n)) return 'docx';
    var t = String(text || '').trim();
    if (/^[\[{]/.test(t)) { try { JSON.parse(t); return 'json'; } catch (e) {} }
    var lines = t.split('\n').filter(function (x) { return x.trim(); });
    if (lines.length >= 2 && lines.slice(0, 3).every(function (x) { return (x.match(/,/g) || []).length >= 2; })) return 'csv';
    return 'txt';
  };

  L.parseCsv = function (text) {
    var lines = String(text || '').split(/\r?\n/).filter(function (x) { return x.trim(); });
    if (!lines.length) return { headers: [], rows: 0, sample: [] };
    function split(line) {
      var out = [], cur = '', q = false;
      for (var i = 0; i < line.length; i++) {
        var c = line[i];
        if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
        else if (c === ',' && !q) { out.push(cur.trim()); cur = ''; }
        else cur += c;
      }
      out.push(cur.trim());
      return out;
    }
    var headers = split(lines[0]);
    var sample = lines.slice(1, 4).map(split);
    return { headers: headers, rows: lines.length - 1, sample: sample };
  };

  L.summarizeJson = function (text) {
    try {
      var v = JSON.parse(String(text || ''));
      if (Array.isArray(v)) {
        var keys = v.length && typeof v[0] === 'object' && v[0] ? Object.keys(v[0]) : [];
        return { ok: true, shape: 'قائمة', count: v.length, keys: keys.slice(0, 12) };
      }
      if (v && typeof v === 'object') {
        var ks = Object.keys(v);
        var counts = {};
        ks.forEach(function (k) { counts[k] = Array.isArray(v[k]) ? v[k].length : (v[k] && typeof v[k] === 'object' ? Object.keys(v[k]).length : 1); });
        return { ok: true, shape: 'كائن', count: ks.length, keys: ks.slice(0, 12), counts: counts };
      }
      return { ok: true, shape: typeof v, count: 1, keys: [] };
    } catch (e) { return { ok: false }; }
  };

  // docx: word/document.xml -> plain text (pure; zip handling separate)
  L.docxXmlToText = function (xml) {
    var t = String(xml || '');
    t = t.replace(/<w:tab[^>]*\/>/g, '\t').replace(/<w:br[^>]*\/>/g, '\n');
    t = t.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '');
    t = t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
    return t.replace(/\n{3,}/g, '\n\n').trim();
  };

  // pdf: extract (..) Tj and [..] TJ strings from (already inflated) streams
  L.pdfStreamsToText = function (raw) {
    var t = String(raw || '');
    var out = [];
    var re = /\((?:\\.|[^()\\])*\)\s*Tj|\[(?:[^\]]*)\]\s*TJ/g;
    var m;
    function unesc(x) {
      return x.replace(/\\n/g, '\n').replace(/\\r/g, '').replace(/\\t/g, '\t')
        .replace(/\\([()\\])/g, '$1').replace(/\\(\d{1,3})/g, function (mm, o) { return String.fromCharCode(parseInt(o, 8)); });
    }
    while ((m = re.exec(t))) {
      var seg = m[0];
      var parts = seg.match(/\((?:\\.|[^()\\])*\)/g) || [];
      var line = parts.map(function (p) { return unesc(p.slice(1, -1)); }).join('');
      if (line.trim()) out.push(line);
    }
    return out.join('\n').trim();
  };

  // docx zip walk (pure given an inflate callback): finds word/document.xml
  L.parseDocxZip = async function (buf, inflateFn) {
    var dv = new DataView(buf);
    var u8 = new Uint8Array(buf);
    var off = 0;
    while (off + 30 <= u8.length) {
      if (dv.getUint32(off, true) !== 0x04034b50) break;
      var method = dv.getUint16(off + 8, true);
      var compSize = dv.getUint32(off + 18, true);
      var nameLen = dv.getUint16(off + 26, true);
      var extraLen = dv.getUint16(off + 28, true);
      var name = new TextDecoder().decode(u8.slice(off + 30, off + 30 + nameLen));
      var dataStart = off + 30 + nameLen + extraLen;
      if (name === 'word/document.xml') {
        var comp = u8.slice(dataStart, dataStart + compSize);
        var raw = method === 0 ? comp : (inflateFn ? await inflateFn(comp) : null);
        if (!raw) return '';
        return L.docxXmlToText(new TextDecoder().decode(raw));
      }
      off = dataStart + compSize;
    }
    return '';
  };

  // pdf stream chunk extraction (pure): returns raw stream byte chunks
  L.pdfStreamChunks = function (buf) {
    var u8 = new Uint8Array(buf);
    var raw = new TextDecoder('latin1').decode(u8);
    var chunks = [];
    var idx = 0;
    while (true) {
      var sAt = raw.indexOf('stream', idx);
      if (sAt < 0) break;
      var eAt = raw.indexOf('endstream', sAt);
      if (eAt < 0) break;
      var start = sAt + 6;
      if (raw[start] === '\r') start++;
      if (raw[start] === '\n') start++;
      chunks.push(u8.slice(start, eAt));
      idx = eAt + 9;
    }
    return chunks;
  };

  // ---------- brief extraction ----------
  var DATE_RES = [
    /\b\d{4}-\d{2}-\d{2}\b/g,
    /\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/g,
    /\b\d{1,2}\s+(يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر)\b/g,
    /\b\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b/gi
  ];
  var TASK_RE = /☐|\[\s\]|TODO|مهمة|المطلوب|لازم|يجب|تسليم|موعد|deadline|due|هنعمل|نعمل|اعمل|جهّز|جهز|راجع|ابعث|ابعت/i;
  var FACT_RE = /\d|٪|%|جنيه|دولار|\$|مشاهدة|كريدت|فيديو|شورت|ساعة|يوم|أسبوع|شهر/i;

  function sentencesOf(text) {
    return String(text || '').split(/(?<=[.!؟?。\n])\s+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length >= 15; });
  }
  function topSentences(text, n) {
    var sents = sentencesOf(text);
    if (!sents.length) return [];
    var freq = {};
    String(text).toLowerCase().replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ').split(/\s+/).forEach(function (w) {
      if (w.length >= 3) freq[w] = (freq[w] || 0) + 1;
    });
    var scored = sents.map(function (x, i) {
      var words = x.toLowerCase().replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
      var sc = 0; words.forEach(function (w) { sc += freq[w] || 0; });
      return { x: x, i: i, sc: words.length ? sc / words.length : 0 };
    });
    scored.sort(function (a, b) { return b.sc - a.sc; });
    return scored.slice(0, n || 3).sort(function (a, b) { return a.i - b.i; }).map(function (o) { return o.x; });
  }

  L.extractBrief = function (name, rawText) {
    var red = L.redactSecrets(rawText);
    var text = red.text;
    var kind = L.detectKind(name, text);
    var lines = text.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    var words = text.split(/\s+/).filter(Boolean).length;

    var heading = '';
    for (var i = 0; i < lines.length; i++) {
      var hm = lines[i].match(/^#{1,3}\s+(.+)$/);
      if (hm) { heading = hm[1].trim(); break; }
    }
    var whatItIs = heading || (lines[0] ? lines[0].slice(0, 140) : 'ملف من غير عنوان واضح');
    var kindLabel = { txt: 'ملف نصي', md: 'ملف ماركداون', csv: 'جدول CSV', json: 'ملف JSON', pdf: 'ملف PDF', docx: 'مستند وورد' }[kind] || 'ملف';

    var facts = [], tasks = [], seenF = {}, seenT = {};
    lines.forEach(function (ln) {
      var clean = ln.replace(/^[-*•]\s*/, '').slice(0, 200);
      if (TASK_RE.test(ln) && tasks.length < 8 && !seenT[clean]) { seenT[clean] = 1; tasks.push(clean); }
      else if (FACT_RE.test(ln) && /\d/.test(ln) && facts.length < 8 && !seenF[clean]) { seenF[clean] = 1; facts.push(clean); }
    });

    var deadlines = [];
    DATE_RES.forEach(function (re) {
      var mm = text.match(re) || [];
      mm.forEach(function (d) { if (deadlines.indexOf(d) < 0 && deadlines.length < 8) deadlines.push(d); });
    });

    var numbers = [];
    lines.forEach(function (ln) {
      if (numbers.length >= 8) return;
      var nm = ln.match(/\d[\d,.]*\s*(٪|%|جنيه|دولار|\$|مشاهدة|مشاهدات|كريدت|فيديو|شورت|ساعة|يوم|أسبوع|شهر|مليون|ألف|views|USD|EGP)?/);
      if (nm && /\d/.test(ln) && ln.length <= 200 && numbers.indexOf(ln.slice(0, 160)) < 0) numbers.push(ln.slice(0, 160));
    });

    var extra = '';
    if (kind === 'csv') {
      var csv = L.parseCsv(text);
      extra = 'الأعمدة: ' + csv.headers.join('، ') + ' — ' + csv.rows + ' صف بيانات.';
      if (csv.sample.length) facts.unshift('أول صف: ' + csv.sample[0].join(' | ').slice(0, 200));
    } else if (kind === 'json') {
      var js = L.summarizeJson(text);
      if (js.ok) extra = 'البنية: ' + js.shape + ' (' + js.count + ') — المفاتيح: ' + js.keys.join('، ') + '.';
    }

    return {
      fileName: s(name, 120), kind: kind, kindLabel: kindLabel,
      chars: text.length, words: words,
      whatItIs: whatItIs, extra: extra,
      summary: topSentences(text, 3),
      keyFacts: facts.slice(0, 8), tasks: tasks.slice(0, 8),
      deadlines: deadlines, numbers: numbers.slice(0, 8),
      redactions: red.count, at: nowIso()
    };
  };

  L.briefText = function (b) {
    var out = [];
    out.push('📂 فهمت من الملف «' + b.fileName + '» (' + b.kindLabel + '، ' + b.words + ' كلمة):');
    out.push('• ده إيه: ' + b.whatItIs);
    if (b.extra) out.push('• ' + b.extra);
    if (b.summary && b.summary.length) out.push('• الخلاصة: ' + b.summary.join(' '));
    if (b.keyFacts && b.keyFacts.length) { out.push('• حقائق وأرقام مهمة:'); b.keyFacts.forEach(function (f) { out.push('  - ' + f); }); }
    if (b.tasks && b.tasks.length) { out.push('• مهام لقيتها في الملف:'); b.tasks.forEach(function (t) { out.push('  - ' + t); }); }
    if (b.deadlines && b.deadlines.length) out.push('• مواعيد مذكورة: ' + b.deadlines.join('، '));
    if (b.redactions) out.push('• ملحوظة أمان: شلت ' + b.redactions + ' قيمة سرية من النسخة المحفوظة (كلمات سر/أكواد ما بتتخزنش عندي).');
    return out.join('\n');
  };

  // ---------- project store (pure ops on arrays) ----------
  L.SEED_KEYWORDS = {
    'قناة بطاطس': ['بطاطس', 'قناة', 'يوتيوب', 'youtube', 'شورت', 'shorts', 'فيديو', 'مشاهدات'],
    'OneForma': ['oneforma', 'وان فورما', 'ونفورما', 'one forma'],
    'Appen Maven': ['appen', 'أبين', 'ابين', 'maven', 'مافن', 'معايرة'],
    'Kimitly': ['kimitly', 'كيميتلي', 'كيمتلي'],
    'موقع المنصة': ['منصة', 'platform', 'potato-platform', 'الموقع', 'pages.dev']
  };

  L.seedProjects = function () {
    var t = nowIso();
    function mk(name, goal, site) {
      return { id: uid('prj'), name: name, goal: goal, site: site, status: L.UNKNOWN, done: [], open: [], nextStep: 'ارفع ملف المشروع أو قولي الحالة وأسجلها', updatedAt: t, briefs: [] };
    }
    return [
      mk('قناة بطاطس', 'مليون مشاهدة للربح — شورتات وفيديوهات قصص مصرية بالذكاء الاصطناعي', 'youtube.com/@batates.stories'),
      mk('OneForma', 'مهام AI واستبيانات — متابعة الحساب والشغل عليه', 'oneforma.com'),
      mk('Appen Maven', 'مهام معايرة صوتية — الحكم لتيفا والتحضير لزيكو', 'work.appen-maven.com'),
      mk('Kimitly', 'توليد فيديو بالجنيه عند الحاجة — الدفع بكلمة تيفا', 'kimitly'),
      mk('موقع المنصة', 'منصة بطاطس للإنتاج (سكريبت/فيديو/أصوات/جودة)', 'potato-platform.pages.dev')
    ];
  };

  L.normalizeProject = function (p) {
    p = p || {};
    function arr(x, n) { return (Array.isArray(x) ? x : []).map(function (v) { return s(v, 240); }).filter(Boolean).slice(0, n || 30); }
    return {
      id: s(p.id, 40) || uid('prj'), name: s(p.name, 80) || 'مشروع من غير اسم',
      goal: s(p.goal, 240), site: s(p.site, 160),
      status: s(p.status, 240) || L.UNKNOWN,
      done: arr(p.done), open: arr(p.open),
      nextStep: s(p.nextStep, 240), updatedAt: s(p.updatedAt, 40) || nowIso(),
      briefs: (Array.isArray(p.briefs) ? p.briefs : []).slice(0, 10).map(function (b) {
        return { fileName: s(b.fileName, 120), at: s(b.at, 40), whatItIs: s(b.whatItIs, 200), keyFacts: arr(b.keyFacts, 8), tasks: arr(b.tasks, 8) };
      })
    };
  };

  L.matchProject = function (projects, text) {
    var t = String(text || '').toLowerCase();
    var best = null, bestScore = 0;
    (projects || []).forEach(function (p) {
      var kws = (L.SEED_KEYWORDS[p.name] || []).concat([String(p.name || '').toLowerCase(), String(p.site || '').toLowerCase()]);
      var score = 0;
      kws.forEach(function (k) { if (k && t.indexOf(k.toLowerCase()) >= 0) score += k.length >= 5 ? 2 : 1; });
      if (score > bestScore) { bestScore = score; best = p; }
    });
    return bestScore > 0 ? { project: best, score: bestScore } : null;
  };

  L.statusText = function (p) {
    if (!p) return 'المشروع ده مش مسجل عندي — ارفع ملفه أو قولي اسمه وأسجله.';
    var out = [];
    out.push('📂 مشروع «' + p.name + '»' + (p.site ? ' (' + p.site + ')' : ''));
    if (p.goal) out.push('• الهدف: ' + p.goal);
    out.push('• الحالة: ' + (p.status || L.UNKNOWN));
    out.push('• اللي اتعمل (' + p.done.length + '): ' + (p.done.length ? p.done.slice(-5).join('؛ ') : 'لسه ما اتسجلش حاجة'));
    out.push('• اللي فاضل (' + p.open.length + '): ' + (p.open.length ? p.open.slice(0, 6).join('؛ ') : 'مفيش بنود مفتوحة مسجلة'));
    if (p.nextStep) out.push('• الخطوة الجاية: ' + p.nextStep);
    if (p.briefs && p.briefs.length) out.push('• ملفات فهمتها للمشروع: ' + p.briefs.map(function (b) { return b.fileName; }).join('، '));
    out.push('• آخر تحديث: ' + String(p.updatedAt || '').slice(0, 10));
    return out.join('\n');
  };

  var STATUS_Q_RE = /(عامل\s*إيه|عامل\s*ايه|أخبار|اخبار|حالة|وصلنا\s*لفين|وصلت\s*لفين|إيه\s*اللي\s*اتعمل|ايه\s*اللي\s*اتعمل|اللي\s*فاضل)/;
  L.answerStatus = function (projects, text) {
    var t = String(text || '');
    if (!STATUS_Q_RE.test(t)) return null;
    var m = L.matchProject(projects, t);
    // «أخبار» alone (weather/news) is not a project-status question:
    // require a project match, «مشاريع», or a stronger status phrase.
    var strong = /(عامل\s*إيه|عامل\s*ايه|حالة|وصلنا\s*لفين|وصلت\s*لفين|اللي\s*اتعمل|اللي\s*فاضل|مشاريع)/.test(t);
    if (!m && !strong) return null;
    if (m) return { found: true, project: m.project, text: L.statusText(m.project) };
    if (/مشاريع|مشروعات|كل\s*المشاريع/.test(t)) {
      return { found: true, project: null, text: (projects || []).map(function (p) { return '• ' + p.name + ': ' + p.status + ' — مفتوح ' + p.open.length + '، الخطوة الجاية: ' + (p.nextStep || '—'); }).join('\n') || 'لسه مفيش مشاريع مسجلة.' };
    }
    return { found: false, project: null, text: 'مش لاقي المشروع ده في ذاكرتي. المشاريع المسجلة: ' + (projects || []).map(function (p) { return p.name; }).join('، ') + '. ارفع ملف المشروع من زرار 📂 وأنا أفهمه وأسجله، أو قولي اسمه وأضيفه.' };
  };

  L.applyBrief = function (projects, projectId, brief) {
    return (projects || []).map(function (p) {
      if (p.id !== projectId) return p;
      var q = L.normalizeProject(p);
      q.briefs = [{ fileName: brief.fileName, at: brief.at, whatItIs: brief.whatItIs, keyFacts: brief.keyFacts || [], tasks: brief.tasks || [] }].concat(q.briefs).slice(0, 10);
      (brief.tasks || []).forEach(function (t) { if (q.open.indexOf(t) < 0) q.open.push(t); });
      q.open = q.open.slice(0, 30);
      q.status = 'اتحدّث من ملف «' + brief.fileName + '» — ' + brief.whatItIs;
      q.updatedAt = nowIso();
      return q;
    });
  };

  L.addItem = function (projects, projectId, kind, text) {
    var v = s(text, 240).trim();
    if (!v) return projects;
    return (projects || []).map(function (p) {
      if (p.id !== projectId) return p;
      var q = L.normalizeProject(p);
      if (kind === 'done') {
        if (q.done.indexOf(v) < 0) q.done.push(v);
        // close the matching open item even when its wording carries a
        // prefix («المطلوب: إكمال 20 مهمة» vs done «إكمال 20 مهمة»)
        q.open = q.open.filter(function (x) { return x !== v && x.indexOf(v) < 0 && v.indexOf(x) < 0; });
      }
      else if (kind === 'open') { if (q.open.indexOf(v) < 0) q.open.push(v); }
      else if (kind === 'next') { q.nextStep = v; }
      else if (kind === 'status') { q.status = v; }
      q.updatedAt = nowIso();
      return q;
    });
  };

  L.projectsContext = function (projects) {
    var lines = (projects || []).slice(0, 12).map(function (p) {
      return '- ' + p.name + (p.site ? ' (' + p.site + ')' : '') + ': الحالة «' + p.status + '» | اتعمل ' + p.done.length + ' | مفتوح ' + p.open.length + (p.open.length ? ' (' + p.open.slice(0, 3).join('؛ ') + ')' : '') + ' | الخطوة الجاية: ' + (p.nextStep || '—') + ' | آخر تحديث ' + String(p.updatedAt || '').slice(0, 10);
    });
    return lines.join('\n').slice(0, 1800);
  };

  L.mergeProjects = function (local, remote) {
    var byId = {};
    (remote || []).forEach(function (p) { byId[p.id] = L.normalizeProject(p); });
    (local || []).forEach(function (p) {
      var q = L.normalizeProject(p);
      var r = byId[q.id];
      if (!r || String(q.updatedAt) >= String(r.updatedAt)) byId[q.id] = q;
    });
    // keep seed order stable: local order first, then remote-only
    var out = [];
    (local || []).forEach(function (p) { if (byId[p.id]) { out.push(byId[p.id]); delete byId[p.id]; } });
    Object.keys(byId).forEach(function (k) { out.push(byId[k]); });
    return out.slice(0, 30);
  };

  // ---------- browser side ----------
  if (typeof document === 'undefined') { if (typeof window !== 'undefined') window.__ta58 = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function tok() { try { return localStorage.getItem('zx_token') || ''; } catch (e) { return ''; } }
  async function api(body) {
    var r = await fetch('/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) });
    return r.json();
  }

  var projects = null;
  function loadProjects() {
    if (projects) return projects;
    try { projects = JSON.parse(localStorage.getItem('zx_projects') || 'null'); } catch (e) { projects = null; }
    if (!Array.isArray(projects) || !projects.length) { projects = L.seedProjects(); persistLocal(); }
    projects = projects.map(L.normalizeProject);
    return projects;
  }
  function persistLocal() { try { localStorage.setItem('zx_projects', JSON.stringify(projects)); } catch (e) {} }
  var syncTimer = null;
  function saveProjects() {
    persistLocal();
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      api({ action: 'proj_put', projects: projects }).catch(function () {});
    }, 800);
  }
  async function syncFromServer() {
    try {
      var r = await api({ action: 'proj_get' });
      if (r && r.ok && Array.isArray(r.projects) && r.projects.length) {
        projects = L.mergeProjects(loadProjects(), r.projects);
        persistLocal();
      }
    } catch (e) {}
  }

  // chat awareness: inject compact project context into /api/chat bodies
  var _fetch = window.fetch;
  window.fetch = function (url, opts) {
    try {
      if (opts && opts.body && typeof opts.body === 'string' && String(url).indexOf('/api/chat') >= 0) {
        var b = JSON.parse(opts.body);
        if (b && Array.isArray(b.messages) && !b.public) {
          b.projects = L.projectsContext(loadProjects());
          opts = Object.assign({}, opts, { body: JSON.stringify(b) });
        }
      }
    } catch (e) {}
    return _fetch(url, opts);
  };

  function chatSay(text) {
    try {
      if (typeof window.addMsg === 'function') { window.addMsg(text, 'bot'); return; }
    } catch (e) {}
    // addMsg is a top-level function in index.html (global scope)
    try { addMsg(text, 'bot'); } catch (e) {}
  }
  function chatRemember(text) {
    try {
      var h = JSON.parse(localStorage.getItem('zx_hist') || '[]');
      h.push({ role: 'user', content: text });
      localStorage.setItem('zx_hist', JSON.stringify(h.slice(-40)));
    } catch (e) {}
  }

  async function inflate(bytes, format) {
    if (typeof DecompressionStream === 'undefined') return null;
    try {
      var ds = new DecompressionStream(format);
      var stream = new Blob([bytes]).stream().pipeThrough(ds);
      return new Uint8Array(await new Response(stream).arrayBuffer());
    } catch (e) { return null; }
  }

  async function readDocx(buf) {
    return L.parseDocxZip(buf, function (comp) { return inflate(comp, 'deflate-raw'); });
  }

  async function readPdf(buf) {
    var parts = [];
    var chunks = L.pdfStreamChunks(buf);
    for (var i = 0; i < chunks.length; i++) {
      var inflated = await inflate(chunks[i], 'deflate');
      var txt = L.pdfStreamsToText(new TextDecoder('latin1').decode(inflated || chunks[i]));
      if (txt) parts.push(txt);
    }
    return parts.join('\n').trim();
  }

  async function readFileText(file) {
    var name = file.name || 'ملف';
    var lower = name.toLowerCase();
    if (lower.endsWith('.docx')) {
      var t1 = await readDocx(await file.arrayBuffer());
      return { text: t1, note: t1 ? '' : 'ما قدرتش أستخرج نص من ملف الوورد ده — جرّب تحفظه كنص أو ارفع نسخة تانية.' };
    }
    if (lower.endsWith('.pdf')) {
      var t2 = await readPdf(await file.arrayBuffer());
      return { text: t2, note: t2.length >= 40 ? '' : 'نص الـPDF ما اتستخرجش كفاية (ممكن يكون صور ممسوحة) — ارفع نسخة نصية أو صور الصفحات وأنا أقراها.' };
    }
    return { text: await file.text(), note: '' };
  }

  async function handleFile(file) {
    var got = await readFileText(file);
    var brief = L.extractBrief(file.name, got.text || '');
    var text = L.briefText(brief) + (got.note ? '\n• ' + got.note : '');
    chatSay(text);
    chatRemember('[ملف رفعه تيفا: ' + brief.fileName + ']\n' + text);
    var m = L.matchProject(loadProjects(), (brief.fileName + ' ' + brief.whatItIs + ' ' + (got.text || '').slice(0, 4000)));
    showLinkOffer(brief, m ? m.project : null);
    return brief;
  }

  var pendingBrief = null;
  function showLinkOffer(brief, project) {
    pendingBrief = brief;
    renderLinkOffer(project);
  }

  // ---------- panel ----------
  var wrap = el('div', 'ta22panel'); wrap.id = 'ta58panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row');
  var h = el('h3', null, '📂 مشاريعي والملفات — ذاكرة المشاريع'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { closePanel(); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) closePanel(); });
  document.body.appendChild(wrap);

  var openerEl = null;
  function openPanel() {
    openerEl = document.activeElement || null;
    wrap.classList.add('open');
    syncFromServer().then(render);
    render();
  }
  function closePanel() {
    wrap.classList.remove('open');
    if (openerEl && document.contains(openerEl)) { try { openerEl.focus(); } catch (e) {} }
    openerEl = null;
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !wrap.classList.contains('open')) return;
    var openPanels = document.querySelectorAll('.ta22panel.open');
    if (openPanels.length && openPanels[openPanels.length - 1] !== wrap) return;
    closePanel();
  });

  var linkBox = null;
  function renderLinkOffer(project) {
    if (!linkBox) return;
    linkBox.innerHTML = '';
    if (!pendingBrief) return;
    linkBox.appendChild(el('h4', null, '🔗 أربط الملف ده بمشروع؟'));
    linkBox.appendChild(el('div', null, 'الملف: ' + pendingBrief.fileName + (project ? ' — شكله تبع مشروع «' + project.name + '»' : ' — ما لقتش مشروع مطابق')));
    var row = el('div', 'ta22row');
    loadProjects().forEach(function (p) {
      var b = el('button', 'ta22btn', (project && p.id === project.id ? '✅ ' : '') + p.name);
      b.onclick = function () {
        if (!pendingBrief) { render(); return; }
        projects = L.applyBrief(loadProjects(), p.id, pendingBrief);
        saveProjects();
        chatSay('🔗 ربطت ملف «' + pendingBrief.fileName + '» بمشروع «' + p.name + '» وسجلت مهامه في اللي فاضل.\n' + L.statusText(projects.filter(function (q) { return q.id === p.id; })[0]));
        pendingBrief = null;
        render();
      };
      row.appendChild(b);
    });
    var skip = el('button', 'ta22btn', 'مش دلوقتي');
    skip.onclick = function () { pendingBrief = null; renderLinkOffer(null); };
    row.appendChild(skip);
    linkBox.appendChild(row);
  }

  function render() {
    body.innerHTML = '';
    var intro = el('div', null, 'ارفع أي ملف (نص/جدول/JSON/وورد/PDF) وأنا أفهمه وأسجله في مشروعك. واسألني «عامل إيه في OneForma؟» وأرد من ذاكرة المشاريع — اللي مش مسجل هقوله صراحة.');
    body.appendChild(intro);

    var upSec = el('div');
    upSec.appendChild(el('h4', null, '📎 ارفع ملف وأنا أفهمه'));
    var fileIn = el('input'); fileIn.type = 'file'; fileIn.accept = '.txt,.md,.csv,.json,.pdf,.docx,text/plain';
    var upStatus = el('div', null, '');
    fileIn.onchange = async function () {
      if (!fileIn.files || !fileIn.files[0]) return;
      upStatus.textContent = 'بقرأ الملف...';
      try {
        var brief = await handleFile(fileIn.files[0]);
        upStatus.textContent = 'فهمته ✓ — الخلاصة في الشات، واربطه بمشروع من تحت.';
        renderLinkOffer(L.matchProject(loadProjects(), brief.fileName + ' ' + brief.whatItIs) ? L.matchProject(loadProjects(), brief.fileName + ' ' + brief.whatItIs).project : null);
      } catch (e) { upStatus.textContent = 'حصل خطأ في قراءة الملف: ' + String(e.message || e).slice(0, 120); }
    };
    upSec.appendChild(fileIn); upSec.appendChild(upStatus);
    body.appendChild(upSec);

    linkBox = el('div');
    body.appendChild(linkBox);
    if (pendingBrief) renderLinkOffer(null);

    var allBtn = el('button', 'ta22btn', '📂 عامل إيه في مشاريعي كلها؟');
    allBtn.onclick = function () {
      var a = L.answerStatus(loadProjects(), 'عامل إيه في مشاريعي كلها؟');
      chatSay('📂 حالة مشاريعك:\n' + (a ? a.text : ''));
      closePanel();
    };
    body.appendChild(allBtn);

    var listSec = el('div');
    listSec.appendChild(el('h4', null, 'مشاريعك المسجلة'));
    loadProjects().forEach(function (p) {
      var box = el('div');
      box.style.cssText = 'border:1px solid var(--line,#262640);border-radius:12px;padding:10px;margin:8px 0';
      box.appendChild(el('strong', null, p.name + (p.site ? ' — ' + p.site : '')));
      box.appendChild(el('div', null, 'الحالة: ' + p.status));
      box.appendChild(el('div', null, 'اتعمل ' + p.done.length + ' • فاضل ' + p.open.length + ' • الخطوة الجاية: ' + (p.nextStep || '—')));
      if (p.open.length) box.appendChild(el('div', null, 'المفتوح: ' + p.open.slice(0, 4).join('؛ ')));
      if (p.briefs.length) box.appendChild(el('div', null, 'ملفات: ' + p.briefs.map(function (b) { return b.fileName; }).join('، ')));
      var row = el('div', 'ta22row');
      var ask = el('button', 'ta22btn', 'عامل إيه؟');
      ask.onclick = function () { chatSay(L.statusText(p)); closePanel(); };
      row.appendChild(ask);
      box.appendChild(row);
      var addRow = el('div', 'ta22row');
      var inp = el('input'); inp.placeholder = 'سجّل: اتعمل كذا / فاضل كذا / الخطوة الجاية كذا';
      inp.style.flex = '1';
      var addDone = el('button', 'ta22btn', '✅ اتعمل');
      addDone.onclick = function () { if (inp.value.trim()) { projects = L.addItem(loadProjects(), p.id, 'done', inp.value); saveProjects(); render(); } };
      var addOpen = el('button', 'ta22btn', '📌 فاضل');
      addOpen.onclick = function () { if (inp.value.trim()) { projects = L.addItem(loadProjects(), p.id, 'open', inp.value); saveProjects(); render(); } };
      var addNext = el('button', 'ta22btn', '⏭️ الجاية');
      addNext.onclick = function () { if (inp.value.trim()) { projects = L.addItem(loadProjects(), p.id, 'next', inp.value); saveProjects(); render(); } };
      addRow.appendChild(inp); addRow.appendChild(addDone); addRow.appendChild(addOpen); addRow.appendChild(addNext);
      box.appendChild(addRow);
      listSec.appendChild(box);
    });
    body.appendChild(listSec);

    var newSec = el('div');
    newSec.appendChild(el('h4', null, '➕ مشروع جديد'));
    var nName = el('input'); nName.placeholder = 'اسم المشروع';
    var nGoal = el('input'); nGoal.placeholder = 'الهدف';
    var nSite = el('input'); nSite.placeholder = 'الموقع/الحساب';
    var nBtn = el('button', 'ta22btn', 'سجّل المشروع');
    nBtn.onclick = function () {
      if (!nName.value.trim()) return;
      var ps = loadProjects();
      ps.push(L.normalizeProject({ name: nName.value, goal: nGoal.value, site: nSite.value, status: L.UNKNOWN, nextStep: 'ارفع ملف المشروع أو قولي الحالة' }));
      projects = ps; saveProjects(); render();
    };
    newSec.appendChild(nName); newSec.appendChild(nGoal); newSec.appendChild(nSite); newSec.appendChild(nBtn);
    body.appendChild(newSec);
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (drawer && !document.getElementById('ta58drawerSec')) {
      var sec = el('div'); sec.id = 'ta58drawerSec';
      sec.appendChild(el('strong', null, '📂 المشاريع والملفات'));
      var b = el('button', 'ta22btn', '📂 مشاريعي والملفات — ارفع ملف وأنا أفهمه');
      b.onclick = function () { openPanel(); };
      sec.appendChild(b); drawer.appendChild(sec);
    }
    // 📎 upload button beside the composer row
    var row = document.getElementById('row');
    if (row && !document.getElementById('ta58attach')) {
      var att = el('button', 'iconbtn', '📂');
      att.id = 'ta58attach'; att.title = 'ارفع ملف لزيكو يفهمه ويسجله في مشروعك';
      var picker = el('input'); picker.type = 'file'; picker.accept = '.txt,.md,.csv,.json,.pdf,.docx,text/plain'; picker.style.display = 'none';
      picker.onchange = async function () {
        if (!picker.files || !picker.files[0]) return;
        chatSay('📂 بقرأ الملف «' + picker.files[0].name + '»...');
        try { await handleFile(picker.files[0]); openPanel(); } catch (e) { chatSay('حصل خطأ في قراءة الملف: ' + String(e.message || e).slice(0, 120)); }
        picker.value = '';
      };
      att.onclick = function () { picker.click(); };
      row.insertBefore(att, row.firstChild);
      row.appendChild(picker);
    }
  }
  function init() { loadProjects(); addButtons(); setTimeout(addButtons, 1500); syncFromServer(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta58 = L;
  window.__ta58handleFile = handleFile;
})();
