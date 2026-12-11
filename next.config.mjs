/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Emits a self-contained server (`.next/standalone`) for the production
  // Docker image — see Dockerfile. `next start` still works locally.
  output: 'standalone',
};

export default nextConfig;
