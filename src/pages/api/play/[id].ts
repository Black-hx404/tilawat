import type { APIRoute } from 'astro';
import { run } from '../../../lib/db';

export const POST: APIRoute = ({ params }) => {
  run('UPDATE recitations SET plays = plays + 1 WHERE id = ?', Number(params.id) || 0);
  return new Response(null, { status: 204 });
};
