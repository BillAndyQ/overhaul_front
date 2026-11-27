import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // RF-11: proxy.ts guarda en memoria el cuerpo de cada petición y, por defecto, corta
    // en 10 MB sin avisar. Los PDF pueden pesar hasta 20 MB (+ encabezados del formulario).
    proxyClientMaxBodySize: "21mb",
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
