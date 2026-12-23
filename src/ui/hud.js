// HUD: الدروع، الحرارة، اسم الغرفة، شريط الزعيم، إشعارات، زر الاختراق.
import { h } from "./dom.js";
import { getIcon } from "./icons.js";

export class Hud {
  constructor(root) {
    this.root = root;
    this.shieldsEl = h("div", { class: "hud-shields", "aria-label": "دروع النبض" });
    this.heatFill = h("i");
    this.heatEl = h("div", { class: "hud-heat", role: "meter", "aria-label": "الحرارة" }, h("span", { class: "hud-ic", innerHTML: getIcon("heat", { size: 14 }) }), h("div", { class: "hud-heat-bar" }, this.heatFill));
    this.roomEl = h("div", { class: "hud-room" });
    this.left = h("div", { class: "hud-left" }, this.shieldsEl, this.heatEl, this.roomEl);
    this.pauseBtn = h("button", { class: "hud-btn", type: "button", "aria-label": "إيقاف مؤقت" });
    this.pauseBtn.innerHTML = getIcon("settings", { size: 20 });
    this.right = h("div", { class: "hud-right" }, this.pauseBtn);
    this.toasts = h("div", { class: "hud-toasts", "aria-live": "polite" });
    this.bossName = h("span", { class: "boss-name" });
    this.bossFill = h("i");
    this.bossPips = h("div", { class: "boss-pips" });
    this.bossEl = h("div", { class: "hud-boss", hidden: true }, this.bossName, h("div", { class: "boss-bar" }, this.bossFill), this.bossPips);
    root.append(this.left, this.right, this.toasts, this.bossEl);
    this._last = { s: -1, m: -1 };
  }

  setRoom(room) {
    this.roomEl.textContent = `${room.code} · ${room.name}`;
  }

  update(p) {
    if (p.shields !== this._last.s || p.maxShields !== this._last.m) {
      this._last = { s: p.shields, m: p.maxShields };
      this.shieldsEl.replaceChildren(
        ...Array.from({ length: p.maxShields }, (_, i) => h("span", { class: i < p.shields ? "sh on" : "sh", innerHTML: getIcon("shield", { size: 20, glow: i < p.shields }) })));
    }
    const heat = Math.min(100, p.heat);
    this.heatFill.style.transform = `scaleX(${heat / 100})`;
    this.heatEl.classList.toggle("is-hot", p.overheat > 0 || heat > 80);
  }

  toast(text, ms = 2600) {
    const t = h("div", { class: "toast" }, text);
    this.toasts.append(t);
    while (this.toasts.children.length > 3) this.toasts.firstChild.remove();
    requestAnimationFrame(() => t.classList.add("in"));
    setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 300); }, ms);
  }

  setBoss(info) {
    if (!info) { this.bossEl.hidden = true; return; }
    this.bossEl.hidden = false;
    this.bossName.textContent = info.name;
    this.bossFill.style.transform = `scaleX(${info.hp / info.max})`;
    this.bossEl.dataset.shield = info.shield || "";
    this.bossPips.textContent = `المرحلة ${info.phase} من 3`;
  }
}
