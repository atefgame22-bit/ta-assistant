// ta-rscode-v1 — RSCode panel (Teva order 2026-12-16 01:01 Cairo: «ضيف دا
// ليك ولي زيكو وتياغو»). RSCode = VS Code rebuilt in Rust as a native GPUI
// app (Apache-2.0, github.com/rokartur/rscode). Official downloads only from
// GitHub releases / rscode.app; rscode.dev and rscode.org are NOT affiliated.
// زيكو never downloads or installs anything — official links only.
(function () {
  'use strict';

  var RSCODE = {
    version: 'v1.150.0.1',
    repo: 'https://github.com/rokartur/rscode',
    releases: 'https://github.com/rokartur/rscode/releases/latest',
    site: 'https://rscode.app',
    fakeDomains: ['rscode.dev', 'rscode.org'],
    downloads: [
      { os: 'Windows', label: 'Windows x64 — مثبّت مستخدم (.exe)', url: 'https://github.com/rokartur/rscode/releases/download/v1.150.0.1/RSCodeUserSetup-x64-1.150.0.1.exe', note: 'غير موقّع — SmartScreen هيحذّر أول تشغيل، ده طبيعي' },
      { os: 'Windows', label: 'Windows ARM64 — مثبّت مستخدم (.exe)', url: 'https://github.com/rokartur/rscode/releases/download/v1.150.0.1/RSCodeUserSetup-arm64-1.150.0.1.exe', note: 'لأجهزة Windows on ARM بس' },
      { os: 'macOS', label: 'macOS Apple Silicon (.zip)', url: 'https://github.com/rokartur/rscode/releases/download/v1.150.0.1/RSCode-1.150.0.1-darwin-arm64.zip', note: 'موقّع وموثّق من Apple، وبيحدّث نفسه' },
      { os: 'macOS', label: 'macOS Intel (.zip)', url: 'https://github.com/rokartur/rscode/releases/download/v1.150.0.1/RSCode-1.150.0.1-darwin-x64.zip', note: 'موقّع وموثّق من Apple، وبيحدّث نفسه' },
      { os: 'Linux', label: 'Linux x64 — AppImage', url: 'https://github.com/rokartur/rscode/releases/download/v1.150.0.1/RSCode-1.150.0.1-linux-x64.AppImage', note: 'محتاج glibc 2.39+ وWebKitGTK 4.1 وGTK 3' },
      { os: 'Linux', label: 'Linux x64 — أرشيف (.tar.gz)', url: 'https://github.com/rokartur/rscode/releases/download/v1.150.0.1/RSCode-1.150.0.1-linux-x64.tar.gz', note: 'محتاج glibc 2.39+ وWebKitGTK 4.1 وGTK 3 وOpenSSL 3' },
      { os: 'Linux', label: 'Linux ARM64 — AppImage', url: 'https://github.com/rokartur/rscode/releases/download/v1.150.0.1/RSCode-1.150.0.1-linux-arm64.AppImage', note: 'لأجهزة ARM64 بس' }
    ],
    installNotes: [
      'macOS بـ Homebrew: brew install --cask rscode',
      'Linux: الإصدار محتاج glibc 2.39 أو أحدث (Ubuntu 24.04 / Debian 13)؛ الأرشيف وAppImage محتاجين WebKitGTK 4.1 وGTK 3 وOpenSSL 3 متثبتين.',
      'Nix: nix run github:rokartur/rscode'
    ],
    teamUse: [
      'محرر الكود المعتمد لتياغو في شغل المواقع والتصميم — نفس شكل VS Code واختصاراته وإعداداته، بس أخف وأسرع لأنه Native Rust بدل Electron.',
      'بيستورد إعدادات VS Code، فالنقل من VS Code بياخد دقايق.',
      'إضافات VS Code بتشتغل زي ما هي من غير تعديل (من Open VSX)، وبتشتغل في Extension Host على Bun.',
      'من غير Telemetry — مفيش تتبع استخدام.',
      'زيكو ما بينزّلش ولا يثبّت RSCode — دوره يوجّه للروابط الرسمية ويشرح، والتثبيت على جهاز صاحب الجهاز.'
    ]
  };

  function validateLinks(data) {
    var problems = [];
    var allowedHosts = { 'github.com': true, 'rscode.app': true };
    function hostOf(u) { var m = /^https:\/\/([^\/]+)/.exec(u || ''); return m ? m[1].toLowerCase() : ''; }
    function check(u, what) {
      if (!/^https:\/\//.test(u || '')) problems.push(what + ': مش https');
      var h = hostOf(u);
      if (!allowedHosts[h]) problems.push(what + ': نطاق غير رسمي (' + h + ')');
      (data.fakeDomains || []).forEach(function (d) { if (h === d) problems.push(what + ': نطاق مزيف ' + d); });
    }
    check(data.repo, 'الريبو'); check(data.releases, 'الإصدارات'); check(data.site, 'الموقع');
    var osSeen = {};
    (data.downloads || []).forEach(function (d) { check(d.url, d.label); osSeen[d.os] = true; });
    ['Windows', 'macOS', 'Linux'].forEach(function (os) { if (!osSeen[os]) problems.push('ناقص تحميل ' + os); });
    if (!(data.fakeDomains || []).length) problems.push('قائمة النطاقات المزيفة فاضية');
    return { ok: problems.length === 0, problems: problems };
  }

  // Node test hook: pure data + validation without a DOM.
  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) module.exports = { RSCODE: RSCODE, validateLinks: validateLinks };
    return;
  }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function secTitle(b, t) { var h = el('h4', null, t); h.style.margin = '14px 0 6px'; b.appendChild(h); }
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
  function linkBtn(label, url, primary) {
    var a = el('a', 'ta22btn' + (primary ? ' primary' : ''), label);
    a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.style.cssText = 'display:inline-block;text-decoration:none;text-align:center';
    return a;
  }
  function copyBtn(text, label) {
    var b = el('button', 'ta22btn', label || '📋 نسخ الرابط');
    b.onclick = function () {
      try { navigator.clipboard.writeText(text); b.textContent = '✓ اتنسخ'; }
      catch (e) { b.textContent = 'النسخ فشل — دوس الرابط نفسه'; }
    };
    return b;
  }

  var P = makePanel('ta28rscode', '💻 RSCode — محرر كود الفريق');

  function render() {
    var b = P.body; b.innerHTML = '';
    b.appendChild(el('p', null, 'RSCode هو VS Code أعيد بناؤه بـ Rust كتطبيق Native سريع (GPUI) — نفس الشكل والإعدادات والإضافات، من غير ثقل Electron ومن غير تتبع.'));
    b.appendChild(el('p', null, 'المصدر: github.com/rokartur/rscode — ترخيص Apache-2.0 — أحدث إصدار هنا: ' + RSCODE.version + '.'));

    var warn = el('div', 'ta22item');
    warn.style.borderColor = '#e05252';
    warn.appendChild(el('p', 'ta22bad', '⚠️ التحميل الرسمي فقط من GitHub Releases أو rscode.app. نطاقا rscode.dev وrscode.org غير تابعين للمشروع نهائيًا — ما تنزّلش ولا تشغّل أي ملفات منهم.'));
    b.appendChild(warn);

    secTitle(b, '⬇️ التحميل الرسمي (' + RSCODE.version + ')');
    var row = el('div', 'ta22row');
    row.appendChild(linkBtn('📦 كل الإصدارات على GitHub', RSCODE.releases, true));
    row.appendChild(linkBtn('🌐 rscode.app', RSCODE.site));
    row.appendChild(linkBtn('🧑‍💻 الريبو', RSCODE.repo));
    b.appendChild(row);

    var byOs = {};
    RSCODE.downloads.forEach(function (d) { (byOs[d.os] = byOs[d.os] || []).push(d); });
    Object.keys(byOs).forEach(function (os) {
      secTitle(b, os === 'Windows' ? '🪟 Windows' : os === 'macOS' ? '🍎 macOS' : '🐧 Linux');
      byOs[os].forEach(function (d) {
        var c = el('div', 'ta22item');
        c.appendChild(el('div', null, d.label));
        if (d.note) c.appendChild(el('p', null, d.note));
        var r = el('div', 'ta22row');
        r.appendChild(linkBtn('⬇️ تحميل', d.url));
        r.appendChild(copyBtn(d.url));
        c.appendChild(r);
        b.appendChild(c);
      });
    });

    secTitle(b, '🛠️ ملاحظات التثبيت');
    RSCODE.installNotes.forEach(function (n) { b.appendChild(el('p', null, '• ' + n)); });

    secTitle(b, '👥 استخدام الفريق');
    RSCODE.teamUse.forEach(function (n) { b.appendChild(el('p', null, '• ' + n)); });

    var ask = el('button', 'ta22btn primary', '💬 اسأل زيكو عن RSCode');
    ask.style.cssText = 'width:100%;padding:14px;font-size:16px;margin-top:10px';
    ask.onclick = function () {
      P.wrap.classList.remove('open');
      var inp = document.getElementById('input');
      if (inp) {
        inp.value = 'اشرحلي RSCode: هو إيه، وإزاي تياغو يستخدمه في شغل المواقع، وإيه الفرق بينه وبين VS Code؟';
        inp.focus();
        try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
      }
    };
    b.appendChild(ask);
  }

  function open() { P.wrap.classList.add('open'); render(); }

  function addButtons() {
    if (document.getElementById('ta28drawerBtn')) return;
    var btn = el('button', 'ta22btn', '💻 RSCode — محرر كود');
    btn.id = 'ta28drawerBtn';
    btn.onclick = open;
    var extra = document.getElementById('ta23drawerSec');
    if (extra) { extra.appendChild(btn); return; }
    var drawer = document.getElementById('taDrawer');
    if (!drawer) return;
    var sec = el('div'); sec.id = 'ta28drawerSec';
    sec.appendChild(el('strong', null, '💻 أدوات الفريق'));
    sec.appendChild(btn);
    drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); setTimeout(addButtons, 4000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta28 = { mark: 'ta-rscode-v1', open: open, RSCODE: RSCODE, validateLinks: validateLinks };
})();
