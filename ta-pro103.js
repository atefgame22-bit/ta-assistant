// ta-pro103-v1 — hourly 2026-12-18 Cairo: items 543-549
// 543 paragraph audit (quality: مدقق فقرات النص),
// 544 analytics defer plan (speed: مخطط تأجيل أدوات التحليل),
// 545 list structure audit (browsing: مدقق بنية القوائم),
// 546 peak sync audit (production: مدقق تزامن الذروة),
// 547 background continuity (production: مدقق استمرارية الخلفية),
// 548 live scroll cue scan (interface: فحص مؤشرات التمرير حي),
// 549 ISO time audit (tools: مدقق طوابع الوقت ISO).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro103-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function normWord(w) {
    return String(w || '').replace(/[^\u0600-\u06FFa-zA-Z0-9]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
  }
  function hasArabic(s) { return /[\u0600-\u06FF]/.test(String(s || '')); }

  // 543) فقرات النص: جدار فوق 120 كلمة بيخنق القارئ، وجملة واحدة طويلة مفيهاش مكان يتنفس فيه
  L.paragraphAudit = function (text) {
    var src = String(text || '');
    var paras = src.split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!paras.length) return { ok: false, notes: ['الصق النص — المدقق بيقيس طول كل فقرة والجدران والتقطيع'] };
    function wc(p) { return p.split(/\s+/).filter(Boolean).length; }
    function sentences(p) {
      var m = p.match(/[^.!؟?…]+[.!؟?…]*/g);
      return m ? m.map(function (x) { return x.trim(); }).filter(Boolean) : [p];
    }
    var counts = paras.map(wc);
    var walls = 0, severeWalls = 0, oneSentenceWalls = 0;
    paras.forEach(function (p, i) {
      if (counts[i] > 120) walls++;
      if (counts[i] > 200) severeWalls++;
      var stripped = p.replace(/[\s.!؟?…]+$/, '');
      if (counts[i] > 40 && !/[.!؟?…]/.test(stripped)) oneSentenceWalls++;
    });
    var choppy = 0, run = 0;
    counts.forEach(function (c) {
      if (c < 8) { run++; }
      else { if (run >= 3) choppy++; run = 0; }
    });
    if (run >= 3) choppy++;
    var score = clamp10(10 - Math.min(walls, 3) - Math.min(severeWalls, 2) - Math.min(oneSentenceWalls, 2) - Math.min(choppy, 2));
    var notes = ['فقرات: ' + paras.length + ' — جدران فوق 120 كلمة: ' + walls + ' — جدران شديدة فوق 200: ' + severeWalls + ' — فقرات جملة واحدة طويلة: ' + oneSentenceWalls + ' — تتابعات متقطعة: ' + choppy];
    if (severeWalls) notes.push('🚨 جدار فوق 200 كلمة — على شاشة موبايل ده حائط نص بيخلي القارئ يهرب، اقسمه على فقرتين أو تلاتة');
    else if (walls) notes.push('⚠️ فقرة فوق 120 كلمة — طويلة على قراءة سريعة، اقسمها عند أقرب نهاية جملة لستين كلمة');
    if (oneSentenceWalls) notes.push('⚠️ جملة واحدة فوق 40 كلمة بلا وقفة — حط نقطة أو فاصلة منقوطة في النص عشان القارئ يتنفس');
    if (choppy) notes.push('⚠️ 3 فقرات قصيرة ورا بعض (أقل من 8 كلمات) — النص متقطع، ادمج اللي بيكملوا بعض');
    if (score >= 9) notes.push('✅ الفقرات متوازنة — كل واحدة فكرة وطولها مريح');
    notes.push('🔧 خطة تقسيم الفقرات اتنسخت');
    var planText = paras.map(function (p, i) {
      var body = p;
      if (counts[i] > 120) {
        var ss = sentences(p);
        if (ss.length > 1) {
          var cum = 0, best = 0, bestDiff = Infinity;
          for (var j = 0; j < ss.length - 1; j++) {
            cum += wc(ss[j]);
            var diff = Math.abs(cum - 60);
            if (diff < bestDiff) { bestDiff = diff; best = j; }
          }
          body = ss.slice(0, best + 1).join(' ') + ' ✂️ اقسم هنا ' + ss.slice(best + 1).join(' ');
        } else {
          var words = p.split(/\s+/).filter(Boolean);
          body = words.slice(0, 60).join(' ') + ' ✂️ اقسم هنا ' + words.slice(60).join(' ');
        }
      }
      return 'فقرة ' + (i + 1) + ' (' + counts[i] + ' كلمة)\n' + body;
    }).join('\n\n');
    return { ok: true, score: score, paragraphs: paras.length, counts: counts, walls: walls, severeWalls: severeWalls, oneSentenceWalls: oneSentenceWalls, choppy: choppy, planText: planText, notes: notes };
  };

  // 544) تأجيل أدوات التحليل: أداة مش حرجة شغالة قبل المحتوى بتأخر أول رسم على الفاضي
  L.analyticsDeferPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل أداة — الأداة | الحجم KB | التنفيذ ms | حرجة؟ (نعم/لا): تحليلات | 40 | 80 | لا'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var kb = num(p[1]), ms = num(p[2]);
      if (kb === null || kb < 0 || ms === null || ms < 0) { invalid++; return; }
      var critRaw = digits(String(p[3] || '')).trim().toLowerCase();
      var critical = /^(نعم|yes|1|true|حرجة)$/.test(critRaw);
      rows.push({ name: p[0], kb: kb, ms: ms, critical: critical });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج أداة مفهومة على الأقل — تحليلات | 40 | 80 | لا'] };
    var totalExec = rows.reduce(function (s, r) { return s + r.ms; }, 0);
    var totalKb = rows.reduce(function (s, r) { return s + r.kb; }, 0);
    var deferrable = rows.filter(function (r) { return !r.critical; });
    var syncNonCritical = deferrable.length;
    var heavyTools = rows.filter(function (r) { return r.kb > 100; }).length;
    var savedMs = deferrable.reduce(function (s, r) { return s + r.ms; }, 0);
    var savedKb = deferrable.reduce(function (s, r) { return s + r.kb; }, 0);
    var score = clamp10(10 - Math.min(syncNonCritical, 3) - (totalExec > 150 ? 2 : 0) - Math.min(heavyTools, 2));
    var notes = ['أدوات: ' + rows.length + ' — تنفيذ كلي: ' + r1(totalExec) + ' ms — قابلة للتأجيل: ' + syncNonCritical + ' — توفير التأجيل: ' + r1(savedMs) + ' ms و ' + r1(savedKb) + ' KB — أدوات ثقيلة فوق 100KB: ' + heavyTools];
    if (totalExec > 150) notes.push('🚨 التنفيذ الكلي ' + r1(totalExec) + ' ms فوق 150 — الصفحة بتتجمد قبل ما تبقى قابلة للمس، التأجيل هنا مش رفاهية');
    if (syncNonCritical) notes.push('⚠️ ' + syncNonCritical + ' أداة مش حرجة لسه في المسار الحرج — أجّلها بعد التحميل وهتكسب ' + r1(savedMs) + ' ms فورًا');
    if (heavyTools) notes.push('⚠️ أداة فوق 100 KB — الحجم ده لوحده بيأخر التحميل على شبكة ضعيفة، دور على بديل أخف أو حمّلها عند الحاجة بس');
    if (score >= 9) notes.push('✅ المسار الحرج نضيف — اللي شغال قبل المحتوى هو الحرجة بس');
    notes.push('🔧 خطة التأجيل اتنسخت');
    var ordered = rows.filter(function (r) { return r.critical; }).concat(deferrable);
    var planText = ordered.map(function (r) {
      return r.name + ': ' + r1(r.kb) + ' KB | ' + r1(r.ms) + ' ms | ' + (r.critical ? 'يبقى في المسار الحرج' : 'يتأجل بعد التحميل (defer)');
    }).join('\n') + '\nالتوفير من التأجيل: ' + r1(savedMs) + ' ms و ' + r1(savedKb) + ' KB';
    return { ok: true, score: score, tools: rows.length, totalExec: r1(totalExec), totalKb: r1(totalKb), syncNonCritical: syncNonCritical, heavyTools: heavyTools, savedMs: r1(savedMs), savedKb: r1(savedKb), planText: planText, notes: notes };
  };

  // 545) بنية القوائم: عنصر بره قائمته أو قائمة متداخلة غلط بتكسر قارئات الشاشة والتنسيق
  L.listStructureAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML فيه قوائم — <ul><li>عنصر</li></ul>'] };
    if (!/<\s*\/?\s*(ul|ol|li)\b/i.test(src)) return { ok: false, notes: ['محتاج قائمة واحدة على الأقل — <ul><li>عنصر</li><li>عنصر</li></ul>'] };
    var orphanLi = 0, badNesting = 0, emptyLi = 0, items = 0;
    var lists = [], issues = [];
    var stack = [];
    function nearestList() {
      for (var i = stack.length - 1; i >= 0; i--) { if (stack[i].type === 'ul' || stack[i].type === 'ol') return stack[i]; }
      return null;
    }
    function closeLi(li) {
      var txt = String(li.text || '').replace(/&nbsp;/gi, ' ').trim();
      if (!txt) {
        emptyLi++;
        issues.push((li.listIdx ? 'قائمة #' + li.listIdx + ' عنصر #' + li.itemIdx : 'عنصر #' + li.itemIdx) + ' فاضي — الإصلاح: املاه بمحتوى أو احذفه');
      }
    }
    function popUntil(pred) {
      while (stack.length) {
        var top = stack.pop();
        if (top.type === 'li') closeLi(top);
        if (pred(top)) return top;
      }
      return null;
    }
    var tokens = src.match(/<[^>]+>|[^<]+/g) || [];
    tokens.forEach(function (tk) {
      if (tk.charAt(0) !== '<') {
        for (var i = stack.length - 1; i >= 0; i--) { if (stack[i].type === 'li') { stack[i].text += tk; break; } }
        return;
      }
      var m = tk.match(/^<\s*(\/?)\s*(ul|ol|li)\b/i);
      if (!m) return;
      var closing = m[1] === '/', tag = m[2].toLowerCase();
      if (!closing && (tag === 'ul' || tag === 'ol')) {
        var rec = { type: tag, listIdx: lists.length + 1, directLi: 0 };
        var parent = stack[stack.length - 1];
        if (parent && (parent.type === 'ul' || parent.type === 'ol')) {
          badNesting++;
          issues.push('قائمة #' + rec.listIdx + ' متداخلة مباشرة جوه قائمة #' + parent.listIdx + ' من غير <li> — الإصلاح: حط القائمة الفرعية جوه عنصر <li> من القائمة الأم');
        }
        lists.push(rec);
        stack.push(rec);
      } else if (!closing && tag === 'li') {
        if (stack.length && stack[stack.length - 1].type === 'li') closeLi(stack.pop());
        items++;
        var owner = nearestList();
        var itemIdx;
        if (!owner) {
          orphanLi++;
          itemIdx = items;
          issues.push('عنصر #' + itemIdx + ' بره أي قائمة — الإصلاح: حطه جوه <ul> أو <ol>');
        } else {
          owner.directLi++;
          itemIdx = owner.directLi;
        }
        stack.push({ type: 'li', listIdx: owner ? owner.listIdx : 0, itemIdx: itemIdx, text: '' });
      } else if (closing && tag === 'li') {
        popUntil(function (n) { return n.type === 'li'; });
      } else if (closing && (tag === 'ul' || tag === 'ol')) {
        popUntil(function (n) { return n.type === tag; });
      }
    });
    while (stack.length) { var rest = stack.pop(); if (rest.type === 'li') closeLi(rest); }
    var singleItemLists = 0;
    lists.forEach(function (rec) {
      if (rec.directLi === 1) {
        singleItemLists++;
        issues.push('قائمة #' + rec.listIdx + ' فيها عنصر واحد بس — الإصلاح: ضيف عناصر أو حوّلها لفقرة عادية');
      }
    });
    var score = clamp10(10 - Math.min(orphanLi * 2, 4) - Math.min(badNesting * 2, 4) - Math.min(singleItemLists, 2) - Math.min(emptyLi, 2));
    var notes = ['قوائم: ' + lists.length + ' — عناصر: ' + items + ' — عناصر يتيمة: ' + orphanLi + ' — تداخل غلط: ' + badNesting + ' — قوائم بعنصر واحد: ' + singleItemLists + ' — عناصر فاضية: ' + emptyLi];
    if (orphanLi) notes.push('🚨 عنصر <li> بره أي قائمة — المتصفح هيعرضه بلا تنسيق وقارئ الشاشة هيتوه');
    if (badNesting) notes.push('🚨 قائمة جوه قائمة من غير <li> وسيطة — HTML غير صالح والتداخل بيتلخبط في العرض');
    if (singleItemLists) notes.push('⚠️ قائمة بعنصر واحد — دي فقرة متنكرة، القائمة بتتفهم من عنصرين على الأقل');
    if (emptyLi) notes.push('⚠️ عنصر فاضي — نقطة بلا محتوى بتزحم الشاشة على الفاضي');
    if (score >= 9) notes.push('✅ بنية القوائم سليمة — كل عنصر في مكانه');
    notes.push('🔧 قائمة الإصلاحات اتنسخت');
    var planText = issues.length
      ? issues.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n')
      : 'القوائم سليمة — مفيش إصلاحات مطلوبة';
    return { ok: true, score: score, lists: lists.length, items: items, orphanLi: orphanLi, badNesting: badNesting, singleItemLists: singleItemLists, emptyLi: emptyLi, planText: planText, notes: notes };
  };

  // 546) تزامن الذروة: ذروة صوتية قبل البصرية بتفسد المفاجأة، وبعدها بتيجي متأخرة بلا وقع
  L.peakSyncAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | ثانية الذروة البصرية | ثانية الذروة الصوتية: 1 | 10 | 10.2'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var visual = num(p[1]), audio = num(p[2]);
      if (visual === null || audio === null || visual < 0 || audio < 0) { invalid++; return; }
      rows.push({ scene: p[0], visual: visual, audio: audio, offset: r2(audio - visual) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — 1 | 10 | 10.2'] };
    var desync = 0, severe = 0, spoil = 0, bad = [];
    rows.forEach(function (r) {
      var a = Math.abs(r.offset);
      if (a > 0.5) desync++;
      if (a > 1) severe++;
      if (r.offset < -0.3) spoil++;
      if (a > 0.5 || r.offset < -0.3) {
        bad.push('مشهد ' + r.scene + ': الذروة الصوتية ' + (r.offset < 0 ? 'قبل' : 'بعد') + ' البصرية بـ ' + r2(a) + ' ث' + (r.offset < -0.3 ? ' — الصوت بيكشف المفاجأة قبل ما تتشاف' : ''));
      }
    });
    var score = clamp10(10 - Math.min(desync, 3) - Math.min(severe, 2) - Math.min(spoil, 2));
    var notes = ['مشاهد: ' + rows.length + ' — غير متزامنة فوق 0.5 ث: ' + desync + ' — شديدة فوق 1 ث: ' + severe + ' — ذروة صوتية بتفسد المفاجأة: ' + spoil];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (spoil) notes.push('⚠️ الصوت بيسبق الصورة — المشاهد بيسمع الذروة قبل ما يشوفها فوقعها بيضيع، أجّل الصوت لثانية الذروة البصرية');
    if (score >= 9) notes.push('✅ الذروتان ماشيين مع بعض — الوقع بييجي في لحظته');
    notes.push('🔧 خطة تصحيح التزامن اتنسخت');
    var planText = rows.map(function (r) {
      var shift = r2(r.visual - r.audio);
      return 'مشهد ' + r.scene + ': الذروة الصوتية من ' + r.audio + ' إلى ' + r.visual + ' ث (إزاحة ' + (shift > 0 ? '+' : '') + shift + ' ث)';
    }).join('\n');
    return { ok: true, score: score, scenes: rows.length, desync: desync, severe: severe, spoil: spoil, planText: planText, notes: notes };
  };

  // 547) استمرارية الخلفية: عنصر بيختفي أو بيظهر بين مشهدين في نفس المكان بلا سبب = انحراف توليد
  L.backgroundContinuity = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | المكان | عناصر الخلفية (مفصولة بفاصلة) | سبب التغيير (اختياري): 1 | مطبخ | طاولة، كرسي'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[1]) { invalid++; return; }
      var scene = num(p[0]);
      if (scene === null) { invalid++; return; }
      var elements = String(p[2] || '').split(/[,،]/).map(function (x) { return x.trim(); }).filter(Boolean);
      var seen = {}, uniq = [];
      elements.forEach(function (e) { var k = normWord(e); if (!seen[k]) { seen[k] = true; uniq.push(e); } });
      rows.push({ scene: scene, location: p[1], elements: uniq, reason: p[3] || '' });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — 1 | مطبخ | طاولة، كرسي'] };
    var byLoc = {}, locOrder = [];
    rows.forEach(function (r) {
      if (!byLoc[r.location]) { byLoc[r.location] = []; locOrder.push(r.location); }
      byLoc[r.location].push(r);
    });
    var vanished = 0, appeared = 0, bad = [];
    locOrder.forEach(function (loc) {
      var arr = byLoc[loc].slice().sort(function (a, b) { return a.scene - b.scene; });
      for (var i = 1; i < arr.length; i++) {
        var prev = arr[i - 1], cur = arr[i];
        var prevKeys = {}, curKeys = {};
        prev.elements.forEach(function (e) { prevKeys[normWord(e)] = e; });
        cur.elements.forEach(function (e) { curKeys[normWord(e)] = e; });
        if (cur.reason) continue;
        Object.keys(prevKeys).forEach(function (k) {
          if (!curKeys[k]) { vanished++; bad.push(loc + ' م' + cur.scene + ': «' + prevKeys[k] + '» اختفى من الخلفية بلا سبب مكتوب'); }
        });
        Object.keys(curKeys).forEach(function (k) {
          if (!prevKeys[k]) { appeared++; bad.push(loc + ' م' + cur.scene + ': «' + curKeys[k] + '» ظهر في الخلفية بلا سبب مكتوب'); }
        });
      }
    });
    var score = clamp10(10 - Math.min(vanished, 4) - Math.min(appeared, 3));
    var notes = ['أماكن: ' + locOrder.length + ' — مشاهد: ' + rows.length + ' — عناصر اختفت بلا سبب: ' + vanished + ' — عناصر ظهرت بلا سبب: ' + appeared];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (vanished || appeared) notes.push('⚠️ كل تغيير في الخلفية محتاج سبب في القصة أو يثبت في برومبت التوليد — المشاهد بيلقط الاختفاء فورًا');
    if (score >= 9) notes.push('✅ الخلفية ثابتة أو مفسّرة — الاستمرارية سليمة');
    notes.push('🔧 خط عناصر الخلفية الزمني اتنسخ');
    var planText = locOrder.map(function (loc) {
      var arr = byLoc[loc].slice().sort(function (a, b) { return a.scene - b.scene; });
      return loc + ': ' + arr.map(function (r) { return 'م' + r.scene + ' [' + r.elements.join('، ') + ']'; }).join(' ← ');
    }).join('\n');
    return { ok: true, score: score, locations: locOrder.length, scenes: rows.length, vanished: vanished, appeared: appeared, planText: planText, notes: notes };
  };

  // 548) مؤشرات التمرير حي: منطقة بتتمرر بلا مؤشر بتبان مقصوصة والمستخدم ما يعرفش إن في المزيد
  L.liveScrollCue = function (samples) {
    if (!Array.isArray(samples) || !samples.length) return { ok: false, notes: ['الفحص بيشتغل على مناطق التمرير في الصفحة الحية — مفيش مناطق قابلة للتمرير اتلقت'] };
    var scrollable = 0, hiddenScroll = 0, bad = [];
    samples.forEach(function (s) {
      if (!s || !s.scrollable) return;
      scrollable++;
      if (!s.hasCue) { hiddenScroll++; bad.push(s.name + ': منطقة قابلة للتمرير بلا مؤشر — المستخدم مش هيعرف إن في محتوى تحت'); }
    });
    var score = clamp10(10 - Math.min(hiddenScroll * 2, 6));
    var notes = ['مناطق قابلة للتمرير: ' + scrollable + ' — بلا مؤشر تمرير: ' + hiddenScroll];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (hiddenScroll) notes.push('⚠️ الحل: شريط تمرير باين أو تلاشي عند الحافة أو سهم صغير — أي إشارة بتقول «في المزيد»');
    if (score >= 9) notes.push('✅ كل منطقة تمرير معلنة عن نفسها — مفيش محتوى مستخبي');
    notes.push('🔧 خطة إصلاح المؤشرات اتنسخت');
    var planText = bad.length
      ? samples.filter(function (s) { return s && s.scrollable && !s.hasCue; }).map(function (s) { return s.name + ': ضيف مؤشر تمرير (شريط باين أو تلاشي حافة أو سهم)'; }).join('\n')
      : 'كل المناطق القابلة للتمرير عليها مؤشر — مفيش إصلاح مطلوب';
    return { ok: true, score: score, total: samples.length, scrollable: scrollable, hiddenScroll: hiddenScroll, planText: planText, notes: notes };
  };

  // 549) طوابع الوقت ISO: مسافة بدل T أو غياب المنطقة الزمنية بيبوّظ أي مقارنة أو ترتيب
  L.isoTimeAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل طابع وقت — مثال: 2026-12-18T10:00:00Z'] };
    var isoRe = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/;
    var partRe = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(?:\.(\d+))?(Z|[+-]\d{2}:?\d{2})?$/;
    var badFormat = 0, missingTz = 0, badRange = 0, valid = 0;
    var offsets = {}, out = [];
    ls.forEach(function (ln) {
      var s = digits(ln);
      if (!isoRe.test(s)) { badFormat++; out.push('غير صالح: ' + ln); return; }
      var m = s.match(partRe);
      var y = +m[1], mo = +m[2], d = +m[3], h = +m[4], mi = +m[5], sec = m[6] ? +m[6] : 0, tz = m[8] || '';
      var rangeBad = mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || sec > 59;
      if (!rangeBad) {
        var probe = new Date(Date.UTC(y, mo - 1, d));
        if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) rangeBad = true;
      }
      var parsed = new Date(s);
      if (isNaN(parsed.getTime())) rangeBad = true;
      if (rangeBad) { badRange++; if (!tz) missingTz++; out.push('غير صالح: ' + ln); return; }
      if (!tz) missingTz++;
      else offsets[tz === 'Z' ? '+0000' : tz.replace(':', '')] = true;
      valid++;
      out.push(parsed.toISOString());
    });
    var distinctOffsets = Object.keys(offsets).length;
    var mixedOffsets = distinctOffsets > 1 ? 1 : 0;
    var score = clamp10(10 - Math.min(badFormat * 2, 6) - Math.min(missingTz, 2) - Math.min(badRange * 2, 4) - (mixedOffsets ? 1 : 0));
    var notes = ['طوابع: ' + ls.length + ' — صالحة: ' + valid + ' — صيغة غلط: ' + badFormat + ' — بلا منطقة زمنية: ' + missingTz + ' — مدى غلط: ' + badRange + ' — مناطق زمنية مختلطة: ' + (mixedOffsets ? 'أيوه' : 'لا')];
    if (badFormat) notes.push('🚨 صيغة مش ISO — مسافة بدل T أو ترتيب تاني بيكسر أي فرز أو مقارنة آلية');
    if (badRange) notes.push('🚨 تاريخ أو وقت بره المدى (شهر 13 أو 30 فبراير) — ده طابع مستحيل مش بس غلط الصيغة');
    if (missingTz) notes.push('⚠️ طابع بلا منطقة زمنية — نفس الرقم بيختلف معناه من بلد لبلد، ضيف Z أو إزاحة');
    if (mixedOffsets) notes.push('⚠️ أكتر من إزاحة زمنية في نفس القائمة — وحّد الكل على UTC قبل أي مقارنة');
    if (score >= 9) notes.push('✅ الطوابع سليمة — صيغة واحدة ومنطقة واحدة');
    notes.push('🔧 الطوابع الموحدة UTC اتنسخت');
    return { ok: true, score: score, total: ls.length, valid: valid, badFormat: badFormat, missingTz: missingTz, badRange: badRange, mixedOffsets: mixedOffsets, distinctOffsets: distinctOffsets, planText: out.join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta103panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 543–549'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { closePanel(); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) closePanel(); });
  document.body.appendChild(wrap);

  var openerEl = null;
  function openPanel() { openerEl = document.activeElement || null; wrap.classList.add('open'); var first = wrap.querySelector('textarea, input, button'); if (first) setTimeout(function () { try { first.focus(); } catch (e) {} }, 60); }
  function closePanel() { wrap.classList.remove('open'); if (openerEl && document.contains(openerEl)) { try { openerEl.focus(); } catch (e) {} } openerEl = null; }
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !wrap.classList.contains('open')) return; var openPanels = document.querySelectorAll('.ta22panel.open'); if (openPanels.length && openPanels[openPanels.length - 1] !== wrap) return; closePanel(); });

  function tool(title, build) { var s = el('div'); s.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:12px 0'; s.appendChild(el('h4', null, title)); body.appendChild(s); build(s); }
  function out(s) { var o = el('div'); o.style.cssText = 'white-space:pre-wrap;font-size:13.5px;line-height:1.7;margin-top:8px'; s.appendChild(o); return o; }
  function scored(o, r) { if (!r) return; var head2 = r.ok && r.score != null ? 'التقييم: ' + r.score + '/10\n' : ''; o.textContent = head2 + (r.notes || []).map(function (n) { return '• ' + n; }).join('\n'); }

  tool('543) مدقق فقرات النص (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص، وسطر فاضي بين كل فقرة والتانية'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الفقرات'); var o = out(s);
    b.onclick = function () { var r = L.paragraphAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة تقسيم الفقرات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('544) مخطط تأجيل أدوات التحليل (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل أداة — الأداة | الحجم KB | التنفيذ ms | حرجة؟ (نعم/لا):\nتحليلات | 40 | 80 | لا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط تأجيل الأدوات'); var o = out(s);
    b.onclick = function () { var r = L.analyticsDeferPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التأجيل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('545) مدقق بنية القوائم (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML:\n<ul><li>عنصر</li><li>عنصر</li></ul>'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق القوائم'); var o = out(s);
    b.onclick = function () { var r = L.listStructureAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الإصلاحات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('546) مدقق تزامن الذروة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | ثانية الذروة البصرية | ثانية الذروة الصوتية:\n1 | 10 | 10.2'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تزامن الذروة'); var o = out(s);
    b.onclick = function () { var r = L.peakSyncAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة تصحيح التزامن اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('547) مدقق استمرارية الخلفية (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | المكان | عناصر الخلفية | سبب التغيير:\n1 | مطبخ | طاولة، كرسي'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق استمرارية الخلفية'); var o = out(s);
    b.onclick = function () { var r = L.backgroundContinuity(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خط الخلفية الزمني اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('548) فحص مؤشرات التمرير على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص مؤشرات التمرير'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('div, section, ul, article, main, aside');
      for (var i = 0; i < els.length && samples.length < 60; i++) {
        var e = els[i];
        if (wrap.contains(e)) continue;
        var cs = getComputedStyle(e);
        var vScroll = e.scrollHeight > e.clientHeight + 4 && (cs.overflowY === 'auto' || cs.overflowY === 'scroll');
        var hScroll = e.scrollWidth > e.clientWidth + 4 && (cs.overflowX === 'auto' || cs.overflowX === 'scroll');
        if (!vScroll && !hScroll) continue;
        var label = e.getAttribute('aria-label') || '';
        var hasCue = e.dataset.scrollCue === '1' || !!e.querySelector('[class*="scroll-hint"],[class*="scroll-cue"],[class*="fade-edge"]') || label.indexOf('تمرير') >= 0 || /scroll/i.test(label);
        samples.push({
          name: e.tagName.toLowerCase() + (e.id ? '#' + e.id : ''),
          scrollable: true, hasCue: hasCue
        });
      }
      var r = L.liveScrollCue(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'خطة إصلاح المؤشرات اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('549) مدقق طوابع الوقت ISO (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل طابع وقت:\n2026-12-18T10:00:00Z'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق طوابع الوقت'); var o = out(s);
    b.onclick = function () { var r = L.isoTimeAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الطوابع الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta103drawerSec')) return;
    var sec = el('div'); sec.id = 'ta103drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 543–549');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta103drawerSec')) clearInterval(iv); }, 500);
})();
