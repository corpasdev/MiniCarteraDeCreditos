import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Celutecn Creditos | Gestión de créditos",
  description: "Consulta de créditos, cuotas y pagos de la mini cartera de créditos",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-app-bg text-app-text antialiased">
        {children}
      </body>
    </html>
  );
}
