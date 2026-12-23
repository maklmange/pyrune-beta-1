// نافذة الألعاب المصغّرة: تجمّد اللعبة خلفها وتعيد نتيجة عبر Promise.
import { h } from "./dom.js";
import { getIcon } from "./icons.js";
import { audio } from "../core/audio.js";
import { input } from "../core/input.js";

export const modalState = { open: 0 };

/**
 * @returns {{ body: HTMLElement, close: (result?: any) => void, result: Promise<any>, root: HTMLElement }}
 */
export function openModal({ title = "", icon = "", wide = false, closable = true, cls = "" } = {}) {
  const layer = document.getElementById("modalLayer") || document.body;
  const body = h("div", { class: "mg-body" });
  const closeBtn = closable
    ? h("button", { class: "mg-x", type: "button", "aria-label": "إغلاق" })
    : null;
  if (closeBtn) closeBtn.innerHTML = getIcon("close", { size: 18 });
  const head = h("div", { class: "mg-head" },
    icon ? h("span", { class: "mg-icon" }) : null,
    h("h3", {}, title),
    closeBtn);
  if (icon) head.querySelector(".mg-icon").innerHTML = getIcon(icon, { size: 20, glow: true });
  const panel = h("div", { class: `mg-panel ${wide ? "mg-wide" : ""} ${cls}`, role: "dialog", "aria-modal": "true", "aria-label": title }, head, body);
  const root = h("div", { class: "mg-backdrop" }, panel);
  layer.appendChild(root);
  modalState.open++;
  input.enabled = false;
  input.releaseAll();

  let closed = false;
  let resolveFn;
  const result = new Promise((r) => (resolveFn = r));
  const onKey = (e) => {
    if (e.key === "Escape" && closable) { e.stopPropagation(); close(null); }
  };
  window.addEventListener("keydown", onKey, true);

  function close(value = null) {
    if (closed) return;
    closed = true;
    window.removeEventListener("keydown", onKey, true);
    root.classList.add("is-out");
    setTimeout(() => root.remove(), 160);
    modalState.open = Math.max(0, modalState.open - 1);
    if (modalState.open === 0) {
      input.enabled = true;
      input.releaseAll();
    }
    resolveFn(value);
  }
  if (closeBtn) closeBtn.addEventListener("click", () => { audio.sfx("back"); close(null); });
  requestAnimationFrame(() => root.classList.add("is-in"));
  return { root, body, close, result, panel };
}
