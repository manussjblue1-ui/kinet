"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function BotonSalir() {
  const router = useRouter();

  async function salir() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={salir}
      className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-marino hover:bg-slate-100"
    >
      Salir
    </button>
  );
}
