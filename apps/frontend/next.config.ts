import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  reactStrictMode: false,
  logging: {
    browserToTerminal: true,
  },
  images: {
    unoptimized: true,
  },
  // Allow the local development hostname without committing a developer's address.
  allowedDevOrigins: process.env.DEV_ALLOWED_ORIGIN ? [process.env.DEV_ALLOWED_ORIGIN] : [],
  // Let browsers clear cached HSTS only while using the local development server.
  async headers() {
    if (process.env.NODE_ENV !== 'development') {
      return [];
    }

    return [
      {
        source: '/:path*',
        headers: [{ key: 'Strict-Transport-Security', value: 'max-age=0' }],
      },
    ];
  },
  rewrites() {
    if (process.env.NODE_ENV !== 'development') {
      return [];
    }

    return [
      {
        source: '/api/:path*',
        destination: `${process.env.SERVER_ORIGIN}/:path*`,
      },
      {
        source: '/uploads/:path*',
        destination: `${process.env.SERVER_ORIGIN}/uploads/:path*`,
      },
      {
        source: '/covers/:path*',
        destination: `${process.env.SERVER_ORIGIN}/covers/:path*`,
      },
      {
        source: '/content/:path*',
        destination: `${process.env.SERVER_ORIGIN}/content/:path*`,
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);
