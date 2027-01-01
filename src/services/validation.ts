/** Shared field rules. The UI uses them for feedback; a backend must re-validate independently. */
const arabicDigits = /[٠-٩]/g;
export const normalizeDigits = (value: string) =>
  value.replace(arabicDigits, (d) => String(d.charCodeAt(0) - 0x0660));

export const nameTokens = (value: string) => value.trim().split(/\s+/).filter(Boolean).length;
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
export const isPhone = (value: string) =>
  /^\+?\d{8,15}$/.test(normalizeDigits(value).replace(/[\s()-]/g, ""));
export const isHttpsUrl = (value: string) => {
  try {
    return new URL(value.trim()).protocol === "https:";
  } catch {
    return false;
  }
};

export async function isPdf(file: File, maxBytes: number) {
  if (file.size === 0 || file.size > maxBytes) return false;
  if (!file.name.toLowerCase().endsWith(".pdf")) return false;
  if (file.type && file.type !== "application/pdf") return false;
  const header = await file
    .slice(0, 5)
    .text()
    .catch(() => "");
  return header === "%PDF-";
}
