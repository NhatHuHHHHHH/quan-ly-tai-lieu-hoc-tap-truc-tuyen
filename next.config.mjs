/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    config.externals.push(
      { snappy: "commonjs snappy" },
      { aws4: "commonjs aws4" },
      { kerberos: "commonjs kerberos" },
      { "@mongodb-js/zstd": "commonjs @mongodb-js/zstd" },
      { "mongodb-client-encryption": "commonjs mongodb-client-encryption" }
    )
    return config
  },
}

export default nextConfig
