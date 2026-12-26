import type { NextConfig } from "next";

// Host de Supabase derivado de la URL del proyecto (no hardcodeado): permite que
// next/image optimice las imágenes públicas de la landing (bucket "landing").
const hostSupabase = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: hostSupabase
      ? [{ protocol: "https", hostname: hostSupabase, pathname: "/storage/v1/object/public/landing/**" }]
      : [],
  },
  /* Toda la app es dinámica (autenticada, respaldada por Supabase): no hay páginas
     estáticas que se beneficien de Cache Components, así que se desactiva. */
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
