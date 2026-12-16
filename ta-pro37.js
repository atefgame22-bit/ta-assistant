// زيكو visual redesign + arrows fix + voice hearing client (Teva 2026-12-16 02:48).
// Marker: ta-pro37-v1
(function () {
  // PURE-FNS-START
  // Arrows: BOTH arrows are always present when the chat can scroll.
  // At an edge the arrow dims (disabled look) instead of disappearing —
  // Teva reported the down arrow missing because it hid at the bottom.
  function taArrowState(scrollTop, scrollHeight, clientHeight) {
    var max = Math.max(0, scrollHeight - clientHeight);
    var scrollable = max > 40;
    return {
      scrollable: scrollable,
      upEnabled: scrollable && scrollTop > 8,
      downEnabled: scrollable && (max - scrollTop) > 8,
      max: max,
    };
  }
  function taHearMessage(d) {
    var t = String((d && d.text) || "").trim();
    if (!t) return "";
    var msg = "🎙️ رسالة صوتية سمعتها بنفسي: «" + t + "»";
    var u = String((d && d.understanding) || "").trim();
    if (u) msg += "\nفهمي من الصوت: " + u;
    var tone = String((d && d.tone) || "").trim();
    if (tone) msg += "\nالنبرة: " + tone;
    var un = String((d && d.unclear) || "").trim();
    if (un && un !== "لا يوجد") msg += "\nغير واضح: " + un;
    if (d && d.heard === false) msg = "🎙️ رسالة صوتية (اتفرغت نصًا): «" + t + "»";
    return msg;
  }
  // PURE-FNS-END

  var $ = function (id) { return document.getElementById(id); };

  // ---------- 1) Premium headphone/audio theme ----------
  var st = document.createElement("style");
  st.id = "taTheme37";
  st.textContent =
    ":root{--bg:#05060f;--panel:rgba(20,22,44,.72);--panel2:rgba(30,32,62,.8);--line:rgba(124,92,255,.28);--txt:#f4f4fc;--mut:#a7a9c9;--acc:#8b5cff;--acc2:#00d4ff;--grad:linear-gradient(135deg,#8b5cff,#00d4ff)}" +
    "body{background:radial-gradient(1000px 560px at 85% -10%,rgba(139,92,255,.32) 0%,transparent 60%),radial-gradient(900px 520px at 0% 112%,rgba(0,212,255,.2) 0%,transparent 55%),radial-gradient(600px 300px at 50% 55%,rgba(139,92,255,.08) 0%,transparent 70%),var(--bg)}" +
    "header{background:rgba(10,11,26,.66);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}" +
    ".logo{background:var(--grad);box-shadow:0 6px 22px rgba(139,92,255,.45),inset 0 1px 0 rgba(255,255,255,.35);color:#fff;font-weight:900;letter-spacing:.5px}" +
    "header h1{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:900;letter-spacing:.4px}" +
    ".msg{border-radius:20px;box-shadow:0 4px 18px rgba(0,0,0,.28)}" +
    ".msg.me{background:var(--grad);color:#fff;border:none}" +
    ".msg.bot{background:rgba(22,24,50,.82);border:1px solid var(--line);backdrop-filter:blur(8px)}" +
    ".chip{background:rgba(24,26,54,.75);border:1px solid var(--line);backdrop-filter:blur(6px)}" +
    ".chip:active{background:var(--grad);color:#fff}" +
    "#composer{background:rgba(10,11,26,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-top:1px solid var(--line)}" +
    "#input{background:rgba(26,28,58,.85);border:1px solid var(--line);border-radius:18px}" +
    "#send{background:var(--grad);color:#fff;box-shadow:0 6px 20px rgba(0,212,255,.35)}" +
    ".iconbtn,.cbtn{background:rgba(28,30,62,.8);border:1px solid var(--line)}" +
    "#taDrawer,#drawer{background:rgba(12,13,30,.92)!important;backdrop-filter:blur(16px);border-inline-end:1px solid var(--line)}" +
    ".card{background:rgba(20,22,48,.85)!important;border:1px solid var(--line);backdrop-filter:blur(12px);box-shadow:0 18px 50px rgba(0,0,0,.5)}" +
    "#login{background:radial-gradient(800px 500px at 50% -10%,rgba(139,92,255,.35),transparent 60%),var(--bg)}" +
    "#taSplash37{position:fixed;inset:0;z-index:200;background:radial-gradient(800px 500px at 50% 30%,rgba(139,92,255,.3),transparent 65%),#05060f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;transition:opacity .6s ease,visibility .6s}" +
    "#taSplash37.gone{opacity:0;visibility:hidden;pointer-events:none}" +
    "#taSplash37 img{width:128px;height:128px;border-radius:32px;box-shadow:0 20px 60px rgba(139,92,255,.5);animation:taPulse37 1.6s ease-in-out infinite}" +
    "#taSplash37 .wm{font-size:40px;font-weight:900;letter-spacing:1px;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}" +
    "#taSplash37 .sub{color:var(--mut);font-size:14px}" +
    "#taSplash37 .wave{display:flex;gap:5px;align-items:flex-end;height:34px}" +
    "#taSplash37 .wave i{width:5px;border-radius:3px;background:var(--grad);animation:taWave37 1s ease-in-out infinite}" +
    "@keyframes taPulse37{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}" +
    "@keyframes taWave37{0%,100%{height:8px}50%{height:32px}}" +
    "#taJump15{z-index:60!important;bottom:calc(var(--composer-h,76px) + var(--kb-inset,0px) + 14px)!important}" +
    "#taJump15 button{background:rgba(26,28,60,.92)!important;border:1px solid var(--line)!important;backdrop-filter:blur(8px);transition:opacity .25s}" +
    "#taJump15 button.ta-dim{opacity:.32}";
  document.head.appendChild(st);

  // ---------- 2) Splash + English wordmark + icon ----------
  function brand() {
    var logos = document.querySelectorAll(".logo");
    logos.forEach(function (el) {
      el.innerHTML = '<img src="/icon.svg" alt="Ziko" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block">';
      el.style.padding = "0";
      el.style.overflow = "hidden";
    });
    var h1 = document.querySelector("header h1");
    if (h1) { h1.textContent = "Ziko"; h1.setAttribute("dir", "ltr"); }
    var loginH = document.querySelector("#login h2");
    if (loginH) { loginH.textContent = "Ziko"; loginH.setAttribute("dir", "ltr"); }
    document.title = "Ziko — زيكو";
  }
  brand();

  if (!$("taSplash37")) {
    var sp = document.createElement("div");
    sp.id = "taSplash37";
    var bars = "";
    for (var i = 0; i < 9; i++) bars += '<i style="animation-delay:' + (i * 0.09) + 's"></i>';
    sp.innerHTML =
      '<img src="/icon.svg" alt="Ziko">' +
      '<div class="wm" dir="ltr">Ziko</div>' +
      '<div class="wave">' + bars + "</div>" +
      '<div class="sub">مساعد تيفا الشخصي</div>';
    document.body.appendChild(sp);
    var hide = function () { sp.classList.add("gone"); setTimeout(function () { sp.remove(); }, 700); };
    window.addEventListener("load", function () { setTimeout(hide, 900); });
    setTimeout(hide, 2600); // never trap the user behind the splash
    sp.addEventListener("click", hide);
  }

  // ---------- 3) Arrows: both always present, dim at edges ----------
  function fixArrows() {
    var chat = $("chat"), wrap = $("taJump15");
    if (!chat || !wrap) return false;
    var jt = $("taJumpTop"), jb = $("taJumpBot");
    if (!jt || !jb) return false;
    function paint() {
      var s = taArrowState(chat.scrollTop, chat.scrollHeight, chat.clientHeight);
      wrap.style.display = s.scrollable ? "flex" : "none";
      jt.style.display = "block";
      jb.style.display = "block";
      jt.classList.toggle("ta-dim", !s.upEnabled);
      jb.classList.toggle("ta-dim", !s.downEnabled);
      jt.setAttribute("aria-disabled", s.upEnabled ? "false" : "true");
      jb.setAttribute("aria-disabled", s.downEnabled ? "false" : "true");
    }
    chat.addEventListener("scroll", paint, { passive: true });
    window.addEventListener("resize", paint);
    if (window.MutationObserver) new MutationObserver(paint).observe(chat, { childList: true });
    paint();
    setTimeout(paint, 600);
    return true;
  }
  if (!fixArrows()) {
    var tries = 0;
    var iv = setInterval(function () { if (fixArrows() || ++tries > 20) clearInterval(iv); }, 300);
  }

  // ---------- 4) Voice hearing: uploaded audio files go through hear ----------
  var fileAud = $("fileAud");
  if (fileAud && !fileAud.dataset.hear37) {
    fileAud.dataset.hear37 = "1";
    fileAud.addEventListener("change", function () {
      var f = fileAud.files && fileAud.files[0];
      if (!f) return;
      var token = "";
      try { token = localStorage.getItem("zx_token") || ""; } catch (e) {}
      var reader = new FileReader();
      reader.onload = function () {
        var b64 = String(reader.result || "").split(",")[1] || "";
        fetch("/api/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: token, action: "hear", audio: b64, mime: f.type || "audio/mpeg" }),
        })
          .then(function (r) { return r.json(); })
          .then(function (d) {
            var msg = taHearMessage(d);
            if (msg && typeof window.send === "function") window.send(msg);
          })
          .catch(function () {});
      };
      reader.readAsDataURL(f);
    });
  }
})();
