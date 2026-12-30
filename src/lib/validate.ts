export const RIWAYAT = ['حفص عن عاصم', 'ورش عن نافع', 'قالون عن نافع', 'الدوري عن أبي عمرو'];

export function text(value: unknown, max: number): string {
  return String(value ?? '').trim().slice(0, max);
}

export function isAudioUrl(url: string): boolean {
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  try {
    return ['https:', 'http:'].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}

export function isSurah(n: number): boolean {
  return Number.isInteger(n) && n >= 1 && n <= 114;
}
