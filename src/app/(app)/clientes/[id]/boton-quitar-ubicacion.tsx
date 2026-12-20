"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function BotonQuitarUbicacion({ ubicacionId }: { ubicacionId: string }) {
  const router = useRouter();

  async function quitar() {
    const supabase = createClient();
    await supabase.from("ubicaciones").delete().eq("id", ubicacionId);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={quitar}
      className="flex min-h-[44px] shrink-0 items-center rounded-lg px-3 text-sm font-medium text-red-600 hover:bg-red-50"
    >
      Quitar
    </button>
  );
}
