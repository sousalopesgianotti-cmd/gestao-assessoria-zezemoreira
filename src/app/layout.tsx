import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { PrivacyProvider } from "@/context/PrivacyContext";
import { ThemeProvider } from "@/context/ThemeContext";

export const metadata: Metadata = {
  title: "Assessoria Esportiva Zezé Moreira — Gestão de Atletas e Financeiro",
  description: "Portal administrativo de gestão de atletas, controle de mensalidades, comprovantes e régua automática de cobrança WhatsApp.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="antialiased min-h-screen text-slate-900 bg-slate-50 dark:text-slate-100 dark:bg-slate-950 transition-colors">
        <ThemeProvider>
          <AuthProvider>
            <PrivacyProvider>
              {children}
            </PrivacyProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
