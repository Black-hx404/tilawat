import type { APIRoute } from 'astro';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { audioMimeType, localAudioPath, parseByteRange } from '../../lib/uploads';

const notFound = () => new Response('الملف غير موجود', { status: 404, headers: { 'cache-control': 'no-store' } });

const serveAudio: APIRoute = async ({ params, request }) => {
  const filename = params.filename ?? '';
  const path = localAudioPath(filename);
  const extension = filename.split('.').pop() ?? '';
  const contentType = audioMimeType(extension);
  if (!path || !contentType) return notFound();

  let file;
  try {
    file = await stat(path);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return notFound();
    throw error;
  }
  if (!file.isFile()) return notFound();

  const headers = new Headers({
    'accept-ranges': 'bytes',
    'cache-control': 'public, max-age=31536000, immutable',
    'content-disposition': `inline; filename="${filename}"`,
    'content-type': contentType,
    'x-content-type-options': 'nosniff',
  });
  const range = request.headers.get('range');
  let start = 0;
  let end = file.size - 1;
  let status = 200;
  if (range) {
    const parsed = parseByteRange(range, file.size);
    if (!parsed) {
      headers.set('content-range', `bytes */${file.size}`);
      headers.set('cache-control', 'no-store');
      return new Response(null, { status: 416, headers });
    }
    start = parsed.start;
    end = parsed.end;
    status = 206;
    headers.set('content-range', `bytes ${start}-${end}/${file.size}`);
  }
  headers.set('content-length', String(end - start + 1));
  const body = request.method === 'HEAD'
    ? null
    : Readable.toWeb(createReadStream(path, { start, end }));
  return new Response(body, { status, headers });
};

export const GET = serveAudio;
export const HEAD = serveAudio;
