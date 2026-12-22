/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/pricing", destination: "/", permanent: false },
      { source: "/install", destination: "/", permanent: false },
      // Draft, hidden until the people study and the agent numbers are final. Delete this line to publish it.
      { source: "/results", destination: "/", permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'drive.google.com',
        pathname: '/uc**',
      },
    ],
    unoptimized: true,
  },
};

module.exports = nextConfig;

