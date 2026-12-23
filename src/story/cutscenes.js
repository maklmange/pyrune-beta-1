// ==========================================================================
// المشاهد السينمائية: المقدمة (CH1-R0) ونهاية الفصل. رسوم Canvas توليدية
// تتبدّل مع كل سطر صوتي. زر «تخطي» متاح دائماً.
// ==========================================================================

import { say, cancelSay } from "../core/dialogue.js";
import { audio } from "../core/audio.js";
import { VIEW_W as W, VIEW_H as H } from "../world/render.js";

const rnd = (s) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };

function ridges(ctx, t, color, base, amp, speed, alpha = 1) {
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 6) {
    const y = base + Math.sin(x * 0.012 + t * speed) * amp + Math.sin(x * 0.031 - t * speed * 0.7) * amp * 0.4;
    x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function rain(ctx, t, color, n = 40) {
  ctx.fillStyle = color;
  ctx.font = "12px monospace";
  for (let i = 0; i < n; i++) {
    const x = rnd(i) * W, y = ((t * (30 + rnd(i + 9) * 50) + rnd(i + 3) * H) % (H + 20));
    ctx.globalAlpha = 0.15 + rnd(i + 5) * 0.4;
    ctx.fillText(rnd(i * 7 + Math.floor(t * 2)) > 0.5 ? "1" : "0", x, y);
  }
  ctx.globalAlpha = 1;
}

const SCENES = {
  aether(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#050a22"); g.addColorStop(1, "#14206a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) ridges(ctx, t, ["#1c3a8a", "#2a5bd0", "#5ee7ff", "#a78bfa", "#8fd8ff"][i], 170 + i * 28, 14 + i * 5, 0.15 + i * 0.05, 0.4 + i * 0.12);
    rain(ctx, t, "#8fd8ff", 36);
  },
  architects(ctx, t) {
    ctx.fillStyle = "#04060f"; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      const x = 40 + i * 72, hh = 80 + rnd(i) * 140 + Math.sin(t * 0.8 + i) * 8;
      ctx.fillStyle = "#0c1445"; ctx.fillRect(x, H - hh, 34, hh);
      ctx.fillStyle = "#5ee7ff"; ctx.globalAlpha = 0.5;
      for (let k = 0; k < hh; k += 14) ctx.fillRect(x + 6, H - hh + k + 4, 8 + ((i * k) % 16), 2);
      ctx.globalAlpha = 1;
    }
    rain(ctx, t, "#a78bfa", 22);
  },
  core(ctx, t) {
    ctx.fillStyle = "#04050d"; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;
    for (let r = 0; r < 5; r++) {
      ctx.strokeStyle = `rgba(94,231,255,${0.5 - r * 0.08})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 30 + r * 26 + Math.sin(t * 2 + r) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 60);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.3, "#5ee7ff"); g.addColorStop(1, "rgba(94,231,255,0)");
    ctx.fillStyle = g; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3);
    ctx.fillRect(cx - 70, cy - 70, 140, 140); ctx.globalAlpha = 1;
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + t * 0.2;
      ctx.strokeStyle = "rgba(167,139,250,0.4)";
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 280, cy + Math.sin(a) * 200); ctx.stroke();
    }
  },
  corrupt(ctx, t, k = 1) {
    SCENES.aether(ctx, t);
    for (let i = 0; i < 14; i++) {
      const y = rnd(i + Math.floor(t * 6)) * H, hh = 6 + rnd(i + 3) * 26, dx = (rnd(i + Math.floor(t * 9)) - 0.5) * 80 * k;
      ctx.fillStyle = i % 2 ? "rgba(232,121,249,0.5)" : "rgba(248,113,113,0.45)";
      ctx.fillRect(dx, y, W, hh);
    }
    ctx.fillStyle = `rgba(0,0,0,${0.35 + 0.25 * Math.sin(t * 5)})`; ctx.fillRect(0, 0, W, H);
  },
  static(ctx, t) {
    ctx.fillStyle = "#03030a"; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(255,255,255,${rnd(i + Math.floor(t * 20)) * 0.35})`;
      ctx.fillRect(rnd(i + 1.3) * W, rnd(i + Math.floor(t * 20) * 0.7) * H, 2, 1);
    }
  },
  message(ctx, t) {
    SCENES.static(ctx, t);
    ctx.fillStyle = "#f87171"; ctx.textAlign = "center";
    ctx.font = "bold 18px monospace";
    const msg = "If you can read this, the world is not yet lost.";
    const msg2 = "Find the Origin.";
    const n = Math.min(msg.length, Math.floor(t * 18));
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 9);
    ctx.fillText(msg.slice(0, n), W / 2, H / 2 - 8);
    if (t * 18 > msg.length + 6) ctx.fillText(msg2.slice(0, Math.floor(t * 18 - msg.length - 6)), W / 2, H / 2 + 22);
    ctx.globalAlpha = 1;
  },
  null(ctx, t, idx = 0) {
    ctx.fillStyle = "#06020c"; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 22; i++) {
      const y = rnd(i * 3 + Math.floor(t * 5)) * H;
      ctx.fillStyle = `rgba(232,121,249,${0.08 + rnd(i) * 0.2})`;
      ctx.fillRect(0, y, W, 2 + rnd(i + 4) * 10);
    }
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.font = "bold 120px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(232,121,249,0.85)";
    const j = Math.sin(t * 30) > 0.85 ? 6 : 0;
    ctx.fillText("∅", j, 38);
    ctx.fillStyle = "rgba(94,231,255,0.5)";
    ctx.fillText("∅", -j - 3, 40);
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(["NULL.exe", "ERROR 0x00", "undefined", "None"][idx % 4], W / 2, H - 22);
  },
};

/** يشغّل قائمة أسطر مع مشاهد مرافقة. يرجع عند الانتهاء أو التخطي. */
async function playSequence(game, steps, { music = null } = {}) {
  game.cutsceneSkip = false;
  game.cutscene = { t: 0, draw: null };
  game.skipBtn.hidden = false;
  if (music) audio.playMusic(music, { fade: 1.5 });
  for (const [i, step] of steps.entries()) {
    if (game.cutsceneSkip) break;
    if (!game.cutscene) return; // خرج اللاعب إلى القائمة أثناء المشهد
    game.cutscene.t = 0;
    game.cutscene.draw = (ctx, t) => SCENES[step.scene](ctx, t, step.arg ?? i);
    await say(step.line);
    await new Promise((r) => setTimeout(r, 180));
  }
  cancelSay();
  game.skipBtn.hidden = true;
  if (game.cutscene) game.cutscene = null;
}

export function playIntro(game) {
  return playSequence(game, [
    { line: "intro_01", scene: "aether" },
    { line: "intro_02", scene: "architects" },
    { line: "intro_03", scene: "core" },
    { line: "intro_04", scene: "corrupt" },
    { line: "intro_05", scene: "static" },
    { line: "intro_05_core", scene: "message" },
  ], { music: "terminal" });
}

export function playEnding(game) {
  return playSequence(game, [
    { line: "null_01", scene: "null", arg: 0 },
    { line: "null_02", scene: "null", arg: 1 },
    { line: "null_03", scene: "null", arg: 2 },
    { line: "null_04", scene: "null", arg: 3 },
    { line: "null_05_narrator", scene: "aether" },
    { line: "null_06_core_taunt", scene: "core" },
    { line: "rune_03", scene: "null", arg: 3 },
  ], { music: "tension" });
}