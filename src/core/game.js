// ==========================================================================
// Game: المتحكّم الرئيسي — الكانفس، الحلقة، التوقف، الانتقالات، الموت، الزعيم.
// ==========================================================================

import { audio } from "./audio.js";
import { input } from "./input.js";
import { say, cancelSay, skipCurrent, mountSubtitleBar, loadDialogues } from "./dialogue.js";
import { getSettings, saveSettings, loadSave, newSave, patchSave } from "./saveManager.js";
import { World } from "../world/world.js";
import { VIEW_W, VIEW_H } from "../world/render.js";
import * as chapter1 from "../levels/chapter1.js";
import { Hud } from "../ui/hud.js";
import { h, sleep } from "../ui/dom.js";
import { getIcon } from "../ui/icons.js";
import { openModal, modalState } from "../ui/modal.js";
import { runCodeTask } from "../minigames/codeEditor.js";
import { runCodeQuiz, shieldQuestion } from "../minigames/codeQuiz.js";
import { playIntro, playEnding } from "../story/cutscenes.js";

export class Game {
  constructor() {
    this.root = document.getElementById("game");
    this.canvas = document.getElementById("gameCanvas");
    this.ctx = this.canvas.getContext("2d");
    this.fadeEl = document.getElementById("fade");
    this.skipBtn = document.getElementById("cutSkip");
    this.breachBtn = document.getElementById("breachBtn");
    this.interactBtn = document.getElementById("interactBtn");
    this.hud = new Hud(document.getElementById("hud"));
    this.isTouch = window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
    this.world = null;
    this.running = false;
    this.paused = false;
    this.cutscene = null;
    this.cutsceneSkip = false;
    this.boss = null;
    this._shield = null;
    this._ready = false;
    this.showPlayerWhileDead = false;
  }

  get difficulty() { return (loadSave() || {}).difficulty || getSettings().difficulty; }

  async init() {
    if (this._ready) return;
    this._ready = true;
    input.bind();
    mountSubtitleBar(document.getElementById("stage"));
    await loadDialogues("dialogues/ch1.json");
    this.root.classList.toggle("is-touch", this.isTouch);
    new ResizeObserver(() => this.resize()).observe(document.getElementById("stage"));
    this.hud.pauseBtn.addEventListener("click", () => this.togglePause());
    this.skipBtn.addEventListener("click", () => { this.cutsceneSkip = true; cancelSay(); });
    this.breachBtn.addEventListener("click", () => this.breach());
    this.interactBtn.addEventListener("click", () => this.world && this.world.tryInteract());
    document.addEventListener("visibilitychange", () => { if (document.hidden && this.running) this.setPaused(true); });
  }

  resize() {
    const stage = document.getElementById("stage");
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    const cap = this.isTouch ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, cap);
    this.canvas.width = Math.round(r.width * dpr);
    this.canvas.height = Math.round((r.width * 9 / 16) * dpr);
    this.scale = this.canvas.width / VIEW_W;
  }

  // ------------------------------------------------------------ الدخول والخروج
  open() {
    this.root.hidden = false;
    document.getElementById("mainMenu").hidden = true;
    document.body.classList.add("in-game");
    this.resize();
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  close() {
    this.session = (this.session || 0) + 1; // يُبطل أي مهام غير متزامنة جارية (مشاهد/انتقالات)
    this.running = false;
    cancelAnimationFrame(this.raf);
    cancelSay();
    audio.stopVoice();
    this.root.hidden = true;
    document.getElementById("mainMenu").hidden = false;
    document.body.classList.remove("in-game");
    this.hud.setBoss(null);
    this.breachBtn.hidden = true;
    this.world = null;
    this.cutscene = null;
    audio.playMusic("menu", { fade: 1.5 });
    window.dispatchEvent(new CustomEvent("pyrune:exit"));
  }

  async startNew() {
    await this.init();
    newSave();
    this.applyAudio();
    this.world = new World(this, chapter1);
    this.fadeEl.style.transitionDuration = "0ms";
    this.fadeEl.style.opacity = 1;
    this.open();
    const sid = this.session;
    await this.playIntroOnce();
    if (this.session !== sid || !this.running) return; // خرج اللاعب أثناء المقدمة
    this.world.refreshFlags();
    this.world.loadRoom("ch1_r1", "default");
  }

  async playIntroOnce() {
    await this.fade(0, 400);
    audio.playMusic("terminal", { fade: 1.5 });
    await playIntro(this);
    patchSave({ introSeen: true });
    await this.fade(1, 500);
  }

  async continueGame() {
    await this.init();
    const s = loadSave();
    if (!s) return this.startNew();
    this.applyAudio();
    this.world = new World(this, chapter1);
    this.fadeEl.style.transitionDuration = "0ms";
    this.fadeEl.style.opacity = 1;
    this.open();
    this.world.refreshFlags();
    this.world.loadRoom(s.benchRoom || "ch1_r1", s.benchSpawn || "default");
    await this.fade(0, 600);
  }

  applyAudio() {
    const s = getSettings();
    audio.init();
    audio.setVolumes({ music: s.music, sfx: s.sfx, voice: s.voice, muted: s.muted });
  }

  // ------------------------------------------------------------ الحلقة
  frame(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const ctx = this.ctx;
    ctx.setTransform(this.scale || 1, 0, 0, this.scale || 1, 0, 0);

    if (this.cutscene) {
      this.cutscene.t += dt;
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      if (this.cutscene.draw) this.cutscene.draw(ctx, this.cutscene.t);
      if (input.pressed("skip")) skipCurrent();
      input.clearEdges();
    } else if (this.world) {
      if (input.pressed("pause") && modalState.open === 0) this.togglePause();
      if (input.pressed("skip")) skipCurrent();
      if (input.pressed("breach")) this.breach();
      if (!this.paused && modalState.open === 0) this.world.update(dt);
      else input.clearEdges();
      this.world.draw(ctx);
      this.updateTouchUi();
    }
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  updateTouchUi() {
    const w = this.world;
    const it = w.nearItem;
    this.interactBtn.classList.toggle("is-ready", Boolean(it));
    this.interactBtn.querySelector(".lbl").textContent = it ? it.label : "تفاعل";
  }

  fade(to, ms = 300) {
    this.fadeEl.style.transitionDuration = ms + "ms";
    this.fadeEl.style.opacity = to;
    return sleep(ms);
  }

  // ------------------------------------------------------------ التوقف
  togglePause() { this.setPaused(!this.paused); }

  setPaused(on) {
    if (this.paused === on || modalState.open > 0) return;
    this.paused = on;
    input.releaseAll();
    if (!on) { this.pauseLayer?.remove(); this.pauseLayer = null; return; }
    const s = getSettings();
    const slider = (label, key) => {
      const inp = h("input", { type: "range", min: "0", max: "1", step: "0.05", value: String(s[key]), "aria-label": label });
      inp.addEventListener("input", () => {
        const patch = { [key]: Number(inp.value) };
        saveSettings(patch);
        audio.setVolumes(patch);
      });
      return h("label", { class: "ps-row" }, h("span", {}, label), inp);
    };
    const mute = h("label", { class: "ps-row" }, h("span", {}, "كتم الصوت"), h("input", { type: "checkbox", checked: s.muted }));
    mute.querySelector("input").addEventListener("change", (e) => { saveSettings({ muted: e.target.checked }); audio.setVolumes({ muted: e.target.checked }); });
    const subs = h("label", { class: "ps-row" }, h("span", {}, "إظهار الترجمة"), h("input", { type: "checkbox", checked: s.subtitles }));
    subs.querySelector("input").addEventListener("change", (e) => saveSettings({ subtitles: e.target.checked }));
    const panel = h("div", { class: "mg-panel pause-panel", role: "dialog", "aria-modal": "true", "aria-label": "إيقاف مؤقت" },
      h("div", { class: "mg-head" }, h("h3", {}, "إيقاف مؤقت")),
      h("div", { class: "mg-body" },
        slider("الموسيقى", "music"), slider("المؤثرات", "sfx"), slider("الأصوات (VO)", "voice"), mute, subs,
        h("p", { class: "ps-note" }, "التقدّم يُحفظ عند الجلوس على المقاعد (Bench)."),
        h("div", { class: "ed-actions" },
          h("button", { type: "button", class: "mg-btn primary", onclick: () => { audio.sfx("confirm"); this.setPaused(false); } }, "متابعة"),
          h("button", { type: "button", class: "mg-btn ghost", onclick: () => { this.setPaused(false); this.close(); } }, "الخروج إلى القائمة"))));
    this.pauseLayer = h("div", { class: "mg-backdrop is-in" }, panel);
    document.getElementById("modalLayer").append(this.pauseLayer);
  }

  // ------------------------------------------------------------ الزعيم
  bossPhase(n) {
    audio.playMusic("boss" + n, { fade: 0.25 });
    chapter1.playBossVO(n);
    this.hud.toast(`المرحلة ${n}`, 1800);
  }

  bossDying() {
    audio.stopMusic(1.2);
    this.breachBtn.hidden = true;
  }

  async bossDefeated() {
    this.breachBtn.hidden = true;
    await chapter1.onBossDefeated(this.world);
  }

  bossShieldChanged(shield) {
    if (shield === this._shield) return;
    this._shield = shield;
    this.breachBtn.hidden = !shield;
    this.breachBtn.dataset.color = shield || "";
  }

  async breach() {
    const shield = this._shield;
    if (!shield || !this.boss || modalState.open > 0 || this.paused) return;
    const diff = this.difficulty;
    const taskId = shield === "cyan" ? "breach_int" : "breach_str";
    let res = await runCodeTask(taskId, { difficulty: diff, allowAlt: true });
    if (res && res.alt) {
      res = await runCodeQuiz({ questions: [shieldQuestion(shield)], need: 1, difficulty: diff, title: "Code Quiz — اخترق الدرع" });
    }
    if (res && res.success && this.boss && this.boss.shield) this.boss.breakShield();
  }

  async onPlayerDown() {
    const w = this.world;
    w.player.dead = true;
    audio.stopVoice();
    audio.sfx("fail");
    audio.stopMusic(1.2);
    this.hud.setBoss(null);
    this.breachBtn.hidden = true;
    const s = loadSave();
    patchSave({ deaths: (s?.deaths || 0) + 1 });
    let unlockedNow = false;
    if (w.bossRunning && !w.flag("sentinel_training_unlocked")) { w.setFlag("sentinel_training_unlocked"); unlockedNow = true; }
    await this.fade(1, 900);
    chapter1.resetBossState(w);
    w.entities = [];
    w.heal();
    w.locked = false;
    const sv = loadSave();
    w.loadRoom(sv.benchRoom || "ch1_r1", sv.benchSpawn || "default");
    await this.fade(0, 600);
    if (unlockedNow) this.hud.toast("فُتحت غرفة التدريب بجانب Bench #2 — تدرّب على حركات الحارس", 5200);
    else this.hud.toast("عدتَ إلى آخر مقعد", 2400);
  }

  async endOfChapter() {
    const w = this.world;
    w.locked = true;
    if (!w.flag("ch1_end_seen")) {
      await this.fade(1, 600);
      await playEnding(this);
      w.setFlag("ch1_end_seen");
      w.setFlag("ch2_started", false);
      audio.playMusic("victory", { fade: 1 });
      await this.fade(0, 600);
    }
    const m = openModal({ title: "نهاية الفصل الأول", icon: "rune", closable: false });
    m.body.append(
      h("p", { class: "quiz-q" }, "انتهى الفصل 1: Awakening. تعلّمتَ print والتعليقات والمتغيرات وأنواع البيانات والعمليات."),
      h("p", { class: "ed-brief" }, "الفصل 2 — «الحقول الثنائية: قواعد الوجود» قيد التطوير."),
      h("div", { class: "ed-actions" },
        h("button", { type: "button", class: "mg-btn primary", onclick: () => m.close("menu") }, "العودة إلى القائمة"),
        h("button", { type: "button", class: "mg-btn ghost", onclick: () => m.close("stay") }, "البقاء في العالم")));
    const r = await m.result;
    w.locked = false;
    if (r === "menu") this.close();
  }
}

export { getIcon };
