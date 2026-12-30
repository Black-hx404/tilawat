import { defineMiddleware } from 'astro:middleware';
import { get } from './lib/db';
import { hashToken } from './lib/auth';

export const onRequest = defineMiddleware(async (ctx, next) => {
  const path = ctx.url.pathname.replace(/\/+$/, '') || '/';
  // نعتمد على المسار الذي طابقه Astro لا على نص الرابط (يمنع التحايل بالترميز)
  const isAdmin = ctx.routePattern === '/admin' || ctx.routePattern.startsWith('/admin/');
  if (isAdmin && ctx.routePattern !== '/admin/login') {
    const token = ctx.cookies.get('session')?.value;
    const ok = token && get('SELECT 1 AS ok FROM sessions WHERE token=? AND expires>?', hashToken(token), Date.now());
    if (!ok) return ctx.redirect('/admin/login');
  }
  const res = await next();
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (!path.startsWith('/media/')) {
    res.headers.set(
      'Cache-Control',
      isAdmin || path.startsWith('/api/') || res.status !== 200
        ? 'no-store'
        : 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
    );
  }
  return res;
});
