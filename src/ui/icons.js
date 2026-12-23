/**
 * مكتبة أيقونات PYRUNE (SVG)
 * -------------------------------------------------
 * مصممة بنفس الروح البصرية الهندسية النيون لشخصية RUNE:
 * زوايا حادة، خطوط رفيعة، وتعتمد على currentColor
 * عشان تتلون تلقائيًا مع ثيم كل فصل (data-chapter="1..7").
 */

export const ICONS = {
  // === القوائم والتنقل ===
  play: `
    <polygon points="6,4 20,12 6,20" stroke-linejoin="miter" />
    <line x1="9" y1="9" x2="15" y2="12" opacity="0.45" />
  `,

  continue: `
    <polyline points="5,5 12,12 5,19" stroke-linejoin="miter" />
    <polyline points="12,5 19,12 12,19" stroke-linejoin="miter" />
  `,

  settings: `
    <polygon points="12,2.5 19,6.5 19,17.5 12,21.5 5,17.5 5,6.5" stroke-linejoin="miter" />
    <polygon points="12,8.2 15.3,10.1 15.3,13.9 12,15.8 8.7,13.9 8.7,10.1" stroke-linejoin="miter" />
    <line x1="12" y1="2.5" x2="12" y2="5.5" opacity="0.5" />
    <line x1="12" y1="18.5" x2="12" y2="21.5" opacity="0.5" />
  `,

  back: `
    <polyline points="14,5 7,12 14,19" stroke-linejoin="miter" />
    <line x1="7.5" y1="12" x2="19.5" y2="12" />
  `,

  close: `
    <line x1="6" y1="6" x2="18" y2="18" />
    <line x1="18" y1="6" x2="6" y2="18" />
    <polygon points="12,10.5 13.5,12 12,13.5 10.5,12" fill="currentColor" stroke="none" opacity="0.35" />
  `,

  check: `
    <polyline points="4.5,12.5 9.5,17.5 19.5,6.5" stroke-linejoin="miter" />
  `,

  lock: `
    <polygon points="6,10.5 18,10.5 18,20.5 6,20.5" stroke-linejoin="miter" />
    <path d="M8.5,10.5 V7.2 L12,3.8 L15.5,7.2 V10.5" stroke-linejoin="miter" />
    <polygon points="12,13.8 13.3,15.1 12,16.4 10.7,15.1" fill="currentColor" stroke="none" />
  `,

  // === الصوت ===
  soundOn: `
    <polygon points="4,9 8.5,9 13.5,4.5 13.5,19.5 8.5,15 4,15" stroke-linejoin="miter" />
    <path d="M16.5,8.5 L18.5,12 L16.5,15.5" stroke-linejoin="miter" />
    <path d="M19.5,6 L22,12 L19.5,18" stroke-linejoin="miter" opacity="0.65" />
  `,

  soundOff: `
    <polygon points="4,9 8.5,9 13.5,4.5 13.5,19.5 8.5,15 4,15" stroke-linejoin="miter" />
    <line x1="16.5" y1="9" x2="21.5" y2="15" />
    <line x1="21.5" y1="9" x2="16.5" y2="15" />
  `,

  // === إحصائيات اللاعب والـ HUD ===
  shield: `
    <polygon points="12,2.5 20,6.2 18.2,15.2 12,21.5 5.8,15.2 4,6.2" stroke-linejoin="miter" />
    <polygon points="12,6.5 16.2,8.5 15.2,13.8 12,17.2 8.8,13.8 7.8,8.5" stroke-linejoin="miter" opacity="0.45" />
    <line x1="12" y1="6.5" x2="12" y2="17.2" opacity="0.45" />
  `,

  heat: `
    <polygon points="12,2.5 18.5,11.5 15.5,20.5 8.5,20.5 5.5,11.5" stroke-linejoin="miter" />
    <polygon points="12,9.5 15,14 13.6,18.2 10.4,18.2 9,14" stroke-linejoin="miter" opacity="0.6" />
    <line x1="12" y1="13" x2="12" y2="16.5" opacity="0.9" />
  `,

  sync: `
    <polygon points="13.5,2.5 5.5,13 11.5,13 10.5,21.5 18.5,11 12.5,11" stroke-linejoin="miter" />
  `,

  // === الحفظ ومقعد الاستراحة ===
  save: `
    <polygon points="5,3.5 16.5,3.5 20,7 20,20.5 5,20.5" stroke-linejoin="miter" />
    <polyline points="8.5,3.5 8.5,9 15.5,9 15.5,3.5" stroke-linejoin="miter" />
    <polygon points="12.5,12.5 15.2,15.2 12.5,17.9 9.8,15.2" stroke-linejoin="miter" />
  `,

  bench: `
    <line x1="3.5" y1="12" x2="20.5" y2="12" />
    <line x1="6" y1="12" x2="6" y2="19" />
    <line x1="18" y1="12" x2="18" y2="19" />
    <line x1="5" y1="15.5" x2="19" y2="15.5" opacity="0.55" />
    <polygon points="12,4 14.5,6.8 12,9.6 9.5,6.8" stroke-linejoin="miter" />
    <circle cx="12" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
  `,

  // === المحرر والخريطة والعالم ===
  editor: `
    <polyline points="8.5,6.5 3.5,12 8.5,17.5" stroke-linejoin="miter" />
    <polyline points="15.5,6.5 20.5,12 15.5,17.5" stroke-linejoin="miter" />
    <line x1="13.8" y1="5" x2="10.2" y2="19" opacity="0.7" />
  `,

  map: `
    <polygon points="3.5,6 9.2,4 14.8,6.2 20.5,4 20.5,18 14.8,20 9.2,17.8 3.5,20" stroke-linejoin="miter" />
    <line x1="9.2" y1="4" x2="9.2" y2="17.8" opacity="0.6" />
    <line x1="14.8" y1="6.2" x2="14.8" y2="20" opacity="0.6" />
    <polygon points="12,10.2 13.5,12 12,13.8 10.5,12" fill="currentColor" stroke="none" />
  `,

  hint: `
    <polygon points="12,2.5 18.5,7.8 16.5,15.5 7.5,15.5 5.5,7.8" stroke-linejoin="miter" />
    <line x1="9" y1="18.5" x2="15" y2="18.5" />
    <line x1="10.2" y1="21" x2="13.8" y2="21" opacity="0.7" />
    <line x1="12" y1="7" x2="12" y2="11.5" />
    <circle cx="12" cy="13.5" r="0.8" fill="currentColor" stroke="none" />
  `,

  // === هوية PYRUNE ===
  rune: `
    <polygon points="12,2.2 20,12 12,21.8 4,12" stroke-linejoin="miter" opacity="0.5" />
    <path d="M9.5,16.5 V7.5 H13.3 L15.2,9.2 L13.3,11.2 H9.5 M12.2,11.2 L15.3,16.5" stroke-linejoin="miter" />
  `,

  echo: `
    <circle cx="12" cy="12" r="3.8" fill="currentColor" opacity="0.85" stroke="none" />
    <circle cx="12" cy="12" r="7" opacity="0.55" stroke-dasharray="3 2.5" />
    <polygon points="12,2.2 13.2,3.8 12,5.4 10.8,3.8" fill="currentColor" stroke="none" />
  `,

  boss: `
    <polygon points="3.5,17 5.5,8 9.2,12 12,5 14.8,12 18.5,8 20.5,17 12,20" stroke-linejoin="miter" />
    <polygon points="12,12.5 13.5,14.5 12,16.5 10.5,14.5" fill="currentColor" stroke="none" />
  `,

  // === أزرار التحكم السريعة (موبايل/تفاعل) ===
  jump: `
    <polyline points="6,13.5 12,7.5 18,13.5" stroke-linejoin="miter" />
    <polyline points="7.5,18.5 12,14 16.5,18.5" stroke-linejoin="miter" opacity="0.55" />
  `,

  interact: `
    <polygon points="12,2.5 21.5,12 12,21.5 2.5,12" stroke-linejoin="miter" opacity="0.6" />
    <path d="M9.5,8.5 H15 M9.5,12 H14 M9.5,15.5 H15 M9.5,8.5 V15.5" stroke-linejoin="miter" />
  `,
};

/**
 * تُرجع كود SVG جاهز للاستخدام داخل HTML أو JavaScript.
 * @param {keyof typeof ICONS} name - اسم الأيقونة من ICONS
 * @param {object} [options]
 * @param {number} [options.size=20] - المقاس بالبكسل
 * @param {string} [options.className=""] - كلاسات CSS إضافية
 * @param {boolean} [options.glow=false] - إضافة توهج نيون خفيف
 * @param {string} [options.label=""] - وصف للقارئ الشاشي (اختياري)
 * @param {number} [options.strokeWidth=1.75] - سمك الخطوط
 */
export function getIcon(name, options = {}) {
  const path = ICONS[name];
  if (!path) {
    console.warn(`[PYRUNE icons] الأيقونة "${name}" غير موجودة.`);
    return "";
  }

  const {
    size = 20,
    className = "",
    glow = false,
    label = "",
    strokeWidth = 1.75,
  } = options;

  const classes = ["pr-icon", glow ? "pr-icon--glow" : "", className]
    .filter(Boolean)
    .join(" ");

  const aria = label
    ? `role="img" aria-label="${label}"`
    : `aria-hidden="true"`;

  return `<svg class="${classes}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="square" ${aria}>${path}</svg>`;
}

/**
 * تفحص الصفحة وتملأ تلقائيًا أي عنصر يحمل data-icon="اسم_الأيقونة".
 * مثال HTML:
 *   <span data-icon="shield" data-icon-size="22" data-icon-glow></span>
 *
 * @param {ParentNode} [root=document]
 */
export function mountIcons(root = document) {
  const nodes = root.querySelectorAll("[data-icon]");
  for (const el of nodes) {
    const name = el.getAttribute("data-icon");
    const size = Number(el.getAttribute("data-icon-size")) || 20;
    const glow = el.hasAttribute("data-icon-glow");
    const label = el.getAttribute("data-icon-label") || "";
    el.innerHTML = getIcon(name, { size, glow, label });
  }
}