// ==========================================================================
// المدخلات: لوحة المفاتيح (e.code للعمل مع الكيبورد العربي) + كليك شمال + اللمس
//   input.held.left      حالة الضغط المستمر
//   input.pressed("jump") ضغطة جديدة (تُستهلك عند القراءة)
// ==========================================================================

const KEYMAP = {
  // بالـ code (يشتغل حتى لو الكيبورد عربي)
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  ArrowUp: "jump", KeyW: "jump", Space: "jump",
  ArrowDown: "down", KeyS: "down",
  KeyJ: "attack", KeyZ: "attack", KeyK: "attack",
  KeyL: "dash", ShiftLeft: "dash", ShiftRight: "dash", KeyC: "dash",
  KeyE: "interact", KeyF: "interact",
  KeyB: "breach",
  Enter: "skip",
  Escape: "pause", KeyP: "pause",
};

// احتياطي للكيبوردات الافتراضية أو المتصفحات التي لا ترسل code
const KEY_FALLBACK = {
  " ": "jump",
  Shift: "dash",
  Enter: "skip",
  Escape: "pause",
};

class Input {
  constructor() {
    this.held = Object.create(null);
    this._edge = Object.create(null);
    this.enabled = true;
    this._bound = false;
  }

  _mapKey(e) {
    return KEYMAP[e.code] || KEY_FALLBACK[e.key] || null;
  }

  bind() {
    if (this._bound) return;
    this._bound = true;

    window.addEventListener("keydown", (e) => {
      if (this._typing(e)) return;
      const k = this._mapKey(e);
      if (!k) return;
      if (k === "jump" || k === "left" || k === "right" || k === "down") e.preventDefault();
      if (!e.repeat) this._down(k);
    });

    window.addEventListener("keyup", (e) => {
      const k = this._mapKey(e);
      if (k) this._up(k);
    });

    window.addEventListener("blur", () => this.releaseAll());

    // أزرار اللمس: أي عنصر يحمل data-key
    const down = (e) => {
      const el = e.target.closest && e.target.closest("[data-key]");
      if (!el) return;
      e.preventDefault();
      el.classList.add("is-down");
      el.setPointerCapture?.(e.pointerId);
      this._down(el.dataset.key);
    };
    const up = (e) => {
      const el = e.target.closest && e.target.closest("[data-key]");
      if (!el) return;
      el.classList.remove("is-down");
      this._up(el.dataset.key);
    };
    document.addEventListener("pointerdown", down, { passive: false });
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
    document.addEventListener("lostpointercapture", up);

    // الهجوم بكليك شمال داخل كانفس اللعبة فقط
    window.addEventListener("mousedown", (e) => {
      if (!this.enabled || e.button !== 0) return;
      if (e.target.id !== "gameCanvas") return;
      if (document.querySelector(".mg-backdrop, .dialog-backdrop:not([hidden])")) return;
      this._down("attack");
    });
    window.addEventListener("mouseup", (e) => {
      if (e.button === 0) this._up("attack");
    });
  }

  _typing(e) {
    const t = e.target;
    return t && (t.tagName === "TEXTAREA" || t.tagName === "INPUT" || t.tagName === "SELECT" || t.isContentEditable);
  }

  _down(k) {
    if (!this.enabled && k !== "pause") return;
    if (!this.held[k]) this._edge[k] = true;
    this.held[k] = true;
  }

  _up(k) {
    this.held[k] = false;
  }

  /** ضغطة جديدة منذ آخر قراءة */
  pressed(k) {
    if (this._edge[k]) {
      this._edge[k] = false;
      return true;
    }
    return false;
  }

  clearEdges() {
    this._edge = Object.create(null);
  }

  releaseAll() {
    this.held = Object.create(null);
    this._edge = Object.create(null);
    document.querySelectorAll("[data-key].is-down").forEach((e) => e.classList.remove("is-down"));
  }

  get axis() {
    return (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
  }
}

export const input = new Input();