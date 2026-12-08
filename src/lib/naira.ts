/** "1,250.50" typed by a person to kobo. Returns null if it isn't a sensible amount. */
export function toKobo(text: string): number | null {
  const clean = text.replace(/[,\s₦]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}
export const fromKobo = (kobo: number) => (kobo % 100 ? (kobo / 100).toFixed(2) : String(kobo / 100));
