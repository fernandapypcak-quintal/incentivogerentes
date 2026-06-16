"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Trophy, Store, Gift, Settings, Flame } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/ranking", label: "Ranking", icon: Trophy },
  { href: "/unidades", label: "Unidades", icon: Store },
  { href: "/premiacao", label: "Premiação", icon: Gift },
  { href: "/admin", label: "Administração", icon: Settings },
];

export function NavBar() {
  const pathname = usePathname();

  return (
    <nav style={{
      width: "220px",
      minWidth: "220px",
      background: "var(--bg-card)",
      borderRight: "1px solid var(--border)",
      display: "flex",
      flexDirection: "column",
      padding: "20px 12px",
      height: "100vh",
      position: "sticky",
      top: 0,
      zIndex: 10,
    }}>
      {/* Logo */}
      <div style={{ padding: "8px 10px 28px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{
            width: 36, height: 36,
            background: "var(--olive)",
            borderRadius: 8,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Flame size={20} color="#0d0f14" strokeWidth={2.5} />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2 }}>
              Quintal
            </div>
            <div style={{ fontSize: 11, color: "var(--text-secondary)", lineHeight: 1.2 }}>
              do Espeto
            </div>
          </div>
        </div>
        <div style={{
          marginTop: 14,
          padding: "6px 10px",
          background: "var(--olive-dim)",
          border: "1px solid rgba(151,166,36,0.25)",
          borderRadius: 6,
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "var(--olive-light)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            🏆 Programa Incentivo
          </div>
          <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 2 }}>
            Gerentes 2026
          </div>
        </div>
      </div>

      {/* Menu */}
      <div style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", padding: "0 10px", marginBottom: 6 }}>
          Menu
        </div>
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link key={href} href={href} className={`nav-link ${isActive ? "active" : ""}`}>
              <Icon size={16} />
              {label}
            </Link>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{
        padding: "12px 10px 0",
        borderTop: "1px solid var(--border)",
        marginTop: "auto",
      }}>
        <div style={{ fontSize: 10, color: "var(--text-muted)", lineHeight: 1.6 }}>
          100 pts máx/mês<br />
          Top 3 recebem incentivo<br />
          <span style={{ color: "var(--olive-light)" }}>1º→100% · 2º→70% · 3º→50%</span>
        </div>
      </div>
    </nav>
  );
}
