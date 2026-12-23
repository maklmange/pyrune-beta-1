import { mountIcons, getIcon } from "./ui/icons.js";
import { drawRune, drawEcho } from "./player/rune.js";
import { Game } from "./core/game.js";
import { audio } from "./core/audio.js";
import { fetchJSON, contentUrl } from "./core/paths.js";
import { loadSave, getSettings, saveSettings } from "./core/saveManager.js";
import { runFlappy } from "./minigames/flappy.js";
import { runBugHunter } from "./minigames/bugHunter.js";
import { runPipeConnect } from "./minigames/pipeConnect.js";
import { runMemoryCode } from "./minigames/memoryCode.js";
import { runCodeQuiz } from "./minigames/codeQuiz.js";
import { runCodeTask } from "./minigames/codeEditor.js";
import { DIFFICULTIES } from "./core/difficulty.js";

const el = {
  continueBtn: document.getElementById("continueBtn"),
  continueSub: document.getElementById("continueSub"),
  saveChipText: document.getElementById("saveChipText"),
  dialogBackdrop: document.getElementById("dialogBackdrop"),
  dialogTitle: document.getElementById("dialogTitle"),
  dialogContent: document.getElementById("dialogContent"),
  dialogClose: document.getElementById("dialogClose"),
  particles: document.getElementById("particles"),
};

// الفصول تُحمَّل من content/chapters.json (وهذه نسخة احتياطية)
let chapters = [
  { id: 1, name: "المحطة المنسية", description: "استيقظ في عالم لا يتذكر ماضيه.", playable: true },
  { id: 2, name: "الحقول الثنائية", description: "اكتشف أسرار المتغيرات وأنواع البيانات." },
  { id: 3, name: "الطريق المحطم", description: "تعلم اتخاذ القرارات باستخدام الشروط." },
  { id: 4, name: "المصنع الأبدي", description: "واجه أسرار الحلقات والتكرار." },
  { id: 5, name: "الغابة الحية", description: "اكتشف عالم النصوص والقوائم." },
  { id: 6, name: "الأرشيف الغارق", description: "ابحث عن أسرار هياكل البيانات." },
  { id: 7, name: "مدينة التروس", description: "اكتشف قوة الدوال." },
];
fetchJSON(contentUrl("chapters.json")).then((c) => { chapters = c; }).catch(() => {});

const game = new Game();
window.__pyrune = { game, audio }; // للاختبار والتطوير

function refreshContinue() {
  const save = loadSave();
  const active = Boolean(save && save.hasStarted);
  el.continueBtn.disabled = !active;
  el.continueSub.textContent = active
    ? `الفصل ${save.currentChapter} · ${save.currentArea}`
    : "لا توجد رحلة محفوظة";
  if (el.saveChipText) {
    el.saveChipText.textContent = active
      ? `حفظ محلي · الفصل ${save.currentChapter}`
      : "حفظ محلي";
  }
}

function openDialog(title, nodes) {
  el.dialogTitle.textContent = title;
  el.dialogContent.replaceChildren();
  if (typeof nodes === "string") {
    const p = document.createElement("p");
    p.textContent = nodes;
    el.dialogContent.appendChild(p);
  } else {
    el.dialogContent.append(...(Array.isArray(nodes) ? nodes : [nodes]));
  }
  el.dialogBackdrop.hidden = false;
}

function closeDialog() {
  el.dialogBackdrop.hidden = true;
}

/**
 * ينشئ زر حوار مع أيقونة SVG اختيارية من مكتبة icons.js
 */
function makeBtn(label, onClick, disabled = false, iconName = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.disabled = disabled;

  if (iconName) {
    const iconWrap = document.createElement("span");
    iconWrap.className = "dialog-btn-icon";
    iconWrap.innerHTML = getIcon(iconName, { size: 17 });
    b.appendChild(iconWrap);
  }

  const text = document.createElement("span");
  text.textContent = label;
  b.appendChild(text);

  b.addEventListener("click", onClick);
  return b;
}

function startNewJourney() {
  closeDialog();
  audio.sfx("confirm");
  game.startNew();
}

const diff = () => (loadSave() || {}).difficulty || getSettings().difficulty;

const actions = {
  continue() {
    const save = loadSave();
    if (!save || !save.hasStarted) return;
    closeDialog();
    game.continueGame();
  },
  "new-game"() {
    const save = loadSave();
    if (save && save.hasStarted) {
      const p = document.createElement("p");
      p.textContent = "هل تريد بدء رحلة جديدة واستبدال التقدم الحالي؟";
      openDialog("رحلة جديدة", [
        p,
        makeBtn("نعم، ابدأ من جديد", startNewJourney, false, "play"),
        makeBtn("إلغاء", closeDialog, false, "close"),
      ]);
    } else {
      startNewJourney();
    }
  },
  chapters() {
    const save = loadSave();
    const buttons = chapters.map((ch) => {
      const unlocked = Boolean(ch.playable);
      return makeBtn(
        unlocked ? `${ch.id}. ${ch.name}` : `${ch.name} — قريباً`,
        () => {
          const p = document.createElement("p");
          p.textContent = ch.description;
          openDialog(ch.name, [
            p,
            makeBtn(save ? "متابعة الرحلة" : "ابدأ الرحلة", () => (save ? actions.continue() : startNewJourney()), false, "play"),
            makeBtn("رجوع", actions.chapters, false, "back"),
          ]);
        },
        !unlocked,
        unlocked ? "rune" : "lock"
      );
    });
    openDialog("فصول الرحلة", buttons);
  },
  training() {
    const d = diff();
    const run = (fn) => () => {
      closeDialog();
      audio.sfx("confirm");
      fn().then(() => actions.training());
    };
    const p = document.createElement("p");
    p.textContent = "تدرّب على مفاهيم الفصل الأول بحرية، بمستوى الصعوبة المختار في الإعدادات.";
    openDialog("ساحة التدريب", [
      p,
      makeBtn("ساحة الكود الحرّة (Python)", run(() => runCodeTask("free", { difficulty: d })), false, "editor"),
      makeBtn("Flappy Challenge — أنواع البيانات", run(() => runFlappy({ difficulty: d })), false, "jump"),
      makeBtn("Bug Hunter — اكتشف السطر السليم", run(() => runBugHunter({ rounds: 3 })), false, "bench"),
      makeBtn("Pipe Connect — توصيل المواسير", run(() => runPipeConnect({ difficulty: d })), false, "sync"),
      makeBtn("Memory Code — تذكّر ترتيب الأوامر", run(() => runMemoryCode({ difficulty: d })), false, "save"),
      makeBtn("Code Quiz — أسئلة سريعة", run(() => runCodeQuiz({ count: 5, difficulty: d })), false, "hint"),
    ]);
  },
  settings() {
    const s = getSettings();
    const row = (label, ctrl) => {
      const l = document.createElement("label");
      l.className = "ps-row";
      const t = document.createElement("span");
      t.textContent = label;
      l.append(t, ctrl);
      return l;
    };
    const select = document.createElement("select");
    Object.entries(DIFFICULTIES).forEach(([val, d]) => {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = `${d.label} (${val[0].toUpperCase() + val.slice(1)})`;
      select.appendChild(opt);
    });
    select.value = s.difficulty || "explorer";
    const slider = (key) => {
      const i = document.createElement("input");
      i.type = "range"; i.min = "0"; i.max = "1"; i.step = "0.05"; i.value = String(s[key]);
      i.addEventListener("input", () => { saveSettings({ [key]: Number(i.value) }); audio.setVolumes({ [key]: Number(i.value) }); });
      return i;
    };
    const check = (key) => {
      const i = document.createElement("input");
      i.type = "checkbox"; i.checked = Boolean(s[key]);
      i.addEventListener("change", () => { saveSettings({ [key]: i.checked }); if (key === "muted") audio.setVolumes({ muted: i.checked }); });
      return i;
    };
    const saveBtn = makeBtn(
      "حفظ الإعدادات",
      () => {
        saveSettings({ difficulty: select.value });
        const sv = loadSave();
        if (sv) { // الصعوبة تسري على الرحلة الجارية أيضاً
          try { const raw = JSON.parse(localStorage.getItem("pyrune-save-v1")); raw.difficulty = select.value; localStorage.setItem("pyrune-save-v1", JSON.stringify(raw)); } catch { /* تجاهل */ }
        }
        closeDialog();
      },
      false,
      "save"
    );
    openDialog("الإعدادات", [
      row("مستوى الصعوبة", select),
      row("الموسيقى", slider("music")),
      row("المؤثرات", slider("sfx")),
      row("الأصوات (VO)", slider("voice")),
      row("كتم الصوت", check("muted")),
      row("إظهار الترجمة", check("subtitles")),
      saveBtn,
    ]);
  },
  credits() {
    openDialog(
      "فريق التطوير",
      "PYRUNE — أصداء العالم الأخير. مغامرة لتعلّم Python من الصفر حتى الاحتراف."
    );
  },
};

function spawnParticles(count = 26) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const s = document.createElement("span");
    s.className = "particle";
    s.style.setProperty("--x", `${Math.random() * 100}%`);
    s.style.setProperty("--size", `${2 + Math.random() * 3.5}px`);
    s.style.setProperty("--dur", `${8 + Math.random() * 12}s`);
    s.style.setProperty("--delay", `${Math.random() * 10}s`);
    frag.appendChild(s);
  }
  el.particles.appendChild(frag);
}

document.querySelectorAll("[data-action]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const fn = actions[btn.dataset.action];
    if (fn) fn();
  });
  btn.addEventListener("pointerenter", () => audio.sfx("hover"));
});

el.dialogClose.addEventListener("click", closeDialog);
el.dialogBackdrop.addEventListener("click", (e) => {
  if (e.target === el.dialogBackdrop) closeDialog();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !el.dialogBackdrop.hidden) closeDialog();
});

// الصوت يبدأ بعد أول ضغطة (قيود المتصفحات) — موسيقى القائمة الهادئة
function unlockAudio() {
  const s = getSettings();
  audio.init();
  audio.setVolumes({ music: s.music, sfx: s.sfx, voice: s.voice, muted: s.muted });
  if (!game.running) audio.playMusic("menu", { fade: 2 });
  window.removeEventListener("pointerdown", unlockAudio, true);
  window.removeEventListener("keydown", unlockAudio, true);
}
window.addEventListener("pointerdown", unlockAudio, true);
window.addEventListener("keydown", unlockAudio, true);
window.addEventListener("pyrune:exit", refreshContinue);

// تفعيل كل أيقونات الصفحة الرئيسية
mountIcons();
refreshContinue();
spawnParticles();

function startRunePreview() {
  const canvas = document.getElementById("runeCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const size = 180;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let runeState = "idle";

  // يتفاعل البطل بوضعية cast عند التمرير على أزرار البدء
  document
    .querySelectorAll('[data-action="new-game"], [data-action="continue"]')
    .forEach((btn) => {
      btn.addEventListener("mouseenter", () => {
        if (!btn.disabled) runeState = "cast";
      });
      btn.addEventListener("mouseleave", () => {
        runeState = "idle";
      });
      btn.addEventListener("focus", () => {
        if (!btn.disabled) runeState = "cast";
      });
      btn.addEventListener("blur", () => {
        runeState = "idle";
      });
    });

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = performance.now();

  function frame(now) {
    const t = prefersReduced ? 0 : (now - start) / 1000;
    ctx.clearRect(0, 0, size, size);

    drawRune(ctx, {
      x: size / 2,
      y: size - 28,
      scale: 1.25,
      state: runeState,
      t,
      facing: 1,
      showShadow: true,
    });

    drawEcho(ctx, {
      x: size / 2,
      y: size - 28,
      t,
      state: runeState,
      scale: 1.35,
    });

    if (!prefersReduced) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

startRunePreview();