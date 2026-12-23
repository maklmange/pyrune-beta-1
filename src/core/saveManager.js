// ==========================================================================
// saveManager — كل التعامل مع localStorage يمر من هنا فقط.
// لاحقاً: استبدل الداخل بمزامنة سحابية دون المساس ببقية اللعبة.
// ==========================================================================

export const SAVE_KEY = "pyrune-save-v1";
export const SETTINGS_KEY = "pyrune-settings";

const DEFAULT_SETTINGS = {
  difficulty: "explorer",
  music: 0.7,
  sfx: 0.8,
  voice: 1,
  subtitles: true,
  muted: false,
};

export function readJSON(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error("Save error:", err);
    return false;
  }
}

// ---------- الإعدادات ----------
export function getSettings() {
  return { ...DEFAULT_SETTINGS, ...(readJSON(SETTINGS_KEY, {}) || {}) };
}

export function saveSettings(patch) {
  const next = { ...getSettings(), ...patch };
  writeJSON(SETTINGS_KEY, next);
  return next;
}

// ---------- الحفظ ----------
export function defaultSave(difficulty = getSettings().difficulty) {
  return {
    hasStarted: true,
    currentChapter: 1,
    currentLevel: 1,
    currentArea: "المحطة المنسية",
    completedLevels: [],
    defeatedBosses: [],
    difficulty,
    createdAt: new Date().toISOString(),
    // --- إضافات الفصل 1 ---
    introSeen: false,
    benchRoom: "ch1_r1", // آخر نقطة عودة
    benchSpawn: "default",
    maxShields: 3,
    worldFlags: {},
    deaths: 0,
  };
}

export function loadSave() {
  const s = readJSON(SAVE_KEY);
  if (!s || !s.hasStarted) return null;
  return { ...defaultSave(s.difficulty), ...s, worldFlags: { ...(s.worldFlags || {}) } };
}

export function newSave() {
  const s = defaultSave();
  writeJSON(SAVE_KEY, s);
  return s;
}

export function patchSave(patch) {
  const cur = loadSave() || defaultSave();
  const next = { ...cur, ...patch };
  writeJSON(SAVE_KEY, next);
  return next;
}

export function setFlag(name, value = true) {
  const cur = loadSave() || defaultSave();
  cur.worldFlags[name] = value;
  writeJSON(SAVE_KEY, cur);
  return cur;
}

export function getFlag(name) {
  const s = loadSave();
  return s ? Boolean(s.worldFlags[name]) : false;
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* تجاهل */
  }
}
