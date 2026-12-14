/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Emits a self-contained server (`.next/standalone`) for the production
  // Docker image — see Dockerfile. `next start` still works locally.
  //
  // Gated off on Vercel: the platform ignores the standalone folder, and on
  // Next >= 16.3 an unconditional `output: 'standalone'` crashes the Vercel
  // build (ENOENT .next/next-server.js.nft.json — vercel/next.js#96646).
  // Vercel sets VERCEL=1 in its build environment.
  output: process.env.VERCEL ? undefined : 'standalone',
};

export default nextConfig;
