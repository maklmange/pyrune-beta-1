// ==========================================================================
// نوافذ الدروس التفاعلية (Holographic Lessons) — شرح واضح ومنظم داخل اللعبة
// للمفاهيم الأساسية: المتغيرات، أنواع البيانات، العمليات الحسابية، وإيجاز الزعيم.
// ==========================================================================

import { h } from "./dom.js";
import { openModal } from "./modal.js";
import { audio } from "../core/audio.js";

const LESSONS = {
  vars: {
    title: "أرشيف المعماريين: المتغيرات (Variables)",
    icon: "editor",
    intro: "المتغير هو صندوق يحمل اسماً وتخزّن بداخله قيمة (رقم، نص، إلخ) لتستخدمها أو تغيّرها لاحقاً.",
    cards: [
      {
        head: "1) إنشاء متغير",
        body: "تُكتب الصيغة: اسم المتغير = القيمة. علامة = تعني «خزّن داخل»، وليس يساوي رياضياً.",
        code: 'hero = "RUNE"\npower = 10\nprint(hero)   # RUNE',
      },
      {
        head: "2) تغيير القيمة وإعادة الشحن",
        body: "يمكنك تحديث قيمة المتغير نفسه. بايثون يحسب اليمين أولاً ثم يحفظ النتيجة في اليسار.",
        code: "energy = 5\nenergy = energy + 5   # 10\nenergy += 2           # 12",
      },
      {
        head: "3) قواعد التسمية",
        body: "مسموح: حروف وأرقام و _ فقط. ممنوع: البدء برقم، المسافات، الشرطة -، أو كلمات محجوزة مثل class.",
        code: "player_hp = 100   # ✓ صحيح\n1player = 50      # ✗ خطأ",
      },
    ],
    footer: "نصيحة: اضغط «تشغيل» في المحرر القادم وشاهد قيم المتغيرات تظهر مباشرة في فاحص الذاكرة.",
  },
  types: {
    title: "أرشيف المعماريين: أنواع البيانات (Data Types)",
    icon: "shield",
    intro: "كل قيمة في بايثون لها نوع محدد. معرفة النوع هي مفتاح كسر دروع الحارس!",
    cards: [
      {
        head: "الأربعة الأساسية",
        body: "int للأعداد الصحيحة، float للعشرية، str للنصوص (بين اقتباس)، bool للمنطق (True/False).",
        code: 'lives = 3          # int\nratio = 0.5        # float\nname = "RUNE"      # str\nalive = True       # bool',
      },
      {
        head: "فحص النوع والتحويل",
        body: "الدالة type(x) تكشف نوع القيمة، و int() أو str() تحوّل بين الأنواع.",
        code: 'print(type(42))      # <class \'int\'>\nprint(type("42"))    # <class \'str\'>\nprint(int("25") + 5) # 30',
      },
      {
        head: "f-strings لدمج النصوص والمتغيرات",
        body: "ضع حرف f قبل علامة الاقتباس وأدخل المتغيرات داخل { }.",
        code: 'name = "RUNE"\nlvl = 1\nprint(f"{name}-LV{lvl}")  # RUNE-LV1',
      },
    ],
    footer: "تذكّر: أي شيء بين علامتي اقتباس هو نص str حتى لو كان رقماً!",
  },
  ops: {
    title: "أرشيف المعماريين: العمليات الحسابية وأولويتها",
    icon: "editor",
    intro: "بايثون ينفّذ العمليات بنفس ترتيب الرياضيات، مع ثلاث عمليات إضافية مهمّة.",
    cards: [
      {
        head: "العمليات الأساسية والإضافية",
        body: "// قسمة صحيحة (تُسقط الكسر)، % باقي القسمة، ** الأس. أما / فتعطي دائماً float.",
        code: "10 / 4    # 2.5 (float)\n15 // 4   # 3   (int)\n15 % 4    # 3   (الباقي)\n2 ** 3    # 8   (الأس)",
      },
      {
        head: "أولوية التنفيذ",
        body: "1) الأقواس ( )   2) الأس **   3) الضرب والقسمة   4) الجمع والطرح.",
        code: "2 + 3 * 4     # 14\n(2 + 3) * 4   # 20",
      },
      {
        head: "العمليات على النصوص",
        body: "الجمع + يدمج النصوص، والضرب * يكرّر النص.",
        code: '"PY" + "RUNE"  # "PYRUNE"\n"ab" * 3       # "ababab"',
      },
    ],
    footer: "استخدم % و ** لإصلاح مفاعل العمليات وفتح بوابة الحارس.",
  },
  boss_brief: {
    title: "تحذير تكتيكي: THE SENTINEL",
    icon: "boss",
    intro: "حارس الحقول الثنائية ليس شريراً؛ إنه يختبر جدارتك. في هذه النسخة المطوّرة أصبح أسرع وأخطر.",
    cards: [
      {
        head: "الهجمات الجديدة",
        body: "• اندفاع متسلسل (حتى 3 مرات في المرحلة 3).\n• قفزة سحق قد يتبعها اندفاع مفاجئ.\n• أمطار الشظايا (أشعة عمودية تلمع ثم تضرب الأرض).",
        code: "النصيحة: راقب الخطوط الحمراء\nواندفع (L / Shift) في اللحظة الأخيرة",
      },
      {
        head: "كسر الدرع (Breach — B)",
        body: "الدرع السماوي = int (عدد صحيح).\nالدرع الذهبي = str (نص بين اقتباس).\nاضغط B وعرّف pulse_key بالنوع الصحيح لكسْره وإضعافه.",
        code: 'pulse_key = 42     # للدرع السماوي (int)\npulse_key = "hi"   # للدرع الذهبي (str)',
      },
    ],
    footer: "لو سقطتَ في المعركة تُفتح غرفة التدريب بجانب Bench #2 لتتقن تفادي كل حركة.",
  },
};

export async function showLesson(id) {
  const data = LESSONS[id];
  if (!data) return;
  audio.sfx("hint");
  const m = openModal({ title: data.title, icon: data.icon, wide: true, cls: "mg-lesson" });
  const cards = h("div", { class: "lesson-grid" },
    data.cards.map((c) =>
      h("div", { class: "lesson-card" },
        h("h4", { class: "lesson-head" }, c.head),
        h("p", { class: "lesson-body" }, c.body),
        h("pre", { class: "lesson-code", dir: "ltr" }, c.code))));
  const okBtn = h("button", { type: "button", class: "mg-btn primary", onclick: () => { audio.sfx("confirm"); m.close(true); } }, "فهمت — متابعة");
  m.body.append(
    h("p", { class: "ed-brief" }, data.intro),
    cards,
    h("p", { class: "lesson-foot" }, data.footer),
    h("div", { class: "ed-actions" }, okBtn));
  await m.result;
}
