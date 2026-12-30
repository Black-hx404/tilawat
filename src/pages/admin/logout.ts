import type { APIRoute } from 'astro';
import { run } from '../../lib/db';
import { hashToken } from '../../lib/auth';

export const POST: APIRoute = ({ cookies, redirect }) => {
  const token = cookies.get('session')?.value;
  if (token) run('DELETE FROM sessions WHERE token = ?', hashToken(token));
  cookies.delete('session', { path: '/' });
  return redirect('/admin/login');
};
