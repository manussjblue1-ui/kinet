import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
