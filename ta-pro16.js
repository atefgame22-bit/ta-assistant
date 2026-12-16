// ta-ui-clean-v1 — clean shell: one 🧰 button, everything else in the drawer
// (Teva 2026-12-15 23:07: «دا شكل منظر»). Fixes the v2 drawer sliding the
// WRONG way in RTL (translateX(-105%) from the right edge left a visible
// sliver of chips down the left edge) and adopts every remaining chip/action
// row that ta-pro12/13/11 inserted into the composer.
// ta-kb-fix-v2 — keyboard-safe composer + tools drawer (Teva 2026-12-15 22:56/22:57)
// v1 sized the shell to visualViewport.height; in Teva's TWA WebView the
// keyboard pans instead of resizing, so the composer stayed hidden.
// v2: fixed composer lifted by a computed keyboard inset (VirtualKeyboard API
// first, visualViewport pan/resize math as fallback), and all shortcut chips
// collapsed into a side drawer so the chat area stays large and clean.
(function () {
  // ---- inset math (unit-tested) ----
  function computeInset(s) {
    // s: {baseline, innerH, vvH, vvTop, vkH, focused}
    // Keyboard height estimate: VirtualKeyboard rect, else viewport shrink,
    // else pan offset (body has overflow:hidden, so offsetTop>40 = keyboard pan).
    var kbH = Math.max(s.vkH || 0, s.baseline - s.vvH, s.vvTop > 40 ? s.vvTop : 0);
    // Overlay keyboards give no viewport signal at all — while the input is
    // focused, assume a typical keyboard height so the composer still lifts.
    if (s.focused && kbH < 80) kbH = Math.round(s.baseline * 0.42);
    // In resize mode the layout already shrank by the keyboard height, so a
    // fixed bottom:0 composer is already above the keyboard — don't double-lift.
    var layoutShrunk = Math.max(0, s.baseline - s.innerH);
    return Math.max(0, Math.round(kbH - layoutShrunk));
  }
  function computeOverlap(s) {
    return Math.max(s.vkH || 0, s.baseline - s.vvH, s.vvTop > 40 ? s.vvTop : 0);
  }

  var css = [
    ':root{--kb-inset:env(keyboard-inset-height,0px);--composer-h:76px}',
    '#composer{position:fixed;left:0;right:0;bottom:var(--kb-inset,0px);z-index:45;padding:10px 12px calc(10px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:rgba(10,10,24,.97)}',
    '#chat{padding-bottom:calc(var(--composer-h) + var(--kb-inset,0px) + 14px)}',
    'body.kb-open #avatarWrap{display:none}',
    'body.kb-open header{padding:6px 16px 4px}',
    '#taDrawerBtn{position:fixed;right:10px;left:auto;bottom:calc(var(--composer-h) + var(--kb-inset,0px) + 12px);z-index:46;/*ta-fab-rail-v1*/width:48px;height:48px;border-radius:16px;border:1px solid var(--line);background:var(--panel2);color:var(--txt);font-size:21px;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.4);opacity:.55;transition:opacity .2s}',
    '#taDrawerBtn:active,#taDrawerBtn:focus-visible{opacity:1}',
    '#taDrawerScrim{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:47;display:none}',
    // Drawer sits at inset-inline-start (right edge in RTL). Closed = pushed
    // PAST that edge: RTL needs translateX(+105%), LTR translateX(-105%).
    // visibility:hidden while closed guarantees no sliver ever peeks.
    '#taDrawer{position:fixed;top:0;bottom:0;inset-inline-start:0;width:min(320px,86vw);z-index:48;background:var(--panel);border-inline-end:1px solid var(--line);transform:translateX(-105%);visibility:hidden;transition:transform .25s ease,visibility 0s linear .25s;overflow-y:auto;padding:16px 14px calc(20px + env(safe-area-inset-bottom))}',
    'html[dir="rtl"] #taDrawer,body[dir="rtl"] #taDrawer{transform:translateX(105%)}',
    '#taDrawer.open{transform:translateX(0);visibility:visible;transition:transform .25s ease}',
    // Specificity guard (2026-12-16 bug): html[dir=rtl] #taDrawer (111) beat
    // #taDrawer.open (110), so in RTL the drawer never slid in — scrim showed,
    // drawer stayed off-screen. The open rule must win in both directions.
    'html[dir="rtl"] #taDrawer.open,body[dir="rtl"] #taDrawer.open{transform:translateX(0);visibility:visible}',
    '#taDrawer h3{font-size:15px;margin-bottom:10px}',
    '#taDrawer h4.taSec{font-size:12px;color:var(--mut);margin:16px 0 8px;font-weight:700}',
    '#taDrawer #chips{flex-wrap:wrap;overflow:visible;padding:0;gap:8px}',
    '#taDrawer .chip{min-height:44px}',
    '#taDrawer #taStyleRow{flex-wrap:wrap;margin-top:4px}',
    '#taDrawer #taResearchBtn{position:static!important;margin-top:4px;min-height:44px;width:100%}',
    '#taDrawer #taQuick12,#taDrawer #taVerify13{flex-wrap:wrap;gap:8px;padding:0}',
    '#taDrawer #taQuick12 button,#taDrawer #taVerify13 button{min-height:44px;padding:8px 12px!important;font-size:13px!important}',
    '#taDrawer #taSpeed{margin-top:4px}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'ta-kb-fix-style';
  st.textContent = css;
  document.head.appendChild(st);

  // ---- drawer: move existing chip nodes (handlers preserved) ----
  var scrim = document.createElement('div'); scrim.id = 'taDrawerScrim';
  var drawer = document.createElement('div'); drawer.id = 'taDrawer';
  drawer.innerHTML = '<h3>🧰 الأدوات والاختصارات</h3>'
    + '<h4 class="taSec">⚡ إجراءات سريعة</h4><div id="taSecQuick"></div>'
    + '<h4 class="taSec">🎬 اختصارات الشات</h4><div id="taSecChips"></div>'
    + '<h4 class="taSec">✍️ أسلوب الرد</h4><div id="taSecStyle"></div>'
    + '<h4 class="taSec">🔎 بحث متقدم</h4><div id="taSecResearch"></div>'
    + '<h4 class="taSec">📶 حالة الاتصال</h4><div id="taSecSpeed"></div>';
  var btn = document.createElement('button');
  btn.id = 'taDrawerBtn'; btn.type = 'button'; btn.textContent = '🧰';
  btn.setAttribute('aria-label', 'الأدوات والاختصارات');
  document.body.appendChild(scrim);
  document.body.appendChild(drawer);
  document.body.appendChild(btn);
  function openDrawer(o) {
    drawer.classList.toggle('open', o);
    scrim.style.display = o ? 'block' : 'none';
  }
  btn.addEventListener('click', function () { openDrawer(!drawer.classList.contains('open')); });
  scrim.addEventListener('click', function () { openDrawer(false); });
  function adopt(id, secId) {
    var n = document.getElementById(id);
    var host = document.getElementById(secId) || drawer;
    if (n && n.parentNode !== host) host.appendChild(n);
  }
  function adoptAll() {
    adopt('taQuick12', 'taSecQuick');   // pro12: لخّص/راجع الأرقام/حوّل لفصحى/سؤال تعليق/وضع القراءة
    adopt('taVerify13', 'taSecQuick');  // pro13: راجع إجابتك/احفظ آخر إجابة
    adopt('chips', 'taSecChips');
    adopt('taStyleRow', 'taSecStyle');
    adopt('taResearchBtn', 'taSecResearch');
    adopt('taSpeed', 'taSecSpeed');     // pro11: health/latency line
  }
  adoptAll();
  // Later scripts add buttons after us — adopt them as they appear, anywhere.
  if (window.MutationObserver) {
    // Debounced: chat streaming mutates the DOM constantly; adopt at most
    // once per frame so the observer never saturates the main thread.
    var adoptQueued = false;
    new MutationObserver(function () {
      if (adoptQueued) return;
      adoptQueued = true;
      requestAnimationFrame(function () { adoptQueued = false; adoptAll(); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  // Sweep once more after full load in case a script ran late.
  window.addEventListener('load', function () { setTimeout(adoptAll, 300); });
  // Close drawer when a chip inside it is tapped (action runs, panel gets out of the way)
  drawer.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.chip,button')) setTimeout(function () { openDrawer(false); }, 60);
  });

  // ---- keyboard inset tracking ----
  var baseline = window.innerHeight;
  var vkH = 0;
  if (navigator.virtualKeyboard) {
    try {
      navigator.virtualKeyboard.overlaysContent = true;
      navigator.virtualKeyboard.addEventListener('geometrychange', function () {
        var r = navigator.virtualKeyboard.boundingRect;
        vkH = r ? r.height : 0;
        apply();
      });
    } catch (e) { /* fall through to viewport math */ }
  }
  function state() {
    var vv = window.visualViewport;
    return {
      baseline: baseline,
      innerH: window.innerHeight,
      vvH: vv ? vv.height : window.innerHeight,
      vvTop: vv ? vv.offsetTop : 0,
      vkH: vkH,
      focused: !!(input && document.activeElement === input)
    };
  }
  function measureComposer() {
    var c = document.getElementById('composer');
    if (c) document.documentElement.style.setProperty('--composer-h', c.offsetHeight + 'px');
  }
  function scrollChatToEnd() {
    var chat = document.getElementById('chat');
    if (chat) requestAnimationFrame(function () { chat.scrollTop = chat.scrollHeight; });
  }
  function apply() {
    var s = state();
    if (s.innerH > baseline) baseline = s.innerH;
    s.baseline = baseline;
    var inset = computeInset(s);
    var overlap = computeOverlap(s);
    document.documentElement.style.setProperty('--kb-inset', inset + 'px');
    var open = inset > 80 || overlap > 80;
    document.body.classList.toggle('kb-open', open);
    measureComposer();
    if (open) scrollChatToEnd();
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', apply);
    window.visualViewport.addEventListener('scroll', apply);
  }
  window.addEventListener('resize', apply);
  window.addEventListener('orientationchange', function () { baseline = window.innerHeight; setTimeout(apply, 150); });
  var input = document.getElementById('input');
  if (input) {
    input.addEventListener('focus', function () { setTimeout(apply, 60); setTimeout(apply, 300); setTimeout(scrollChatToEnd, 340); });
    input.addEventListener('blur', function () { setTimeout(apply, 80); });
  }
  apply();
  window.__taKbFix = { v: 'ta-kb-fix-v2', ui: 'ta-ui-clean-v1', computeInset: computeInset, computeOverlap: computeOverlap, apply: apply, openDrawer: openDrawer, adoptAll: adoptAll };
})();
