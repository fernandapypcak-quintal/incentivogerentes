"use client";

type PontosBreakdownProps = {
  comercial: number;
  nivelServico: number;
  gente: number;
  auditoria: number;
  inventario: number;
  total: number;
  compact?: boolean;
};

const AREAS = [
  { key: "comercial", label: "Comercial", max: 50, color: "#97A624" },
  { key: "nivelServico", label: "NPS", max: 20, color: "#D9B504" },
  { key: "gente", label: "Gente", max: 15, color: "#60a5fa" },
  { key: "auditoria", label: "Auditoria", max: 10, color: "#a78bfa" },
  { key: "inventario", label: "Inventário", max: 5, color: "#34d399" },
] as const;

export function PontosBreakdown({ comercial, nivelServico, gente, auditoria, inventario, total, compact }: PontosBreakdownProps) {
  const vals: Record<string, number> = { comercial, nivelServico, gente, auditoria, inventario };

  if (compact) {
    return (
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {AREAS.map(a => (
          <span key={a.key} style={{
            fontSize: 11, fontWeight: 600,
            padding: "2px 6px",
            borderRadius: 4,
            background: vals[a.key] === a.max ? `${a.color}22` : "var(--bg-surface)",
            color: vals[a.key] === a.max ? a.color : "var(--text-secondary)",
            border: `1px solid ${vals[a.key] === a.max ? a.color + "44" : "var(--border)"}`,
          }}>
            {vals[a.key]}
          </span>
        ))}
        <span style={{
          fontSize: 12, fontWeight: 700,
          padding: "2px 8px",
          borderRadius: 4,
          background: "var(--olive-dim)",
          color: "var(--olive-light)",
          border: "1px solid rgba(151,166,36,0.3)",
        }}>
          {total}
        </span>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {AREAS.map(a => (
        <div key={a.key} style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 11, color: "var(--text-secondary)", minWidth: 70 }}>{a.label}</span>
          <div style={{ flex: 1, height: 6, background: "var(--border)", borderRadius: 99, overflow: "hidden" }}>
            <div style={{
              height: "100%",
              width: `${(vals[a.key] / a.max) * 100}%`,
              background: a.color,
              borderRadius: 99,
              transition: "width 1s cubic-bezier(0.16,1,0.3,1)",
            }} />
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: vals[a.key] === a.max ? a.color : "var(--text-primary)", minWidth: 28, textAlign: "right" }}>
            {vals[a.key]}/{a.max}
          </span>
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 4, borderTop: "1px solid var(--border)", marginTop: 2 }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: "var(--olive-light)" }}>
          Total: {total}/100
        </span>
      </div>
    </div>
  );
}
