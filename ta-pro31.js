// ta-pro31-v1 — «تطوير الموقع» (Teva 2026-12-16): site-improvement proposals
// queue + foreign free-tools scouting log. Proposals are drafts for Amelia's
// measurement + Teva's word; protected pages are never touched from here.
(function () {
  'use strict';
  var L = {};

  L.SCOUT_SEED = [
    { tool: 'CapCut Web', free: 'مجاني أساسي', gives: 'قوالب مونتاج جاهزة وترجمة تلقائية للشورتات', link: 'https://www.capcut.com' },
    { tool: 'Adobe Express', free: 'خطة مجانية محدودة', gives: 'قوالب صور مصغرة وسوشيال سريعة', link: 'https://www.adobe.com/express' },
    { tool: 'Photopea', free: 'مجاني في المتصفح', gives: 'تحرير صور بمستوى فوتوشوب للصور المصغرة', link: 'https://www.photopea.com' },
    { tool: 'Squoosh', free: 'مجاني مفتوح المصدر', gives: 'ضغط صور للويب من غير فقد جودة واضح', link: 'https://squoosh.app' },
    { tool: 'Openverse', free: 'مجاني', gives: 'صور وموسيقى مرخصة مفتوحة بشروط الترخيص', link: 'https://openverse.org' },
    { tool: 'Pexels', free: 'مجاني', gives: 'فيديوهات وصور مخزون للمراجع والإلهام', link: 'https://www.pexels.com' },
    { tool: 'Freesound', free: 'مجاني بحساب', gives: 'مؤثرات صوتية مرخصة للمونتاج', link: 'https://freesound.org' },
    { tool: 'OBS Studio', free: 'مجاني مفتوح المصدر', gives: 'تسجيل شاشة وبث مباشر لاحقًا', link: 'https://obsproject.com' },
    { tool: 'ffmpeg.wasm', free: 'مجاني مفتوح المصدر', gives: 'معالجة فيديو داخل المتصفح (قص/تحويل/ترجمة)', link: 'https://ffmpegwasm.netlify.app' },
    { tool: 'TinyPNG', free: 'مجاني محدود شهريًا', gives: 'تصغير صور الموقع لتسريع التحميل', link: 'https://tinypng.com' }
  ];

  L.addProposal = function (list, title, detail) {
    var t = String(title || '').trim(); if (!t) return list;
    var out = (list || []).slice();
    if (out.some(function (x) { return x.title === t; })) return out;
    out.unshift({ title: t.slice(0, 120), detail: String(detail || '').trim().slice(0, 500), status: 'مسودة لمراجعة أميليا', at: new Date().toISOString() });
    return out.slice(0, 30);
  };
  L.addScout = function (list, e) {
    e = e || {};
    var tool = String(e.tool || '').trim(); if (!tool) return list;
    var out = (list || []).slice();
    if (out.some(function (x) { return x.tool === tool; })) return out;
    out.push({ tool: tool.slice(0, 60), free: String(e.free || '').slice(0, 80), gives: String(e.gives || '').slice(0, 200), link: String(e.link || '').slice(0, 200) });
    return out.slice(0, 60);
  };
  L.proposalsText = function (list) {
    if (!list || !list.length) return 'مفيش مقترحات تطوير موقع لسه.';
    return '🌐 مقترحات تطوير الموقع (مسودات لقياس أميليا وكلمة تيفا — الصفحات المحمية لا تُلمس):\n' +
      list.map(function (x, i) { return (i + 1) + '. ' + x.title + (x.detail ? ' — ' + x.detail : '') + ' [' + x.status + ']'; }).join('\n') +
      '\n— زيكو';
  };
  L.scoutText = function (list) {
    return '🧭 سجل استكشاف أدوات خارجية مجانية:\n' +
      (list || []).map(function (x) { return '• ' + x.tool + ' — ' + x.free + ' — يمنحنا: ' + x.gives + ' — ' + x.link; }).join('\n') +
      '\n— زيكو';
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt) { if (navigator.clipboard) navigator.clipboard.writeText(txt); }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var proposals = load('zx_site_props', []);
  var scout = load('zx_scout', null);
  if (!scout) { scout = L.SCOUT_SEED.slice(); save('zx_scout', scout); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta31panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🌐 تطوير الموقع — زيكو'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { wrap.classList.remove('open'); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.classList.remove('open'); });
  document.body.appendChild(wrap);

  body.appendChild(el('p', null, 'مقترحات تحسين لمواقعنا واستكشاف أدوات خارجية مجانية. أي نشر يمر بقياس أميليا وكلمة تيفا، والصفحات المحمية (المساعد العام، الصفحة الرئيسية، زر «اسأل زيكو») لا تُلمس.'));

  var pTitle = el('input'); pTitle.placeholder = 'عنوان مقترح التطوير'; pTitle.style.cssText = 'width:100%;margin:6px 0';
  var pDetail = el('textarea'); pDetail.placeholder = 'التفاصيل: الصفحة، التغيير، والفايدة المتوقعة'; pDetail.style.cssText = 'width:100%;min-height:60px';
  var pAdd = el('button', 'ta22btn primary', '➕ ضيف المقترح');
  var pList = el('div'); pList.style.cssText = 'font-size:14px;line-height:1.8;white-space:pre-wrap;margin-top:8px';
  function renderProps() { pList.textContent = L.proposalsText(proposals); }
  pAdd.onclick = function () { proposals = L.addProposal(proposals, pTitle.value, pDetail.value); save('zx_site_props', proposals); pTitle.value = ''; pDetail.value = ''; renderProps(); };
  var pCopy = el('button', 'ta22btn', '📋 انسخ المقترحات للغرفة');
  pCopy.onclick = function () { copy(L.proposalsText(proposals)); };
  body.appendChild(el('h4', null, 'قائمة مقترحات التطوير')); body.appendChild(pTitle); body.appendChild(pDetail); body.appendChild(pAdd); body.appendChild(pCopy); body.appendChild(pList);
  renderProps();

  var sTool = el('input'); sTool.placeholder = 'اسم الأداة الخارجية'; sTool.style.cssText = 'width:100%;margin:6px 0';
  var sFree = el('input'); sFree.placeholder = 'الخطة المجانية'; sFree.style.cssText = 'width:100%;margin:6px 0';
  var sGives = el('input'); sGives.placeholder = 'تمنحنا إيه؟'; sGives.style.cssText = 'width:100%;margin:6px 0';
  var sLink = el('input'); sLink.placeholder = 'الرابط الرسمي https://'; sLink.style.cssText = 'width:100%;margin:6px 0';
  var sAdd = el('button', 'ta22btn primary', '➕ ضيف للسجل');
  var sList = el('div'); sList.style.cssText = 'font-size:14px;line-height:1.8;white-space:pre-wrap;margin-top:8px';
  function renderScout() { sList.textContent = L.scoutText(scout); }
  sAdd.onclick = function () { scout = L.addScout(scout, { tool: sTool.value, free: sFree.value, gives: sGives.value, link: sLink.value }); save('zx_scout', scout); sTool.value = sFree.value = sGives.value = sLink.value = ''; renderScout(); };
  var sCopy = el('button', 'ta22btn', '📋 انسخ سجل الاستكشاف');
  sCopy.onclick = function () { copy(L.scoutText(scout)); };
  body.appendChild(el('h4', null, 'سجل استكشاف الأدوات الخارجية')); body.appendChild(sTool); body.appendChild(sFree); body.appendChild(sGives); body.appendChild(sLink); body.appendChild(sAdd); body.appendChild(sCopy); body.appendChild(sList);
  renderScout();

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta31drawerSec')) return;
    var sec = el('div'); sec.id = 'ta31drawerSec';
    sec.appendChild(el('strong', null, '🌐 مواقع وأدوات'));
    var b = el('button', 'ta22btn', '🌐 تطوير الموقع');
    b.onclick = function () { wrap.classList.add('open'); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta31 = L;
})();
