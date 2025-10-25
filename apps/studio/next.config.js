/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@ai-forms/core'],
  experimental: {
    serverActions: true,
  },
};

module.exports = nextConfig;
