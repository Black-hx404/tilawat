import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allowAttempt, hashPassword, verifyPassword } from '../src/lib/auth.ts';
import { isAudioUrl, isSurah } from '../src/lib/validate.ts';
import { SURAHS } from '../src/lib/surahs.ts';

test('password hashing', () => {
  const h = hashPassword('correct-horse');
  assert.ok(verifyPassword('correct-horse', h));
  assert.ok(!verifyPassword('wrong', h));
  assert.ok(!verifyPassword('x', 'broken'));
});
test('login attempts are limited', () => {
  for (let i = 0; i < 5; i++) assert.ok(allowAttempt('a', 0));
  assert.ok(!allowAttempt('a', 1));
  assert.ok(allowAttempt('a', 16 * 60_000));
});
test('audio url validation', () => {
  assert.ok(isAudioUrl('https://example.com/a.mp3'));
  assert.ok(isAudioUrl('/demo.wav'));
  for (const bad of ['javascript:alert(1)', '//evil.com/a', 'abc']) assert.ok(!isAudioUrl(bad));
});
test('surahs', () => {
  assert.equal(SURAHS.length, 114);
  assert.ok(isSurah(114) && !isSurah(0) && !isSurah(1.5));
});
