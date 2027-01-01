import type { NextConfig } from 'next';
import { MOLDURAS } from './lib/acervo/molduras';

const booklets = MOLDURAS.map(h => `https://${h}`).join(' ');
const csp = [
  "default-src 'self'",
  // Next injects inline bootstrap scripts; dev needs eval for fast refresh.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://enem.dev https://*.enem.dev",
  "font-src 'self'",
  // The answer sheet asks the same hosts whether the booklet is there, before showing it.
  `connect-src 'self' ${booklets}`,
  // Official booklets that their sites let others show, beside the answer sheet. See lib/acervo/molduras.ts.
  `frame-src 'self' ${booklets}`,
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  turbopack: { root: process.cwd() },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          // Copies for trying out (Railway, or QM_NOINDEX anywhere): search engines stay away from them.
          ...(process.env.RAILWAY_ENVIRONMENT_ID || process.env.QM_NOINDEX ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []),
        ],
      },
      // Their folder changes when they are painted again.
      { source: '/:pasta(turma|medalhas)/:resto*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },
};

export default nextConfig;
