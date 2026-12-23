// Code Quiz: أسئلة سريعة عن ناتج/نوع كود Python (مؤقّت اختياري حسب الصعوبة).
import { h, shuffle } from "../ui/dom.js";
import { openModal } from "../ui/modal.js";
import { audio } from "../core/audio.js";
import { contentUrl, fetchJSON } from "../core/paths.js";
import { diffConfig } from "../core/difficulty.js";

let cache = null;
export async function loadQuestions() {
  if (!cache) cache = (await fetchJSON(contentUrl("ch1/quiz.json"))).questions;
  return cache;
}

/** سؤال الدرع في معركة الزعيم: اللون → النوع */
export function shieldQuestion(color) {
  const isInt = color === "cyan";
  return {
    id: "shield_" + color,
    q: isInt ? "الدرع سماوي. أي نوع من القيم يكسره؟" : "الدرع ذهبي. أي نوع من القيم يكسره؟",
    code: isInt ? "pulse_key = ???    # سماوي" : "pulse_key = ???    # ذهبي",
    options: ["int  (عدد صحيح مثل 42)", "str  (نص مثل \"hi\")", "float  (عدد عشري مثل 3.14)", "bool  (True / False)"],
    answer: isInt ? 0 : 1,
    explain: isInt ? "السماوي = int: أرقام صحيحة بلا اقتباس." : "الذهبي = str: نص بين علامتي اقتباس.",
  };
}

/**
 * @param {{questions?:Array, count?:number, tags?:string[], need?:number, difficulty?:string, title?:string}} o
 * @returns {Promise<{success:boolean, correct:number, total:number}>}
 */
export async function runCodeQuiz({ questions = null, count = 3, tags = null, need = null, difficulty = "explorer", title = "Code Quiz" } = {}) {
  const cfg = diffConfig(difficulty);
  let list;
  if (questions) list = questions;
  else {
    const all = await loadQuestions();
    list = shuffle(all.filter((q) => !tags || tags.includes(q.tag))).slice(0, count);
  }
  const target = need ?? list.length;
  const m = openModal({ title, icon: "editor", cls: "mg-quiz" });
  let idx = 0;
  let correct = 0;
  let timer = null;

  const head = h("div", { class: "mg-progress" });
  const bar = h("div", { class: "quiz-time" }, h("i"));
  const q = h("p", { class: "quiz-q" });
  const code = h("pre", { class: "quiz-code", dir: "ltr" });
  const opts = h("div", { class: "quiz-opts" });
  const fb = h("div", { class: "bug-fb", "aria-live": "polite" });
  m.body.append(head, bar, q, code, opts, fb);

  function stopTimer() { if (timer) { cancelAnimationFrame(timer); timer = null; } }

  function render() {
    const item = list[idx];
    head.textContent = `السؤال ${idx + 1} من ${list.length}`;
    q.textContent = item.q;
    code.textContent = item.code || "";
    code.hidden = !item.code;
    fb.textContent = "";
    fb.className = "bug-fb";
    const order = shuffle(item.options.map((t, i) => ({ t, i })));
    opts.replaceChildren(...order.map((o) => h("button", { type: "button", class: "quiz-opt", onclick: (e) => answer(o.i === item.answer, e.currentTarget, item) }, o.t)));
    // مؤقّت
    const limit = cfg.quizTime;
    bar.hidden = !limit;
    if (limit) {
      const t0 = performance.now();
      const fill = bar.firstChild;
      const step = (now) => {
        const p = Math.min(1, (now - t0) / (limit * 1000));
        fill.style.transform = `scaleX(${1 - p})`;
        if (p >= 1) { timer = null; answer(false, null, item, true); } else timer = requestAnimationFrame(step);
      };
      timer = requestAnimationFrame(step);
    }
  }

  let locked = false;
  function answer(ok, btn, item, timeout = false) {
    if (locked) return;
    locked = true;
    stopTimer();
    opts.querySelectorAll("button").forEach((b) => (b.disabled = true));
    if (ok) { correct++; audio.sfx("correct"); btn?.classList.add("ok"); } else { audio.sfx("wrong"); btn?.classList.add("bad"); }
    fb.className = "bug-fb " + (ok ? "ok" : "bad");
    fb.textContent = (timeout ? "انتهى الوقت. " : ok ? "صحيح! " : "ليست هذه. ") + (item.explain || "");
    setTimeout(() => {
      locked = false;
      idx++;
      if (idx >= list.length) finish(); else render();
    }, ok ? 1100 : 2000);
  }

  function finish() {
    stopTimer();
    const success = correct >= target;
    audio.sfx(success ? "success" : "fail");
    m.body.replaceChildren(
      h("p", { class: "quiz-q" }, success ? `أحسنت! أجبتَ صح على ${correct} من ${list.length}.` : `أجبتَ صح على ${correct} من ${list.length}. المطلوب ${target}.`),
      h("button", { type: "button", class: "mg-btn primary", onclick: () => m.close({ success, correct, total: list.length }) }, success ? "متابعة" : "حاول مجدداً"));
  }

  render();
  const res = await m.result;
  stopTimer();
  return res || { success: false, correct, total: list.length };
}
