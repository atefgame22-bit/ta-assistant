// ta-pro67 — ta-vidtools-v1: GitHub video-tools pack (Teva order
// 2026-12-16 23:19, prompt prompts.osirix.online github-video-tools).
// 17 open-source tools in 5 categories + setup-workflow generator
// (environment check -> install only what's needed -> small real test
// per tool -> stop & explain on conflicts/keys/heavy resources ->
// document -> production pipeline voice->captions->image->animation->
// final edit with fallbacks -> status table). Charter section 8:
// a tool is «اتجربت» only with seen evidence, else «مش متأكد».
// Ziko runs serverless: heavy Python/GPU tools are honest install
// plans for Teva's/Thiago's machine; working in-app equivalents are
// linked where they exist.
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-vidtools-v1';
  L.CATS = [
    { id: 'voice', name: '🎧 الصوت' },
    { id: 'captions', name: '💬 الترجمة والمونتاج' },
    { id: 'image', name: '🖼️ الصور' },
    { id: 'anim', name: '🎞️ الأنيميشن' },
    { id: 'dl', name: '⬇️ التنزيل' }
  ];
  // gate: '' | 'heavy' (GPU/موارد تقيلة) | 'key' (مفتاح/توكن = بوابة تيفا)
  //       | 'licensed' (موادك أو المرخّصة بس)
  // equiv: working in-app equivalent {label, open, ask} — open names a
  // panel opener global when one exists; ask prefills the composer.
  L.TOOLS = [
    { id: 'edge-tts', name: 'edge-tts', cat: 'voice', does: 'تعليق صوتي TTS بأصوات عربية من غير مفتاح API',
      gh: 'https://github.com/rany2/edge-tts', install: 'pip install edge-tts',
      test: 'edge-tts --text "مرحبا بكم في قناة بطاطس" --voice ar-EG-SalmaNeural --write-media test.mp3',
      limits: 'محتاج إنترنت (خدمة مايكروسوفت)؛ صوت عام مش صوت القناة المعتمد', gate: '',
      ziko: 'مكافئ شغال عندي: أصوات نورة وعائشة المعتمدة من تيفا — edge-tts خطة بديلة على جهاز',
      equiv: { label: '🎧 استخدم أصوات زيكو (نورة/عائشة)', open: 'ta62', ask: '' } },
    { id: 'whisperx', name: 'WhisperX', cat: 'voice', does: 'تفريغ صوت لنص بتوقيت كل كلمة — أساس الترجمة المحروقة الدقيقة',
      gh: 'https://github.com/m-bain/whisperX', install: 'pip install whisperx',
      test: 'whisperx test.mp3 --model small --language ar --output_format srt',
      limits: 'نماذج كبيرة بطيئة على CPU؛ GPU يفرق جدًا في السرعة', gate: 'heavy',
      ziko: 'مكافئ جزئي عندي: تفريغ وسمع فويسات شغال — توقيت الكلمات الدقيق خطة WhisperX على جهاز',
      equiv: { label: '🎙️ فرّغ صوت عند زيكو', open: '', ask: 'فرّغ لي الصوت اللي هرفعه وطلّع لي النص بتوقيتات تقريبية للترجمة' } },
    { id: 'ffmpeg-normalize', name: 'ffmpeg-normalize', cat: 'voice', does: 'توحيد مستوى الصوت لمعيار ثابت قبل النشر',
      gh: 'https://github.com/slhck/ffmpeg-normalize', install: 'pip install ffmpeg-normalize',
      test: 'ffmpeg-normalize test.mp3 -o test_norm.mp3 -t -16',
      limits: 'محتاج ffmpeg مثبت؛ القياس النهائي عندنا على الملف المصدّر نفسه', gate: '',
      ziko: 'مكافئ شغال عندي: فاحص LUFS وبوابة −16.0±0.5 / TP ≤ −1.5 على النهائي المصدّر',
      equiv: { label: '🔊 افحص LUFS عند زيكو', open: '', ask: 'افحص لي مستوى الصوت LUFS وTP للملف ده وقولّي عدى البوابة ولا لأ' } },
    { id: 'deepfilternet', name: 'DeepFilterNet', cat: 'voice', does: 'تنقية ضوضاء الخلفية من التسجيلات',
      gh: 'https://github.com/Rikorose/DeepFilterNet', install: 'pip install deepfilternet',
      test: 'deepFilter test_noisy.wav -o out/',
      limits: 'نموذج عصبي — CPU شغال بس أبطأ؛ نتائج أحسن على تسجيلات قريبة من الميك', gate: '',
      ziko: 'خطة تثبيت على جهاز — عندي تنظيف صوت أساسي في أدوات الفيديو بس',
      equiv: { label: '🧹 نظّف صوت بأدوات زيكو', open: '', ask: 'نظّف لي ضوضاء الصوت في الملف ده على قد ما تقدر وقولّي حدود النتيجة بصراحة' } },
    { id: 'pyannote', name: 'pyannote.audio', cat: 'voice', does: 'فصل المتحدثين: مين قال إيه وامتى في التسجيل',
      gh: 'https://github.com/pyannote/pyannote-audio', install: 'pip install pyannote.audio',
      test: 'python -c "from pyannote.audio import Pipeline; print(Pipeline.from_pretrained(\'pyannote/speaker-diarization-3.1\'))"',
      limits: 'محتاج توكن Hugging Face وقبول شروط النموذج — بوابة تيفا، ما يتطلبش في الشات', gate: 'key',
      ziko: 'خطة تثبيت على جهاز بعد توكن تيفا — عندي تفريغ من غير فصل متحدثين',
      equiv: null },
    { id: 'demucs', name: 'Demucs', cat: 'voice', does: 'فصل طبقات الصوت: صوت بشري وموسيقى وطبول وباس',
      gh: 'https://github.com/facebookresearch/demucs', install: 'pip install demucs',
      test: 'demucs --two-stems=vocals test.mp3',
      limits: 'تقيل: GPU مفضّل بقوة؛ CPU بطيء جدًا على ملفات طويلة', gate: 'heavy',
      ziko: 'خطة تثبيت على جهاز بـGPU — ما عنديش مكافئ فصل طبقات',
      equiv: null },
    { id: 'moviepy', name: 'MoviePy', cat: 'captions', does: 'مونتاج برمجي: قص ودمج وترجمة ونصوص على الفيديو بكود Python',
      gh: 'https://github.com/Zulko/moviepy', install: 'pip install moviepy',
      test: 'python -c "from moviepy import VideoFileClip; print(VideoFileClip(\'test.mp4\').duration)"',
      limits: 'رندر CPU بطيء على فيديوهات طويلة؛ ممتاز للريلز القصيرة', gate: '',
      ziko: 'مكافئ شغال عندي: محرر فيديو (قص/9:16/حرق ترجمة) + مولّد SRT وأمر حرق جاهز',
      equiv: { label: '🎬 مونتاج وSRT عند زيكو', open: 'ta62', ask: '' } },
    { id: 'auto-editor', name: 'auto-editor', cat: 'captions', does: 'حذف الصمت والوقفات تلقائيًا من الفيديو والصوت',
      gh: 'https://github.com/WyattBlue/auto-editor', install: 'pip install auto-editor',
      test: 'auto-editor test.mp4 --margin 0.2s',
      limits: 'عتبة الصمت محتاجة ضبط حسب التسجيل؛ راجع النتيجة قبل الاعتماد', gate: '',
      ziko: 'مكافئ جزئي عندي: مخطط قص الصمت وفحص مقاطع ≥0.4 ثانية بتوقيتاتها',
      equiv: { label: '✂️ خطط قص الصمت عند زيكو', open: '', ask: 'افحص لي مقاطع الصمت في الفيديو ده بتوقيتاتها وخطط القص على قاعدة 60 ثانية' } },
    { id: 'rembg', name: 'rembg', cat: 'image', does: 'إزالة خلفية الصور تلقائيًا',
      gh: 'https://github.com/danielgatis/rembg', install: 'pip install rembg[cpu]',
      test: 'rembg i test.jpg test_nobg.png',
      limits: 'حواف الشعر والتفاصيل الدقيقة محتاجة مراجعة؛ نسخة GPU أسرع', gate: '',
      ziko: 'مكافئ شغال عندي: إزالة خلفية في استوديو التصميم',
      equiv: { label: '🖼️ شيل خلفية عند زيكو', open: '', ask: 'شيل لي خلفية الصورة اللي هرفعها وصدّرها PNG شفافة' } },
    { id: 'real-esrgan', name: 'Real-ESRGAN', cat: 'image', does: 'تكبير الصور والفريمات وتحسين حدّتها بالذكاء الاصطناعي',
      gh: 'https://github.com/xinntao/Real-ESRGAN', install: 'pip install realesrgan',
      test: 'realesrgan-ncnn-vulkan -i test.jpg -o test_big.jpg -n realesrgan-x4plus',
      limits: 'تقيل: GPU شبه لازم للفريمات الكتير؛ CPU بطيء جدًا', gate: 'heavy',
      ziko: 'خطة تثبيت على جهاز بـGPU (Colab عند أميليا) — عندي حاسبة تكبير 9:16 بس',
      equiv: { label: '📐 احسب تكبير 9:16', open: '', ask: 'احسب لي عامل التكبير اللازم أوصل بالفريم ده لـ1080×1920 وقولّي الطريق الأرخص' } },
    { id: 'comfyui', name: 'ComfyUI', cat: 'image', does: 'توليد صور محلي بنماذج مفتوحة عبر واجهة عقد',
      gh: 'https://github.com/comfyanonymous/ComfyUI', install: 'git clone https://github.com/comfyanonymous/ComfyUI && pip install -r ComfyUI/requirements.txt',
      test: 'python ComfyUI/main.py --cpu  # ثم توليد صورة اختبار صغيرة من الواجهة',
      limits: 'تقيل جدًا من غير GPU؛ النماذج ملفات كبيرة وتنزيلها بموافقة تيفا', gate: 'heavy',
      ziko: 'مكافئ عندي: توليد صور عبر مسارات التطبيق — ComfyUI خطة جهاز بـGPU',
      equiv: { label: '🎨 ولّد صورة عند زيكو', open: '', ask: 'ولّد لي صورة بالوصف ده وقولّي النموذج المستخدم وحدوده' } },
    { id: 'manim', name: 'Manim', cat: 'anim', does: 'أنيميشن شرح رياضي وعلمي بكود Python',
      gh: 'https://github.com/ManimCommunity/manim', install: 'pip install manim',
      test: 'manim render -qm test_scene.py SquareToCircle',
      limits: 'محتاج LaTeX وffmpeg؛ رندر المشاهد الطويلة بياخد وقت', gate: '',
      ziko: 'خطة تثبيت على جهاز — عندي بديل أنيميشن ويب من صانع البرامج',
      equiv: { label: '🏗️ أنيميشن ويب عند زيكو', open: '', ask: 'ابني لي أنيميشن شرح تفاعلي في صفحة ويب للفكرة دي' } },
    { id: 'remotion', name: 'Remotion', cat: 'anim', does: 'فيديو برمجي بـReact: قوالب ريلز قابلة لإعادة الاستخدام',
      gh: 'https://github.com/remotion-dev/remotion', install: 'npx create-video@latest',
      test: 'npx remotion render src/index.ts HelloWorld out.mp4',
      limits: 'محتاج Node وChrome للرندر؛ ترخيص الشركة له شروط للفرق الكبيرة', gate: '',
      ziko: 'مكافئ جزئي عندي: صانع برامج يبني قوالب ويب — رندر MP4 خطة جهاز',
      equiv: { label: '🏗️ قالب ويب عند زيكو', open: '', ask: 'ابني لي قالب ريلز ويب قابل للتعديل بالنصوص والصور' } },
    { id: 'hyperframes', name: 'HyperFrames', cat: 'anim', does: 'تحويل HTML/CSS لفيديو متحرك',
      gh: 'https://github.com/heygen-com/hyperframes', install: 'npm install @hyperframes/cli',
      test: 'npx hyperframes render test.html -o out.mp4',
      limits: 'مشروع حديث — اتأكد من حالة المستودع والترخيص قبل الاعتماد', gate: '',
      ziko: 'خطة تثبيت على جهاز — عندي بناء صفحات HTML متحركة كمعاينة',
      equiv: { label: '🏗️ صفحة متحركة عند زيكو', open: '', ask: 'ابني لي صفحة HTML متحركة تصلح أساس لفيديو قصير' } },
    { id: 'motion-canvas', name: 'Motion Canvas', cat: 'anim', does: 'أنيميشن شرح برمجي بـTypeScript مع معاينة حية',
      gh: 'https://github.com/motion-canvas/motion-canvas', install: 'npm init @motion-canvas@latest',
      test: 'npm run serve  # معاينة مشهد الاختبار في المتصفح',
      limits: 'محتاج Node؛ منحنى تعلم TypeScript للمشاهد المعقدة', gate: '',
      ziko: 'خطة تثبيت على جهاز — عندي أنيميشن ويب تفاعلي كبديل سريع',
      equiv: { label: '🏗️ أنيميشن تفاعلي عند زيكو', open: '', ask: 'ابني لي مشهد أنيميشن شرح تفاعلي بالويب للفكرة دي' } },
    { id: 'lottie', name: 'Lottie', cat: 'anim', does: 'أنيميشن خفيف JSON للواجهات والعناصر المتحركة',
      gh: 'https://github.com/airbnb/lottie-web', install: 'npm install lottie-web',
      test: 'افتح صفحة اختبار فيها lottie.loadAnimation بملف JSON تجريبي',
      limits: 'لعناصر واجهة وحركات بسيطة — مش بديل مونتاج فيديو كامل', gate: '',
      ziko: 'مكافئ عندي: أقدر أكتب Lottie JSON وأركّبه في صفحاتي مباشرة',
      equiv: { label: '✨ اعمل Lottie عند زيكو', open: '', ask: 'اعمل لي أنيميشن Lottie JSON بسيط للعنصر ده وركّبه في صفحة معاينة' } },
    { id: 'yt-dlp', name: 'yt-dlp', cat: 'dl', does: 'تنزيل فيديو وصوت من منصات للمعالجة اللاحقة',
      gh: 'https://github.com/yt-dlp/yt-dlp', install: 'pip install yt-dlp',
      test: 'yt-dlp --dump-json "https://www.youtube.com/watch?v=aqz-KE-bpKQ" | head -c 300',
      limits: 'لموادك الخاصة أو المرخّصة بس — تنزيل شغل غيرك للنشر ممنوع عندنا', gate: 'licensed',
      ziko: 'مكافئ جزئي عندي: بحث يوتيوب وقراءة بيانات وصفية — التنزيل خطة جهاز لمواد مرخّصة',
      equiv: { label: '🔎 ابحث يوتيوب عند زيكو', open: '', ask: 'ابحث لي في يوتيوب عن الموضوع ده وهات لي العناوين والروابط والمشاهدات' } }
  ];
  L.VIDEO_TYPES = [
    { id: 'reels', name: 'ريلز وقصص قصيرة — عربي مصري', need: ['edge-tts', 'whisperx', 'ffmpeg-normalize', 'moviepy', 'auto-editor', 'rembg', 'yt-dlp'] },
    { id: 'edu', name: 'فيديو تعليمي/شرح', need: ['edge-tts', 'whisperx', 'ffmpeg-normalize', 'manim', 'motion-canvas', 'moviepy'] },
    { id: 'anim', name: 'أنيميشن وقوالب متحركة', need: ['remotion', 'hyperframes', 'lottie', 'ffmpeg-normalize', 'moviepy'] },
    { id: 'edit', name: 'مونتاج كليبات موجودة', need: ['auto-editor', 'moviepy', 'ffmpeg-normalize', 'rembg', 'real-esrgan', 'yt-dlp'] }
  ];
  L.PIPELINE = [
    { stage: '١) الصوت', tools: ['edge-tts', 'whisperx', 'ffmpeg-normalize', 'deepfilternet', 'pyannote', 'demucs'],
      fallback: 'بديل زيكو: أصوات نورة/عائشة + تفريغ داخلي + فاحص LUFS على النهائي' },
    { stage: '٢) الترجمة', tools: ['whisperx', 'moviepy'],
      fallback: 'بديل زيكو: مولّد SRT (2.4 كلمة/ثانية، سطر ≤42) + أمر حرق جاهز' },
    { stage: '٣) الصورة', tools: ['rembg', 'real-esrgan', 'comfyui'],
      fallback: 'بديل زيكو: إزالة خلفية وتوليد صور في التطبيق؛ التكبير الثقيل على Colab' },
    { stage: '٤) الأنيميشن', tools: ['manim', 'remotion', 'hyperframes', 'motion-canvas', 'lottie'],
      fallback: 'بديل زيكو: أنيميشن ويب من صانع البرامج كمعاينة قبل رندر الجهاز' },
    { stage: '٥) المونتاج النهائي', tools: ['moviepy', 'auto-editor', 'ffmpeg-normalize'],
      fallback: 'بديل زيكو: محرر فيديو التطبيق + بوابة LUFS على الملف المصدّر قبل أي نشر' }
  ];
  L.STOP_RULES = [
    'تعارض إصدارات أو فشل تثبيت مرتين: وقف وسجّل العائق — ممنوع اللف على المشكلة بحيل (§٩)',
    'أي خطوة محتاجة مفتاح أو توكن (pyannote/HF): وقف واطلب تيفا — التوكن ما يتكتبش في شات أو تقرير (§٣)',
    'موارد تقيلة (GPU/رام/تنزيل نماذج كبيرة): وقف واعرض التكلفة والبديل الأخف قبل التنفيذ',
    'صلاحيات نظام أو تثبيت على جهاز تيفا: بموافقته الصريحة بس',
    'yt-dlp: موادك أو المرخّصة بس — أي استخدام تاني ممنوع'
  ];
  function byId(id) { for (var i = 0; i < L.TOOLS.length; i++) if (L.TOOLS[i].id === id) return L.TOOLS[i]; return null; }
  L.byId = byId;
  L.toolsByCat = function (cat) { return L.TOOLS.filter(function (t) { return t.cat === cat; }); };
  L.gateLabel = function (t) {
    if (t.gate === 'heavy') return '⚠️ تقيل — GPU/موارد، وقف واعرض البديل قبل التنفيذ';
    if (t.gate === 'key') return '🔑 محتاج مفتاح/توكن — بوابة تيفا';
    if (t.gate === 'licensed') return '📜 موادك أو المرخّصة بس';
    return '';
  };
  L.buildStatusTable = function (tools) {
    var rows = ['| الأداة | الفئة | التثبيت | الاختبار | الحالة | الدليل | الحدود/بوابة |', '|---|---|---|---|---|---|---|'];
    (tools || L.TOOLS).forEach(function (t) {
      var cat = (L.CATS.filter(function (c) { return c.id === t.cat; })[0] || {}).name || t.cat;
      rows.push('| ' + t.name + ' | ' + cat + ' | `' + t.install + '` | `' + t.test + '` | مش متأكد — لسه ما اتجربش | — | ' + (L.gateLabel(t) || t.limits) + ' |');
    });
    return rows.join('\n');
  };
  L.buildSetupPlan = function (typeId) {
    var type = L.VIDEO_TYPES.filter(function (v) { return v.id === typeId; })[0] || L.VIDEO_TYPES[0];
    var need = type.need.map(byId).filter(Boolean);
    var lines = [];
    lines.push('🎬 خطة إعداد أدوات فيديو GitHub — نوع الفيديو: ' + type.name);
    lines.push('قاعدة الأدلة (§٨): كل أداة «مش متأكد — لسه ما اتجربش» لحد ما اختبارها الصغير ينجح بدليل (ناتج/ملف/لقطة).');
    lines.push('');
    lines.push('٠) فحص البيئة الأول (قبل أي تثبيت):');
    lines.push('  python --version | pip --version | ffmpeg -version | node -v | nvidia-smi (لو فيه GPU)');
    lines.push('  لو أداة أساسية ناقصة أو الإصدار قديم: وقف واشرح قبل ما تكمّل.');
    lines.push('');
    lines.push('١) التثبيت — اللي تحتاجه بس لهذا النوع (' + need.length + ' أدوات):');
    need.forEach(function (t) { lines.push('  - ' + t.name + ': ' + t.install + (t.gate ? '  [' + L.gateLabel(t) + ']' : '')); });
    lines.push('');
    lines.push('٢) اختبار صغير حقيقي لكل أداة (نجاحه = دليل، غير كده الحالة «مش متأكد»):');
    need.forEach(function (t) { lines.push('  - ' + t.name + ': ' + t.test); });
    lines.push('');
    lines.push('٣) قواعد الوقوف:');
    L.STOP_RULES.forEach(function (r) { lines.push('  - ' + r); });
    lines.push('');
    lines.push('٤) خط الإنتاج بالترتيب مع البدائل:');
    L.PIPELINE.forEach(function (p) {
      lines.push('  ' + p.stage + ': ' + p.tools.map(function (id) { var t = byId(id); return t ? t.name : id; }).join(' + '));
      lines.push('     ' + p.fallback);
    });
    lines.push('');
    lines.push('٥) التوثيق لكل أداة بعد اختبارها: طريقة التثبيت | نتيجة الاختبار | مثال ناتج | الحدود.');
    lines.push('');
    lines.push('٦) جدول الحالة:');
    lines.push(L.buildStatusTable(need));
    return lines.join('\n');
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = L; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function copyText(t, btn) {
    try {
      var done = function () { if (btn) { var o = btn.textContent; btn.textContent = 'اتنسخ ✓'; setTimeout(function () { btn.textContent = o; }, 1200); } };
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done).catch(function () {}); return; }
      var ta = el('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta); done();
    } catch (e) {}
  }
  function chatSay(text) { try { if (typeof window.addMsg === 'function') { window.addMsg(text, 'bot'); return; } } catch (e) {} try { addMsg(text, 'bot'); } catch (e) {} }
  function prefillComposer(text) {
    var inp = document.getElementById('input');
    if (inp) { inp.value = text; inp.focus(); inp.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  function runEquiv(eq) {
    if (!eq) return;
    closePanel();
    if (eq.open === 'ta62' && typeof window.__ta62open === 'function') { window.__ta62open(); return; }
    if (eq.ask) prefillComposer(eq.ask);
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta67panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row');
  var h = el('h3', null, '🎬 أدوات فيديو GitHub — 17 أداة مفتوحة المصدر'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { closePanel(); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) closePanel(); });
  document.body.appendChild(wrap);
  function openPanel() { render(); wrap.style.display = 'flex'; }
  function closePanel() { wrap.style.display = 'none'; }

  var activeCat = 'all';
  function render() {
    body.textContent = '';
    var intro = el('div', null, 'حزمة prompts.osirix.online «أدوات GitHub لصناعة الفيديو»: تثبيت اللي تحتاجه بس من المصادر الرسمية، اختبار صغير لكل أداة، وخط إنتاج: صوت ← ترجمة ← صورة ← أنيميشن ← مونتاج نهائي. كل أداة «مش متأكد» لحد ما اختبارها ينجح بدليل (§٨).');
    intro.style.cssText = 'font-size:13px;line-height:1.7;margin-bottom:8px';
    body.appendChild(intro);
    var chips = el('div'); chips.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px';
    var all = [{ id: 'all', name: 'الكل (17)' }].concat(L.CATS);
    all.forEach(function (c) {
      var b = el('button', 'ta22btn' + (activeCat === c.id ? ' primary' : ''), c.name);
      b.onclick = function () { activeCat = c.id; render(); };
      chips.appendChild(b);
    });
    body.appendChild(chips);
    L.CATS.forEach(function (c) {
      if (activeCat !== 'all' && activeCat !== c.id) return;
      body.appendChild(el('h4', null, c.name));
      L.toolsByCat(c.id).forEach(function (t) {
        var card2 = el('div'); card2.style.cssText = 'border:1px solid var(--line,#2a3352);border-radius:12px;padding:10px;margin:6px 0';
        var title = el('div'); title.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap';
        title.appendChild(el('strong', null, t.name));
        var a = el('a', null, 'GitHub ↗'); a.href = t.gh; a.target = '_blank'; a.rel = 'noopener'; title.appendChild(a);
        if (t.gate) { var g = el('span', null, L.gateLabel(t)); g.style.cssText = 'font-size:12px;color:#ffb020'; title.appendChild(g); }
        card2.appendChild(title);
        card2.appendChild(el('div', null, t.does));
        var inst = el('div'); inst.style.cssText = 'direction:ltr;text-align:left;font-size:12px;margin-top:4px';
        inst.appendChild(el('code', null, t.install));
        var cp1 = el('button', 'ta22btn', 'نسخ التثبيت'); cp1.onclick = function () { copyText(t.install, cp1); };
        inst.appendChild(cp1); card2.appendChild(inst);
        var tst = el('div'); tst.style.cssText = 'direction:ltr;text-align:left;font-size:12px;margin-top:2px';
        tst.appendChild(el('code', null, t.test));
        var cp2 = el('button', 'ta22btn', 'نسخ الاختبار'); cp2.onclick = function () { copyText(t.test, cp2); };
        tst.appendChild(cp2); card2.appendChild(tst);
        card2.appendChild(el('div', null, 'الحدود: ' + t.limits));
        card2.appendChild(el('div', null, 'عند زيكو: ' + t.ziko));
        if (t.equiv) {
          var eb = el('button', 'ta22btn primary', t.equiv.label);
          eb.onclick = function () { runEquiv(t.equiv); };
          card2.appendChild(eb);
        }
        body.appendChild(card2);
      });
    });
    var planSec = el('div'); planSec.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:10px 0';
    planSec.appendChild(el('h4', null, '🧭 مولّد خطة الإعداد'));
    var sel = el('select', 'ta22btn');
    L.VIDEO_TYPES.forEach(function (v) { var o = el('option', null, v.name); o.value = v.id; sel.appendChild(o); });
    planSec.appendChild(sel);
    var out = el('div'); out.style.cssText = 'white-space:pre-wrap;font-size:12.5px;line-height:1.7;margin-top:8px;direction:rtl';
    var gen = el('button', 'ta22btn primary', 'طلّع خطة الإعداد');
    gen.onclick = function () { out.textContent = L.buildSetupPlan(sel.value); };
    var cp3 = el('button', 'ta22btn', 'نسخ الخطة');
    cp3.onclick = function () { copyText(out.textContent || L.buildSetupPlan(sel.value), cp3); };
    var snd = el('button', 'ta22btn', 'ابعت الخطة في الشات');
    snd.onclick = function () { chatSay(out.textContent || L.buildSetupPlan(sel.value)); closePanel(); };
    planSec.appendChild(gen); planSec.appendChild(cp3); planSec.appendChild(snd); planSec.appendChild(out);
    body.appendChild(planSec);
    var stopSec = el('div'); stopSec.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:10px 0';
    stopSec.appendChild(el('h4', null, '⛔ قواعد الوقوف'));
    L.STOP_RULES.forEach(function (r, i) { stopSec.appendChild(el('div', null, (i + 1) + '. ' + r)); });
    body.appendChild(stopSec);
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (drawer && !document.getElementById('ta67drawerSec')) {
      var sec = el('div'); sec.id = 'ta67drawerSec';
      sec.appendChild(el('strong', null, '🎬 أدوات فيديو GitHub'));
      var b = el('button', 'ta22btn', '🎬 أدوات فيديو GitHub — 17 أداة وخطة إعداد');
      b.onclick = function () { openPanel(); };
      sec.appendChild(b); drawer.appendChild(sec);
    }
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta67 = L;
  window.__ta67open = openPanel;
})();
