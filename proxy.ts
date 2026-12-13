import type { NextRequest } from 'next/server';

/**
 * Writes must come from our own pages. SameSite=Lax already keeps the cookie out
 * of cross-site writes; this covers sibling subdomains and older browsers.
 */
export function proxy(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (req.method === 'GET' || req.method === 'HEAD' || !origin) return;
  if (URL.parse(origin)?.host === req.headers.get('host')) return;
  return Response.json({ error: 'Pedido de outra origem.' }, { status: 403 });
}

export const config = { matcher: '/api/:path*' };
