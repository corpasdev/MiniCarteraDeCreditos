import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MiniCarteraDeCreditos | Gestión de créditos",
  description: "Consulta de créditos, cuotas y pagos de la mini cartera de créditos",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased dark:bg-gray-900 dark:text-white">
        {children}
      </body>
    </html>
  );
}
