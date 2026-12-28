
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,

  // Allow your local network device to access Next.js dev resources
  allowedDevOrigins: [
    '192.168.1.13',
  ],
};

export default nextConfig;

