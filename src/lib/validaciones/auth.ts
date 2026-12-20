import { z } from "zod";

export const loginSchema = z.object({
  correo: z.string().min(1, "Ingresá tu correo").email("Correo inválido"),
  contrasena: z.string().min(1, "Ingresá tu contraseña"),
});

export type LoginInput = z.infer<typeof loginSchema>;
