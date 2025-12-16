/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@simulators/var'],
  experimental: {
    optimizePackageImports: ['lucide-react', 'recharts'],
  },
};

module.exports = nextConfig;
