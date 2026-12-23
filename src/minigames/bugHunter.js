// Bug Hunter: اختر السطر السليم لإصلاح الدائرة (بلا كتابة).
import { h, shuffle } from "../ui/dom.js";
import { openModal } from "../ui/modal.js";
import { audio } from "../core/audio.js";
import { contentUrl, fetchJSON } from "../core/paths.js";

let cache = null;

/**
 * @param {{rounds?:number, firstId?:string, title?:string}} o
 * @returns {Promise<{success:boolean}>}
 */
export async function runBugHunter({ rounds = 2, firstId = null, title = "Bug Hunter — أصلح الدائرة" } = {}) {
  if (!cache) cache = (await fetchJSON(contentUrl("ch1/bughunter.json"))).rounds;
  const pool = shuffle(cache.filter((r) => r.id !== firstId));
  const list = [...(firstId ? cache.filter((r) => r.id === firstId) : []), ...pool].slice(0, rounds);

  const m = openModal({ title, icon: "bench", cls: "mg-bug" });
  let idx = 0;
  const progress = h("div", { class: "mg-progress" });
  const prompt = h("p", { class: "bug-prompt" });
  const opts = h("div", { class: "bug-opts" });
  const feedback = h("div", { class: "bug-fb", "aria-live": "polite" });
  m.body.append(progress, prompt, opts, feedback);

  function render() {
    const r = list[idx];
    progress.textContent = `الدائرة ${idx + 1} من ${list.length}`;
    prompt.textContent = r.prompt;
    feedback.textContent = "";
    feedback.className = "bug-fb";
    opts.replaceChildren(
      ...shuffle(r.options).map((o) =>
        h("button", {
          type: "button", class: "bug-opt", dir: "ltr",
          onclick: (e) => choose(o, e.currentTarget),
        }, o.code)));
  }

  function choose(o, btn) {
    if (btn.disabled) return;
    feedback.textContent = o.why;
    if (o.ok) {
      audio.sfx("correct");
      btn.classList.add("ok");
      opts.querySelectorAll("button").forEach((b) => (b.disabled = true));
      feedback.className = "bug-fb ok";
      setTimeout(() => {
        idx++;
        if (idx >= list.length) { audio.sfx("success"); m.close({ success: true }); } else render();
      }, 1100);
    } else {
      audio.sfx("wrong");
      btn.classList.add("bad");
      btn.disabled = true;
      feedback.className = "bug-fb bad";
    }
  }
  render();
  return (await m.result) || { success: false };
}
