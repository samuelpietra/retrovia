import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Por padrão, o `next dev` escreve um AGENTS.md próprio dentro de apps/web.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
