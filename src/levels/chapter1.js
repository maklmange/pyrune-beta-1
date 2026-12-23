// ==========================================================================
// الفصل 1 (v2) — Awakening: إعادة تصميم وتوسيع شامل لمنهج بايثون (8 فصول)
//   CH1-R1 بئر الاستيقاظ          (Intro + التعليقات #)
//   CH1-R2 ردهة المصباح           (print + Bug Hunter اختياري)
//   CH1-R3 مختبر المتغيرات ✨      (درس المتغيرات + var_forge + var_update + Memory)
//   CH1-R4 مقعد #1 (Bench #1)     (نقطة حفظ واستراحة)
//   CH1-R5 سهل البوابات والأنواع  (درس الأنواع + Flappy + type_bridge + fstring_gate)
//   CH1-R6 محطة الأنابيب والعمليات(درس العمليات + Pipes + op_reactor + Quiz + Bug Hunter)
//   CH1-R7 مقعد #2 وبوابة الساحة  (Bench #2 + تحذير تكتيكي + غرفة التدريب)
//   CH1-R8 ساحة THE SENTINEL + NULL
//   CH1-TR غرفة تدريب الزعيم      (dash / wave / meteor / shield / flappy / memory)
// ==========================================================================

import { audio } from "../core/audio.js";
import { say } from "../core/dialogue.js";
import { patchSave, loadSave } from "../core/saveManager.js";
import { diffConfig } from "../core/difficulty.js";
import { runCodeTask } from "../minigames/codeEditor.js";
import { runBugHunter } from "../minigames/bugHunter.js";
import { runFlappy } from "../minigames/flappy.js";
import { runPipeConnect } from "../minigames/pipeConnect.js";
import { runMemoryCode } from "../minigames/memoryCode.js";
import { runCodeQuiz, shieldQuestion } from "../minigames/codeQuiz.js";
import { showLesson } from "../ui/lessonModal.js";
import { Sentinel } from "../combat/sentinel.js";
import { runNullEncounter } from "../combat/nullEncounter.js";
import { sleep } from "../ui/dom.js";

const ARENA_L = 800;
const ARENA_R = 1650;

const T = (id, x, o = {}) => ({ id, x, kind: "terminal", range: 46, ...o });

export const rooms = {
  // ------------------------------------------------------------------ R1: بئر الاستيقاظ
  ch1_r1: (w) => ({
    code: "CH1-R1", name: "The Forgotten Terminal", area: "المحطة المنسية — بئر الاستيقاظ",
    width: 1120, theme: "terminal", music: "terminal", dark: 0.92, darkRadius: 125, seed: 11,
    solids: [{ x: 730, y: 268, w: 62, h: 32 }],
    spawns: { default: { x: 140 }, right: { x: 1050, face: -1 } },
    exits: { right: { to: "ch1_r2", spawn: "left", when: () => w.flag("r1_intro_done") } },
    props: [
      { type: "pod", x: 120 }, { type: "cables", x: 300, h: 150 }, { type: "cables", x: 640, h: 190, n: 4 },
      { type: "monitor", x: 470 }, { type: "pillar", x: 880, w: 34, h: 240 }, { type: "cables", x: 960, h: 120 },
      { type: "rubble", x: 761, w: 70, h: 32 }, { type: "pillar", x: 40, w: 30, h: 200 },
    ],
    interactables: [
      { id: "inscr", x: 540, kind: "inscription", label: "اقرأ النقش", range: 50, glowR: 90 },
    ],
  }),

  // ------------------------------------------------------------------ R2: ردهة المصباح
  ch1_r2: (w) => ({
    code: "CH1-R2", name: "ردهة المصباح المنطفئ", area: "المحطة المنسية — ردهة المصباح",
    width: 1280, theme: "terminal", music: "terminal", seed: 23,
    get dark() { return w.flag("terminal_lamp_lit") ? 0.28 : 0.88; },
    darkRadius: 155,
    solids: [{ id: "lampgate", x: 1100, y: 110, w: 18, h: 190, gate: true, unless: "terminal_lamp_lit" }],
    platforms: [{ x: 250, y: 238, w: 90 }, { x: 390, y: 190, w: 90 }, { x: 780, y: 232, w: 110 }],
    spawns: { default: { x: 100 }, left: { x: 60 }, right: { x: 1220, face: -1 } },
    exits: { left: { to: "ch1_r1", spawn: "right" }, right: { to: "ch1_r3", spawn: "left" } },
    props: [
      { type: "pillar", x: 160, w: 28, h: 220 }, { type: "cables", x: 330, h: 120 },
      { type: "banner", x: 880, h: 70, text: "#" }, { type: "banner", x: 680, h: 66, text: "print" },
      { type: "monitor", x: 720 }, { type: "pillar", x: 1040, w: 30, h: 250 }, { type: "crystal", x: 440, y: 190 },
    ],
    interactables: [
      { id: "lamp", x: 560, kind: "lamp", label: "أيقظ المصباح", range: 60, labelY: 150, lit: () => w.flag("terminal_lamp_lit") },
      T("bh_print", 840, { label: "تدريب: اصطد الخطأ", glyph: "!", color: "#f59e0b", done: () => w.flag("r2_bh_done") }),
    ],
  }),

  // ------------------------------------------------------------------ R3: مختبر المتغيرات ✨
  ch1_r3: (w) => ({
    code: "CH1-R3", name: "مختبر المتغيرات (Variables Vault)", area: "المحطة المنسية — مختبر المتغيرات",
    width: 1560, theme: "fields", music: "terminal", seed: 29,
    solids: [
      { id: "vargate1", x: 720, y: 110, w: 18, h: 190, gate: true, unless: "var_forge_done" },
      { id: "vargate2", x: 1380, y: 110, w: 18, h: 190, gate: true, unless: "var_update_done" },
    ],
    platforms: [{ x: 360, y: 230, w: 96 }, { x: 960, y: 226, w: 100 }, { x: 1140, y: 192, w: 96 }],
    spawns: { default: { x: 90 }, left: { x: 60 }, right: { x: 1500, face: -1 } },
    exits: { left: { to: "ch1_r2", spawn: "right" }, right: { to: "ch1_r4", spawn: "left" } },
    props: [
      { type: "banner", x: 180, h: 72, text: "x = 5" }, { type: "banner", x: 520, h: 68, text: "hero" },
      { type: "banner", x: 900, h: 70, text: "+=" }, { type: "banner", x: 1220, h: 68, text: "energy" },
      { type: "monitor", x: 250 }, { type: "crystal", x: 400, y: 230, color: "#5ee7ff" },
      { type: "crystal", x: 1185, y: 192, color: "#34d399" }, { type: "hexfloor", x: 460, n: 5 },
      { type: "pillar", x: 670, w: 28, h: 240 }, { type: "pillar", x: 1330, w: 28, h: 240 },
    ],
    interactables: [
      T("var_lesson", 230, { label: "شرح المتغيرات", glyph: "var", color: "#5ee7ff", done: () => w.flag("var_lesson_seen"), glowR: 95 }),
      T("var_forge", 520, { label: "تحدي: تعريف المتغيرات", glyph: "=", color: "#34d399", done: () => w.flag("var_forge_done"), glowR: 95 }),
      T("mem_var", 880, { label: "اختياري: Memory Code", glyph: "[]", color: "#fbbf24", done: () => w.flag("r3_mem_done") }),
      T("var_update", 1120, { label: "تحدي: تحديث المتغير", glyph: "+=", color: "#a78bfa", done: () => w.flag("var_update_done"), glowR: 95 }),
    ],
  }),

  // ------------------------------------------------------------------ R4: مقعد #1
  ch1_r4: (w) => ({
    code: "CH1-R4", name: "مقعد المحطة المنسية (Bench #1)", area: "المحطة المنسية — Bench #1",
    width: 720, theme: "bench", music: "bench", seed: 31,
    spawns: { default: { x: 90 }, left: { x: 60 }, right: { x: 650, face: -1 }, bench: { x: 360 } },
    exits: { left: { to: "ch1_r3", spawn: "right" }, right: { to: "ch1_r5", spawn: "left" } },
    props: [
      { type: "pillar", x: 120, w: 28, h: 210 }, { type: "pillar", x: 600, w: 28, h: 210 },
      { type: "bench", x: 360 }, { type: "banner", x: 230, h: 60, text: "SAVE" }, { type: "crystal", x: 480, color: "#fbbf24" },
    ],
    interactables: [{ id: "bench", x: 360, kind: "none", label: "استراحة وحفظ", range: 54, color: "#fbbf24", labelY: 232 }],
  }),

  // ------------------------------------------------------------------ R5: سهل البوابات والأنواع
  ch1_r5: (w) => ({
    code: "CH1-R5", name: "The Binary Fields — بوابات الأنواع", area: "الحقول الثنائية",
    width: 1850, theme: "fields", music: "fields", seed: 41,
    solids: [
      { id: "fieldgate1", x: 920, y: 110, w: 18, h: 190, gate: true, unless: "fields_gate_open" },
      { id: "fieldgate2", x: 1640, y: 110, w: 18, h: 190, gate: true, unless: "type_bridge_done" },
    ],
    platforms: [{ x: 660, y: 236, w: 100 }, { x: 1120, y: 228, w: 100 }, { x: 1320, y: 194, w: 100 }],
    spawns: { default: { x: 90 }, left: { x: 60 }, right: { x: 1790, face: -1 } },
    exits: { left: { to: "ch1_r4", spawn: "right" }, right: { to: "ch1_r6", spawn: "left" } },
    props: [
      { type: "banner", x: 200, h: 70, text: "int" }, { type: "banner", x: 280, h: 70, text: "str" },
      { type: "banner", x: 560, h: 70, text: "float" }, { type: "banner", x: 640, h: 70, text: "bool" },
      { type: "crystal", x: 1165, y: 228, color: "#a78bfa" }, { type: "crystal", x: 1370, y: 194, color: "#5ee7ff" },
      { type: "pillar", x: 870, w: 30, h: 230 }, { type: "pillar", x: 1580, w: 30, h: 230 }, { type: "hexfloor", x: 380, n: 5 },
    ],
    interactables: [
      T("types_lesson", 230, { label: "شرح الأنواع", glyph: "type", color: "#5ee7ff", done: () => w.flag("types_lesson_seen"), glowR: 95 }),
      T("flappy", 480, { label: "بوابات الأنواع", glyph: "int", color: "#a78bfa", done: () => w.flag("fields_gate_open"), glowR: 90 }),
      T("type_bridge", 1160, { label: "تحدي: جسر الأنواع", glyph: "bool", color: "#34d399", done: () => w.flag("type_bridge_done"), glowR: 95 }),
      T("fstring_gate", 1420, { label: "اختياري: f-strings", glyph: 'f""', color: "#fbbf24", done: () => w.flag("fstring_done") }),
    ],
  }),

  // ------------------------------------------------------------------ R6: محطة الأنابيب والعمليات
  ch1_r6: (w) => ({
    code: "CH1-R6", name: "محطة الأنابيب والعمليات", area: "محطة الأنابيب",
    width: 1700, theme: "pipes", music: "pipes", seed: 53,
    solids: [
      { id: "pipegate", x: 960, y: 110, w: 18, h: 190, gate: true, unless: "pipes_done" },
      { id: "opgate", x: 1490, y: 110, w: 18, h: 190, gate: true, unless: "op_reactor_done" },
    ],
    platforms: [{ x: 640, y: 232, w: 100 }, { x: 1140, y: 224, w: 100 }],
    spawns: { default: { x: 90 }, left: { x: 60 }, right: { x: 1640, face: -1 } },
    exits: { left: { to: "ch1_r5", spawn: "right" }, right: { to: "ch1_r7", spawn: "left" } },
    props: [
      { type: "pipe", x: 300, y: 130, w: 340, h: 0 }, { type: "pipe", x: 900, y: 150, w: 400, h: 0 },
      { type: "steam", x: 180 }, { type: "steam", x: 1040 }, { type: "pillar", x: 420, w: 26, h: 230 },
      { type: "banner", x: 1220, h: 68, text: "// %" }, { type: "pillar", x: 1430, w: 26, h: 230 },
    ],
    interactables: [
      T("ops_lesson", 200, { label: "شرح العمليات", glyph: "**", color: "#5ee7ff", done: () => w.flag("ops_lesson_seen") }),
      T("quizc", 380, { label: "اختياري: Code Quiz (+درع)", glyph: "?", color: "#fbbf24", done: () => w.flag("r6_quiz_done") }),
      T("pipes", 600, { label: "وصّل الأنابيب", glyph: "~", color: "#34d399", done: () => w.flag("pipes_done"), glowR: 90 }),
      T("op_reactor", 1180, { label: "تحدي: مفاعل العمليات", glyph: "%", color: "#a78bfa", done: () => w.flag("op_reactor_done"), glowR: 95 }),
      T("bh_types", 1360, { label: "اختياري: Bug Hunter", glyph: "!", color: "#f59e0b", done: () => w.flag("r6_bh_done") }),
    ],
  }),

  // ------------------------------------------------------------------ R7: مقعد #2 + غرفة ما قبل الزعيم
  ch1_r7: (w) => ({
    code: "CH1-R7", name: "Bench #2 — أعتاب الحارس", area: "الحقول الثنائية — Bench #2",
    width: 900, theme: "bench", music: "bench", seed: 61,
    spawns: { default: { x: 90 }, left: { x: 60 }, right: { x: 820, face: -1 }, bench: { x: 260 }, back: { x: 460 } },
    exits: { left: { to: "ch1_r6", spawn: "right" }, right: { to: "ch1_r8", spawn: "left" } },
    props: [
      { type: "bench", x: 260 }, { type: "banner", x: 150, h: 60, text: "SAVE" },
      { type: "pillar", x: 580, w: 30, h: 240 }, { type: "crystal", x: 700, color: "#f43f5e" },
    ],
    interactables: [
      { id: "bench2", x: 260, kind: "none", label: "استراحة وحفظ", range: 54, color: "#fbbf24", labelY: 232 },
      { id: "trdoor", x: 460, kind: "door", label: "غرفة التدريب", range: 46, color: "#5ee7ff", hidden: () => !w.flag("sentinel_training_unlocked"), glowR: 100 },
      T("boss_brief", 660, { label: "إيجاز تكتيكي: الحارس", glyph: "!", color: "#f43f5e", glowR: 95 }),
    ],
  }),

  // ------------------------------------------------------------------ R8: ساحة THE SENTINEL + NULL
  ch1_r8: (w) => ({
    code: "CH1-R8", name: "ساحة THE SENTINEL", area: "الحقول الثنائية — ساحة الحارس",
    width: 1700, theme: "arena", music: "bench", seed: 67,
    solids: [{ id: "arenawall", x: ARENA_L - 30, y: -200, w: 30, h: 700, when: () => Boolean(w.arenaLocked) }],
    platforms: [{ x: 930, y: 222, w: 110 }, { x: 1200, y: 185, w: 95 }, { x: 1400, y: 222, w: 110 }],
    spawns: { default: { x: 90 }, left: { x: 60 }, right: { x: 1650 } },
    exits: { left: { to: "ch1_r7", spawn: "right", when: () => !w.arenaLocked } },
    props: [
      { type: "pillar", x: 560, w: 32, h: 250 }, { type: "pillar", x: 740, w: 32, h: 250 },
      { type: "hexfloor", x: 880, n: 15 },
      ...(w.flag("sentinel_defeated") ? [{ type: "statue", x: 1250 }] : []),
    ],
    interactables: [
      { id: "ch2gate", x: 1600, kind: "door", label: "البوابة نحو الفصل 2", range: 50, color: "#fbbf24", hidden: () => !w.flag("sentinel_defeated"), glowR: 120 },
    ],
  }),

  // ------------------------------------------------------------------ TR: غرفة التدريب
  ch1_tr: (w) => ({
    code: "CH1-TR", name: "غرفة تدريب الزعيم", area: "غرفة التدريب",
    width: 1220, theme: "training", music: "fields", seed: 79,
    spawns: { default: { x: 120 }, left: { x: 120 } },
    props: [
      { type: "hexfloor", x: 660, n: 10 }, { type: "pillar", x: 620, w: 28, h: 230 }, { type: "banner", x: 520, h: 64, text: "TRAIN" },
    ],
    interactables: [
      { id: "tr_return", x: 80, kind: "door", label: "العودة للمعركة", range: 46, color: "#fbbf24", glowR: 100 },
      T("drill_dash", 170, { label: "تمرين الاندفاع", glyph: ">>", color: "#fb923c", done: () => w.flag("tr_dash_done") }),
      T("drill_wave", 250, { label: "تمرين الموجات", glyph: "~~", color: "#fb923c", done: () => w.flag("tr_wave_done") }),
      T("drill_meteor", 330, { label: "تمرين الشظايا", glyph: "▼", color: "#f43f5e", done: () => w.flag("tr_meteor_done") }),
      T("drill_shield", 410, { label: "تمرين الدرع", glyph: "int", color: "#5ee7ff", done: () => w.flag("tr_shield_done") }),
      T("tr_flappy", 490, { label: "Flappy Challenge", glyph: "^", color: "#a78bfa" }),
      T("tr_memory", 570, { label: "Memory Code", glyph: "[]", color: "#34d399" }),
    ],
  }),
};

// ---------------------------------------------------------------------------
// الدخول إلى الغرف
// ---------------------------------------------------------------------------
export async function onEnter(id, w) {
  const g = w.game;
  if (id === "ch1_r1" && !w.flag("r1_intro_done")) {
    w.locked = true;
    w.echo.x = w.player.x + 520; w.echo.y = w.player.y - 90;
    await sleep(900);
    await g.fade(0, 1400);
    await say("rune_01");
    await sleep(250);
    await say("echo_01");
    g.hud.toast(g.isTouch ? "استخدم الأزرار: ◀ ▶ للحركة، ⤒ للقفز" : "A / D للحركة · Space للقفز · E للتفاعل · كليك شمال/J للضرب · Shift/L للاندفاع", 6000);
    await say("echo_02");
    w.setFlag("r1_intro_done");
    w.locked = false;
  }
  if (id === "ch1_r3" && !w.flag("r3_enter_tip")) {
    w.setFlag("r3_enter_tip");
    g.hud.toast("مختبر المتغيرات: ابدأ بقراءة «شرح المتغيرات» ثم افتح البوابتين.", 4800);
  }
  if (id === "ch1_r7" && !w.flag("r7_echo_intro")) {
    w.setFlag("r7_echo_intro");
    await sleep(800);
    await say("echo_05");
  }
}

export function onTick(w) {
  if (w.room.id === "ch1_r8" && !w.arenaLocked && !w.flag("sentinel_defeated") && !w.bossRunning && w.player.x > ARENA_L + 90 && !w.locked && !w.transitioning) {
    startBossFight(w);
  }
}

// ---------------------------------------------------------------------------
// التفاعلات
// ---------------------------------------------------------------------------
export async function onInteract(id, w) {
  const g = w.game;
  const diff = w.difficulty;
  const cfg = diffConfig(diff);

  switch (id) {
    case "inscr":
      g.hud.toast("نقش قديم: «ما لا يُكتب لا يُنفَّذ.» — The Architects", 4200);
      break;

    case "lamp": {
      if (w.flag("terminal_lamp_lit")) { g.hud.toast("المصباح مضاء ويضيء الطريق.", 2000); break; }
      if (!w.flag("lamp_echo_told")) { w.setFlag("lamp_echo_told"); say("echo_03"); }
      let res = await runCodeTask("lamp", { difficulty: diff, allowAlt: true });
      if (res.alt) res = await runBugHunter({ rounds: 2, firstId: "b_print" });
      if (res.success) {
        audio.sfx("lampOn");
        w.setFlag("terminal_lamp_lit");
        await sleep(700);
        audio.sfx("gateOpen");
        w.addShake(3, 0.6);
        await say("rune_02");
      }
      break;
    }

    case "bh_print": {
      if (w.flag("r2_bh_done")) { g.hud.toast("أنهيتَ تدريب صائد الأخطاء.", 1600); break; }
      const r = await runBugHunter({ rounds: 3, firstId: "b_print" });
      if (r.success) { w.setFlag("r2_bh_done"); audio.sfx("pickup"); g.hud.toast("أداء ممتاز! أنت جاهز لمختبر المتغيرات.", 2600); }
      break;
    }

    case "var_lesson":
      await showLesson("vars");
      w.setFlag("var_lesson_seen");
      break;

    case "var_forge": {
      if (w.flag("var_forge_done")) { g.hud.toast("البوابة الأولى مفتوحة.", 1600); break; }
      let res = await runCodeTask("var_forge", { difficulty: diff, allowAlt: true });
      if (res.alt) res = await runBugHunter({ rounds: 2, firstId: "b_var" });
      if (res.success) {
        w.setFlag("var_forge_done");
        audio.sfx("gateOpen");
        w.addShake(3, 0.5);
        g.hud.toast("انفتحت البوابة الأولى — أحسنت في تعريف المتغيرات!", 2800);
      }
      break;
    }

    case "var_update": {
      if (w.flag("var_update_done")) { g.hud.toast("مخرج مختبر المتغيرات مفتوح.", 1600); break; }
      let res = await runCodeTask("var_update", { difficulty: diff, allowAlt: true });
      if (res.alt) res = await runBugHunter({ rounds: 2, firstId: "b_update" });
      if (res.success) {
        w.setFlag("var_update_done");
        audio.sfx("gateOpen");
        w.addShake(3, 0.5);
        g.hud.toast("ممتاز! تعلّمتَ تحديث قيم المتغيرات — انفتح الطريق إلى المقعد.", 3000);
      }
      break;
    }

    case "mem_var": {
      if (w.flag("r3_mem_done")) { g.hud.toast("أنهيتَ Memory Code هنا بالفعل.", 1600); break; }
      const r = await runMemoryCode({ difficulty: diff });
      if (r.success) { w.setFlag("r3_mem_done"); audio.sfx("pickup"); g.hud.toast("ذاكرة برمجية حادة!", 2200); }
      break;
    }

    case "bench":
    case "bench2": {
      await rest(w, id === "bench" ? "ch1_r4" : "ch1_r7");
      if (id === "bench" && !w.flag("bench1_intro")) { w.setFlag("bench1_intro"); await say("echo_04"); }
      break;
    }

    case "types_lesson":
      await showLesson("types");
      w.setFlag("types_lesson_seen");
      break;

    case "flappy": {
      if (w.flag("fields_gate_open")) { g.hud.toast("بوابة الأنواع مفتوحة.", 1600); break; }
      const r = await runFlappy({ difficulty: diff });
      if (r.success) { w.setFlag("fields_gate_open"); audio.sfx("gateOpen"); w.addShake(3, 0.5); g.hud.toast("انفتحت البوابة!", 2200); }
      break;
    }

    case "type_bridge": {
      if (w.flag("type_bridge_done")) { g.hud.toast("جسر الأنواع مفتوح.", 1600); break; }
      let res = await runCodeTask("type_bridge", { difficulty: diff, allowAlt: true });
      if (res.alt) res = await runCodeQuiz({ count: 3, tags: ["type"], need: 2, difficulty: diff, title: "اختبار الأنواع" });
      if (res.success) {
        w.setFlag("type_bridge_done");
        audio.sfx("gateOpen");
        w.addShake(3, 0.5);
        g.hud.toast("أتقنتَ int و float و bool — انفتح الطريق لمحطة الأنابيب!", 3000);
      }
      break;
    }

    case "fstring_gate": {
      if (w.flag("fstring_done")) { g.hud.toast("أنهيتَ تحدي f-strings!", 1600); break; }
      const res = await runCodeTask("fstring_gate", { difficulty: diff, allowAlt: true });
      if (res.success) { w.setFlag("fstring_done"); audio.sfx("pickup"); g.hud.toast("إتقان تنسيق النصوص بـ f-string!", 2600); }
      break;
    }

    case "ops_lesson":
      await showLesson("ops");
      w.setFlag("ops_lesson_seen");
      break;

    case "pipes": {
      if (w.flag("pipes_done")) { g.hud.toast("الطاقة تصل إلى المفاعل.", 1600); break; }
      const r = await runPipeConnect({ difficulty: diff });
      if (r.success) { w.setFlag("pipes_done"); audio.sfx("gateOpen"); w.addShake(3, 0.5); g.hud.toast("وصلت الطاقة — أصلح مفاعل العمليات!", 3000); }
      break;
    }

    case "op_reactor": {
      if (w.flag("op_reactor_done")) { g.hud.toast("مفاعل العمليات يعمل بكفاءة.", 1600); break; }
      let res = await runCodeTask("op_reactor", { difficulty: diff, allowAlt: true });
      if (res.alt) res = await runCodeQuiz({ count: 4, tags: ["op"], need: 3, difficulty: diff, title: "اختبار العمليات" });
      if (res.success) {
        w.setFlag("op_reactor_done");
        audio.sfx("gateOpen");
        w.addShake(4, 0.55);
        g.hud.toast("يعمل المفاعل! انفتح الطريق إلى ساحة الحارس.", 3200);
      }
      break;
    }

    case "quizc": {
      if (w.flag("r6_quiz_done")) { g.hud.toast("أنجزتَ هذا التحدي بالفعل.", 1600); break; }
      const r = await runCodeQuiz({ count: 5, tags: ["io", "op", "print", "var", "type"], need: 4, difficulty: diff, title: "Code Quiz — تحدي الفصل الأول الشامل" });
      if (r.success) {
        w.setFlag("r6_quiz_done");
        const s = loadSave();
        const next = Math.min(5, (s?.maxShields || 3) + 1);
        patchSave({ maxShields: next });
        w.player.maxShields = next;
        w.player.shields = next;
        audio.sfx("pickup");
        g.hud.toast("مكافأة: درع نبض إضافي!", 3200);
      }
      break;
    }

    case "bh_types": {
      if (w.flag("r6_bh_done")) { g.hud.toast("أنجزتَ جولة Bug Hunter.", 1600); break; }
      const r = await runBugHunter({ rounds: 4, firstId: "b_bool" });
      if (r.success) { w.setFlag("r6_bh_done"); audio.sfx("pickup"); g.hud.toast("أحسنت في اصطياد الأخطاء!", 2400); }
      break;
    }

    case "boss_brief":
      await showLesson("boss_brief");
      break;

    case "trdoor":
      await w.goTo("ch1_tr", "default");
      break;

    case "tr_return": {
      w.entities = [];
      w.heal();
      await w.goTo("ch1_r7", "back");
      g.hud.toast("عدتَ إلى Bench #2 بكامل دروع النبض.", 2800);
      break;
    }

    case "drill_dash": await startDrill(w, "dash"); break;
    case "drill_wave": await startDrill(w, "wave"); break;
    case "drill_meteor": await startDrill(w, "meteor"); break;
    case "drill_shield": {
      const qs = ["cyan", "gold", "gold", "cyan"].map(shieldQuestion);
      const r = await runCodeQuiz({ questions: qs, need: 4, difficulty: diff, title: "تمرين كسر الدرع" });
      if (r.success) { w.setFlag("tr_shield_done"); g.hud.toast("ممتاز! تميّز الآن الدرع السماوي (int) من الذهبي (str).", 3200); }
      break;
    }
    case "tr_flappy": { await runFlappy({ difficulty: diff, rounds: 3 }); break; }
    case "tr_memory": { await runMemoryCode({ difficulty: diff }); break; }

    case "ch2gate":
      await g.endOfChapter();
      break;
    default: break;
  }
  void cfg;
}

async function rest(w, roomId) {
  const g = w.game;
  const p = w.player;
  p.sitting = true;
  w.locked = true;
  audio.sfx("bench");
  w.heal();
  patchSave({ benchRoom: roomId, benchSpawn: "bench", currentArea: w.room.area });
  w.spawnParts(p.x, p.y - 30, 16, "#fbbf24", { speed: 60, life: 1.2, size: 2.5, up: 80 });
  g.hud.toast("تم الحفظ · بردت الحرارة · شُحنت الدروع", 3000);
  await sleep(1400);
  p.sitting = false;
  w.locked = false;
}

// ---------------------------------------------------------------------------
// التدريب
// ---------------------------------------------------------------------------
async function startDrill(w, kind) {
  const g = w.game;
  const flag = kind === "dash" ? "tr_dash_done" : kind === "wave" ? "tr_wave_done" : "tr_meteor_done";
  w.entities = [];
  w.drillActive = kind;
  const total = 6;
  const msg = kind === "dash"
    ? `تفادَ ${total} اندفاعات (اقفز فوق النصل أو اندفع عبره).`
    : kind === "wave"
      ? `اقفز فوق ${total} موجات أرضية متتالية.`
      : `تفادَ ${total} شظايا عمودية قبل نزولها!`;
  g.hud.toast(msg, 4500);
  const boss = new Sentinel(w, {
    x: 1020, arenaL: 660, arenaR: 1160, drill: kind, need: total,
    onProgress: (n) => g.hud.toast(`${n} / ${total}`, 1200),
    onDone: () => {
      w.setFlag(flag);
      audio.sfx("success");
      g.hud.toast("أتقنتَ التمرين!", 2600);
      w.drillActive = null;
      setTimeout(() => { w.entities = w.entities.filter((e) => !(e instanceof Sentinel)); }, 700);
    },
  });
  boss.visible = true;
  w.entities.push(boss);
  boss.begin();
}

// ---------------------------------------------------------------------------
// معركة الزعيم + NULL
// ---------------------------------------------------------------------------
export async function startBossFight(w) {
  const g = w.game;
  w.bossRunning = true;
  w.arenaLocked = true;
  w.locked = true;
  w.player.vx = 0;
  w.camLock = { min: ARENA_L - 40, max: ARENA_R - 600 };
  audio.playMusic("tension", { fade: 1.5 });
  audio.sfx("gateOpen");
  w.addShake(4, 0.6);
  const boss = new Sentinel(w, { x: ARENA_R - 140, arenaL: ARENA_L, arenaR: ARENA_R });
  boss.visible = true;
  boss.facing = -1;
  w.entities.push(boss);
  g.boss = boss;
  g.hud.toast("THE SENTINEL", 2500);
  await sleep(700);
  audio.sfx("roar");
  await say("sentinel_01");
  w.locked = false;
  audio.playMusic("boss1", { fade: 0.4 });
  boss.begin();
}

export function resetBossState(w) {
  w.arenaLocked = false;
  w.bossRunning = false;
  w.camLock = null;
  if (w.game.boss?.clearTimers) w.game.boss.clearTimers();
  w.game.boss = null;
  w.game.hud.setBoss(null);
  w.game.breachBtn.hidden = true;
}

export async function playBossVO(n) {
  say(n === 2 ? "sentinel_02" : "sentinel_03");
}

export async function onBossDefeated(w) {
  const g = w.game;
  w.setFlag("sentinel_defeated");
  const s = loadSave();
  patchSave({ defeatedBosses: [...new Set([...(s?.defeatedBosses || []), "sentinel"])] });
  w.entities = w.entities.filter((e) => !(e instanceof Sentinel));
  w.room.props.push({ type: "statue", x: 1250 });
  g.hud.setBoss(null);
  g.boss = null;
  audio.playMusic("victory", { fade: 0.8 });
  audio.sfx("success");

  // قتال NULL المقصود بعد هزيمة THE SENTINEL
  await sleep(900);
  await runNullEncounter(w, { arenaL: ARENA_L, arenaR: ARENA_R });

  w.arenaLocked = false;
  w.bossRunning = false;
  w.camLock = null;
  w.locked = false;
  g.hud.toast("هزمتَ THE SENTINEL — انفتح الطريق نحو الفصل 2", 4500);
}