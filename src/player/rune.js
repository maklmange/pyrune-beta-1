// ==========================================================================
// RUNE & ECHO — رسم البطل والرفيق برمجياً (Canvas 2D)
// نقطة الأصل (0, 0) عند منتصف القدمين، والاتجاه للأعلى سالب.
// ==========================================================================

export const RUNE_STATES = ["idle", "run", "jump", "cast", "hurt"];

const COL = {
  cloak: "#1b1f4a",
  cloakLight: "#2d3478",
  hood: "#12143a",
  void: "#04050d",
  glow: "#5ee7ff",
  accent: "#aee8af",
  pink: "#e879f9",
  hurt: "#ff7b9c",
  echo: "#fbbf24",
  echoBright: "#fef08a",
};

export function drawRune(ctx, opts = {}) {
  const {
    x = 0,
    y = 0,
    scale = 1,
    state = "idle",
    t = 0,
    facing = 1,
    showShadow = state !== "jump",
    groundY = null,
    accentColor = null,
  } = opts;

  const running = state === "run";
  const jumping = state === "jump";
  const casting = state === "cast";
  const hurt = state === "hurt";

  const glowColor = hurt
    ? COL.hurt
    : casting
    ? COL.pink
    : accentColor || COL.glow;

  const bob = running ? Math.abs(Math.sin(t * 10)) * -3 : Math.sin(t * 2) * -1.5;
  const lean = running ? 0.13 : jumping ? -0.06 : hurt ? -0.18 : 0;
  const stretch = jumping ? 1.06 : 1;

  // رسم ظل الأرض بشكل مستقل (لا يطير مع البطل إذا تم تمرير groundY)
  if (showShadow || groundY !== null) {
    const sy = groundY !== null ? groundY : y + 1;
    const dist = Math.max(0, sy - y);
    const shadowScale = Math.max(0.45, 1 - dist / 160);
    const shadowAlpha = Math.max(0.1, 0.36 * shadowScale);

    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(x, sy, 18 * scale * shadowScale, 4 * scale * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);
  if (hurt) ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(t * 30));

  ctx.translate(0, bob);
  ctx.rotate(lean);
  ctx.scale(1, stretch);

  drawScarf(ctx, t, running, jumping, casting);
  drawLegs(ctx, t, running, jumping);
  drawCloak(ctx, t, running, glowColor);
  drawChestRune(ctx, t, facing, glowColor);
  if (casting) drawCast(ctx, t, glowColor);
  drawHood(ctx, t, hurt, glowColor);

  ctx.restore();
}

function drawLegs(ctx, t, running, jumping) {
  ctx.fillStyle = COL.hood;
  const swing = running ? Math.sin(t * 10) * 7 : 0;
  const tuck = jumping ? -5 : 0;
  const legH = Math.max(6, 16 + tuck);
  ctx.beginPath();
  ctx.roundRect(-9 + swing, -16 + tuck, 7, legH, 3);
  ctx.roundRect(2 - swing, -16 + tuck, 7, legH, 3);
  ctx.fill();
}

function drawCloak(ctx, t, running, glowColor) {
  const wave = Math.sin(t * (running ? 12 : 3)) * (running ? 4 : 1.5);
  const g = ctx.createLinearGradient(0, -56, 0, -12);
  g.addColorStop(0, COL.cloakLight);
  g.addColorStop(1, COL.cloak);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-12, -54);
  ctx.quadraticCurveTo(-22, -34, -20 + wave, -12);
  ctx.lineTo(-10, -9 - wave * 0.4);
  ctx.lineTo(0, -12 + wave * 0.3);
  ctx.lineTo(10, -9 + wave * 0.4);
  ctx.lineTo(20 - wave, -12);
  ctx.quadraticCurveTo(22, -34, 12, -54);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = glowColor;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawChestRune(ctx, t, facing, glowColor) {
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.save();
  // إلغاء الانعكاس الأفقي ليظل حرف R مقروءاً دائماً في الاتجاهين
  if (facing < 0) ctx.scale(-1, 1);

  ctx.strokeStyle = glowColor;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // هالة خفيفة بديلة عن shadowBlur لتحسين الأداء على الموبايل
  ctx.globalAlpha = 0.24 * pulse;
  ctx.lineWidth = 5;
  strokeRPath(ctx);

  // الخط الأساسي الحاد
  ctx.globalAlpha = 0.72 + 0.28 * pulse;
  ctx.lineWidth = 2;
  strokeRPath(ctx);
  ctx.restore();
}

function strokeRPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(-3.5, -44);
  ctx.lineTo(-3.5, -28);
  ctx.moveTo(-3.5, -44);
  ctx.lineTo(4.5, -39);
  ctx.lineTo(-3.5, -34);
  ctx.lineTo(5.5, -28);
  ctx.stroke();
}

function drawHood(ctx, t, hurt, glowColor) {
  ctx.fillStyle = COL.hood;
  ctx.beginPath();
  ctx.moveTo(-15, -52);
  ctx.quadraticCurveTo(-18, -78, 0, -80);
  ctx.quadraticCurveTo(18, -78, 15, -52);
  ctx.quadraticCurveTo(0, -46, -15, -52);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(167, 139, 250, 0.35)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // فتحة الوجه
  ctx.fillStyle = COL.void;
  ctx.beginPath();
  ctx.ellipse(3, -62, 9, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // العينان (مع رمشة طبيعية)
  const blink = Math.sin(t * 0.9) > 0.985 ? 0.2 : 1;
  ctx.save();
  ctx.fillStyle = hurt ? COL.hurt : glowColor;
  ctx.shadowColor = hurt ? COL.hurt : glowColor;
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.roundRect(1, -64, 3.2, 5 * blink, 1.5);
  ctx.roundRect(8, -64, 3.2, 5 * blink, 1.5);
  ctx.fill();
  ctx.restore();
}

function drawScarf(ctx, t, running, jumping, casting) {
  const flow = running ? 1 : jumping ? 0.78 : casting ? 0.55 : 0.2;
  const speed = running ? 12 : casting ? 8 : 4;
  const amp = running ? 5 : casting ? 3.5 : 2;
  const len = running ? 40 : 30;
  const bx = -9;
  const by = -50;
  const dx = -(0.45 + 0.55 * flow);
  const dy = (1 - flow) * 0.9 + 0.08;
  const dl = Math.hypot(dx, dy);
  const nx = -dy / dl;
  const ny = dx / dl;
  const n = 10;
  const top = [];
  const bottom = [];

  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const wave = Math.sin(t * speed - u * 4) * amp * u;
    const cx = bx + (dx / dl) * len * u + nx * wave;
    const cy = by + (dy / dl) * len * u + ny * wave;
    const w = 6.5 * (1 - u) + 1.8;
    top.push([cx + nx * w, cy + ny * w]);
    bottom.push([cx - nx * w, cy - ny * w]);
  }

  ctx.save();
  ctx.fillStyle = casting ? "#e5c3ff" : COL.accent;
  ctx.beginPath();
  ctx.moveTo(top[0][0], top[0][1]);
  for (let i = 1; i <= n; i++) ctx.lineTo(top[i][0], top[i][1]);
  for (let i = n; i >= 0; i--) ctx.lineTo(bottom[i][0], bottom[i][1]);
  ctx.closePath();
  ctx.fill();

  // خط مضيء وسط الوشاح لإعطاء عمق
  ctx.strokeStyle = "rgba(226, 248, 255, 0.5)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const mx = (top[i][0] + bottom[i][0]) / 2;
    const my = (top[i][1] + bottom[i][1]) / 2;
    if (i === 0) ctx.moveTo(mx, my);
    else ctx.lineTo(mx, my);
  }
  ctx.stroke();
  ctx.restore();
}

function drawCast(ctx, t, glowColor) {
  // الذراع المرفوعة
  ctx.strokeStyle = COL.cloakLight;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(10, -50);
  ctx.lineTo(26, -68);
  ctx.stroke();

  // كرة الطاقة (هالة شفافة + نواة ساطعة لأداء أفضل)
  const r = 5 + Math.sin(t * 8) * 1;
  ctx.save();
  ctx.fillStyle = glowColor;
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  ctx.arc(28, -74, r * 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(28, -74, r, 0, Math.PI * 2);
  ctx.fill();

  // شظايا كود تدور حول كرة الطاقة
  ctx.fillStyle = "#e2f8ff";
  for (let i = 0; i < 4; i++) {
    const a = t * 3 + (i * Math.PI) / 2;
    ctx.fillRect(
      28 + Math.cos(a) * 14 - 1.5,
      -74 + Math.sin(a) * 14 - 1.5,
      3,
      3
    );
  }
  ctx.restore();
}

/** رسم الرفيق الذهبي ECHO يدور حول RUNE */
export function drawEcho(ctx, { x, y, t = 0, state = "idle", scale = 1 }) {
  const isCast = state === "cast";
  const isHurt = state === "hurt";
  const speed = isCast ? 4.4 : 1.9;
  const radius = (isCast ? 36 : 30) * scale;
  const ex = x + Math.cos(t * speed) * radius;
  const ey = y - 34 * scale + Math.sin(t * speed * 1.35) * 9 * scale;

  ctx.save();
  const base = isHurt ? COL.hurt : COL.echo;
  const core = isHurt ? "#fecaca" : COL.echoBright;

  // هالة خفيفة بدلاً من shadowBlur الثقيل
  ctx.fillStyle = base;
  ctx.globalAlpha = 0.26;
  ctx.beginPath();
  ctx.arc(ex, ey, 11 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(ex, ey, 4.5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}