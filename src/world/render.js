// ==========================================================================
// رسم العالم: خلفيات متعددة الطبقات (Parallax) + منصّات + عناصر الديكور.
// كل شيء مرسوم برمجياً. لا shadowBlur هنا — الهالات تُرسم بتدرجات شعاعية.
// ==========================================================================

export const VIEW_W = 640;
export const VIEW_H = 360;

export const THEMES = {
  terminal: { sky: ["#03040b", "#0a0f2b"], far: "#0b1033", mid: "#121a4a", ground: "#10163a", edge: "#5ee7ff", glyph: "#5ee7ff" },
  fields: { sky: ["#071033", "#1d1b60"], far: "#12235f", mid: "#1b3380", ground: "#13224f", edge: "#a78bfa", glyph: "#8fd8ff" },
  pipes: { sky: ["#050a15", "#0f2438"], far: "#0e2236", mid: "#163650", ground: "#0f2236", edge: "#34d399", glyph: "#34d399" },
  bench: { sky: ["#070a1c", "#1c1546"], far: "#141a44", mid: "#1d2358", ground: "#131a42", edge: "#fbbf24", glyph: "#fde68a" },
  arena: { sky: ["#090410", "#2d0f26"], far: "#2a1030", mid: "#40183a", ground: "#1d0f2c", edge: "#fb923c", glyph: "#fb923c" },
  training: { sky: ["#04100f", "#0d2b2a"], far: "#0d2a2a", mid: "#143c3c", ground: "#0e2626", edge: "#5ee7ff", glyph: "#5ee7ff" },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** يبني طبقات الخلفية مرة واحدة لكل غرفة */
export function buildVisuals(room) {
  const r = rng(room.seed || 7);
  const W = room.width;
  const far = [];
  for (let x = -40; x < W * 0.4 + VIEW_W; x += 28 + r() * 46) {
    far.push({ x, w: 30 + r() * 60, h: 60 + r() * 140 });
  }
  const mid = [];
  for (let x = -40; x < W * 0.7 + VIEW_W; x += 60 + r() * 120) {
    mid.push({ x, w: 22 + r() * 40, h: 70 + r() * 120, arch: r() > 0.6 });
  }
  const glyphs = [];
  const chars = ["0", "1", "{", "}", "(", ")", "=", "#", "<", ">", "0", "1"];
  for (let i = 0; i < 36; i++) {
    glyphs.push({ x: r() * (W + VIEW_W), y: r() * 280, c: chars[(r() * chars.length) | 0], s: 0.4 + r() * 0.8, a: 0.1 + r() * 0.25, f: 0.3 + r() });
  }
  return { far, mid, glyphs };
}

export function drawBackground(ctx, room, vis, camX, t) {
  const th = THEMES[room.theme] || THEMES.terminal;
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, th.sky[0]);
  g.addColorStop(1, th.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // شبكة بعيدة
  ctx.strokeStyle = "rgba(130,165,255,0.05)";
  ctx.lineWidth = 1;
  const gx = -((camX * 0.15) % 48);
  ctx.beginPath();
  for (let x = gx; x < VIEW_W; x += 48) { ctx.moveTo(x, 0); ctx.lineTo(x, VIEW_H); }
  for (let y = 20; y < VIEW_H; y += 48) { ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); }
  ctx.stroke();

  // طبقة بعيدة
  ctx.fillStyle = th.far;
  for (const b of vis.far) {
    const x = b.x - camX * 0.2;
    if (x + b.w < -10 || x > VIEW_W + 10) continue;
    ctx.fillRect(x, room.groundY - b.h, b.w, b.h + 80);
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    ctx.fillRect(x + 3, room.groundY - b.h + 6, 2, b.h - 12);
    ctx.fillStyle = th.far;
  }
  // طبقة وسطى (أعمدة وأقواس)
  ctx.fillStyle = th.mid;
  for (const b of vis.mid) {
    const x = b.x - camX * 0.5;
    if (x + b.w < -10 || x > VIEW_W + 10) continue;
    ctx.fillRect(x, room.groundY - b.h, b.w, b.h + 60);
    if (b.arch) {
      ctx.beginPath();
      ctx.arc(x + b.w + 22, room.groundY - b.h + 8, b.w * 0.6 + 14, Math.PI, 0);
      ctx.lineWidth = 6;
      ctx.strokeStyle = th.mid;
      ctx.stroke();
    }
  }
  // رموز عائمة
  ctx.font = "12px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = th.glyph;
  for (const gl of vis.glyphs) {
    const px = gl.x - camX * (0.35 + gl.s * 0.3);
    const x = ((px % (VIEW_W + 60)) + VIEW_W + 60) % (VIEW_W + 60) - 30;
    const y = (gl.y + t * 8 * gl.f) % (room.groundY + 10);
    ctx.globalAlpha = gl.a * (0.6 + 0.4 * Math.sin(t * gl.f * 2 + gl.x));
    ctx.fillText(gl.c, x, y);
  }
  ctx.globalAlpha = 1;
}

export function glow(ctx, x, y, r, color, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

export function drawGround(ctx, room, camX) {
  const th = THEMES[room.theme] || THEMES.terminal;
  for (const s of room.solids) {
    if (s.off) continue;
    const x = s.x - camX;
    if (x + s.w < -4 || x > VIEW_W + 4) continue;
    if (s.gate) continue; // البوابات ترسم كحواجز طاقة
    const g = ctx.createLinearGradient(0, s.y, 0, s.y + Math.min(s.h, 70));
    g.addColorStop(0, th.ground);
    g.addColorStop(1, "#05060f");
    ctx.fillStyle = g;
    ctx.fillRect(x, s.y, s.w, s.h);
    // حافة نيون علوية
    ctx.fillStyle = th.edge;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(x, s.y, s.w, 2);
    ctx.globalAlpha = 0.2;
    ctx.fillRect(x, s.y + 2, s.w, 3);
    ctx.globalAlpha = 1;
    // خطوط البلاط
    ctx.strokeStyle = "rgba(130,165,255,0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let tx = Math.ceil(s.x / 40) * 40; tx < s.x + s.w; tx += 40) {
      const xx = tx - camX;
      ctx.moveTo(xx, s.y + 4);
      ctx.lineTo(xx, Math.min(s.y + s.h, s.y + 60));
    }
    ctx.stroke();
  }
  for (const p of room.platforms || []) {
    const x = p.x - camX;
    if (x + p.w < -4 || x > VIEW_W + 4) continue;
    ctx.fillStyle = th.mid;
    ctx.fillRect(x, p.y, p.w, 8);
    ctx.fillStyle = th.edge;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(x, p.y, p.w, 2);
    ctx.globalAlpha = 1;
  }
}

/** حواجز الطاقة (البوابات المقفلة) */
export function drawGates(ctx, room, camX, t) {
  for (const s of room.solids) {
    if (!s.gate || s.off) continue;
    const x = s.x - camX;
    if (x + s.w < -4 || x > VIEW_W + 4) continue;
    ctx.fillStyle = "rgba(251,146,60,0.12)";
    ctx.fillRect(x, s.y, s.w, s.h);
    ctx.strokeStyle = "rgba(251,146,60,0.9)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const lx = x + (s.w / 5) * (i + 0.5);
      ctx.beginPath();
      ctx.moveTo(lx, s.y);
      for (let yy = s.y; yy < s.y + s.h; yy += 12) ctx.lineTo(lx + Math.sin(t * 8 + yy * 0.3 + i) * 2.5, yy);
      ctx.stroke();
    }
    ctx.fillStyle = "#fb923c";
    ctx.fillRect(x - 2, s.y, s.w + 4, 3);
    ctx.fillRect(x - 2, s.y + s.h - 3, s.w + 4, 3);
  }
}

// ---------------------------------------------------------------------------
// الديكور (props)
// ---------------------------------------------------------------------------
export function drawProps(ctx, world, t) {
  const room = world.room;
  const camX = world.cam.x;
  const th = THEMES[room.theme] || THEMES.terminal;
  for (const p of room.props || []) {
    const x = p.x - camX;
    if (x < -120 || x > VIEW_W + 120) continue;
    const y = p.y ?? room.groundY;
    switch (p.type) {
      case "pillar": {
        ctx.fillStyle = th.mid;
        ctx.fillRect(x - p.w / 2, y - p.h, p.w, p.h);
        ctx.fillStyle = th.edge;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x - p.w / 2, y - p.h, 2, p.h);
        ctx.globalAlpha = 1;
        break;
      }
      case "cables": {
        ctx.strokeStyle = "#1c2760";
        ctx.lineWidth = 3;
        for (let i = 0; i < (p.n || 3); i++) {
          ctx.beginPath();
          ctx.moveTo(x + i * 9, 0);
          ctx.quadraticCurveTo(x + i * 9 + Math.sin(t + i) * 6, p.h * 0.6, x + i * 9 + 4, p.h);
          ctx.stroke();
        }
        glow(ctx, x + 10, p.h, 14, th.edge, 0.35);
        break;
      }
      case "monitor": {
        ctx.fillStyle = "#0b1233";
        ctx.fillRect(x - 22, y - 62, 44, 34);
        ctx.strokeStyle = th.edge;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x - 22, y - 62, 44, 34);
        ctx.fillStyle = th.edge;
        ctx.globalAlpha = 0.55;
        for (let i = 0; i < 4; i++) ctx.fillRect(x - 17, y - 57 + i * 7, 8 + ((i * 13 + Math.floor(t * 2)) % 20), 2);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#101a4a";
        ctx.fillRect(x - 4, y - 28, 8, 28);
        break;
      }
      case "rubble": {
        ctx.fillStyle = "#18204f";
        ctx.beginPath();
        ctx.moveTo(x - p.w / 2, y);
        ctx.lineTo(x - p.w / 4, y - p.h);
        ctx.lineTo(x + p.w / 5, y - p.h * 0.7);
        ctx.lineTo(x + p.w / 2, y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = th.edge;
        ctx.globalAlpha = 0.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;
      }
      case "crystal": {
        const c = p.color || th.edge;
        glow(ctx, x, y - 22, 34, c, 0.4 + 0.15 * Math.sin(t * 2 + p.x));
        ctx.fillStyle = c;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(x, y - 40); ctx.lineTo(x + 8, y - 16); ctx.lineTo(x, y); ctx.lineTo(x - 8, y - 16);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        break;
      }
      case "pipe": {
        ctx.fillStyle = "#16365a";
        ctx.fillRect(x - p.w / 2, y - p.h, p.w, 10);
        ctx.fillStyle = th.edge;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(x - p.w / 2, y - p.h, p.w, 2);
        ctx.globalAlpha = 1;
        for (let k = 0; k < p.w; k += 70) {
          ctx.fillStyle = "#0e2236";
          ctx.fillRect(x - p.w / 2 + k, y - p.h - 3, 8, 16);
        }
        break;
      }
      case "steam": {
        for (let i = 0; i < 4; i++) {
          const ph = (t * 0.6 + i * 0.25) % 1;
          ctx.fillStyle = `rgba(200,240,230,${0.18 * (1 - ph)})`;
          ctx.beginPath();
          ctx.arc(x + Math.sin(ph * 6 + i) * 6, y - ph * 70, 6 + ph * 14, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case "pod": {
        ctx.fillStyle = "#0e1540";
        ctx.beginPath();
        ctx.ellipse(x, y - 8, 46, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = th.edge;
        ctx.globalAlpha = 0.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;
      }
      case "bench": {
        ctx.fillStyle = "#26214f";
        ctx.fillRect(x - 36, y - 18, 72, 8);
        ctx.fillRect(x - 32, y - 10, 6, 10);
        ctx.fillRect(x + 26, y - 10, 6, 10);
        ctx.fillStyle = "#32296a";
        ctx.fillRect(x - 36, y - 38, 72, 6);
        ctx.fillRect(x - 34, y - 36, 5, 18);
        ctx.fillRect(x + 29, y - 36, 5, 18);
        ctx.fillStyle = th.edge;
        ctx.fillRect(x - 36, y - 18, 72, 2);
        glow(ctx, x, y - 30, 60, th.edge, world.nearId === "bench" ? 0.45 : 0.22);
        break;
      }
      case "statue": {
        glow(ctx, x, y - 50, 90, "#fbbf24", 0.28);
        ctx.fillStyle = "#1b2149";
        ctx.fillRect(x - 18, y - 80, 36, 80);
        ctx.fillRect(x - 12, y - 96, 24, 18);
        ctx.fillStyle = "#fbbf24";
        ctx.globalAlpha = 0.7;
        ctx.fillRect(x - 8, y - 90, 16, 3);
        ctx.fillRect(x - 3, y - 60, 6, 6);
        ctx.globalAlpha = 1;
        break;
      }
      case "banner": {
        ctx.fillStyle = "rgba(94,231,255,0.09)";
        ctx.fillRect(x - 20, y - p.h, 40, p.h);
        ctx.strokeStyle = th.edge;
        ctx.globalAlpha = 0.5;
        ctx.strokeRect(x - 20, y - p.h, 40, p.h);
        ctx.globalAlpha = 1;
        ctx.fillStyle = th.edge;
        ctx.font = "bold 13px monospace";
        ctx.textAlign = "center";
        ctx.fillText(p.text || "#", x, y - p.h / 2 + 4);
        break;
      }
      case "hexfloor": {
        ctx.strokeStyle = th.edge;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 1.5;
        for (let k = 0; k < p.n; k++) {
          const hx = x + k * 52;
          ctx.beginPath();
          for (let a = 0; a < 6; a++) {
            const ang = (Math.PI / 3) * a;
            const px = hx + Math.cos(ang) * 22, py = room.groundY - 2 + Math.sin(ang) * 6;
            a ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        break;
      }
      default: break;
    }
  }
}

/** المصابيح / الأبواب / الطرفيات القابلة للتفاعل */
export function drawInteractables(ctx, world, t) {
  const room = world.room;
  const camX = world.cam.x;
  const th = THEMES[room.theme] || THEMES.terminal;
  for (const it of room.interactables || []) {
    if (it.hidden && it.hidden(world)) continue;
    const x = it.x - camX;
    if (x < -80 || x > VIEW_W + 80) continue;
    const y = room.groundY;
    const near = world.nearId === it.id;
    const lit = it.lit ? it.lit(world) : false;
    switch (it.kind) {
      case "lamp": {
        ctx.fillStyle = "#151d4d";
        ctx.fillRect(x - 5, y - 100, 10, 100);
        ctx.fillStyle = "#1c2760";
        ctx.fillRect(x - 24, y - 118, 48, 22);
        if (lit) {
          glow(ctx, x, y - 96, 170, "#8fe9ff", 0.55 + 0.1 * Math.sin(t * 3));
          ctx.fillStyle = "#e9fbff";
        } else ctx.fillStyle = "#101640";
        ctx.fillRect(x - 18, y - 114, 36, 14);
        ctx.fillStyle = "#0b1233";
        ctx.fillRect(x - 28, y - 34, 56, 34);
        ctx.strokeStyle = near ? "#fff" : th.edge;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x - 28, y - 34, 56, 34);
        ctx.fillStyle = lit ? "#34d399" : th.edge;
        ctx.globalAlpha = 0.7;
        for (let i = 0; i < 3; i++) ctx.fillRect(x - 22, y - 28 + i * 8, 14 + ((i * 11) % 18), 3);
        ctx.globalAlpha = 1;
        break;
      }
      case "terminal": {
        ctx.fillStyle = "#0b1233";
        ctx.fillRect(x - 24, y - 46, 48, 46);
        ctx.strokeStyle = near ? "#fff" : it.color || th.edge;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x - 24, y - 46, 48, 46);
        ctx.fillStyle = it.done && it.done(world) ? "#34d399" : it.color || th.edge;
        ctx.globalAlpha = 0.65;
        ctx.fillRect(x - 18, y - 38, 36, 20);
        ctx.fillStyle = "#04050d";
        ctx.globalAlpha = 1;
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.fillText(it.glyph || ">_", x, y - 23);
        glow(ctx, x, y - 24, 46, it.done && it.done(world) ? "#34d399" : it.color || th.edge, near ? 0.5 : 0.28);
        break;
      }
      case "door": {
        const on = !it.locked || !it.locked(world);
        ctx.fillStyle = "#070a1f";
        ctx.fillRect(x - 22, y - 80, 44, 80);
        ctx.strokeStyle = on ? it.color || "#5ee7ff" : "#4a3a6a";
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 22, y - 80, 44, 80);
        if (on) glow(ctx, x, y - 40, 70, it.color || "#5ee7ff", 0.35 + 0.15 * Math.sin(t * 3));
        break;
      }
      case "inscription": {
        ctx.fillStyle = "rgba(94,231,255,0.1)";
        ctx.fillRect(x - 26, y - 90, 52, 70);
        ctx.strokeStyle = near ? "#fff" : th.edge;
        ctx.strokeRect(x - 26, y - 90, 52, 70);
        ctx.fillStyle = th.edge;
        ctx.globalAlpha = 0.7;
        ctx.font = "10px monospace";
        ctx.textAlign = "center";
        ctx.fillText("# ...", x, y - 66);
        ctx.fillText("print()", x, y - 48);
        ctx.fillText("# ...", x, y - 32);
        ctx.globalAlpha = 1;
        break;
      }
      default: break;
    }
  }
}

/** ظلام الغرفة مع دوائر ضوء (للغرفة الأولى) */
export function drawDarkness(ctx, world, off, offCtx, level = 0.94) {
  offCtx.globalCompositeOperation = "source-over";
  offCtx.clearRect(0, 0, VIEW_W, VIEW_H);
  offCtx.fillStyle = `rgba(2,3,10,${level})`;
  offCtx.fillRect(0, 0, VIEW_W, VIEW_H);
  offCtx.globalCompositeOperation = "destination-out";
  const hole = (x, y, r) => {
    const g = offCtx.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    offCtx.fillStyle = g;
    offCtx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (const l of world.lights()) hole(l.x - world.cam.x, l.y, l.r);
  offCtx.globalCompositeOperation = "source-over";
  ctx.drawImage(off, 0, 0);
}
