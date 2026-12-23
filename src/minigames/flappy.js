// ==========================================================================
// Flappy Challenge: RUNE يطير ويعبر من البوابة التي تطابق نوع البيانات المطلوب.
// الجدران المصمتة منصّات آمنة (لا تخصم طاقة) — الخصم فقط عند اختيار بوابة خاطئة.
// ==========================================================================

import { h, shuffle, pickRandom } from "../ui/dom.js";
import { openModal } from "../ui/modal.js";
import { getIcon } from "../ui/icons.js";
import { audio } from "../core/audio.js";
import { drawRune } from "../player/rune.js";
import { diffConfig } from "../core/difficulty.js";
import { contentUrl, fetchJSON } from "../core/paths.js";

const W = 360, H = 440;
let pools = null;

/**
 * @returns {Promise<{success:boolean}>}
 */
export async function runFlappy({ difficulty = "explorer", rounds = null, title = "Flappy Challenge — بوابات الأنواع" } = {}) {
  if (!pools) pools = await fetchJSON(contentUrl("ch1/flappy.json"));
  const cfg = diffConfig(difficulty);
  const need = rounds ?? cfg.flappyRounds;
  let lives = cfg.flappyLives;
  let score = 0;

  const m = openModal({ title, icon: "jump", cls: "mg-flappy" });
  const hud = h("div", { class: "fl-hud" });
  const promptEl = h("div", { class: "fl-prompt", "aria-live": "polite" });
  const canvas = h("canvas", { class: "fl-canvas", width: W * 2, height: H * 2, "aria-label": "لعبة طيران" });
  const hint = h("p", { class: "fl-hint" }, "اضغط على الشاشة أو المسافة للرفرفة — الجدران آمنة، اختر البوابة الصحيحة.");
  m.body.append(hud, promptEl, canvas, hint);
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);

  // ---- حالة اللعب ----
  const P = { x: 96, y: H / 2, vy: 0, r: 13 };
  const GRAV = 880, FLAP = -300, SPEED0 = 105;
  let gate = null;
  let started = false;
  let over = false;
  let flash = 0;
  let last = performance.now();
  let raf = 0;
  let t = 0;
  let msg = "";
  let msgT = 0;

  function makeGate() {
    const types = shuffle(["int", "str", "float", "bool"]);
    const target = types[0];
    const others = shuffle(types.slice(1)).slice(0, 2);
    const hardLvl = difficulty === "veteran" || difficulty === "nightmare";
    const mkVal = (type, tricky = false) => {
      if (tricky && pools.tricky[type]) return pickRandom(pools.tricky[type]);
      return pickRandom(pools.pools[type]);
    };
    // في الصعوبات العالية قيمة «خادعة» (مثل "42" وهي نص)
    const opts = [target, ...others].map((ty) => ({ type: ty, label: mkVal(ty) }));
    if (hardLvl) {
      const i = opts.findIndex((o) => o.type === "str");
      if (i >= 0 && Math.random() < 0.8) opts[i].label = pickRandom(pools.tricky.str);
    }
    const order = shuffle(opts);
    const gh = 104, gap = (H - 3 * gh) / 4;
    const openings = order.map((o, i) => ({ ...o, y0: gap * (i + 1) + gh * i, y1: gap * (i + 1) + gh * (i + 1) }));
    return {
      x: W + 40, w: 64, target, openings, scored: false,
      prompt: hardLvl ? `اعبر من القيمة التي ناتج type() لها هو: ${typeLabel(target)}` : `اعبر من القيمة من نوع: ${pools.names[target]}`,
    };
  }
  const typeLabel = (ty) => `<class '${ty}'>`;

  function spawn() {
    gate = makeGate();
    promptEl.textContent = gate.prompt;
  }

  function renderHud() {
    hud.replaceChildren(
      h("span", { class: "fl-score" }, `${score} / ${need}`),
      h("span", { class: "fl-lives", "aria-label": `المحاولات المتبقية ${lives}` },
        Array.from({ length: lives }, () => h("i", { innerHTML: getIcon("shield", { size: 16, glow: true }) }))));
  }

  function flap() {
    if (over) return;
    if (!started) { started = true; hint.textContent = "اختر البوابة الصحيحة…"; spawn(); }
    P.vy = FLAP;
    audio.sfx("flap");
  }

  const onKey = (e) => { if (e.key === " " || e.key === "ArrowUp" || e.key === "w") { e.preventDefault(); flap(); } };
  window.addEventListener("keydown", onKey);
  canvas.addEventListener("pointerdown", (e) => { e.preventDefault(); flap(); });

  function update(dt) {
    t += dt;
    if (!started) { P.y = H / 2 + Math.sin(t * 3) * 6; return; }
    const sp = SPEED0 + score * 9 + (difficulty === "nightmare" ? 25 : 0);
    P.vy += GRAV * dt;
    P.y += P.vy * dt;
    if (P.y > H - 14 - P.r) { P.y = H - 14 - P.r; P.vy = 0; }
    if (P.y < P.r + 4) { P.y = P.r + 4; P.vy = Math.max(0, P.vy); }

    if (gate) {
      gate.x -= sp * dt;
      const inX = P.x + P.r > gate.x && P.x - P.r < gate.x + gate.w;
      if (inX) {
        // الجدران المصمتة: منصّات — ندفع اللاعب فوق/تحت الحافة الأقرب
        const solids = [];
        let prev = 0;
        gate.openings.forEach((o) => { solids.push([prev, o.y0]); prev = o.y1; });
        solids.push([prev, H]);
        for (const [a, b] of solids) {
          if (b - a < 1) continue;
          if (P.y + P.r > a && P.y - P.r < b) {
            const up = a - P.r, down = b + P.r;
            if (Math.abs(P.y - up) < Math.abs(P.y - down)) { P.y = up; if (P.vy > 0) P.vy = 0; } else { P.y = down; if (P.vy < 0) P.vy = 0; }
          }
        }
      }
      // لحظة عبور منتصف البوابة
      if (!gate.scored && P.x > gate.x + gate.w / 2) {
        gate.scored = true;
        let chosen = gate.openings[0], best = 1e9;
        for (const o of gate.openings) {
          const c = (o.y0 + o.y1) / 2;
          const d = Math.abs(P.y - c);
          if (d < best) { best = d; chosen = o; }
        }
        judge(chosen);
      }
      if (gate && gate.x + gate.w < -20) spawn();
    }
    if (flash > 0) flash -= dt;
    if (msgT > 0) msgT -= dt;
  }

  function judge(o) {
    if (o.type === gate.target) {
      score++;
      audio.sfx("gatePass");
      msg = "صحيح!";
      msgT = 0.9;
      renderHud();
      if (score >= need) win();
    } else {
      lives--;
      audio.sfx("wrong");
      flash = 0.45;
      msg = `${o.label} من نوع ${o.type}`;
      msgT = 1.4;
      renderHud();
      if (lives <= 0) lose();
    }
  }

  function end(success) {
    over = true;
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKey);
    const box = h("div", { class: "fl-end" },
      h("p", {}, success ? "عبرتَ كل البوابات!" : "نفدت المحاولات. تذكّر: العدد بلا اقتباس int، والعشري float، وما بين اقتباسين str، وTrue/False bool."),
      h("button", { type: "button", class: "mg-btn primary", onclick: () => m.close({ success }) }, success ? "متابعة" : "حاول مجدداً"));
    m.body.append(box);
    audio.sfx(success ? "success" : "fail");
  }
  const win = () => setTimeout(() => end(true), 500);
  const lose = () => setTimeout(() => end(false), 600);

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0b1030"); g.addColorStop(1, "#1a1048");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // نجوم/خطوط خلفية
    ctx.fillStyle = "rgba(130,165,255,0.12)";
    for (let i = 0; i < 18; i++) ctx.fillRect(((i * 97 - t * 20 * (1 + (i % 3))) % W + W) % W, (i * 53) % H, 2, 2);
    // أرضية
    ctx.fillStyle = "#12183a";
    ctx.fillRect(0, H - 14, W, 14);
    ctx.fillStyle = "#5ee7ff55";
    ctx.fillRect(0, H - 14, W, 1.5);

    if (gate) {
      let prev = 0;
      const drawSolid = (a, b) => {
        if (b - a < 1) return;
        ctx.fillStyle = "#1b2150";
        ctx.fillRect(gate.x, a, gate.w, b - a);
        ctx.strokeStyle = "rgba(167,139,250,0.55)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gate.x + 0.5, a + 0.5, gate.w - 1, b - a - 1);
      };
      gate.openings.forEach((o) => {
        drawSolid(prev, o.y0);
        prev = o.y1;
        ctx.fillStyle = "rgba(94,231,255,0.07)";
        ctx.fillRect(gate.x, o.y0, gate.w, o.y1 - o.y0);
        ctx.fillStyle = "#e8f6ff";
        ctx.font = "bold 17px 'Cairo', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(o.label, gate.x + gate.w / 2, (o.y0 + o.y1) / 2);
      });
      drawSolid(prev, H);
    }

    // البطل
    drawRune(ctx, { x: P.x, y: P.y + P.r + 10, scale: 0.42, state: P.vy < 0 ? "jump" : "idle", t, facing: 1, showShadow: false });
    if (flash > 0) { ctx.fillStyle = `rgba(255,90,120,${flash})`; ctx.fillRect(0, 0, W, H); }
    if (msgT > 0) {
      ctx.fillStyle = "#fff";
      ctx.font = "bold 16px 'Cairo', system-ui";
      ctx.textAlign = "center";
      ctx.fillText(msg, W / 2, 70);
    }
    if (!started) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#e8f6ff";
      ctx.font = "bold 18px 'Cairo', system-ui";
      ctx.textAlign = "center";
      ctx.fillText("اضغط للبدء", W / 2, H / 2 - 50);
    }
  }

  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (!over) update(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  renderHud();
  promptEl.textContent = `اعبر من ${need} بوابات صحيحة. لا تضغط… حتى تكون جاهزاً.`;
  raf = requestAnimationFrame(loop);
  const res = await m.result;
  cancelAnimationFrame(raf);
  window.removeEventListener("keydown", onKey);
  return res || { success: false };
}
