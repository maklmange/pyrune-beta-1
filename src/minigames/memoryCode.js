// Memory Code: احفظ ترتيب الأوامر ثم أعد ترتيبها بالنقر/اللمس.
import { h, shuffle, pickRandom } from "../ui/dom.js";
import { openModal } from "../ui/modal.js";
import { audio } from "../core/audio.js";
import { diffConfig } from "../core/difficulty.js";
import { contentUrl, fetchJSON } from "../core/paths.js";

let sets = null;

/** @returns {Promise<{success:boolean}>} */
export async function runMemoryCode({ difficulty = "explorer", title = "Memory Code — أعد ترتيب الأوامر" } = {}) {
  if (!sets) sets = (await fetchJSON(contentUrl("ch1/memory.json"))).sets;
  const cfg = diffConfig(difficulty);
  const eligible = sets.filter((s) => Math.abs(s.lines.length - cfg.memoryLen) <= 1);
  const set = pickRandom(eligible.length ? eligible : sets);
  const lines = set.lines;

  const m = openModal({ title, icon: "save", cls: "mg-memory" });
  const info = h("p", { class: "mem-info", "aria-live": "polite" });
  const area = h("div", { class: "mem-area" });
  m.body.append(info, area);
  let timer = null;

  function showPhase() {
    info.textContent = "احفظ الترتيب…";
    area.replaceChildren(
      h("ol", { class: "mem-list", dir: "ltr" }, lines.map((l) => h("li", {}, l))),
      h("div", { class: "quiz-time" }, h("i", { style: { transitionDuration: cfg.memoryShow + "s" } })),
    );
    requestAnimationFrame(() => requestAnimationFrame(() => { const i = area.querySelector(".quiz-time i"); if (i) i.style.transform = "scaleX(0)"; }));
    timer = setTimeout(playPhase, cfg.memoryShow * 1000);
  }

  function playPhase() {
    info.textContent = "اضغط على الأوامر بالترتيب الذي رأيته.";
    const pool = shuffle(lines.map((t, i) => ({ t, i })));
    const chosen = [];
    const slots = h("ol", { class: "mem-slots", dir: "ltr" });
    const poolEl = h("div", { class: "mem-pool", dir: "ltr" });

    function render() {
      slots.replaceChildren(...lines.map((_, k) => {
        const c = chosen[k];
        return h("li", { class: c ? "filled" : "" }, c ? h("button", { type: "button", onclick: () => { chosen.pop(); audio.sfx("flip"); render(); }, disabled: k !== chosen.length - 1 }, c.t) : "");
      }));
      poolEl.replaceChildren(...pool.filter((p) => !chosen.includes(p)).map((p) => h("button", { type: "button", class: "mem-chip", onclick: () => pick(p) }, p.t)));
    }
    function pick(p) {
      chosen.push(p);
      audio.sfx("flip");
      render();
      if (chosen.length === lines.length) check();
    }
    function check() {
      const ok = chosen.every((c, k) => c.i === k);
      if (ok) {
        audio.sfx("success");
        info.textContent = "ذاكرة ممتازة!";
        setTimeout(() => m.close({ success: true }), 900);
      } else {
        audio.sfx("wrong");
        info.textContent = "الترتيب غير صحيح — شاهد الترتيب الصحيح مرة أخرى.";
        setTimeout(showPhase, 1600);
      }
    }
    area.replaceChildren(slots, poolEl);
    render();
  }

  showPhase();
  const res = await m.result;
  clearTimeout(timer);
  return res || { success: false };
}
