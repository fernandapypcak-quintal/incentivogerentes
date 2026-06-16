"use client";

import { ReactNode } from "react";

type KpiCardProps = {
  label: string;
  value: string;
  sub?: string;
  icon?: ReactNode;
  accent?: "olive" | "amber" | "red" | "default";
  trend?: { value: string; positive: boolean };
  delay?: number;
};

export function KpiCard({ label, value, sub, icon, accent = "default", trend, delay = 0 }: KpiCardProps) {
  const accentColors = {
    olive: { dot: "var(--olive)", glow: "rgba(151,166,36,0.15)", val: "var(--olive-light)" },
    amber: { dot: "var(--amber)", glow: "rgba(217,181,4,0.12)", val: "var(--amber)" },
    red: { dot: "var(--vermelho-light)", glow: "rgba(140,20,20,0.15)", val: "#e53e3e" },
    default: { dot: "#60a5fa", glow: "rgba(96,165,250,0.12)", val: "var(--text-primary)" },
  };
  const c = accentColors[accent];

  return (
    <div
      className="card animate-fade-up"
      style={{
        padding: "20px 22px",
        animationDelay: `${delay}ms`,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* top accent bar */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, height: 2,
        background: `linear-gradient(90deg, ${c.dot}, transparent)`,
      }} />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 10 }}>
            {label}
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, color: c.val, lineHeight: 1, letterSpacing: "-0.02em" }}>
            {value}
          </div>
          {sub && (
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 6 }}>
              {sub}
            </div>
          )}
          {trend && (
            <div style={{
              marginTop: 8,
              fontSize: 12,
              fontWeight: 600,
              color: trend.positive ? "var(--olive-light)" : "#e53e3e",
            }}>
              {trend.positive ? "↑" : "↓"} {trend.value}
            </div>
          )}
        </div>
        {icon && (
          <div style={{
            width: 40, height: 40,
            background: c.glow,
            border: `1px solid ${c.dot}33`,
            borderRadius: 10,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: c.dot,
            flexShrink: 0,
          }}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
