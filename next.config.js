/** Allow next/image to optimise files from this project's public Supabase Storage buckets only. */
function supabaseImagePatterns() {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return [];
  try {
    const { protocol, hostname, port } = new URL(raw);
    return [
      {
        protocol: /** @type {"http" | "https"} */ (protocol.replace(":", "")),
        hostname,
        port,
        pathname: "/storage/v1/object/public/site-images/**",
      },
    ];
  } catch {
    return [];
  }
}

/** @type {import("next").NextConfig} */
const config = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    // Uploaded files get a new random name on every upload, so long caching never serves a stale image.
    minimumCacheTTL: 60 * 60 * 24 * 30, // optimized images cached for 30 days
    remotePatterns: supabaseImagePatterns(),
  },
  experimental: {
    serverActions: {
      // Uploads go straight from the browser to Supabase Storage; actions only carry form fields.
      bodySizeLimit: "1mb",
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        source: "/videos/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
    ];
  },
};

export default config;
