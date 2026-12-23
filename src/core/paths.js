// ==========================================================================
// مسارات الملفات — تعمل على GitHub Pages (داخل مجلد فرعي) وعلى Live Server.
// لا نكتب أبداً مساراً يبدأ بـ "/" لأنه يكسر الموقع عند الرفع إلى
// https://user.github.io/اسم-المستودع/
// كل المسارات تُحسب نسبةً إلى موقع هذا الملف نفسه.
// ==========================================================================

const ROOT = new URL("../../", import.meta.url);

/** مسار نسبةً إلى جذر المشروع (المجلد الذي فيه index.html) */
export const url = (rel) => new URL(String(rel).replace(/^\/+/, ""), ROOT).href;

/** ملفات public/assets */
export const assetUrl = (rel) => url("public/assets/" + String(rel).replace(/^\/+/, ""));

/** ملفات content (JSON وغيره) */
export const contentUrl = (rel) => url("content/" + String(rel).replace(/^\/+/, ""));

/** تحميل JSON مع رسالة خطأ واضحة */
export async function fetchJSON(href) {
  const res = await fetch(href, { cache: "no-cache" });
  if (!res.ok) throw new Error(`تعذّر تحميل ${href} (${res.status})`);
  return res.json();
}
