import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/supabase/types";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // El login vive en /admin a propósito (no hay enlace visible desde la landing):
  // solo accede quien ya conoce la URL. No es una medida de seguridad real por sí
  // sola, es solo para no exponer la entrada al sistema al público general.
  const isLoginRoute = request.nextUrl.pathname.startsWith("/admin");
  // La raíz es la landing pública (sin sesión); todo lo demás sigue protegido.
  const isRutaPublica = request.nextUrl.pathname === "/" || isLoginRoute;

  if (!user && !isRutaPublica) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    return NextResponse.redirect(url);
  }

  if (user && isLoginRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/cotizaciones";
    return NextResponse.redirect(url);
  }

  return response;
}
