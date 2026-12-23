// ==========================================================================
// THE SENTINEL v2 — حارس The Binary Fields (النسخة الأصعب والمطوّرة).
//   • 3 مراحل تصاعدية بأسلوب Hollow Knight:
//     - المرحلة 1: اندفاع، اندفاع مزدوج، قفزة سحق
//     - المرحلة 2: + درع ملوّن (int / str)، أمطار الشظايا (meteors)، كومبو سحق+اندفاع
//     - المرحلة 3 (غضب): اندفاع ثلاثي، موجات متقاطعة، شظايا أكثف، دروع أسرع!
//   • وضع التدريب (drill): dash / wave / meteor للتدرّب بلا ضرر حقيقي
// ==========================================================================

import { audio } from "../core/audio.js";
import { diffConfig } from "../core/difficulty.js";
import { glow } from "../world/render.js";

const BRASS = "#fb923c";
const CYAN = "#5ee7ff";
const GOLD = "#fbbf24";
const DANGER = "#ff4466";

export function drawSentinel(ctx, o) {
  const { x, y, t = 0, facing = 1, pose = "idle", flash = 0, shield = null, scale = 1, corrupt = 0, alpha = 1, tele = 0, lean = 0, dying = 0, shadowTint = false, enraged = false } = o;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  // ظل الأرض
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 32 * scale, 5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const body = (ox = 0, tint = null) => {
    ctx.save();
    ctx.translate(ox, 0);
    ctx.scale(scale * facing, scale);
    ctx.rotate(lean);
    const base = flash > 0 ? "#cdd8ff" : shadowTint ? "#1a3a40" : enraged ? "#381b3b" : "#232a55";
    const dark = flash > 0 ? "#9aa8e0" : shadowTint ? "#0d2226" : enraged ? "#200c24" : "#141935";
    const trim = tint || (shadowTint ? "#5ee7ff" : enraged ? "#f43f5e" : BRASS);
    const bob = pose === "idle" || pose === "recover" ? Math.sin(t * 2.2) * 1.5 : 0;
    ctx.translate(0, bob);

    // هالة خلف الرأس
    ctx.save();
    ctx.translate(0, -90);
    ctx.rotate(t * (enraged ? 1.5 : 0.6));
    ctx.strokeStyle = trim;
    ctx.globalAlpha *= enraged ? 0.85 : 0.55;
    ctx.lineWidth = enraged ? 2.5 : 2;
    ctx.setLineDash([6, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, enraged ? 36 : 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // ساقان
    ctx.fillStyle = dark;
    ctx.fillRect(-15, -26, 11, 26);
    ctx.fillRect(4, -26, 11, 26);
    ctx.fillStyle = trim;
    ctx.fillRect(-15, -12, 11, 2);
    ctx.fillRect(4, -12, 11, 2);

    // الذراع الخلفية
    ctx.strokeStyle = dark;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-22, -70);
    ctx.lineTo(pose === "slam" || pose === "cast" ? -26 : -30, pose === "slam" || pose === "cast" ? -96 : -42);
    ctx.stroke();

    // الجذع
    const g = ctx.createLinearGradient(0, -78, 0, -24);
    g.addColorStop(0, base);
    g.addColorStop(1, dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-25, -76);
    ctx.lineTo(25, -76);
    ctx.lineTo(17, -24);
    ctx.lineTo(-17, -24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // نواة الصدر
    const pulse = 0.65 + 0.35 * Math.sin(t * (enraged ? 9 : 4));
    ctx.fillStyle = trim;
    ctx.globalAlpha *= pulse;
    ctx.beginPath();
    for (let a = 0; a < 6; a++) {
      const ang = (Math.PI / 3) * a + Math.PI / 6;
      ctx.lineTo(Math.cos(ang) * 8, -50 + Math.sin(ang) * 8);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha /= pulse;

    // الكتفان
    ctx.fillStyle = dark;
    ctx.strokeStyle = trim;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 36, -78);
      ctx.lineTo(s * 14, -84);
      ctx.lineTo(s * 14, -66);
      ctx.lineTo(s * 32, -62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // الرأس
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.roundRect(-12, -104, 24, 26, 5);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.stroke();
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.moveTo(-4, -104);
    ctx.lineTo(0, -116);
    ctx.lineTo(4, -104);
    ctx.fill();
    // العين
    ctx.fillStyle = pose === "stun" || dying ? "#1a1a1a" : "#fff3d0";
    ctx.fillRect(-1, -94, 11, 4);
    if (!(pose === "stun")) glow(ctx, 5, -92, enraged ? 24 : 18, trim, 0.75);

    // الذراع الأمامية + النصل
    let sx = 26, sy = -52, ang = 1.35, len = 52;
    if (pose === "telegraph") { sy = -62 - tele * 14; ang = 1.35 + (-1.9 - 1.35) * tele; len = 54; }
    else if (pose === "dash") { sx = 34; sy = -30; ang = 0; len = 70; }
    else if (pose === "slam") { sx = 26; sy = -78; ang = -1.57; len = 62; }
    else if (pose === "cast") { sx = 26; sy = -88; ang = -1.2; len = 58; }
    else if (pose === "stun") { sx = 20; sy = -40; ang = 1.75; len = 44; }
    else if (pose === "recover") { sx = 26; sy = -44; ang = 1.5; len = 48; }
    ctx.strokeStyle = dark;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(22, -72);
    ctx.lineTo(sx, sy);
    ctx.stroke();
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    ctx.fillStyle = "#dfe7ff";
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(len, -1);
    ctx.lineTo(len + 8, 0);
    ctx.lineTo(len, 1);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (pose === "dash" || pose === "cast" || (pose === "telegraph" && tele > 0.5)) glow(ctx, len * 0.6, 0, 42, trim, 0.55);
    ctx.restore();

    ctx.restore();
  };

  body(0);
  // انحراف «الفساد» (Glitch)
  if (corrupt > 0 && Math.sin(t * (enraged ? 14 : 9)) > (enraged ? 0.55 : 0.78)) {
    ctx.save();
    const by = -110 + ((t * 63) % 90);
    ctx.beginPath();
    ctx.rect(-60, by, 120, 14);
    ctx.clip();
    body(6 * (Math.sin(t * 40) > 0 ? 1 : -1), "#e879f9");
    ctx.restore();
  }
  ctx.restore();

  // الدرع
  if (shield) {
    const c = shield === "cyan" ? CYAN : GOLD;
    ctx.save();
    ctx.translate(x, y - 56);
    ctx.rotate(t * 0.9);
    ctx.fillStyle = c;
    ctx.globalAlpha = 0.13 + 0.05 * Math.sin(t * 5);
    ctx.beginPath();
    for (let a = 0; a < 6; a++) ctx.lineTo(Math.cos((Math.PI / 3) * a) * 62, Math.sin((Math.PI / 3) * a) * 62);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = c;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = c;
    ctx.font = "bold 13px monospace";
    ctx.textAlign = "center";
    ctx.globalAlpha = 0.95;
    ctx.fillText(shield === "cyan" ? "int" : "str", x, y - 132);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
export class Sentinel {
  constructor(world, o) {
    this.world = world;
    this.cfg = diffConfig(world.difficulty);
    this.arenaL = o.arenaL;
    this.arenaR = o.arenaR;
    this.x = o.x;
    this.y = world.room.groundY;
    this.facing = -1;
    this.t = 0;
    this.time = 0;
    this.state = "spawn";
    this.stT = 0;
    this.drill = o.drill || null;
    this.harmless = Boolean(o.drill);
    this.onProgress = o.onProgress;
    this.onDone = o.onDone;
    this.need = o.need || 6;
    this.progress = 0;
    this.maxHp = this.drill ? 9999 : this.cfg.bossHp;
    this.hp = this.maxHp;
    this.phase = 1;
    this.shield = null;
    this.hpSinceShield = 0;
    this.flash = 0;
    this.chain = 0;
    this.followDash = false;
    this.next = null;
    this.waves = [];
    this.meteors = [];
    this.marker = null;
    this.vx = 0;
    this.touched = false;
    this.alive = true;
    this.lastAtk = "";
    this.queue = [];
    this.fightStarted = false;
    this.defeatedFired = false;
    this.slamPending = 0;
    this.yOff = 0;
    this.hidden = false;
    this.timers = [];
  }

  get spd() { return this.cfg.bossSpeed * [1, 1.15, 1.35][this.phase - 1]; }
  get teleTime() {
    return Math.max(0.28, 0.78 * this.cfg.telegraph / [1, 1.1, 1.28][this.phase - 1])
      * (this.drill && this.progress < 3 && this.drill === "dash" ? 1.33 : 1);
  }
  get vulnerable() { return !["spawn", "phase", "dying", "leap", "slam_wait"].includes(this.state) && !this.hidden; }

  schedule(ms, fn) {
    const id = setTimeout(() => {
      if (this.alive && this.state !== "dying") fn();
    }, ms);
    this.timers.push(id);
  }

  clearTimers() {
    for (const id of this.timers) clearTimeout(id);
    this.timers = [];
  }

  begin() {
    this.fightStarted = true;
    this.setState("recover", 0.65);
  }

  setState(s, dur = 0) {
    this.state = s;
    this.stT = dur;
    this.t0 = this.time;
  }

  hurtbox() { return { x: this.x - 22, y: this.y - 86, w: 44, h: 86 }; }

  // ---------------- اختيار الهجوم ----------------
  pickAttack() {
    if (this.drill === "dash") return "dash";
    if (this.drill === "wave") return "waves";
    if (this.drill === "meteor") return "meteors";
    const p = this.phase;
    const pool = p === 1
      ? ["dash", "slam", "dash2"]
      : p === 2
        ? ["dash2", "slam", "slam_dash", "meteors", "waves"]
        : ["dash3", "slam_dash", "meteors", "waves", "meteors", "dash2"];
    let a;
    do { a = pool[(Math.random() * pool.length) | 0]; } while (a === this.lastAtk && pool.length > 1);
    this.lastAtk = a;
    return a;
  }

  startAttack(a) {
    const pl = this.world.player;
    this.facing = pl.x < this.x ? -1 : 1;
    this.followDash = false;
    if (a.startsWith("dash")) {
      this.chain = a === "dash2" ? 1 : a === "dash3" ? 2 : 0;
      this.next = "dash";
      this.setState("telegraph", this.teleTime);
    } else if (a === "slam" || a === "slam_dash") {
      this.next = "slam";
      this.followDash = a === "slam_dash";
      this.setState("telegraph", this.teleTime * 0.85);
    } else if (a === "waves") {
      this.next = "waves";
      this.setState("telegraph", this.teleTime * 0.78);
    } else if (a === "meteors") {
      this.next = "meteors";
      this.setState("telegraph", this.teleTime * 0.72);
    }
    audio.sfx("telegraph");
  }

  breakShield() {
    if (!this.shield) return;
    this.shield = null;
    this.hpSinceShield = 0;
    audio.sfx("shieldBreak");
    this.world.addShake(8, 0.35);
    this.world.spawnParts(this.x, this.y - 56, 28, "#fff3d0", { speed: 230, life: 0.7, size: 3 });
    this.waves = [];
    this.meteors = [];
    this.setState("stun", 2.8);
  }

  setShield() {
    this.shield = Math.random() < 0.5 ? "cyan" : "gold";
    audio.sfx("shieldUp");
    this.world.toast(this.shield === "cyan" ? "درع سماوي — اخترقه بنوع int (B)" : "درع ذهبي — اخترقه بنوع str (B)", 3000);
  }

  // ---------------- الإصابات ----------------
  hitPlayer(dir, dmg = 1) {
    if (this.harmless) {
      if (!this.touched) { this.touched = true; this.world.toast("لمستك الضربة — حاول مرة أخرى", 1200); audio.sfx("wrong"); }
      return;
    }
    this.world.hurtPlayer(dmg, dir);
  }

  takeHit() {
    const w = this.world;
    this.flash = 0.1;
    w.hitstop = 0.05;
    if (this.harmless) {
      audio.sfx("hit");
      w.spawnParts(this.x, this.y - 50, 6, "#5ee7ff", { speed: 100, life: 0.3 });
      return;
    }
    if (this.shield) {
      audio.sfx("click");
      w.spawnParts(this.x + this.facing * 20, this.y - 50, 8, this.shield === "cyan" ? CYAN : GOLD, { speed: 140, life: 0.3 });
      if (!this._shieldTipped) { this._shieldTipped = true; w.toast("الدرع يمنع الضرر — اضغط «اختراق» (B)", 3200); }
      return;
    }
    audio.sfx("hit");
    w.addShake(3, 0.12);
    w.spawnParts(this.x, this.y - 54, 10, this.phase === 3 ? "#f43f5e" : "#fb923c", { speed: 160, life: 0.4, size: 3 });
    this.hp -= 1;
    this.hpSinceShield += 1;
    if (this.hp <= 0) { this.die(); return; }
    const pct = this.hp / this.maxHp;
    if (this.phase === 1 && pct <= 0.68) this.startPhase(2);
    else if (this.phase === 2 && pct <= 0.35) this.startPhase(3);
  }

  startPhase(n) {
    this.phase = n;
    this.waves = [];
    this.meteors = [];
    this.marker = null;
    this.hidden = false;
    this.yOff = 0;
    this.clearTimers();
    this.setState("phase", 2.2);
    audio.sfx("roar");
    audio.sfx("boom");
    this.world.addShake(9, 0.65);
    this.world.game.bossPhase(n, this);
  }

  die() {
    this.clearTimers();
    this.setState("dying", 3.2);
    this.waves = [];
    this.meteors = [];
    this.shield = null;
    this.hidden = false;
    this.yOff = 0;
    audio.sfx("boom");
    this.world.addShake(11, 1);
    this.world.game.bossDying(this);
  }

  // ---------------- التحديث ----------------
  update(dt, world) {
    this.time += dt;
    this.t += dt;
    if (this.flash > 0) this.flash -= dt;
    const pl = world.player;
    const G = world.room.groundY;
    this.stT -= dt;

    if (this.state === "spawn") return;

    // ضربات اللاعب
    const box = world.attackBox();
    if (box && !pl.hitDone && this.vulnerable) {
      const hb = this.hurtbox();
      if (box.x < hb.x + hb.w && box.x + box.w > hb.x && box.y < hb.y + hb.h && box.y + box.h > hb.y) {
        pl.hitDone = true;
        this.takeHit();
      }
    }

    // تجديد الدرع في المراحل 2 و3
    const shieldThreshold = this.phase === 3 ? Math.max(2, Math.ceil(this.maxHp * 0.11)) : Math.max(3, Math.ceil(this.maxHp * 0.14));
    if (!this.harmless && this.phase >= 2 && !this.shield && this.state === "recover" && this.hpSinceShield >= shieldThreshold) {
      this.setShield();
    }

    switch (this.state) {
      case "recover":
        this.vx = 0;
        if (this.stT <= 0) this.startAttack(this.pickAttack());
        break;
      case "idle":
        if (this.stT <= 0) this.startAttack(this.pickAttack());
        break;
      case "telegraph": {
        this.facing = this.chain > 0 || this.stT > this.teleTime * 0.4 ? (pl.x < this.x ? -1 : 1) : this.facing;
        if (this.stT <= 0) this.beginAction();
        break;
      }
      case "dash": {
        this.x += this.vx * dt;
        const edge = this.facing < 0 ? this.x <= this.arenaL + 30 : this.x >= this.arenaR - 30;
        if (edge || this.stT <= 0) {
          this.x = Math.max(this.arenaL + 30, Math.min(this.arenaR - 30, this.x));
          this.vx = 0;
          this.afterDash();
        } else {
          const bx = this.facing > 0 ? this.x - 10 : this.x - 80, bw = 90;
          if (pl.x + 7 > bx && pl.x - 7 < bx + bw && pl.y > G - 36 && pl.y - 36 < G) this.hitPlayer(this.facing);
          if (Math.random() < 0.55) world.spawnParts(this.x - this.facing * 20, G - 4, 1, this.phase === 3 ? "#f43f5e" : "#fb923c", { speed: 55, life: 0.3, up: 22 });
        }
        break;
      }
      case "leap": {
        const k = 1 - this.stT / 0.45;
        this.yOff = Math.sin(Math.min(1, k) * Math.PI * 0.5) * 260;
        if (this.stT <= 0) { this.hidden = true; this.setState("slam_wait", 0.68 / this.spd); this.marker = { x: pl.x, lock: false }; }
        break;
      }
      case "slam_wait": {
        if (this.marker && !this.marker.lock) {
          this.marker.x += (pl.x - this.marker.x) * Math.min(1, dt * 8);
          if (this.stT < 0.28) this.marker.lock = true;
        }
        if (this.stT <= 0) this.land();
        break;
      }
      case "slam": {
        this.yOff = Math.max(0, this.yOff - 960 * dt);
        if (this.stT <= 0) {
          if (this.followDash && !this.harmless) {
            this.followDash = false;
            this.facing = pl.x < this.x ? -1 : 1;
            this.chain = this.phase >= 3 ? 1 : 0;
            this.next = "dash";
            audio.sfx("telegraph");
            this.setState("telegraph", Math.max(0.28, this.teleTime * 0.55));
          } else {
            this.setState("recover", 0.9 / this.spd);
          }
        }
        break;
      }
      case "waves": {
        if (this.slamPending > 0) {
          this.slamPending -= dt;
          if (this.slamPending <= 0 && this.queue.length) {
            const side = this.queue.shift();
            this.launchWave(side);
            this.slamPending = (this.phase >= 3 ? 0.52 : 0.68) / this.spd;
          }
        }
        if (this.stT <= 0 && !this.queue.length) this.setState("recover", 0.88 / this.spd);
        break;
      }
      case "cast": {
        if (this.stT <= 0) this.setState("recover", 0.72 / this.spd);
        break;
      }
      case "stun":
        this.vx = 0;
        if (this.stT <= 0) this.setState("recover", 0.55);
        break;
      case "phase":
        if (this.stT <= 0) {
          if (!this.harmless) this.setShield();
          this.setState("recover", 0.55);
        }
        break;
      case "dying":
        if (Math.random() < 0.5) world.spawnParts(this.x + (Math.random() - 0.5) * 40, this.y - Math.random() * 90, 1, Math.random() < 0.5 ? "#e879f9" : "#fb923c", { speed: 90, life: 0.6, size: 3 });
        if (this.stT <= 0 && !this.defeatedFired) { this.defeatedFired = true; this.alive = false; world.game.bossDefeated(this); }
        break;
      default: break;
    }

    // تحديث الموجات الأرضية
    for (const w of this.waves) {
      w.x += w.dir * w.speed * dt;
      w.life -= dt;
      if (!(pl.invul > 0) && pl.x + 7 > w.x - w.w / 2 && pl.x - 7 < w.x + w.w / 2 && pl.y > G - w.h && pl.y - 36 < G) this.hitPlayer(w.dir, 1);
      else if (!w.passed && ((w.dir > 0 && pl.x < w.x - 20) || (w.dir < 0 && pl.x > w.x + 20)) && this.drill === "wave" && !this.touched) {
        w.passed = true;
        this.bump();
      }
      if (Math.random() < 0.3) world.spawnParts(w.x, G - 3, 1, this.phase === 3 ? "#f43f5e" : "#fb923c", { speed: 30, life: 0.25, up: 40 });
    }
    this.waves = this.waves.filter((w) => w.life > 0 && w.x > this.arenaL - 40 && w.x < this.arenaR + 40);

    // تحديث أمطار الشظايا (Meteors)
    for (const mt of this.meteors) {
      mt.warn -= dt;
      if (mt.warn <= 0 && !mt.struck) {
        mt.struck = true;
        mt.active = 0.26;
        audio.sfx("slam");
        world.addShake(4, 0.16);
        world.spawnParts(mt.x, G, 12, this.phase === 3 ? "#f43f5e" : "#e879f9", { speed: 170, life: 0.45, size: 3, up: 85 });
        if (!(pl.invul > 0) && Math.abs(pl.x - mt.x) < mt.r && pl.y > G - 180) {
          this.hitPlayer(pl.x < mt.x ? -1 : 1, 1);
        } else if (this.drill === "meteor" && !this.touched) {
          mt.dodged = true;
          this.bump();
        }
      } else if (mt.struck) {
        mt.active -= dt;
      }
    }
    this.meteors = this.meteors.filter((mt) => !mt.struck || mt.active > 0);

    this.world.game.hud.setBoss(this.harmless ? null : { name: "THE SENTINEL", hp: Math.max(0, this.hp), max: this.maxHp, phase: this.phase, shield: this.shield });
    this.world.game.bossShieldChanged(this.shield);
  }

  beginAction() {
    if (this.next === "dash") {
      this.touched = false;
      this.vx = this.facing * 455 * this.spd;
      audio.sfx("dash");
      this.setState("dash", 1.35);
    } else if (this.next === "slam") {
      audio.sfx("jump");
      this.setState("leap", 0.45);
    } else if (this.next === "waves") {
      audio.sfx("roar");
      const sides = this.phase >= 3 ? [-1, 1, -1, 1, -1, 1] : [-1, 1, -1];
      this.queue = this.drill === "wave" ? [-1, 1, -1, 1] : sides;
      this.slamPending = 0.05;
      this.touched = false;
      this.setState("waves", 0.2);
    } else if (this.next === "meteors") {
      audio.sfx("roar");
      this.touched = false;
      this.spawnMeteorVolley();
      this.setState("cast", 1.05 / this.spd);
    }
  }

  spawnMeteorVolley() {
    const pl = this.world.player;
    const count = this.drill === "meteor" ? 3 : this.phase >= 3 ? 6 : 4;
    const span = this.arenaR - this.arenaL - 120;
    const baseWarn = Math.max(0.55, 0.92 * this.cfg.telegraph / (this.phase >= 3 ? 1.18 : 1));
    for (let i = 0; i < count; i++) {
      const targetX = i === 0
        ? Math.max(this.arenaL + 50, Math.min(this.arenaR - 50, pl.x))
        : this.arenaL + 60 + Math.random() * span;
      this.meteors.push({
        x: targetX,
        r: 22,
        warn: baseWarn + i * (this.phase >= 3 ? 0.17 : 0.24),
        maxWarn: baseWarn + i * (this.phase >= 3 ? 0.17 : 0.24),
        struck: false,
        active: 0,
      });
    }
  }

  afterDash() {
    if (this.drill === "dash" && !this.touched) this.bump();
    if (this.chain > 0) {
      this.chain--;
      this.facing = this.world.player.x < this.x ? -1 : 1;
      this.next = "dash";
      this.setState("telegraph", Math.max(0.24, this.teleTime * 0.42));
      audio.sfx("telegraph");
    } else {
      this.setState("recover", 0.85 / this.spd);
    }
  }

  land() {
    const w = this.world, pl = w.player, G = w.room.groundY;
    this.hidden = false;
    this.x = Math.max(this.arenaL + 40, Math.min(this.arenaR - 40, this.marker ? this.marker.x : this.x));
    this.marker = null;
    this.yOff = 120;
    audio.sfx("slam");
    w.addShake(8, 0.3);
    w.spawnParts(this.x, G, 20, this.phase === 3 ? "#f43f5e" : "#fb923c", { speed: 210, life: 0.6, size: 3, up: 65 });
    if (Math.abs(pl.x - this.x) < 42 && pl.y > G - 18) this.hitPlayer(pl.x < this.x ? -1 : 1);
    if (this.phase >= 2) {
      this.launchWave(-1);
      this.launchWave(1);
      if (this.phase >= 3) {
        this.schedule(360, () => { this.launchWave(-1); this.launchWave(1); });
      }
    }
    this.setState("slam", 0.22);
  }

  launchWave(side) {
    const fromSide = this.state === "waves" || this.drill === "wave";
    const x = fromSide ? (side > 0 ? this.arenaL + 10 : this.arenaR - 10) : this.x + side * 26;
    this.waves.push({ x, dir: side, speed: (this.phase >= 3 ? 195 : 175) * this.spd, w: 19, h: 24, life: 6, passed: false });
    audio.sfx("wave");
  }

  bump() {
    this.progress++;
    audio.sfx("correct");
    if (this.onProgress) this.onProgress(this.progress);
    if (this.onDone && this.progress >= this.need) { const f = this.onDone; this.onDone = null; f(); }
  }

  // ---------------- الرسم ----------------
  draw(ctx, world) {
    const camX = world.cam.x;
    const G = world.room.groundY;
    if (this.state === "spawn" && !this.visible) return;
    const x = this.x - camX;

    // مؤشر الضربة العمودية
    if (this.marker) {
      const mx = this.marker.x - camX;
      ctx.strokeStyle = this.marker.lock ? DANGER : "rgba(251,146,60,0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(mx, G - 1, 38, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = this.marker.lock ? "rgba(255,68,102,0.22)" : "rgba(251,146,60,0.1)";
      ctx.fill();
    }

    // أمطار الشظايا (تحذير ثم شعاع ضرب)
    for (const mt of this.meteors) {
      const mx = mt.x - camX;
      if (!mt.struck) {
        const k = 1 - Math.max(0, mt.warn) / Math.max(0.01, mt.maxWarn);
        ctx.fillStyle = `rgba(244,63,94,${0.08 + 0.28 * k})`;
        ctx.fillRect(mx - mt.r * 0.7, 0, mt.r * 1.4, G);
        ctx.strokeStyle = k > 0.75 ? "#fff1f2" : "#f43f5e";
        ctx.lineWidth = 1 + k * 2;
        ctx.beginPath();
        ctx.ellipse(mx, G - 2, mt.r * (1.2 - k * 0.4), 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const alpha = Math.max(0, mt.active / 0.26);
        ctx.fillStyle = `rgba(255,241,242,${alpha * 0.92})`;
        ctx.fillRect(mx - mt.r * 0.65, 0, mt.r * 1.3, G);
        glow(ctx, mx, G - 20, 48, "#f43f5e", alpha * 0.85);
      }
    }

    // خط تحذير الاندفاع
    if (this.state === "telegraph" && this.next === "dash") {
      const tele = 1 - Math.max(0, this.stT) / Math.max(0.01, this.teleTime);
      const dir = this.facing;
      ctx.fillStyle = `rgba(255,68,102,${0.12 + 0.25 * tele})`;
      const ex = dir > 0 ? this.arenaR : this.arenaL;
      const x0 = Math.min(x, ex - camX), w = Math.abs(ex - this.x);
      ctx.fillRect(x0, G - 36, w, 36);
    }

    if (!this.hidden) {
      const pose = this.state === "telegraph" ? "telegraph" : this.state === "dash" ? "dash" : this.state === "slam" || this.state === "leap" ? "slam" : this.state === "cast" ? "cast" : this.state === "stun" ? "stun" : this.state === "recover" ? "recover" : "idle";
      const tele = this.state === "telegraph" ? Math.min(1, 1 - Math.max(0, this.stT) / Math.max(0.01, this.teleTime)) : 0;
      const dying = this.state === "dying" ? 1 : 0;
      const alpha = dying ? Math.max(0.2, this.stT / 3.2) : 1;
      const flashT = this.state === "telegraph" && Math.floor(this.time * 16) % 2 === 0 ? 0.06 : this.flash;
      drawSentinel(ctx, {
        x, y: G - this.yOff, t: this.time, facing: this.facing, pose, flash: flashT, shield: this.shield,
        corrupt: this.phase >= 2 || dying ? 1 : 0, tele, lean: pose === "dash" ? 0.18 : pose === "stun" ? 0.12 : pose === "telegraph" ? -0.1 * tele : 0,
        alpha, dying, shadowTint: this.harmless, enraged: this.phase === 3,
      });
    }

    // الموجات
    for (const wv of this.waves) {
      const wx = wv.x - camX;
      const wc = this.phase === 3 ? "#f43f5e" : "#fb923c";
      ctx.fillStyle = this.phase === 3 ? "rgba(244,63,94,0.9)" : "rgba(251,146,60,0.88)";
      ctx.beginPath();
      ctx.moveTo(wx - wv.w / 2, G);
      ctx.quadraticCurveTo(wx, G - wv.h * 1.45, wx + wv.w / 2, G);
      ctx.closePath();
      ctx.fill();
      glow(ctx, wx, G - 8, 28, wc, 0.55);
    }
  }
}
