// ta-caps-v1 — «🧰 أنا أقدر أعمل إيه» (Teva order 2026-12-16 21:24 «ضيفي دا ليه»).
// Teva's capabilities list, mapped honestly to working tools:
//  1) Websites/web apps (Arabic RTL, stores, landing pages, dashboards,
//     mobile web apps) + a working link via the gated Cloudflare publish.
//  2) Telegram bots (writing/translation/organize/alerts/invite counter)
//     — bot code generator + deploy instructions; the token goes into
//     Teva's own env screen, never chat. 24h hosting = Teva's account.
//  3) Voice: TTS voice messages (noura/aisha/lulwa + tone), and Ziko
//     hears voice notes and replies (already live).
//  4) Images/design: design studio (cards/posters/covers/logos/photo edit).
//  5) Video: assemble/merge/encode/edit existing video, burned subtitles
//     + SRT export (SRT generator + burn command here; editor in pro24).
//  6) Files/documents: PDF (canvas-rendered Arabic), Word .docx, Excel
//     .xlsx, presentation HTML — generated client-side below.
//  7) Research/analysis: web search with sources + sports/stats lookup.
// Honest limits (Teva's own words, kept): no AI video generation from
// scratch, no music/song engines, no coins/balance on other platforms.
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-caps-v1';

  // ---------- Capabilities data (single source: panel + chat answer) ----------
  L.CAPS = [
    {
      id: 'web', icon: '🌐', title: 'مواقع وتطبيقات ويب',
      desc: 'مواقع عربية RTL، متاجر، لاندنج بيدج، لوحات تحكم، تطبيقات ويب موبايل — وبطلعلك لينك شغّال على النت.',
      items: [
        { label: '🏗️ ابني لي برنامج/تطبيق ويب', route: { type: 'panel', id: 'ta36apps' } },
        { label: '🎨 اعمل لي موقع/لاندنج بيدج', route: { type: 'prefill', text: 'اعمل لي موقع عربي كامل في ملف واحد: ' } },
        { label: '🚀 انشر لي لينك شغّال على النت', route: { type: 'panel', id: 'ta39cf' } }
      ]
    },
    {
      id: 'bots', icon: '🤖', title: 'بوتات تلجرام',
      desc: 'بوت لأداة محددة (كتابة / ترجمة / تنظيم شغل / تنبيهات / عدّاد دعوات)، وأقدر أستضيفه ٢٤ ساعة على حسابك.',
      items: [
        { label: '🤖 اعمل لي بوت تيليجرام', route: { type: 'tool', id: 'bot' } }
      ]
    },
    {
      id: 'voice', icon: '🎧', title: 'صوت',
      desc: 'رسايل صوتية بأي لهجة ونبرة (راجل / ست / ناعم / همس)، وبسمع الفويسات اللي بتبعتها وبرد عليها.',
      items: [
        { label: '🎧 اعمل لي رسالة صوتية', route: { type: 'tool', id: 'voice' } },
        { label: '🎙️ اسمع فويس مني', route: { type: 'prefill', text: '' } }
      ]
    },
    {
      id: 'design', icon: '🖼️', title: 'صور وتصميم',
      desc: 'تصميم كروت، بوسترات، أغلفة، شعارات، تعديل صور.',
      items: [
        { label: '🎨 افتح استوديو التصميم', route: { type: 'panel', id: 'ta36studio' } },
        { label: '🖼️ صمّم لي كارت/بوستر/غلاف', route: { type: 'prefill', text: 'صمّم لي: ' } }
      ]
    },
    {
      id: 'video', icon: '🎬', title: 'فيديو',
      desc: 'تركيب ودمج وترميز وتحرير فيديو موجود، وترجمة محروقة + SRT.',
      items: [
        { label: '🎬 اعمل لي ملف ترجمة SRT', route: { type: 'tool', id: 'srt' } },
        { label: '✂️ حرّر/ادمج فيديو موجود', route: { type: 'prefill', text: 'عايز أحرّر فيديو موجود: ' } }
      ]
    },
    {
      id: 'docs', icon: '📄', title: 'ملفات ومستندات',
      desc: 'PDF، وورد، إكسل، عروض، وكتابة أي محتوى عربي.',
      items: [
        { label: '📄 اعمل لي ملف (PDF/وورد/إكسل/عرض)', route: { type: 'tool', id: 'docs' } },
        { label: '✍️ اكتب لي محتوى عربي', route: { type: 'prefill', text: 'اكتب لي: ' } }
      ]
    },
    {
      id: 'research', icon: '🔎', title: 'بحث وتحليل',
      desc: 'أدوّرلك على مصادر وأرقام حقيقية، وأحلّل ماتشات وإحصاءات — وأجهّز وأدرس وأحل المشاريع وأفهم أي موقع شغل.',
      items: [
        { label: '🔎 ابحث لي عن موضوع', route: { type: 'prefill', text: 'ابحث لي عن: ' } },
        { label: '⚽ حلّل لي ماتش/إحصائيات', route: { type: 'prefill', text: 'حلّل لي الماتش/الإحصائيات دي: ' } },
        { label: '🧭 ادرس لي موقع شغل وحل مشروع', route: { type: 'prefill', text: 'ادرس لي موقع الشغل ده وطلّع لي ملخصه وخطة الدخول: ' } }
      ]
    }
  ];

  L.LIMITS = [
    {
      title: 'توليد فيديو بالـ AI من الصفر وموسيقى/أغاني — المحركات دي مش موجودة عندي',
      alt: 'اللي أقدر أعمله: أركّب فيديو من كليبات وصور موجودة، وأجهز برومبتات توليد لخط Flow مع أميليا وتياغو. والموسيقى: مكتبات مرخّصة ومؤثرات صوتية جاهزة.'
    },
    {
      title: 'كوينز/رصيد على حسابات المنصات التانية — مستحيل من برّه',
      alt: 'الرصيد والكوينز بتتضاف من جوه حسابك على المنصة نفسها بس، ما فيش طريق خارجي ليها.'
    }
  ];

  // Pure: the full capabilities answer (chat + panel header).
  L.capsAnswerText = function () {
    var lines = ['🧰 أنا زيكو، وده اللي أقدر أعمله بنفسي:'];
    L.CAPS.forEach(function (c) {
      lines.push(c.icon + ' ' + c.title + ': ' + c.desc);
    });
    lines.push('');
    lines.push('وده اللي مش في إيدي:');
    L.LIMITS.forEach(function (x) { lines.push('- ' + x.title + '. ' + x.alt); });
    lines.push('');
    lines.push('قولّي عايز تبدأ بإيه وأنا أنفّذ على طول، أو افتح لوحة «🧰 أنا أقدر أعمل إيه» من درج الأدوات ودوس على اللي يعجبك.');
    return lines.join('\n');
  };

  // Pure: does this message ask about Ziko's capabilities?
  L.isCapsQuestion = function (text) {
    var t = String(text || '').trim();
    if (!t || t.length > 120) return false;
    return /(تقدر|بتقدر|تعرف|بتعرف|تقدر تعمل|إمكانياتك|امكانياتك|قدراتك|قدرات زيكو|بتعمل إيه|تعمل إيه|بتعمل ايه|تعمل ايه|أقدر أعمل إيه|قدر أعمل إيه|what can you do|your capabilities)/.test(t);
  };

  // ---------- ZIP (STORE) writer — pure, for DOCX/XLSX ----------
  var CRC_TABLE = null;
  L.crc32 = function (bytes) {
    if (!CRC_TABLE) {
      CRC_TABLE = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        CRC_TABLE[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  };
  function u16le(v) { return [v & 255, (v >>> 8) & 255]; }
  function u32le(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
  function utf8(s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
    var out = []; var enc = unescape(encodeURIComponent(s));
    for (var i = 0; i < enc.length; i++) out.push(enc.charCodeAt(i));
    return new Uint8Array(out);
  }
  L.utf8 = utf8;
  // files: [{name, data:Uint8Array|string}] -> Uint8Array (zip, STORE method)
  L.zipStore = function (files) {
    var chunks = []; var central = []; var offset = 0;
    files.forEach(function (f) {
      var name = utf8(f.name);
      var data = typeof f.data === 'string' ? utf8(f.data) : f.data;
      var crc = L.crc32(data);
      var local = [].concat(u32le(0x04034b50), u16le(20), u16le(0x0800), u16le(0), u16le(0), u16le(0x21),
        u32le(crc), u32le(data.length), u32le(data.length), u16le(name.length), u16le(0));
      chunks.push(new Uint8Array(local)); chunks.push(name); chunks.push(data);
      var cen = [].concat(u32le(0x02014b50), u16le(20), u16le(20), u16le(0x0800), u16le(0), u16le(0), u16le(0x21),
        u32le(crc), u32le(data.length), u32le(data.length), u16le(name.length), u16le(0), u16le(0), u16le(0), u16le(0),
        u32le(0), u32le(offset));
      central.push(new Uint8Array(cen)); central.push(name);
      offset += local.length + name.length + data.length;
    });
    var cenSize = central.reduce(function (a, c) { return a + c.length; }, 0);
    var end = new Uint8Array([].concat(u32le(0x06054b50), u16le(0), u16le(0), u16le(files.length), u16le(files.length),
      u32le(cenSize), u32le(offset), u16le(0)));
    var all = chunks.concat(central, [end]);
    var total = all.reduce(function (a, c) { return a + c.length; }, 0);
    var out = new Uint8Array(total); var p = 0;
    all.forEach(function (c) { out.set(c, p); p += c.length; });
    return out;
  };
  function escXml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  L.escXml = escXml;

  // ---------- DOCX (Word, RTL Arabic) ----------
  L.makeDocx = function (title, text) {
    var paras = String(text || '').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    function para(t, opts) {
      opts = opts || {};
      var sz = opts.size || 28;
      var rPr = '<w:rPr>' + (opts.bold ? '<w:b/>' : '') + '<w:rtl/><w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/></w:rPr>';
      return '<w:p><w:pPr><w:bidi/><w:jc w:val="' + (opts.center ? 'center' : 'right') + '"/></w:pPr><w:r>' + rPr +
        '<w:t xml:space="preserve">' + escXml(t) + '</w:t></w:r></w:p>';
    }
    var body = para(title || 'مستند زيكو', { bold: true, size: 40, center: true }) + paras.map(function (p) { return para(p); }).join('');
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>';
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
    return L.zipStore([
      { name: '[Content_Types].xml', data: ct },
      { name: '_rels/.rels', data: rels },
      { name: 'word/document.xml', data: doc }
    ]);
  };

  // ---------- XLSX (Excel) from table text ----------
  L.parseTable = function (text) {
    return String(text || '').split(/\n+/).map(function (line) {
      return line.split(/\t|\||,/).map(function (c) { return c.trim(); });
    }).filter(function (r) { return r.some(function (c) { return c !== ''; }); });
  };
  function colName(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  L.makeXlsx = function (rows) {
    var sheetRows = (rows || []).map(function (r, ri) {
      var cells = r.map(function (c, ci) {
        var ref = colName(ci) + (ri + 1);
        var num = /^-?\d+(\.\d+)?$/.test(String(c).trim());
        return num ? '<c r="' + ref + '"><v>' + escXml(String(c).trim()) + '</v></c>'
          : '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + escXml(c) + '</t></is></c>';
      }).join('');
      return '<row r="' + (ri + 1) + '">' + cells + '</row>';
    }).join('');
    var sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView workbookViewId="0" rightToLeft="1"/></sheetViews><sheetData>' + sheetRows + '</sheetData></worksheet>';
    var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="بيانات" sheetId="1" r:id="rId1"/></sheets></workbook>';
    var wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>';
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>';
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    return L.zipStore([
      { name: '[Content_Types].xml', data: ct },
      { name: '_rels/.rels', data: rels },
      { name: 'xl/workbook.xml', data: wb },
      { name: 'xl/_rels/workbook.xml.rels', data: wbRels },
      { name: 'xl/worksheets/sheet1.xml', data: sheet }
    ]);
  };

  // ---------- Presentation (standalone HTML slides) ----------
  L.makeSlidesHtml = function (title, text) {
    var slides = String(text || '').split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!slides.length) slides = [String(text || '')];
    function escH(s) { return escXml(s).replace(/\n/g, '<br>'); }
    var body = slides.map(function (s, i) {
      var lines = s.split(/\n/);
      var head = lines[0]; var rest = lines.slice(1).join('\n');
      return '<section class="slide" id="s' + i + '"><div class="num">' + (i + 1) + ' / ' + slides.length + '</div>' +
        '<h2>' + escH(head) + '</h2>' + (rest ? '<p>' + escH(rest) + '</p>' : '') + '</section>';
    }).join('\n');
    return '<!DOCTYPE html>\n<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + escXml(title || 'عرض زيكو') + '</title><style>' +
      'body{margin:0;font-family:"Segoe UI",Tahoma,Arial,sans-serif;background:#0b0b18;color:#f2f2fa}' +
      '.slide{min-height:100dvh;display:flex;flex-direction:column;justify-content:center;padding:8vw;box-sizing:border-box;border-bottom:2px solid #262640}' +
      'h1{font-size:2.2rem}h2{font-size:1.8rem;color:#00d4ff}p{font-size:1.15rem;line-height:1.9;white-space:pre-wrap}' +
      '.num{color:#9a9ab8;font-size:.9rem;margin-bottom:1rem}.nav{position:fixed;bottom:14px;inset-inline-end:14px;display:flex;gap:8px}' +
      '.nav a{background:#17172a;color:#fff;border:1px solid #262640;border-radius:10px;padding:8px 14px;text-decoration:none}' +
      '@media print{.slide{page-break-after:always;min-height:auto}.nav{display:none}}</style></head><body>' +
      '<section class="slide"><h1>' + escXml(title || 'عرض زيكو') + '</h1><p>عرض من زيكو — مرّر أو استخدم الأسهم، واطبعه PDF من المتصفح لو حبيت.</p></section>' +
      body +
      '<div class="nav"><a href="#" onclick="go(-1);return false">السابق</a><a href="#" onclick="go(1);return false">التالي</a></div>' +
      '<script>var cur=0;var slides=document.querySelectorAll(".slide");function go(d){cur=Math.max(0,Math.min(slides.length-1,cur+d));slides[cur].scrollIntoView({behavior:"smooth"})}document.addEventListener("keydown",function(e){if(e.key==="ArrowLeft")go(1);if(e.key==="ArrowRight")go(-1)});<\/script>' +
      '</body></html>';
  };

  // ---------- PDF structure from a JPEG image (canvas renders Arabic) ----------
  L.pdfFromJpeg = function (jpeg, w, h) {
    var objs = [];
    function obj(n, body) { objs[n] = body; }
    var img = [];
    var head = '4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n';
    obj(1, '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    obj(2, '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
    obj(3, '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + w + ' ' + h + '] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n');
    obj(5, '5 0 obj\n<< /Length ' + ('q ' + w + ' 0 0 ' + h + ' 0 0 cm /Im1 Do Q').length + ' >>\nstream\nq ' + w + ' 0 0 ' + h + ' 0 0 cm /Im1 Do Q\nendstream\nendobj\n');
    var parts = [utf8('%PDF-1.4\n')];
    var offsets = [0];
    var pos = parts[0].length;
    [1, 2, 3].forEach(function (n) { offsets[n] = pos; var b = utf8(objs[n]); parts.push(b); pos += b.length; });
    offsets[4] = pos;
    var hb = utf8(head); parts.push(hb); pos += hb.length;
    parts.push(jpeg); pos += jpeg.length;
    var tail = utf8('\nendstream\nendobj\n'); parts.push(tail); pos += tail.length;
    offsets[5] = pos; var b5 = utf8(objs[5]); parts.push(b5); pos += b5.length;
    var xrefPos = pos;
    var xref = 'xref\n0 6\n0000000000 65535 f \n';
    for (var i = 1; i <= 5; i++) xref += ('0000000000' + offsets[i]).slice(-10) + ' 00000 n \n';
    xref += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n';
    parts.push(utf8(xref));
    var total = parts.reduce(function (a, c) { return a + c.length; }, 0);
    var out = new Uint8Array(total); var p = 0;
    parts.forEach(function (c) { out.set(c, p); p += c.length; });
    return out;
  };

  // ---------- SRT generator ----------
  function srtTime(sec) {
    sec = Math.max(0, sec);
    var ms = Math.round((sec - Math.floor(sec)) * 1000);
    var s = Math.floor(sec);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    function p2(v) { return (v < 10 ? '0' : '') + v; }
    return p2(h) + ':' + p2(m) + ':' + p2(ss) + ',' + ('00' + ms).slice(-3);
  }
  L.srtTime = srtTime;
  L.makeSrt = function (text, opts) {
    opts = opts || {};
    var wps = opts.wps || 2.4;
    var maxChars = opts.maxChars || 42;
    var raw = String(text || '').replace(/\r/g, '').trim();
    if (!raw) return '';
    var sentences = raw.split(/(?<=[.!؟?،\n])\s+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var cues = [];
    sentences.forEach(function (s) {
      var words = s.split(/\s+/).filter(Boolean);
      var line = '';
      words.forEach(function (w) {
        if ((line + ' ' + w).trim().length > maxChars && line) { cues.push(line.trim()); line = w; }
        else line = (line + ' ' + w).trim();
      });
      if (line) cues.push(line.trim());
    });
    var t = 0; var out = [];
    cues.forEach(function (c, i) {
      var words = c.split(/\s+/).filter(Boolean).length;
      var dur = Math.min(6, Math.max(1.2, words / wps));
      out.push((i + 1) + '\n' + srtTime(t) + ' --> ' + srtTime(t + dur) + '\n' + c + '\n');
      t += dur;
    });
    return out.join('\n');
  };
  L.burnCommand = function (video, srt, out) {
    video = video || 'input.mp4'; srt = srt || 'subtitles.srt'; out = out || 'output.mp4';
    return 'ffmpeg -i "' + video + '" -vf "subtitles=' + srt + ':force_style=\'FontName=Noto Naskh Arabic,FontSize=44,MarginV=330\'" -c:a copy "' + out + '"';
  };

  // ---------- Telegram bot code generator ----------
  L.BOT_KINDS = {
    writing: { label: 'كتابة ومحتوى', help: 'ابعت لي موضوع وأنا أكتب لك نصًا جاهزًا.' },
    translation: { label: 'ترجمة', help: 'ابعت أي نص وأنا أترجمه لك.' },
    organize: { label: 'تنظيم شغل ومهام', help: 'ابعت مهمة بصيغة: مهمة: نص المهمة — واكتب «مهامي» لعرضها.' },
    alerts: { label: 'تنبيهات وتذكيرات', help: 'ابعت: ذكّرني بعد 10 دقايق: نص التذكير.' },
    invites: { label: 'عدّاد دعوات', help: 'ابعت «دعوتي» عشان تاخد رابط دعوتك، و«رصيدي» عشان تعرف عدد دعواتك.' }
  };
  L.botCode = function (kind, name) {
    if (!L.BOT_KINDS[kind]) kind = 'writing';
    var botName = String(name || 'بوت زيكو').replace(/["\\]/g, '').slice(0, 40);
    var help = L.BOT_KINDS[kind].help;
    var handler = '';
    if (kind === 'writing') handler = [
      '  if (text.startsWith("/start")) return send(chatId, "أهلًا! أنا ' + botName + '. " + HELP);',
      '  if (text.length < 3) return send(chatId, "اكتب الموضوع اللي عايز أكتب عنه.");',
      '  return send(chatId, "✍️ نص جاهز عن: " + text + "\\n\\n(وصّل مفتاح نموذج ذكاء اصطناعي في متغيرات البيئة عشان أكتب نصًا كاملًا بدل القالب ده.)");'
    ].join('\n');
    else if (kind === 'translation') handler = [
      '  if (text.startsWith("/start")) return send(chatId, "أهلًا! أنا ' + botName + '. " + HELP);',
      '  var toAr = /[\\u0600-\\u06FF]/.test(text);',
      '  return send(chatId, (toAr ? "🔤 ترجمة للإنجليزية: " : "🔤 ترجمة للعربية: ") + text + "\\n(وصّل خدمة ترجمة في متغيرات البيئة للترجمة الفعلية.)");'
    ].join('\n');
    else if (kind === 'organize') handler = [
      '  if (text.startsWith("/start")) return send(chatId, "أهلًا! أنا ' + botName + '. " + HELP);',
      '  if (text.startsWith("مهمة:")) { var t = text.slice(5).trim(); if (!t) return send(chatId, "اكتب المهمة بعد النقطتين."); tasks[chatId] = tasks[chatId] || []; tasks[chatId].push(t); return send(chatId, "✅ اتسجلت: " + t + " (عندك " + tasks[chatId].length + " مهمة)"); }',
      '  if (text === "مهامي") { var list = (tasks[chatId] || []).map(function (x, i) { return (i + 1) + ". " + x; }).join("\\n"); return send(chatId, list || "ما عندكش مهام مسجلة."); }',
      '  if (text.startsWith("خلصت")) { var n = parseInt(text.replace(/[^0-9]/g, ""), 10); var arr = tasks[chatId] || []; if (n >= 1 && n <= arr.length) { var done = arr.splice(n - 1, 1)[0]; return send(chatId, "🎉 خلصت: " + done); } return send(chatId, "اكتب: خلصت 1"); }',
      '  return send(chatId, HELP);'
    ].join('\n');
    else if (kind === 'alerts') handler = [
      '  if (text.startsWith("/start")) return send(chatId, "أهلًا! أنا ' + botName + '. " + HELP);',
      '  var m = text.match(/ذكّرني بعد\\s*(\\d+)\\s*(دقيقة|دقايق|ساعة|ساعات)?\\s*[:：]\\s*(.+)/);',
      '  if (m) { var mins = parseInt(m[1], 10) * (/ساعة|ساعات/.test(m[2] || "") ? 60 : 1); var what = m[3]; setTimeout(function () { send(chatId, "⏰ تذكير: " + what); }, mins * 60000); return send(chatId, "✅ هذكّرك بعد " + mins + " دقيقة: " + what); }',
      '  return send(chatId, HELP);'
    ].join('\n');
    else if (kind === 'invites') handler = [
      '  if (text.startsWith("/start")) { var ref = text.split(" ")[1]; if (ref && ref !== String(chatId)) { invites[ref] = (invites[ref] || 0) + 1; send(ref, "🎉 حد دخل من رابط دعوتك! رصيدك بقى " + invites[ref]); } return send(chatId, "أهلًا! أنا ' + botName + '. " + HELP); }',
      '  if (text === "دعوتي") return send(chatId, "🔗 رابط دعوتك: https://t.me/" + (me.username || "bot") + "?start=" + chatId);',
      '  if (text === "رصيدي") return send(chatId, "⭐ دعواتك: " + (invites[chatId] || 0));',
      '  return send(chatId, HELP);'
    ].join('\n');
    return [
      '// ' + botName + ' — بوت تيليجرام من زيكو (نوع: ' + L.BOT_KINDS[kind].label + ')',
      '// التشغيل: حط توكن البوت في متغير البيئة TELEGRAM_BOT_TOKEN (من BotFather)، وبعدين: node bot.js',
      '// التوكن ما يتحطش في الكود ولا يتبعت في شات أبدًا — متغير بيئة بس.',
      '"use strict";',
      'const TOKEN = process.env.TELEGRAM_BOT_TOKEN;',
      'if (!TOKEN) { console.error("TELEGRAM_BOT_TOKEN مش مضبوط في متغيرات البيئة"); process.exit(1); }',
      'const API = "https://api.telegram.org/bot" + TOKEN;',
      'const HELP = ' + JSON.stringify(help) + ';',
      'const tasks = {};',
      'const invites = {};',
      'let me = {};',
      'let offset = 0;',
      'async function call(method, body) {',
      '  const r = await fetch(API + "/" + method, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });',
      '  return r.json().catch(() => ({}));',
      '}',
      'function send(chatId, text) { return call("sendMessage", { chat_id: chatId, text: String(text).slice(0, 4000) }); }',
      'async function handle(msg) {',
      '  const chatId = msg.chat && msg.chat.id;',
      '  const text = String(msg.text || "").trim();',
      '  if (!chatId || !text) return;',
      handler,
      '}',
      'async function loop() {',
      '  me = (await call("getMe")).result || {};',
      '  console.log("البوت شغال:", me.username || "");',
      '  for (;;) {',
      '    try {',
      '      const r = await call("getUpdates", { offset: offset, timeout: 30 });',
      '      for (const u of (r.result || [])) { offset = u.update_id + 1; if (u.message) await handle(u.message); }',
      '    } catch (e) { console.error("loop error", e.message); await new Promise((res) => setTimeout(res, 3000)); }',
      '  }',
      '}',
      'loop();',
      ''
    ].join('\n');
  };
  L.botInstructions = function () {
    return [
      'خطوات تشغيل البوت ٢٤ ساعة على حسابك:',
      '1) من BotFather على تيليجرام: /newbot واعمل بوت وخد التوكن.',
      '2) التوكن يتحط في متغير البيئة TELEGRAM_BOT_TOKEN في مكان الاستضافة (شاشة الإعدادات السرية) — ما يتبعتش في شات ولا يتحط في الكود أبدًا.',
      '3) ارفع ملف bot.js على استضافتك (Vercel/Railway/أي سيرفر Node) وشغّله: node bot.js',
      '4) افتح البوت وابعت /start للتجربة.'
    ].join('\n');
  };

  // Pure: route resolution (what a tap does).
  L.routeAction = function (route) {
    if (!route) return { kind: 'none' };
    if (route.type === 'panel') return { kind: 'openPanel', id: route.id };
    if (route.type === 'tool') return { kind: 'openTool', id: route.id };
    if (route.type === 'prefill') return { kind: 'prefill', text: route.text || '' };
    return { kind: 'none' };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  // ---------- Browser UI ----------
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function chatSay(text) {
    if (typeof window.addMsg === 'function') { window.addMsg(text, 'bot'); return; }
    try { addMsg(text, 'bot'); } catch (e) {}
  }
  function download(name, blob) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function prefill(text) {
    var input = $('input');
    if (input) { input.value = text; input.focus(); input.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  function openExistingPanel(id) {
    var p = $(id);
    if (p) { p.classList.add('open'); p.style.display = 'flex'; return true; }
    return false;
  }

  var css = document.createElement('style');
  css.id = 'ta-pro62-css';
  css.textContent =
    '#ta62panel{z-index:90!important;background:rgba(4,4,12,.94)!important}' +
    '#ta62panel .ta22card{background:#10101f!important;max-height:92dvh;overflow-y:auto;overscroll-behavior:contain}' +
    '.ta62cat{border:1px solid var(--line,#262640);border-radius:14px;padding:12px;margin:10px 0}' +
    '.ta62cat h4{margin:0 0 4px;font-size:16px}.ta62cat p{margin:0 0 8px;color:var(--mut,#9a9ab8);font-size:13.5px;line-height:1.7}' +
    '.ta62tool{border:1px dashed var(--line,#262640);border-radius:14px;padding:12px;margin:10px 0}' +
    '.ta62tool textarea,.ta62tool input,.ta62tool select{width:100%;background:var(--panel2,#17172a);color:var(--txt,#f2f2fa);border:1px solid var(--line,#262640);border-radius:10px;padding:9px;margin:6px 0;font-family:inherit;font-size:14px}' +
    '.ta62tool textarea{min-height:110px}.ta62tool pre{white-space:pre-wrap;word-break:break-word;background:#0a0a18;border-radius:10px;padding:10px;font-size:12px;direction:ltr;text-align:left;max-height:260px;overflow:auto}';
  document.head.appendChild(css);

  var panel = null;
  function buildPanel() {
    if (panel) return panel;
    var wrap = el('div', 'ta22panel'); wrap.id = 'ta62panel';
    var card = el('div', 'ta22card');
    var head = el('div', 'ta22row');
    head.appendChild(el('strong', null, '🧰 أنا أقدر أعمل إيه — زيكو'));
    var close = el('button', 'ta22btn', '✖ إغلاق');
    close.onclick = function () { wrap.classList.remove('open'); wrap.style.display = 'none'; };
    head.appendChild(close); card.appendChild(head);
    card.appendChild(el('p', null, 'دوس على أي حاجة وأنا أبدأها لك على طول:'));
    var body = el('div'); card.appendChild(body);

    var toolsBox = el('div'); toolsBox.id = 'ta62tools';

    L.CAPS.forEach(function (c) {
      var box = el('div', 'ta62cat');
      box.appendChild(el('h4', null, c.icon + ' ' + c.title));
      box.appendChild(el('p', null, c.desc));
      c.items.forEach(function (it) {
        var b = el('button', 'ta22btn', it.label);
        b.onclick = function () { runRoute(it.route); };
        box.appendChild(b);
      });
      body.appendChild(box);
    });

    var lim = el('div', 'ta62cat');
    lim.appendChild(el('h4', null, '🚫 وده اللي مش في إيدي'));
    L.LIMITS.forEach(function (x) {
      lim.appendChild(el('p', null, '- ' + x.title + '. ' + x.alt));
    });
    body.appendChild(lim);
    body.appendChild(toolsBox);

    wrap.appendChild(card);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) { wrap.classList.remove('open'); wrap.style.display = 'none'; } });
    document.body.appendChild(wrap);
    panel = { wrap: wrap, toolsBox: toolsBox };
    return panel;
  }
  function openPanel() {
    var p = buildPanel();
    p.wrap.classList.add('open'); p.wrap.style.display = 'flex';
  }
  function runRoute(route) {
    var a = L.routeAction(route);
    if (a.kind === 'openPanel') {
      if (openExistingPanel(a.id)) { panel.wrap.classList.remove('open'); panel.wrap.style.display = 'none'; }
      else chatSay('اللوحة دي لسه بتتحمّل، جرّب تاني بعد لحظة.');
    } else if (a.kind === 'openTool') {
      showTool(a.id);
    } else if (a.kind === 'prefill') {
      panel.wrap.classList.remove('open'); panel.wrap.style.display = 'none';
      prefill(a.text);
      if (!a.text) chatSay('🎙️ ابعت لي الفويس من زرار المايك جنب الكتابة وأنا أسمعه وأرد عليك.');
    }
  }

  // ---------- Internal tools ----------
  function showTool(id) {
    var p = buildPanel();
    p.toolsBox.innerHTML = '';
    var box = el('div', 'ta62tool'); box.id = 'ta62tool-' + id;
    p.toolsBox.appendChild(box);
    if (id === 'docs') buildDocs(box);
    else if (id === 'srt') buildSrt(box);
    else if (id === 'bot') buildBot(box);
    else if (id === 'voice') buildVoice(box);
    try { box.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  function buildDocs(box) {
    box.appendChild(el('h4', null, '📄 مولّد ملفات — PDF / وورد / إكسل / عرض'));
    var title = el('input'); title.placeholder = 'عنوان الملف';
    var text = el('textarea'); text.placeholder = 'اكتب المحتوى هنا. للإكسل: كل سطر صف، والخلايا مفصولة بـ | أو تاب. للعرض: افصل الشرائح بسطر فاضي.';
    var status = el('p', null, '');
    box.appendChild(title); box.appendChild(text);
    var row = el('div', 'ta22row');
    function mk(label, fn) { var b = el('button', 'ta22btn', label); b.onclick = function () { fn(); }; row.appendChild(b); }
    mk('⬇️ وورد .docx', function () {
      if (!text.value.trim()) { status.textContent = 'اكتب محتوى الأول.'; return; }
      download((title.value.trim() || 'ziko-doc') + '.docx', new Blob([L.makeDocx(title.value.trim(), text.value)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
      status.textContent = '✅ ملف الوورد اتعمل ونزل.';
    });
    mk('⬇️ إكسل .xlsx', function () {
      var rows = L.parseTable(text.value);
      if (!rows.length) { status.textContent = 'اكتب جدول الأول (سطر لكل صف، خلايا مفصولة بـ |).'; return; }
      download((title.value.trim() || 'ziko-table') + '.xlsx', new Blob([L.makeXlsx(rows)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      status.textContent = '✅ ملف الإكسل اتعمل (' + rows.length + ' صف) ونزل.';
    });
    mk('⬇️ عرض تقديمي', function () {
      if (!text.value.trim()) { status.textContent = 'اكتب محتوى العرض الأول.'; return; }
      download((title.value.trim() || 'ziko-slides') + '.html', new Blob([L.makeSlidesHtml(title.value.trim(), text.value)], { type: 'text/html' }));
      status.textContent = '✅ العرض اتعمل (ملف HTML يفتح في المتصفح ويتطبع PDF).';
    });
    mk('⬇️ PDF', function () {
      if (!text.value.trim()) { status.textContent = 'اكتب محتوى الأول.'; return; }
      status.textContent = '⏳ بجهّز الـPDF...';
      makePdfFromText(title.value.trim(), text.value).then(function (bytes) {
        download((title.value.trim() || 'ziko-doc') + '.pdf', new Blob([bytes], { type: 'application/pdf' }));
        status.textContent = '✅ الـPDF اتعمل ونزل.';
      }).catch(function (e) { status.textContent = 'وقف الـPDF: ' + String(e.message || e).slice(0, 120); });
    });
    box.appendChild(row); box.appendChild(status);
  }

  // Canvas-rendered Arabic -> JPEG -> PDF (correct Arabic glyphs on-device).
  function makePdfFromText(title, text) {
    return new Promise(function (resolve, reject) {
      var W = 1240, H = 1754; // A4 @150dpi
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#111111'; ctx.direction = 'rtl'; ctx.textAlign = 'right';
      var margin = 90, y = 140;
      ctx.font = 'bold 54px "Segoe UI", Tahoma, Arial, sans-serif';
      ctx.fillText(title || 'مستند زيكو', W - margin, y); y += 90;
      ctx.font = '34px "Segoe UI", Tahoma, Arial, sans-serif';
      var maxW = W - margin * 2;
      String(text || '').split(/\n+/).forEach(function (para) {
        var words = para.split(/\s+/).filter(Boolean); var line = '';
        function flush() { if (line) { ctx.fillText(line, W - margin, y); y += 52; line = ''; } }
        words.forEach(function (w) {
          if (ctx.measureText(line + ' ' + w).width > maxW && line) flush();
          line = (line + ' ' + w).trim();
        });
        flush(); y += 18;
      });
      cv.toBlob(function (blob) {
        if (!blob) return reject(new Error('canvas'));
        blob.arrayBuffer().then(function (buf) {
          resolve(L.pdfFromJpeg(new Uint8Array(buf), W, H));
        }).catch(reject);
      }, 'image/jpeg', 0.85);
    });
  }

  function buildSrt(box) {
    box.appendChild(el('h4', null, '🎬 ترجمة SRT + حرق ترجمة'));
    var text = el('textarea'); text.placeholder = 'الصق نص الفيديو (السكريبت) هنا وأنا أعملك ملف ترجمة متوقّت.';
    var out = el('pre'); out.style.display = 'none';
    var status = el('p', null, '');
    box.appendChild(text);
    var row = el('div', 'ta22row');
    var gen = el('button', 'ta22btn', '🎬 اعمل SRT');
    gen.onclick = function () {
      var srt = L.makeSrt(text.value);
      if (!srt) { status.textContent = 'الصق النص الأول.'; return; }
      out.textContent = srt; out.style.display = 'block';
      download('subtitles.srt', new Blob([srt], { type: 'text/plain' }));
      status.textContent = '✅ ملف الترجمة نزل (' + srt.split('-->').length + ' سطر توقيت تقريبًا).';
    };
    var burn = el('button', 'ta22btn', '🔥 أمر حرق الترجمة');
    burn.onclick = function () {
      var cmd = L.burnCommand('input.mp4', 'subtitles.srt', 'output.mp4');
      out.textContent = cmd; out.style.display = 'block';
      try { navigator.clipboard.writeText(cmd); status.textContent = '✅ أمر الحرق اتنسخ — شغّله على الفيديو أو ابعته لأداة تحرير الفيديو.'; }
      catch (e) { status.textContent = 'انسخ الأمر من فوق.'; }
    };
    row.appendChild(gen); row.appendChild(burn);
    box.appendChild(row); box.appendChild(status); box.appendChild(out);
  }

  function buildBot(box) {
    box.appendChild(el('h4', null, '🤖 مولّد بوتات تيليجرام'));
    var kindSel = el('select');
    Object.keys(L.BOT_KINDS).forEach(function (k) {
      var o = el('option', null, L.BOT_KINDS[k].label); o.value = k; kindSel.appendChild(o);
    });
    var name = el('input'); name.placeholder = 'اسم البوت (مثال: بوت تنظيم شغل تيفا)';
    var out = el('pre'); out.style.display = 'none';
    var status = el('p', null, '');
    box.appendChild(kindSel); box.appendChild(name);
    var row = el('div', 'ta22row');
    var gen = el('button', 'ta22btn', '🤖 اعمل كود البوت');
    gen.onclick = function () {
      var code = L.botCode(kindSel.value, name.value.trim());
      out.textContent = code; out.style.display = 'block';
      download('bot.js', new Blob([code], { type: 'text/javascript' }));
      status.textContent = '✅ كود البوت نزل (bot.js). ' + L.botInstructions();
    };
    row.appendChild(gen);
    box.appendChild(row); box.appendChild(status); box.appendChild(out);
  }

  function buildVoice(box) {
    box.appendChild(el('h4', null, '🎧 رسالة صوتية بصوت زيكو'));
    var text = el('textarea'); text.placeholder = 'اكتب النص اللي عايز تسمعه بصوت.';
    var voiceSel = el('select');
    [['noura', 'نورة — صوت نسائي للسطور الطويلة'], ['aisha', 'عائشة — صوت نسائي للجمل القصيرة'], ['lulwa', 'لؤلؤة — صوت نسائي تاني']].forEach(function (v) {
      var o = el('option', null, v[1]); o.value = v[0]; voiceSel.appendChild(o);
    });
    var toneSel = el('select');
    [['normal', 'نبرة عادية'], ['soft', 'ناعم/هادي'], ['whisper', 'همس'], ['excited', 'حماسي']].forEach(function (v) {
      var o = el('option', null, v[1]); o.value = v[0]; toneSel.appendChild(o);
    });
    var status = el('p', null, 'النبرة بتتطبق على سرعة التشغيل تقريبيًا فوق الصوت المختار.');
    box.appendChild(text); box.appendChild(voiceSel); box.appendChild(toneSel);
    var row = el('div', 'ta22row');
    var play = el('button', 'ta22btn', '▶️ اسمع');
    play.onclick = function () {
      var t = text.value.trim();
      if (!t) { status.textContent = 'اكتب النص الأول.'; return; }
      status.textContent = '⏳ بجهّز الصوت...';
      var token = '';
      try { token = localStorage.getItem('zx_token') || ''; } catch (e) {}
      fetch('/api/transcribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token, action: 'tts', text: t.slice(0, 900), voice: voiceSel.value })
      }).then(function (r) { return r.json(); }).then(function (n) {
        if (!n.ok || !n.audio) throw new Error(n.error || 'tts');
        var au = new Audio('data:audio/wav;base64,' + n.audio);
        var tone = toneSel.value;
        au.playbackRate = tone === 'whisper' ? 0.85 : tone === 'soft' ? 0.92 : tone === 'excited' ? 1.12 : 1;
        au.volume = tone === 'whisper' ? 0.55 : 1;
        au.play();
        status.textContent = '✅ شغّلت الصوت.';
      }).catch(function (e) {
        status.textContent = 'الصوت وقف: ' + String(e.message || e).slice(0, 120) + ' — جرّب صوت المتصفح من زرار الصوت في الشات.';
      });
    };
    row.appendChild(play);
    box.appendChild(row); box.appendChild(status);
  }

  // ---------- Chat: capabilities question answered locally ----------
  function lastUserText(body) {
    try {
      var msgs = (body && body.messages) || [];
      for (var i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].role === 'user') return String(msgs[i].content || '');
      }
    } catch (e) {}
    return '';
  }
  var _fetch = window.fetch;
  window.fetch = function (url, opts) {
    try {
      if (String(url).indexOf('/api/chat') >= 0 && opts && opts.body) {
        var body = JSON.parse(opts.body);
        if (!body.public && L.isCapsQuestion(lastUserText(body))) {
          var text = L.capsAnswerText();
          setTimeout(appendCapsButtons, 400);
          if (body.stream && !body.deep) {
            return Promise.resolve(new Response(text, { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
          }
          return Promise.resolve(new Response(JSON.stringify({ reply: text }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        }
      }
    } catch (e) {}
    return _fetch.apply(this, arguments);
  };
  function appendCapsButtons() {
    var bots = document.querySelectorAll('#chat .msg.bot');
    var last = bots[bots.length - 1];
    if (!last || last.dataset.ta62caps) return;
    if (String(last.textContent || '').indexOf('أنا أقدر أعمل إيه') < 0 && String(last.textContent || '').indexOf('اللي أقدر أعمله') < 0) return;
    last.dataset.ta62caps = '1';
    var row = el('div');
    L.CAPS.forEach(function (c) {
      var b = el('button', 'act', c.icon + ' ' + c.title);
      b.onclick = function () { openPanel(); };
      row.appendChild(b);
    });
    last.appendChild(row);
  }

  // ---------- Drawer entry ----------
  function addButtons() {
    var drawer = $('taDrawer');
    if (drawer && !$('ta62drawerSec')) {
      var sec = el('div'); sec.id = 'ta62drawerSec';
      sec.appendChild(el('strong', null, '🧰 قدرات زيكو'));
      var b = el('button', 'ta22btn', '🧰 أنا أقدر أعمل إيه؟');
      b.onclick = function () { openPanel(); };
      sec.appendChild(b); drawer.appendChild(sec);
    }
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); setTimeout(addButtons, 4000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta62 = L;
  window.__ta62open = openPanel;
})();
