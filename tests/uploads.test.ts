import { File } from 'node:buffer';
import { stat } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AudioUploadError,
  isSupportedAudio,
  localAudioPath,
  parseByteRange,
  removeLocalAudioUpload,
  storeAudioUpload,
} from '../src/lib/uploads.ts';

test('audio uploads require signatures matching their extensions', () => {
  const samples: Array<[string, number[]]> = [
    ['mp3', [0x49, 0x44, 0x33, 0x04, 0x00, 0x00]],
    ['wav', [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]],
    ['ogg', [0x4f, 0x67, 0x67, 0x53]],
    ['m4a', [0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70]],
    ['flac', [0x66, 0x4c, 0x61, 0x43]],
  ];
  for (const [extension, signature] of samples)
    assert.ok(isSupportedAudio(extension, Uint8Array.from(signature)));
  assert.ok(!isSupportedAudio('mp3', Uint8Array.from([0x00, 0x01, 0x02])));
});

test('audio byte ranges support bounded, open-ended, and suffix requests', () => {
  assert.deepEqual(parseByteRange('bytes=10-19', 100), { start: 10, end: 19 });
  assert.deepEqual(parseByteRange('bytes=90-', 100), { start: 90, end: 99 });
  assert.deepEqual(parseByteRange('bytes=-20', 100), { start: 80, end: 99 });
  assert.deepEqual(parseByteRange('bytes=0-999', 100), { start: 0, end: 99 });
  assert.equal(parseByteRange('bytes=100-', 100), null);
  assert.equal(parseByteRange('bytes=0-2,5-8', 100), null);
});

test('uploaded audio is stored under a random local URL and can be removed', async () => {
  const file = new File([Uint8Array.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x00])], 'tilawa.MP3', { type: 'audio/mpeg' });
  const url = await storeAudioUpload(file);
  const filename = url.slice('/media/'.length);
  const path = localAudioPath(filename);
  assert.ok(path);
  try {
    assert.match(url, /^\/media\/[a-f0-9]{32}\.mp3$/);
    await assert.doesNotReject(stat(path));
  } finally {
    await removeLocalAudioUpload(url);
  }
  await assert.rejects(stat(path), { code: 'ENOENT' });
});

test('an audio file with a mismatched signature is rejected', async () => {
  const file = new File([Uint8Array.from([0x00, 0x01, 0x02])], 'not-audio.mp3', { type: 'audio/mpeg' });
  await assert.rejects(storeAudioUpload(file), AudioUploadError);
});
