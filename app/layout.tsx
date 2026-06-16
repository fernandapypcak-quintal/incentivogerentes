import type { Metadata } from "next";
import "./globals.css";
import { NavBar } from "@/components/NavBar";

export const metadata: Metadata = {
  title: "Quintal do Espeto — Programa de Incentivo",
  description: "Portal de acompanhamento do Programa de Metas para Gerentes de Unidade",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg-base)" }}>
          <NavBar />
          <main style={{ flex: 1, minWidth: 0, padding: "28px 32px", overflowY: "auto", maxHeight: "100vh" }}>
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
