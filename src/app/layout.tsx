import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { RegistrarServiceWorker } from "@/components/registrar-sw";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KINET EAS",
  description: "Gestión de clientes, stock y presupuestos de KINET EAS.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon-512.png",
    apple: "/icons/icon-512.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#142850",
  // Sin esto, env(safe-area-inset-*) devuelve 0 en iOS: el contenido pasaría por
  // debajo del notch/home indicator en vez de respetarlo (nav inferior, calculadora flotante).
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${inter.variable} h-full overflow-x-hidden antialiased`}>
      <body className="min-h-full flex flex-col overflow-x-hidden bg-background text-foreground">
        {children}
        <RegistrarServiceWorker />
        <Toaster
          position="top-center"
          theme="light"
          richColors
          toastOptions={{
            classNames: {
              toast: "!rounded-xl !shadow-lg",
              actionButton: "!bg-marino !text-white",
              cancelButton: "!bg-slate-100 !text-texto-secundario",
            },
          }}
        />
      </body>
    </html>
  );
}
