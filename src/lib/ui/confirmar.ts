"use client";

import { toast } from "sonner";

/**
 * Pide confirmación antes de una acción destructiva usando un toast con
 * botones de acción/cancelar, en lugar de window.confirm. Si el usuario
 * ignora el toast y se cierra solo, se interpreta como "cancelar" (nunca
 * se borra nada sin un click explícito en "Eliminar").
 */
export function confirmarEliminar(mensaje: string, titulo = "¿Confirmar eliminación?"): Promise<boolean> {
  return new Promise((resolve) => {
    let decidido = false;

    toast(titulo, {
      description: mensaje,
      duration: 8000,
      action: {
        label: "Eliminar",
        onClick: () => {
          decidido = true;
          resolve(true);
        },
      },
      cancel: {
        label: "Cancelar",
        onClick: () => {
          decidido = true;
          resolve(false);
        },
      },
      onDismiss: () => {
        if (!decidido) resolve(false);
      },
      onAutoClose: () => {
        if (!decidido) resolve(false);
      },
    });
  });
}
