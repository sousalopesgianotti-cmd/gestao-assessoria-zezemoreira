import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Assessoria Esportiva Zezé Moreira — Gestão de Atletas e Financeiro",
  description: "Portal administrativo de gestão de atletas, controle de mensalidades, comprovantes e régua automática de cobrança WhatsApp.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased min-h-screen text-slate-900 bg-slate-50">
        {children}
      </body>
    </html>
  );
}
