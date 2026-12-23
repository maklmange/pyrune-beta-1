// ==========================================================================
// الحوار والترجمة: يشغّل ملف الصوت ويعرض اسم المتحدّث بلونه فوق السطر.
// إن لم يتوفر الصوت يعتمد على duration. كل البيانات من content/dialogues/*.json
// ==========================================================================

import { audio } from "./audio.js";
import { url, contentUrl, fetchJSON } from "./paths.js";
import { getSettings } from "./saveManager.js";

const cache = {};
let lines = {};
let speakers = {};
let bar, nameEl, textEl, skipBtn;
let current = null; // { id, finish }
let queueToken = 0;

export function mountSubtitleBar(root = document.body) {
  if (bar) return;
  bar = document.createElement("div");
  bar.className = "subtitle-bar";
  bar.hidden = true;
  bar.setAttribute("role", "status");
  bar.setAttribute("aria-live", "polite");
  bar.innerHTML = `<span class="sub-name"></span><span class="sub-text"></span><button type="button" class="sub-skip" aria-label="تخطي">تخطي ›</button>`;
  root.appendChild(bar);
  nameEl = bar.querySelector(".sub-name");
  textEl = bar.querySelector(".sub-text");
  skipBtn = bar.querySelector(".sub-skip");
  skipBtn.addEventListener("click", () => skipCurrent());
  bar.addEventListener("click", (e) => { if (e.target !== skipBtn) skipCurrent(); });
}

export async function loadDialogues(file = "dialogues/ch1.json") {
  if (cache[file]) return cache[file];
  const data = await fetchJSON(contentUrl(file));
  cache[file] = data;
  lines = { ...lines, ...(data.lines || {}) };
  speakers = { ...speakers, ...(data.speakers || {}) };
  return data;
}

export function getLine(id) { return lines[id]; }

/** يشغّل سطراً ويُرجع Promise ينتهي عند انتهائه أو تخطّيه */
export function say(id, { skippable = true } = {}) {
  const line = lines[id];
  if (!line) {
    console.warn("[dialogue] سطر غير موجود:", id);
    return Promise.resolve(false);
  }
  skipCurrent();
  const sp = speakers[line.speaker] || {};
  const settings = getSettings();
  const color = line.speakerColor || sp.color || "#c5d1ea";
  const label = sp.label || line.speaker;

  if (bar && settings.subtitles && line.text !== undefined) {
    nameEl.textContent = label;
    nameEl.style.color = color;
    textEl.textContent = line.text || "…";
    skipBtn.hidden = !skippable;
    bar.hidden = false;
    bar.classList.remove("is-in");
    void bar.offsetWidth;
    bar.classList.add("is-in");
  }

  return new Promise((resolve) => {
    let voice = null;
    let timer = null;
    let done = false;
    const finish = (skipped) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (voice) voice.stop();
      if (current && current.id === id) {
        current = null;
        if (bar) bar.hidden = true;
      }
      resolve(!skipped);
    };
    current = { id, finish, skippable };
    const fallbackMs = Math.max(1200, (line.duration || 3) * 1000 + 350);
    if (line.audioSrc && audio.ctx) {
      voice = audio.playVoice(url(line.audioSrc));
      voice.done.then((ok) => {
        // عند فشل الصوت نكمل بالمدة المسجلة
        if (ok) finish(false);
        else if (!done) timer = setTimeout(() => finish(false), fallbackMs);
      });
      // احتياط: لا نعلق أبداً
      setTimeout(() => finish(false), fallbackMs + 15000);
    } else {
      timer = setTimeout(() => finish(false), fallbackMs);
    }
  });
}

/** سلسلة من الأسطر بالترتيب. تتوقف إذا تغيّر الرمز (cancelSay) */
export async function sayAll(ids, opts = {}) {
  const token = ++queueToken;
  for (const id of ids) {
    if (token !== queueToken) return false;
    await say(id, opts);
    if (token !== queueToken) return false;
    await new Promise((r) => setTimeout(r, opts.gap ?? 250));
  }
  return true;
}

export function skipCurrent() {
  if (current && current.skippable !== false) current.finish(true);
}

export function cancelSay() {
  queueToken++;
  if (current) current.finish(true);
  audio.stopVoice();
  if (bar) bar.hidden = true;
}

export function isSaying() { return Boolean(current); }
