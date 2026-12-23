// ==========================================================================
// Pipe Connect: دوّر المواسير لإيصال نبضة الطاقة من المصدر (يمين الشاشة اليمنى
// في اللعبة = اليسار في الشبكة) إلى المخرج. الألغاز مولَّدة دائماً قابلة للحل.
// الاتجاهات: 0=شمال 1=شرق 2=جنوب 3=غرب
// ==========================================================================

import { h } from "../ui/dom.js";
import { openModal } from "../ui/modal.js";
import { audio } from "../core/audio.js";
import { diffConfig } from "../core/difficulty.js";

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const BASE = { straight: [0, 2], elbow: [0, 1], tee: [0, 1, 2], none: [] };

function generate(N) {
  // مسار عشوائي لا يقطع نفسه من العمود الأول إلى الأخير (DFS)
  for (let attempt = 0; attempt < 50; attempt++) {
    const r0 = Math.floor(Math.random() * N);
    const rEnd = Math.floor(Math.random() * N);
    const seen = new Set();
    const path = [];
    const dfs = (x, y) => {
      path.push([x, y]);
      seen.add(x + "," + y);
      if (x === N - 1 && y === rEnd) return true;
      const dirs = [0, 1, 1, 1, 2].sort(() => Math.random() - 0.5);
      for (const d of dirs) {
        const nx = x + DX[d], ny = y + DY[d];
        if (nx < 0 || ny < 0 || nx >= N || ny >= N || seen.has(nx + "," + ny)) continue;
        if (dfs(nx, ny)) return true;
      }
      path.pop();
      return false;
    };
    if (!dfs(0, r0)) continue;
    if (path.length < N + 1) continue;
    const grid = Array.from({ length: N }, () => Array.from({ length: N }, () => null));
    path.forEach(([x, y], i) => {
      const prev = i === 0 ? [-1, y] : path[i - 1];
      const next = i === path.length - 1 ? [N, y] : path[i + 1];
      const need = new Set();
      const dir = (a, b) => DX.findIndex((_, d) => DX[d] === b[0] - a[0] && DY[d] === b[1] - a[1]);
      need.add(dir([x, y], prev));
      need.add(dir([x, y], next));
      const a = [...need];
      const straight = (a[0] + 2) % 4 === a[1];
      grid[y][x] = { solution: a, type: straight ? "straight" : "elbow", rot: 0 };
    });
    // خلايا الحشو
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!grid[y][x]) {
        const types = ["straight", "elbow", "elbow", "tee", "none"];
        grid[y][x] = { type: types[Math.floor(Math.random() * types.length)], rot: 0, filler: true };
      }
    }
    // تدوير عشوائي (مع ضمان أن اللغز ليس محلولاً من البداية)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) grid[y][x].rot = Math.floor(Math.random() * 4);
    const g = { N, grid, r0, rEnd };
    if (!flow(g).win) return g;
  }
  throw new Error("تعذّر توليد اللغز");
}

function conns(cell) {
  return BASE[cell.type].map((d) => (d + cell.rot) % 4);
}

/** يحسب الخلايا الممتلئة بالطاقة انطلاقاً من المصدر */
function flow(g) {
  const { N, grid, r0, rEnd } = g;
  const lit = new Set();
  const first = grid[r0][0];
  if (!conns(first).includes(3)) return { lit, win: false };
  const stack = [[0, r0]];
  lit.add("0," + r0);
  while (stack.length) {
    const [x, y] = stack.pop();
    for (const d of conns(grid[y][x])) {
      const nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      if (lit.has(nx + "," + ny)) continue;
      if (conns(grid[ny][nx]).includes((d + 2) % 4)) { lit.add(nx + "," + ny); stack.push([nx, ny]); }
    }
  }
  const last = grid[rEnd][N - 1];
  const win = lit.has(N - 1 + "," + rEnd) && conns(last).includes(1);
  return { lit, win };
}

/**
 * @returns {Promise<{success:boolean}>}
 */
export async function runPipeConnect({ difficulty = "explorer", title = "Pipe Connect — وصّل الطاقة" } = {}) {
  const N = diffConfig(difficulty).pipeSize;
  let g = generate(N);
  const m = openModal({ title, icon: "sync", cls: "mg-pipe" });
  const info = h("p", { class: "pipe-info" }, "اضغط على أي قطعة لتدويرها. وصّل المصدر (الأخضر) بالمخرج (الذهبي).");
  const size = Math.min(380, Math.floor((Math.min(window.innerWidth, 440) - 56) / N) * N);
  const cell = size / N;
  const pad = 22;
  const canvas = h("canvas", { class: "pipe-canvas", width: (size + pad * 2) * 2, height: size * 2 + 0, style: { width: size + pad * 2 + "px", height: size + "px" } });
  const moves = h("span", { class: "pipe-moves" }, "الحركات: 0");
  const shuffleBtn = h("button", { type: "button", class: "mg-btn ghost", onclick: () => { g = generate(N); count = 0; moves.textContent = "الحركات: 0"; audio.sfx("click"); draw(); } }, "لغز جديد");
  m.body.append(info, canvas, h("div", { class: "pipe-row" }, moves, shuffleBtn));
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  let count = 0;
  let won = false;
  let animT = 0;

  function drawCell(x, y, c, lit) {
    const cx = pad + x * cell + cell / 2, cy = y * cell + cell / 2;
    ctx.fillStyle = "rgba(16,22,52,0.9)";
    ctx.fillRect(pad + x * cell + 2, y * cell + 2, cell - 4, cell - 4);
    ctx.strokeStyle = "rgba(130,165,225,0.18)";
    ctx.strokeRect(pad + x * cell + 2.5, y * cell + 2.5, cell - 5, cell - 5);
    ctx.lineCap = "round";
    ctx.lineWidth = cell * 0.22;
    ctx.strokeStyle = lit ? "#5ee7ff" : "#4a5a8a";
    for (const d of conns(c)) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + DX[d] * cell / 2, cy + DY[d] * cell / 2);
      ctx.stroke();
    }
    if (conns(c).length) {
      ctx.fillStyle = lit ? "#5ee7ff" : "#4a5a8a";
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw() {
    ctx.clearRect(0, 0, size + pad * 2, size);
    const f = flow(g);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) drawCell(x, y, g.grid[y][x], f.lit.has(x + "," + y));
    // المصدر والمخرج
    ctx.fillStyle = "#34d399";
    ctx.fillRect(2, g.r0 * cell + cell / 2 - 7, pad - 2, 14);
    ctx.fillStyle = f.win ? "#fbbf24" : "#8a6a1a";
    ctx.fillRect(pad + size, g.rEnd * cell + cell / 2 - 7, pad - 2, 14);
    if (f.win && !won) { won = true; audio.sfx("pipeFlow"); setTimeout(() => { audio.sfx("success"); m.close({ success: true }); }, 1100); }
    if (won) { ctx.fillStyle = `rgba(94,231,255,${0.15 + 0.1 * Math.sin(animT)})`; ctx.fillRect(pad, 0, size, size); }
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (won) return;
    const r = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left - pad) / cell);
    const y = Math.floor((e.clientY - r.top) / cell);
    if (x < 0 || y < 0 || x >= N || y >= N) return;
    const c = g.grid[y][x];
    if (!c || c.type === "none") return;
    c.rot = (c.rot + 1) % 4;
    count++;
    moves.textContent = `الحركات: ${count}`;
    audio.sfx("pipeTurn");
    draw();
  });
  const iv = setInterval(() => { if (won) { animT += 0.4; draw(); } }, 60);
  draw();
  const res = await m.result;
  clearInterval(iv);
  return res || { success: false };
}
