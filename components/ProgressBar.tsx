"use client";

type ProgressBarProps = {
  value: number; // 0-100
  max?: number;
  color?: string;
  height?: number;
  showLabel?: boolean;
  animated?: boolean;
};

export function ProgressBar({ value, max = 100, color = "var(--olive)", height = 6, showLabel = false, animated = true }: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{
        flex: 1,
        height,
        background: "var(--border)",
        borderRadius: 99,
        overflow: "hidden",
      }}>
        <div style={{
          height: "100%",
          width: `${pct}%`,
          background: color,
          borderRadius: 99,
          transition: animated ? "width 1.2s cubic-bezier(0.16,1,0.3,1)" : "none",
        }} />
      </div>
      {showLabel && (
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", minWidth: 36, textAlign: "right" }}>
          {pct.toFixed(0)}%
        </span>
      )}
    </div>
  );
}

export function MedalBadge({ rank }: { rank: number }) {
  if (rank === 1) return <span style={{ fontSize: 18 }}>🥇</span>;
  if (rank === 2) return <span style={{ fontSize: 18 }}>🥈</span>;
  if (rank === 3) return <span style={{ fontSize: 18 }}>🥉</span>;
  return (
    <span style={{
      width: 24, height: 24,
      background: "var(--bg-surface)",
      border: "1px solid var(--border)",
      borderRadius: "50%",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 11,
      fontWeight: 700,
      color: "var(--text-secondary)",
    }}>
      {rank}
    </span>
  );
}
