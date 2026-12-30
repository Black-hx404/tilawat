import { randomBytes } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const MAX_AUDIO_UPLOAD_BYTES = 100 * 1024 * 1024;
export type AudioExtension = 'mp3' | 'wav' | 'ogg' | 'm4a' | 'flac';
const MIME_TYPES: ReadonlyMap<string, string> = new Map([
  ['mp3', 'audio/mpeg'],
  ['wav', 'audio/wav'],
  ['ogg', 'audio/ogg'],
  ['m4a', 'audio/mp4'],
  ['flac', 'audio/flac'],
]);
const FILE_NAME_PATTERN = /^[a-f0-9]{32}\.(mp3|wav|ogg|m4a|flac)$/;
const UPLOAD_URL_PATTERN = /^\/media\/([a-f0-9]{32}\.(?:mp3|wav|ogg|m4a|flac))$/;

export class AudioUploadError extends Error {}

export function audioMimeType(extension: string): string | null {
  return MIME_TYPES.get(extension) ?? null;
}

export function isSupportedAudio(extension: string, bytes: Uint8Array): boolean {
  switch (extension) {
    case 'mp3':
      if (bytes.length >= 3 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return true;
      for (let i = 0; i + 2 < Math.min(bytes.length, 4096); i++) {
        const second = bytes[i + 1];
        const third = bytes[i + 2];
        if (bytes[i] === 0xff && (second & 0xe0) === 0xe0
          && ((second >> 3) & 3) !== 1 && ((second >> 1) & 3) !== 0
          && ((third >> 4) & 15) !== 15 && ((third >> 2) & 3) !== 3) return true;
      }
      return false;
    case 'wav':
      return bytes.length >= 12
        && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
        && bytes[8] === 0x57 && bytes[9] === 0x41 && bytes[10] === 0x56 && bytes[11] === 0x45;
    case 'ogg':
      return bytes.length >= 4 && bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53;
    case 'm4a':
      return bytes.length >= 8
        && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
    case 'flac':
      return bytes.length >= 4 && bytes[0] === 0x66 && bytes[1] === 0x4c && bytes[2] === 0x61 && bytes[3] === 0x43;
    default:
      return false;
  }
}

export function parseByteRange(value: string, size: number): { start: number; end: number } | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match || size <= 0 || (!match[1] && !match[2])) return null;

  if (!match[1]) {
    const suffixLength = Number(match[2]);
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) return null;
    return { start: Math.max(size - suffixLength, 0), end: size - 1 };
  }

  const start = Number(match[1]);
  const requestedEnd = match[2] ? Number(match[2]) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(requestedEnd) || start >= size || requestedEnd < start)
    return null;
  return { start, end: Math.min(requestedEnd, size - 1) };
}

export function localAudioPath(filename: string): string | null {
  if (!FILE_NAME_PATTERN.test(filename)) return null;
  return join(process.cwd(), 'public', 'uploads', filename);
}

export function isLocalAudioUrl(url: string): boolean {
  return UPLOAD_URL_PATTERN.test(url);
}

export async function storeAudioUpload(file: File): Promise<string> {
  if (file.size <= 0) throw new AudioUploadError('الملف الصوتي فارغ.');
  if (file.size > MAX_AUDIO_UPLOAD_BYTES) throw new AudioUploadError('الحد الأقصى لحجم الملف هو 100MiB.');

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!audioMimeType(extension)) throw new AudioUploadError('الصيغ المسموحة: MP3 وWAV وOGG وM4A وFLAC.');

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isSupportedAudio(extension, bytes)) throw new AudioUploadError('محتوى الملف لا يطابق صيغة الصوت المحددة.');

  const filename = `${randomBytes(16).toString('hex')}.${extension}`;
  const directory = join(process.cwd(), 'public', 'uploads');
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, filename), bytes, { flag: 'wx', mode: 0o644 });
  return `/media/${filename}`;
}

export async function removeLocalAudioUpload(url: string): Promise<void> {
  const match = UPLOAD_URL_PATTERN.exec(url);
  if (!match) return;
  const path = localAudioPath(match[1]);
  if (!path) return;
  try {
    await unlink(path);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return;
    throw error;
  }
}
