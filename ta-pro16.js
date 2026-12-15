// ta-kb-fix-v1 — keyboard-safe layout (Teva screen recording 2026-12-15 22:33)
// Android TWA/WebView: 100dvh does not shrink when the keyboard opens, so the
// composer slides behind the keyboard. Fix: size the app to visualViewport.
(function () {
  var css = [
    ':root{--vvh:100dvh}',
    'html,body{height:var(--vvh,100dvh)}',
    'body.kb-open #avatarWrap{display:none}',
    'body.kb-open header{padding:6px 16px 4px}',
    'body.kb-open #chips{padding-top:4px}',
    '#composer{padding-bottom:calc(10px + env(safe-area-inset-bottom))}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'ta-kb-fix-style';
  st.textContent = css;
  document.head.appendChild(st);

  function vvHeight() {
    if (window.visualViewport && window.visualViewport.height) return window.visualViewport.height;
    return window.innerHeight;
  }
  function kbOpen(h) {
    // Keyboard open when visible height drops well below the layout height.
    return h < window.innerHeight * 0.82;
  }
  function apply() {
    var h = vvHeight();
    document.documentElement.style.setProperty('--vvh', h + 'px');
    document.body.classList.toggle('kb-open', kbOpen(h));
    if (kbOpen(h)) scrollChatToEnd();
  }
  function scrollChatToEnd() {
    var chat = document.getElementById('chat');
    if (!chat) return;
    // Keep last message visible above the composer while typing.
    requestAnimationFrame(function () { chat.scrollTop = chat.scrollHeight; });
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', apply);
    window.visualViewport.addEventListener('scroll', apply);
  }
  window.addEventListener('resize', apply);
  window.addEventListener('orientationchange', function () { setTimeout(apply, 120); });

  var input = document.getElementById('input');
  if (input) {
    input.addEventListener('focus', function () {
      setTimeout(apply, 60);
      setTimeout(scrollChatToEnd, 320);
    });
    input.addEventListener('blur', function () { setTimeout(apply, 60); });
  }
  apply();
  window.__taKbFix = { v: 'ta-kb-fix-v1', vvHeight: vvHeight, kbOpen: kbOpen, apply: apply };
})();
