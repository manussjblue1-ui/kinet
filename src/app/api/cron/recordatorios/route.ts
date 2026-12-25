import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { enviarPush } from "@/lib/notificaciones/enviar-push";
import { hoyParaguay } from "@/lib/calculo/fechas";
import { diferenciaDias } from "@/lib/calculo/mantenimiento";

export async function GET(request: Request) {
  if (process.env.CRON_SECRET) {
    const autorizacion = request.headers.get("authorization");
    if (autorizacion !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
  }

  const supabase = createAdminClient();
  const hoy = hoyParaguay();

  const { data: equipos } = await supabase
    .from("equipos")
    .select(
      "id, organizacion_id, ubicacion_id, marca, modelo, proximo_mantenimiento, recordatorio_15_enviado, recordatorio_7_enviado, recordatorio_vencido_enviado",
    )
    .eq("activo", true)
    .not("proximo_mantenimiento", "is", null);

  const pendientes = (equipos ?? [])
    .map((equipo) => {
      const dias = diferenciaDias(equipo.proximo_mantenimiento!, hoy);
      const avisar15 = dias <= 15 && dias > 7 && !equipo.recordatorio_15_enviado;
      const avisar7 = dias <= 7 && dias >= 0 && !equipo.recordatorio_7_enviado;
      const avisarVencido = dias < 0 && !equipo.recordatorio_vencido_enviado;
      return { equipo, avisar15, avisar7, avisarVencido };
    })
    .filter((p) => p.avisar15 || p.avisar7 || p.avisarVencido);

  if (pendientes.length === 0) {
    return NextResponse.json({ equiposNotificados: 0, pushesEnviados: 0 });
  }

  const idsUbicacion = [...new Set(pendientes.map((p) => p.equipo.ubicacion_id))];
  const { data: ubicaciones } = await supabase.from("ubicaciones").select("id, cliente_id, nombre, direccion").in("id", idsUbicacion);
  const idsCliente = [...new Set((ubicaciones ?? []).map((u) => u.cliente_id))];
  const { data: clientes } = await supabase.from("clientes").select("id, nombre").in("id", idsCliente);
  const mapaUbicacion = new Map((ubicaciones ?? []).map((u) => [u.id, u]));
  const mapaCliente = new Map((clientes ?? []).map((c) => [c.id, c.nombre]));

  const idsOrganizacion = [...new Set(pendientes.map((p) => p.equipo.organizacion_id))];
  const { data: suscripciones } = await supabase
    .from("suscripciones_push")
    .select("id, organizacion_id, endpoint, p256dh, auth")
    .in("organizacion_id", idsOrganizacion);

  const suscripcionesPorOrg = new Map<string, typeof suscripciones>();
  for (const sub of suscripciones ?? []) {
    const lista = suscripcionesPorOrg.get(sub.organizacion_id) ?? [];
    lista.push(sub);
    suscripcionesPorOrg.set(sub.organizacion_id, lista);
  }

  let pushesEnviados = 0;
  const idsSuscripcionExpirada = new Set<string>();

  for (const { equipo, avisar15, avisar7, avisarVencido } of pendientes) {
    const ubicacion = mapaUbicacion.get(equipo.ubicacion_id);
    const nombreCliente = ubicacion ? mapaCliente.get(ubicacion.cliente_id) : undefined;
    const nombreEquipo = [equipo.marca, equipo.modelo].filter(Boolean).join(" ") || "Equipo";
    const destino = [nombreCliente, ubicacion?.nombre || ubicacion?.direccion].filter(Boolean).join(" · ");

    const titulo = avisarVencido
      ? "Mantenimiento vencido"
      : avisar7
        ? "Mantenimiento vence en 7 días o menos"
        : "Mantenimiento vence en 15 días o menos";
    const cuerpo = `${nombreEquipo}${destino ? ` (${destino})` : ""} — ${equipo.proximo_mantenimiento}`;

    const suscripcionesOrg = suscripcionesPorOrg.get(equipo.organizacion_id) ?? [];
    for (const sub of suscripcionesOrg) {
      const resultado = await enviarPush(
        { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
        { titulo, cuerpo, url: "/mantenimientos" },
      );
      if (resultado === "enviado") pushesEnviados += 1;
      if (resultado === "expirada") idsSuscripcionExpirada.add(sub.id);
    }

    await supabase
      .from("equipos")
      .update({
        recordatorio_15_enviado: avisar15 ? true : equipo.recordatorio_15_enviado,
        recordatorio_7_enviado: avisar7 ? true : equipo.recordatorio_7_enviado,
        recordatorio_vencido_enviado: avisarVencido ? true : equipo.recordatorio_vencido_enviado,
      })
      .eq("id", equipo.id);
  }

  if (idsSuscripcionExpirada.size > 0) {
    await supabase.from("suscripciones_push").delete().in("id", [...idsSuscripcionExpirada]);
  }

  return NextResponse.json({ equiposNotificados: pendientes.length, pushesEnviados });
}
