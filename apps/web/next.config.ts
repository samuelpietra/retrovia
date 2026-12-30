import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const API_URL = process.env.API_URL ?? 'http://localhost:3001';
const LOCAL_ADDRESS = process.env.LOCAL_ADDRESS;

const nextConfig: NextConfig = {
  agentRules: false,
  // In development, Next refuses other devices unless they use a known address.
  allowedDevOrigins: LOCAL_ADDRESS ? [LOCAL_ADDRESS] : [],
  experimental: {
    agentUpgrade: false,
  },
  headers: () =>
    Promise.resolve([
      {
        source: '/:path*',
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      },
    ]),
  // One address for the browser, so there is no CORS and the session cookie is first-party.
  rewrites: () =>
    Promise.resolve([
      { source: '/api/:path*', destination: `${API_URL}/:path*` },
    ]),
};

export default createNextIntlPlugin()(nextConfig);
