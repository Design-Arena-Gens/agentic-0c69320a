/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverActions: {
      allowedOrigins: [
        'localhost:3000',
        'agentic-0c69320a.vercel.app'
      ]
    }
  }
};

module.exports = nextConfig;
