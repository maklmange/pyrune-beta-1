// ==========================================================================
// World: محرك المنصّات (حركة RUNE، تصادم، كاميرا، تفاعل، انتقال بين الغرف).
// منطق الفصل نفسه (ماذا يحدث عند التفاعل) موجود في src/levels/chapter1.js
// ==========================================================================

import { input } from "../core/input.js";
import { audio } from "../core/audio.js";
import { getFlag, setFlag, patchSave, loadSave } from "../core/saveManager.js";
import { drawRune, drawEcho } from "../player/rune.js";
import { VIEW_W, VIEW_H, buildVisuals, drawBackground, drawGround, drawGates, drawProps, drawInteractables, drawDarkness, glow } from "./render.js";

const GRAV = 900;
const PW = 14;
const PH = 36;

function makePlayer() {
  return {
    x: 100, y: 300, vx: 0, vy: 0, onGround: false, facing: 1,
    coyote: 0, jumpBuf: 0, dashT: 0, dashCd: 0, atkT: 0, atkCd: 0, hitDone: false,
    invul: 0, shields: 3, maxShields: 3, heat: 0, overheat: 0, sitting: false, dead: false, castT: 0,
  };
}

export class World {
  constructor(game, chapter) {
    this.game = game;
    this.chapter = chapter;
    this.room = null;
    this.vis = null;
    this.cam = { x: 0 };
    this.player = makePlayer();
    this.entities = [];
    this.parts = [];
    this.t = 0;
    this.locked = false; // قفل التحكم أثناء المشاهد
    this.busy = false; // تفاعل جارٍ
    this.transitioning = false;
    this.nearId = null;
    this.shake = { t: 0, m: 0 };
    this.echo = { x: 0, y: 0 };
    this.hitstop = 0;
    this.dark = document.createElement("canvas");
    this.dark.width = VIEW_W;
    this.dark.height = VIEW_H;
    this.darkCtx = this.dark.getContext("2d");
    this.flags = {};
    this.refreshFlags();
  }

  // ---------------- الأعلام (worldFlags) ----------------
  refreshFlags() {
    const s = loadSave();
    this.flags = s ? { ...s.worldFlags } : {};
    if (s) {
      this.player.maxShields = s.maxShields || 3;
      this.player.shields = this.player.maxShields;
    }
  }
  flag(name) { return Boolean(this.flags[name]); }
  setFlag(name, v = true) {
    this.flags[name] = v;
    setFlag(name, v);
  }

  get difficulty() { return this.game.difficulty; }

  // ---------------- تحميل الغرف ----------------
  loadRoom(id, spawnKey = "default") {
    const build = this.chapter.rooms[id];
    if (!build) throw new Error("غرفة غير معروفة: " + id);
    const room = build(this);
    room.id = id;
    room.groundY = room.groundY ?? 300;
    room.solids = room.solids || [];
    if (!room.noGround) room.solids.unshift({ x: -40, y: room.groundY, w: room.width + 80, h: 80 });
    const ex = room.exits || {};
    if (!ex.left) room.solids.push({ x: -30, y: -200, w: 30, h: 700 });
    if (!ex.right) room.solids.push({ x: room.width, y: -200, w: 30, h: 700 });
    this.room = room;
    this.vis = buildVisuals(room);
    this.entities = [];
    this.parts = [];
    this.nearId = null;
    const sp = (room.spawns && (room.spawns[spawnKey] || room.spawns.default)) || { x: 100, y: room.groundY };
    const p = this.player;
    p.x = sp.x; p.y = sp.y ?? room.groundY; p.vx = 0; p.vy = 0;
    p.facing = sp.face ?? 1;
    p.sitting = false; p.dashT = 0; p.atkT = 0;
    this.echo.x = p.x - 20; this.echo.y = p.y - 50;
    this.cam.x = Math.max(0, Math.min(room.width - VIEW_W, p.x - VIEW_W / 2));
    this.camLock = null;
    if (room.music) audio.playMusic(room.music);
    patchSave({ currentArea: room.area || room.name, roomLast: id });
    this.game.hud.setRoom(room);
    this.chapter.onEnter && this.chapter.onEnter(id, this);
  }

  async goTo(roomId, spawn) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.locked = true;
    await this.game.fade(1, 260);
    this.loadRoom(roomId, spawn);
    await this.game.fade(0, 320);
    this.locked = false;
    this.transitioning = false;
  }

  // ---------------- أدوات ----------------
  solidActive(s) {
    if (s.unless && this.flag(s.unless)) return false;
    if (s.when && !s.when(this)) return false;
    return true;
  }
  addShake(m = 4, t = 0.2) { this.shake.m = Math.max(this.shake.m, m); this.shake.t = Math.max(this.shake.t, t); }
  toast(text, ms = 2600) { this.game.hud.toast(text, ms); }
  spawnParts(x, y, n, color, { speed = 120, life = 0.5, size = 2, up = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, life: life * (0.6 + Math.random() * 0.6), max: life, color, size });
    }
  }
  lights() {
    const L = [{ x: this.player.x, y: this.player.y - 22, r: this.room.darkRadius || 130 }, { x: this.echo.x, y: this.echo.y, r: 80 }];
    for (const it of this.room.interactables || []) {
      if (it.kind === "lamp" && it.lit && it.lit(this)) L.push({ x: it.x, y: this.room.groundY - 96, r: 240 });
      else if (it.glowR) L.push({ x: it.x, y: this.room.groundY - 40, r: it.glowR });
    }
    return L;
  }

  // ---------------- اللاعب ----------------
  hurtPlayer(dmg = 1, dir = 1) {
    const p = this.player;
    if (p.invul > 0 || p.dead || p.dashT > 0) return false;
    p.shields -= dmg;
    p.invul = 1.3;
    p.vx = dir * 170;
    p.vy = -170;
    p.onGround = false;
    p.atkT = 0;
    audio.sfx("hurt");
    this.addShake(5, 0.25);
    this.hitstop = 0.06;
    this.spawnParts(p.x, p.y - 20, 12, "#ff7b9c", { speed: 140, life: 0.5, size: 2.5 });
    if (p.shields <= 0) { p.dead = true; this.locked = true; this.game.onPlayerDown(); }
    return true;
  }

  heal() {
    const p = this.player;
    p.shields = p.maxShields;
    p.heat = 0;
    p.overheat = 0;
    p.dead = false;
  }

  attackBox() {
    const p = this.player;
    if (p.atkT <= 0.06 || p.atkT > 0.2) return null;
    const w = 34, h = 34;
    return { x: p.facing > 0 ? p.x + 4 : p.x - 4 - w, y: p.y - 40, w, h };
  }

  // ---------------- التحديث ----------------
  update(dtRaw) {
    let dt = Math.min(dtRaw, 0.033);
    if (this.hitstop > 0) { this.hitstop -= dt; dt *= 0.08; }
    this.t += dt;
    const p = this.player;
    const room = this.room;
    if (!room) return;
    const canControl = !this.locked && !this.busy && !p.dead && !this.transitioning;

    // مؤقتات
    p.coyote -= dt; p.jumpBuf -= dt; p.dashCd -= dt; p.atkCd -= dt; p.atkT -= dt; p.dashT -= dt; p.invul -= dt; p.castT -= dt;
    if (p.overheat > 0) { p.overheat -= dt; if (p.overheat <= 0) p.heat = 55; }
    else p.heat = Math.max(0, p.heat - 12 * dt);

    if (canControl) {
      const ax = input.axis;
      if (p.dashT <= 0) {
        const target = ax * 130;
        const acc = (p.onGround ? 1300 : 800) * dt;
        if (p.vx < target) p.vx = Math.min(target, p.vx + acc); else if (p.vx > target) p.vx = Math.max(target, p.vx - acc);
        if (ax) p.facing = ax;
      }
      if (input.pressed("jump")) p.jumpBuf = 0.12;
      if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = -420; p.jumpBuf = 0; p.coyote = 0; p.onGround = false; audio.sfx("jump"); }
      if (!input.held.jump && p.vy < -160) p.vy = -160;
      if (input.pressed("dash") && p.dashCd <= 0 && p.overheat <= 0) {
        p.dashT = 0.17; p.dashCd = 0.65; p.vx = p.facing * 340; p.vy = 0; p.invul = Math.max(p.invul, 0.2);
        p.heat += 14; audio.sfx("dash");
        this.spawnParts(p.x, p.y - 16, 6, "#5ee7ff", { speed: 60, life: 0.3 });
      }
      if (input.pressed("attack") && p.atkCd <= 0 && p.overheat <= 0) {
        p.atkT = 0.24; p.atkCd = 0.3; p.hitDone = false; p.heat += 7; audio.sfx("attack");
      }
      if (input.pressed("interact")) this.tryInteract();
    } else {
      p.vx *= 0.85;
      if (this.locked && !p.dead) input.clearEdges();
    }
    if (p.heat >= 100 && p.overheat <= 0) { p.overheat = 1.8; p.heat = 100; this.toast("حرارة زائدة! انتظر لتبرد", 1400); audio.sfx("fail"); }

    // فيزياء
    if (p.dashT > 0) p.vy = 0; else p.vy = Math.min(520, p.vy + GRAV * dt);
    const wasGround = p.onGround;
    this.moveX(p, p.vx * dt);
    this.moveY(p, p.vy * dt);
    if (p.onGround) { p.coyote = 0.1; if (!wasGround) { audio.sfx("land"); this.spawnParts(p.x, p.y, 4, "#8492b4", { speed: 50, life: 0.3 }); } }
    this.stepSound(dt, canControl);

    // حدود الغرفة والمخارج
    const ex = room.exits || {};
    const canL = ex.left && (!ex.left.when || ex.left.when(this));
    const canR = ex.right && (!ex.right.when || ex.right.when(this));
    if (p.x < 6 && !canL) p.x = 6;
    if (p.x > room.width - 6 && !canR) p.x = room.width - 6;
    if (!this.transitioning && canControl) {
      if (canL && p.x < 2) this.goTo(ex.left.to, ex.left.spawn || "right");
      else if (canR && p.x > room.width - 2) this.goTo(ex.right.to, ex.right.spawn || "left");
    }
    if (p.y > 520) { p.y = room.groundY; p.vy = 0; }

    // الأعداء/الكيانات
    for (const e of this.entities) e.update(dt, this);
    this.entities = this.entities.filter((e) => e.alive !== false);

    // التفاعل القريب
    this.nearId = null;
    if (canControl) {
      let best = 1e9;
      for (const it of room.interactables || []) {
        if (it.hidden && it.hidden(this)) continue;
        if (it.when && !it.when(this)) continue;
        const d = Math.abs(p.x - it.x);
        if (d <= (it.range || 44) && d < best) { best = d; this.nearId = it.id; }
      }
    }
    if (this.chapter.onTick) this.chapter.onTick(this, dt);

    // ECHO
    const tx = p.x - p.facing * 16, ty = p.y - 52 + Math.sin(this.t * 2) * 5;
    this.echo.x += (tx - this.echo.x) * Math.min(1, dt * 4);
    this.echo.y += (ty - this.echo.y) * Math.min(1, dt * 4);

    // كاميرا
    const lock = this.camLock;
    const lo = lock ? lock.min : 0, hi = lock ? lock.max : Math.max(0, room.width - VIEW_W);
    const target = Math.max(lo, Math.min(hi, p.x - VIEW_W / 2 + p.facing * 30));
    this.cam.x += (target - this.cam.x) * Math.min(1, dt * 5);

    // جسيمات
    for (const q of this.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 200 * dt; q.life -= dt; }
    this.parts = this.parts.filter((q) => q.life > 0);
    if (this.shake.t > 0) this.shake.t -= dt; else this.shake.m = 0;

    this.game.hud.update(p);
  }

  stepSound(dt, canControl) {
    const p = this.player;
    this._stepT = (this._stepT || 0) - dt;
    if (canControl && p.onGround && Math.abs(p.vx) > 40 && this._stepT <= 0) { audio.sfx("step"); this._stepT = 0.28; }
  }

  // ---------------- التصادم ----------------
  activeSolids() { return this.room.solids.filter((s) => this.solidActive(s)); }

  moveX(p, dx) {
    p.x += dx;
    for (const s of this.activeSolids()) {
      if (p.x + PW / 2 > s.x && p.x - PW / 2 < s.x + s.w && p.y > s.y + 0.5 && p.y - PH < s.y + s.h) {
        if (dx > 0 || p.vx > 0) p.x = s.x - PW / 2;
        else p.x = s.x + s.w + PW / 2;
        p.vx = 0;
        if (p.dashT > 0) p.dashT = 0;
      }
    }
  }

  moveY(p, dy) {
    const prevBottom = p.y;
    p.y += dy;
    p.onGround = false;
    for (const s of this.activeSolids()) {
      if (p.x + PW / 2 > s.x && p.x - PW / 2 < s.x + s.w && p.y > s.y && p.y - PH < s.y + s.h) {
        if (p.vy >= 0 && prevBottom <= s.y + 1) { p.y = s.y; p.vy = 0; p.onGround = true; }
        else if (p.vy < 0) { p.y = s.y + s.h + PH; p.vy = 0; }
      }
    }
    for (const pl of this.room.platforms || []) {
      if (p.vy >= 0 && p.x + PW / 2 > pl.x && p.x - PW / 2 < pl.x + pl.w && prevBottom <= pl.y + 1 && p.y >= pl.y) {
        p.y = pl.y; p.vy = 0; p.onGround = true;
      }
    }
  }

  // ---------------- التفاعل ----------------
  async tryInteract() {
    if (!this.nearId || this.busy) return;
    const id = this.nearId;
    this.busy = true;
    audio.sfx("confirm");
    try {
      await this.chapter.onInteract(id, this);
    } catch (e) {
      console.error("[interact]", id, e);
    } finally {
      this.busy = false;
      input.clearEdges();
    }
  }

  get nearItem() {
    return this.nearId ? (this.room.interactables || []).find((i) => i.id === this.nearId) : null;
  }

  // ---------------- الرسم ----------------
  draw(ctx) {
    const room = this.room;
    if (!room) return;
    const p = this.player;
    const camX = this.cam.x;
    ctx.save();
    if (this.shake.t > 0) ctx.translate((Math.random() - 0.5) * this.shake.m, (Math.random() - 0.5) * this.shake.m);
    drawBackground(ctx, room, this.vis, camX, this.t);
    drawProps(ctx, this, this.t);
    drawGround(ctx, room, camX);
    drawInteractables(ctx, this, this.t);
    drawGates(ctx, room, camX, this.t);
    for (const e of this.entities) e.draw(ctx, this);

    // البطل
    if (!p.dead || this.game.showPlayerWhileDead) {
      const st = p.invul > 1.0 ? "hurt" : p.atkT > 0 || p.castT > 0 ? "cast" : !p.onGround ? "jump" : Math.abs(p.vx) > 25 ? "run" : "idle";
      if (p.dashT > 0) {
        ctx.globalAlpha = 0.3;
        drawRune(ctx, { x: p.x - camX - p.facing * 18, y: p.y, scale: 0.5, state: "run", t: this.t, facing: p.facing, showShadow: false });
        ctx.globalAlpha = 1;
      }
      if (!(p.invul > 0 && p.invul < 1.0 && Math.floor(this.t * 20) % 2 === 0)) {
        drawRune(ctx, { x: p.x - camX, y: p.y, scale: 0.5, state: st, t: this.t, facing: p.facing, showShadow: p.onGround, groundY: this.room.groundY });
      }
      // ضربة النبض
      if (p.atkT > 0.04 && p.atkT < 0.22) {
        const k = 1 - p.atkT / 0.22;
        ctx.save();
        ctx.translate(p.x - camX + p.facing * 20, p.y - 24);
        ctx.scale(p.facing, 1);
        ctx.strokeStyle = `rgba(232,121,249,${0.9 - k * 0.7})`;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(-4, 0, 22, -1.0 + k * 0.5, 1.0 + k * 0.5);
        ctx.stroke();
        ctx.strokeStyle = `rgba(94,231,255,${0.8 - k * 0.7})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-4, 0, 17, -0.9 + k * 0.5, 0.9 + k * 0.5);
        ctx.stroke();
        ctx.restore();
      }
    }
    // ECHO
    glow(ctx, this.echo.x - camX, this.echo.y, 22, "#fbbf24", 0.5);
    drawEcho(ctx, { x: this.echo.x - camX, y: this.echo.y + 12, t: this.t, state: "idle", scale: 0.32 });

    for (const q of this.parts) {
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.fillStyle = q.color;
      ctx.fillRect(q.x - camX - q.size / 2, q.y - q.size / 2, q.size, q.size);
    }
    ctx.globalAlpha = 1;

    if (room.dark) drawDarkness(ctx, this, this.dark, this.darkCtx, room.dark);

    // سؤال/مفتاح التفاعل
    const it = this.nearItem;
    if (it) {
      const x = it.x - camX;
      const y = (it.labelY ?? room.groundY - 118);
      const label = `${this.game.isTouch ? "" : "E · "}${it.label}`;
      ctx.font = "bold 13px 'Cairo', system-ui, sans-serif";
      ctx.direction = "rtl";
      ctx.textAlign = "center";
      const w = ctx.measureText(label).width + 20;
      ctx.fillStyle = "rgba(8,12,32,0.82)";
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - 14, w, 24, 8);
      ctx.fill();
      ctx.strokeStyle = it.color || "#5ee7ff";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#f2f7ff";
      ctx.fillText(label, x, y + 3);
      ctx.direction = "inherit";
    }
    ctx.restore();
  }
}
