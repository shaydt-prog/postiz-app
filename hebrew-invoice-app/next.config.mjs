/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // googleapis is a server-only dependency; keep it out of the client bundle.
  serverExternalPackages: ['googleapis'],
};

export default nextConfig;
