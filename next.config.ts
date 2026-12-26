import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Jellymeme never uses next/image. Left on, /_next/image fetches and decodes any path on this server for
  // anyone, password or not (src/proxy.ts lets /_next/ through), and has had several critical advisories.
  images: { unoptimized: true },
  // Shown in Settings. npm sets it from package.json when the build runs.
  env: { JELLYMEME_VERSION: process.env.npm_package_version ?? '' },
  // Native and binary-bearing packages must not be bundled — they load .node
  // addons, ONNX runtimes and a static ffmpeg binary from disk at runtime.
  serverExternalPackages: [
    'better-sqlite3',
    'sqlite-vec',
    '@huggingface/transformers',
    'ffmpeg-static',
  ],
  // The image runs .next/standalone, which holds only the packages Next sees imported. It cannot see what
  // scripts/embed-worker.mjs imports in its own process, or the library file sqlite-vec picks for the platform.
  output: 'standalone',
  outputFileTracingIncludes: {
    '/**': [
      './node_modules/@huggingface/**',
      './node_modules/onnxruntime-{node,common}/**',
      './node_modules/{sharp,detect-libc,semver}/**',
      './node_modules/@img/**',
      './node_modules/sqlite-vec-*/**',
    ],
  },
}

export default nextConfig
