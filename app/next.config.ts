import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Serve pre-optimized static WebP assets directly; disables Next.js Image Optimizer attack surface
    unoptimized: true,
  },
};

export default nextConfig;
