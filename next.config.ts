import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 카톡과 문자 앱이 링크 그림과 제목을 놓치지 않게, 늘 문서 맨 앞에 넣어 보낸다
  htmlLimitedBots: /.*/,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
};

export default nextConfig;
