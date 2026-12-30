// بيانات تجريبية: الصوت نغمة قصيرة وليس تلاوة
import { writeFileSync } from 'node:fs';
import { get, run } from '../src/lib/db.ts';

const rate = 8000, samples = rate * 3;
const wav = Buffer.alloc(44 + samples * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + samples * 2, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
wav.write('data', 36); wav.writeUInt32LE(samples * 2, 40);
for (let i = 0; i < samples; i++) wav.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 4000), 44 + i * 2);
writeFileSync('public/demo.wav', wav);

if (get('SELECT COUNT(*) AS n FROM reciters')!.n === 0) {
  for (const name of ['قارئ تجريبي أول', 'قارئ تجريبي ثان']) {
    const id = run('INSERT INTO reciters (name, bio) VALUES (?, ?)', name, 'بيانات تجريبية. احذفها من لوحة التحكم.').lastInsertRowid;
    for (const surah of [1, 112, 113, 114])
      run('INSERT INTO recitations (reciter_id, surah, riwaya, url) VALUES (?,?,?,?)', id, surah, 'حفص عن عاصم', '/demo.wav');
  }
}
console.log('تمت إضافة البيانات التجريبية.');
