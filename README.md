# PYRUNE — أصداء العالم الأخير

لعبة منصّات عربية (RTL) لتعلّم Python. HTML + CSS + JavaScript (ES Modules) + Canvas 2D، بلا خادم خلفي.
المتاح الآن: **الفصل الأول** كاملاً (غرف CH1-R0…R6 + غرفة التدريب + معركة THE SENTINEL).

## التشغيل محلياً
ملفات ES Modules وطلبات `fetch` لا تعمل بالنقر المزدوج على `index.html`. استخدم أحد الخيارين:
- VS Code → إضافة **Live Server** → Open with Live Server على `index.html`.
- أو من الطرفية داخل المجلد: `python -m http.server 8000` ثم افتح `http://localhost:8000`.

## النشر على GitHub Pages
1. ارفع كل محتويات المجلد (بما فيها `.nojekyll`) إلى مستودع.
2. Settings → Pages → Source: `Deploy from a branch` → الفرع `main` والمجلد `/ (root)`.
3. سيعمل الرابط `https://USER.github.io/REPO/` مباشرة.

كل المسارات في الكود **نسبية** (تُحَل عبر `src/core/paths.js` بـ `import.meta.url`)، لذلك لا يهم اسم المستودع أو أنه في مجلد فرعي.
تنبيه: GitHub Pages **حسّاس لحالة الأحرف** (`Rune.js` ≠ `rune.js`)؛ أبقِ أسماء الملفات كما هي.

## التحكم
| الإجراء | لوحة المفاتيح | اللمس |
|---|---|---|
| حركة | A / D أو الأسهم | أزرار ◀ ▶ |
| قفز | Space أو W | زر القفز |
| ضرب | J / Z / K | زر الضرب |
| اندفاع | L / Shift / C | زر الاندفاع |
| تفاعل | E / F | زر «تفاعل» |
| اختراق الدرع | B | زر «اختراق الدرع» |
| تخطّي الحوار | Enter | زر «تخطّي» |
| إيقاف مؤقت | Esc / P | زر الإعدادات |

## هيكل المشروع
```
index.html            القائمة الرئيسية + حاوية اللعبة
content/              بيانات JSON (الفصول، الحوارات، الأسئلة، مهام الكود)
public/assets/audio/  التعليق الصوتي (mp3)
src/core/             game, audio (موسيقى وأصوات مولَّدة), input, saveManager, paths, dialogue
src/world/            محرك الحركة والغرف والرسم
src/combat/           THE SENTINEL
src/levels/           chapter1.js (الغرف والأحداث)
src/minigames/        محرر الكود، Bug Hunter، Flappy، Pipe Connect، Memory، Code Quiz
src/python/           مفسّر Python المصغّر + مترجم الأخطاء بالعربية
src/player/rune.js    رسم RUNE و ECHO
tools/                subtitle-editor.html
tests/                miniPython.test.mjs (npm test) + asset-viewer.html
```

## الصوت
كل الموسيقى والمؤثرات **مولَّدة بالكود** (WebAudio) بلا ملفات: موسيقى هادئة في القائمة والغرف، وموسيقى حماسية تتصاعد في المراحل الثلاث لمعركة الحارس. تبدأ بعد أول ضغطة (قيود المتصفحات). مستويات الموسيقى والمؤثرات والصوت قابلة للضبط من الإعدادات.

## ترجمة الحوارات (مهم)
نصوص الترجمة في `content/dialogues/ch1.json` **مسودة** (`"draft": true`) ما عدا سطراً واحداً؛ لأن الملفات الصوتية لم يُستمع إليها أثناء الكتابة.
افتح `tools/subtitle-editor.html` عبر الخادم المحلي، استمع لكل مقطع، صحّح النص والمتحدث، ثم صدّر الملف واستبدل به `ch1.json`.

## الاختبارات
`npm test` يشغّل 53 اختباراً لمفسّر Python (يحتاج Node فقط، بلا تثبيت حزم).

## محرّك Python
مفسّر JavaScript مصغّر يغطي نطاق الفصل الأول: print، المتغيرات، الأنواع، العمليات، f-string، `type()` وغيرها. أوامر if/for/while/def غير مدعومة بعد وتعطي رسالة عربية واضحة. الواجهة `runPython(code) → {ok, stdout, vars, error}` مصمَّمة ليسهل استبداله بـ Pyodide لاحقاً.
