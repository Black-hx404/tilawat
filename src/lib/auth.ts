import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(password, salt, 64).toString('hex')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(password, Buffer.from(salt, 'hex'), 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export const newToken = () => randomBytes(32).toString('hex');
export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

const attempts = new Map<string, { count: number; until: number }>();
/** يسمح بخمس محاولات كل 15 دقيقة لكل عنوان */
export function allowAttempt(key: string, now = Date.now()): boolean {
  const a = attempts.get(key);
  if (!a || a.until < now) {
    attempts.set(key, { count: 1, until: now + 15 * 60_000 });
    return true;
  }
  return ++a.count <= 5;
}
export const clearAttempts = (key: string) => attempts.delete(key);
