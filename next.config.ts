import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Every page is static, so the build writes plain files to /out for Cloudflare Pages.
  // A contact form later goes in Pages Functions (functions/), not Next route handlers.
  output: 'export',
  trailingSlash: true,
  poweredByHeader: false,
};

export default nextConfig;
