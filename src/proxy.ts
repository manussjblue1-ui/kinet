import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // api/cron queda afuera a propósito: se autentica con Bearer + CRON_SECRET (server-to-server,
    // sin cookie de sesión), no con el login normal.
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/|api/cron|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)",
  ],
};
