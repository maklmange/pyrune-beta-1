// ==========================================================================
// مواجهة NULL (هزيمة مقصودة قابلة للعب) — بعد هزيمة THE SENTINEL مباشرة.
//   • يسمح للاعب بالحركة والقفز والضرب (لكنه لا يستطيع إلحاق أي ضرر: IMMUNE).
//   • NULL ضخم جدًا يطلق موجات Glitch حتى تسقط دروع RUNE خلال ~10–15 ثانية.
//   • يعترض السقوط بدون استدعاء onPlayerDown() لينتقل مباشرة إلى playEnding.
// ==========================================================================

import { audio } from "../core/audio.js";
import { glow } from "../world/render.js";

const NULL_RED = "#f87171";
const NULL_VIOLET = "#e879f9";

function drawNull(ctx, { x, y, t = 0, facing = -1, flash = 0, charge = 0, alpha = 1 }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  // ظل ضخم على الأرض
  ctx.fillStyle = "rgba(0,0,0,0.65)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 54, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(facing, 1);
  const jitter = Math.sin(t * 28) * (charge * 4 + 0.8);
  ctx.translate(jitter, Math.sin(t * 1.8) * 3);

  // هالة الفساد الخلفية
  glow(ctx, 0, -108, 92 + charge * 25, "rgba(232,121,249,0.22)");

  // عباءة طويلة جدًا وممزقة في الأسفل
  ctx.fillStyle = flash > 0 ? "#2b0d2f" : "#07030e";
  ctx.beginPath();
  ctx.moveTo(-26, -162);
  ctx.lineTo(26, -162);
  ctx.lineTo(44, -22);
  ctx.lineTo(28, 0);
  ctx.lineTo(14, -18);
  ctx.lineTo(0, 4);
  ctx.lineTo(-16, -16);
  ctx.lineTo(-32, 2);
  ctx.lineTo(-42, -24);
  ctx.closePath();
  ctx.fill();

  // حواف فساد متوهجة
  ctx.strokeStyle = flash > 0 ? NULL_VIOLET : "rgba(248,113,113,0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // خيوط Glitch طائرة
  ctx.fillStyle = NULL_VIOLET;
  for (let i = 0; i < 6; i++) {
    const sy = -150 + i * 24 + Math.sin(t * 9 + i) * 5;
    const sw = 12 + ((i * 19 + Math.floor(t * 12)) % 24);
    ctx.globalAlpha = 0.25 + (i % 2) * 0.25;
    ctx.fillRect(-sw / 2 + Math.sin(t * 14 + i) * 18, sy, sw, 2);
  }
  ctx.globalAlpha = alpha;

  // رأس وتاج هندسي مرعب
  ctx.fillStyle = "#090412";
  ctx.beginPath();
  ctx.moveTo(-20, -162);
  ctx.lineTo(-26, -198);
  ctx.lineTo(-8, -184);
  ctx.lineTo(0, -214);
  ctx.lineTo(8, -184);
  ctx.lineTo(26, -198);
  ctx.lineTo(20, -162);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = NULL_RED;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // عينان حادتان متوهجتان
  glow(ctx, -7, -176, 10, NULL_RED);
  glow(ctx, 7, -176, 10, NULL_RED);
  ctx.fillStyle = "#fff1f2";
  ctx.fillRect(-10, -178, 6, 3);
  ctx.fillRect(4, -178, 6, 3);

  ctx.restore();
}

export class NullEntity {
  constructor(world, { x, groundY, arenaL, arenaR, onDefeat }) {
    this.w = world;
    this.x = x;
    this.y = groundY;
    this.groundY = groundY;
    this.arenaL = arenaL;
    this.arenaR = arenaR;
    this.onDefeat = onDefeat;

    this.alive = true;
    this.t = 0;
    this.facing = -1;
    this.flash = 0;
    this.charge = 0;
    this.atkTimer = 1.6;
    this.totalTime = 0;
    this.immuneCd = 0;
    this.waves = [];
    this.done = false;
  }

  _finish() {
    if (this.done) return;
    this.done = true;
    this.alive = false;
    this.waves = [];
    this.onDefeat?.();
  }

  _spawnWave(dir, speed = 260, h = 42) {
    this.waves.push({
      x: this.x + dir * 28,
      y: this.groundY,
      vx: dir * speed,
      w: 34,
      h,
      life: 3.5,
    });
    this.w.addShake(7, 0.22);
    audio.sfx("roar");
  }

  update(dt, w) {
    if (this.done) return;
    this.t += dt;
    this.totalTime += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.immuneCd > 0) this.immuneCd -= dt;

    const p = w.player;
    this.facing = p.x < this.x ? -1 : 1;

    // 1) اعتراض هجوم اللاعب -> IMMUNE (0 ضرر)
    if (p.atkT > 0 && this.immuneCd <= 0) {
      const dist = Math.abs(p.x - this.x);
      const dy = Math.abs(p.y - this.groundY);
      if (dist < 88 && dy < 150) {
        this.immuneCd = 0.35;
        this.flash = 0.14;
        p.vx = -this.facing * 170;
        w.addShake(3, 0.12);
        w.spawnParts(this.x + this.facing * 20, p.y - 26, 8, NULL_VIOLET, { speed: 120, life: 0.35 });
        audio.sfx("wrong");
        w.hud?.toast?.("IMMUNE — 0 DMG", 900);
        w.game?.hud?.toast?.("IMMUNE — 0 DMG", 900);
      }
    }

    // 2) إطلاق موجات Glitch واسعة لا تُهزم
    this.atkTimer -= dt;
    this.charge = this.atkTimer < 0.55 ? 1 - Math.max(0, this.atkTimer) / 0.55 : 0;

    if (this.atkTimer <= 0) {
      const speed = this.totalTime > 7 ? 330 : 250;
      const height = this.totalTime > 7 ? 90 : 48;
      this._spawnWave(this.facing, speed, height);
      this.atkTimer = this.totalTime > 7 ? 1.35 : 2.1;
    }

    // 3) حركة الموجات وفحص اصطدامها بـ RUNE (بدون استدعاء onPlayerDown!)
    for (const wave of this.waves) {
      wave.x += wave.vx * dt;
      wave.life -= dt;

      const hitX = Math.abs(p.x - wave.x) < wave.w * 0.6 + 12;
      const hitY = p.y > wave.y - wave.h && p.y - 36 < wave.y;

      if (hitX && hitY && p.invul <= 0) {
        p.shields = Math.max(0, p.shields - 1);
        p.invul = 0.9;
        p.vx = Math.sign(wave.vx) * 240;
        p.vy = -190;
        w.addShake(9, 0.3);
        w.spawnParts(p.x, p.y - 20, 14, NULL_RED, { speed: 150, life: 0.45 });
        audio.sfx("hurt");

        if (p.shields <= 0) {
          this._finish();
          return;
        }
      }
    }

    this.waves = this.waves.filter((wave) => wave.life > 0 && wave.x > this.arenaL - 80 && wave.x < this.arenaR + 80);

    // 4) حد أقصى 14 ثانية حتى لو تفادى اللاعب كل شيء -> ضربة قاضية واحدة
    if (this.totalTime >= 14) {
      p.shields = 0;
      w.addShake(14, 0.5);
      w.spawnParts(p.x, p.y - 24, 26, NULL_RED, { speed: 220, life: 0.6 });
      this._finish();
    }
  }

  draw(ctx) {
    drawNull(ctx, {
      x: this.x,
      y: this.y,
      t: this.t,
      facing: this.facing,
      flash: this.flash,
      charge: this.charge,
    });

    // رسم موجات Glitch
    for (const wave of this.waves) {
      ctx.save();
      glow(ctx, wave.x, wave.y - wave.h / 2, 34, "rgba(248,113,113,0.45)");
      ctx.fillStyle = NULL_VIOLET;
      ctx.fillRect(wave.x - wave.w / 2, wave.y - wave.h, wave.w, wave.h);
      ctx.fillStyle = "#09020f";
      ctx.fillRect(wave.x - wave.w / 2 + 4, wave.y - wave.h + 4, wave.w - 8, wave.h - 8);
      ctx.fillStyle = NULL_RED;
      ctx.fillRect(wave.x - wave.w / 2, wave.y - wave.h, wave.w, 4);
      ctx.restore();
    }
  }
}

/**
 * يشغّل مواجهة NULL داخل القاعة الحالية، وينتظر سقوط RUNE قبل تشغيل مشهد playEnding.
 */
export function runNullEncounter(w, { arenaL = 860, arenaR = 1480 } = {}) {
  return new Promise((resolve) => {
    const g = w.game;
    w.arenaLocked = true;
    w.locked = false;
    w.player.shields = Math.max(2, w.player.maxShields || 3);
    w.player.invul = 0.6;
    audio.playMusic("tension", { fade: 0.6 });
    audio.sfx("roar");
    g.hud.toast("NULL — الفساد العظيم", 2400);

    const spawnX = w.player.x < (arenaL + arenaR) / 2 ? arenaR - 120 : arenaL + 120;
    const entity = new NullEntity(w, {
      x: spawnX,
      groundY: w.room.groundY,
      arenaL,
      arenaR,
      onDefeat: () => {
        w.locked = true;
        w.arenaLocked = false;
        w.bossRunning = false;
        w.camLock = null;
        g.hud.setBoss(null);
        resolve();
      },
    });

    w.entities.push(entity);
    g.hud.setBoss({ name: "NULL", hp: 1, maxHp: 1, phase: "∞" });
  });
}