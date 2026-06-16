"use client";

import { useState, useEffect, useMemo } from "react";
import { loadData, calcularRankingCompleto, type AppData } from "@/lib/store";
import { MedalBadge } from "@/components/ProgressBar";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Gift, DollarSign, Trophy, TrendingUp } from "lucide-react";

const fmt = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(n);

const MESES_LABEL: Record<string, string> = {
  "2026-06": "Jun/26", "2026-05": "Mai/26", "2026-04": "Abr/26", "2026-03": "Mar/26",
};

export default function PremiacaoPage() {
  const [data, setData] = useState<AppData | null>(null);
  const [mesSel, setMesSel] = useState("2026-06");

  useEffect(() => { setData(loadData()); }, []);

  const ranking = useMemo(() => {
    if (!data) return [];
    const res = data.resultados.filter(r => r.mes === mesSel);
    return calcularRankingCompleto(res, data.lojas);
  }, [data, mesSel]);

  const premiacao = data?.premiacoes.find(p => p.mes === mesSel);

  // Histórico de premiação
  const historico = useMemo(() => {
    if (!data) return [];
    return data.premiacoes.map(p => {
      const res = data.resultados.filter(r => r.mes === p.mes);
      const rank = calcularRankingCompleto(res, data.lojas);
      return {
        mes: MESES_LABEL[p.mes] || p.mes,
        "1º Lugar": p.valor,
        "2º Lugar": p.valor * (p.pct2 ?? 70) / 100,
        "3º Lugar": p.valor * (p.pct3 ?? 50) / 100,
        total: p.valor * ((p.pct1 ?? 100) + (p.pct2 ?? 70) + (p.pct3 ?? 50)) / 100,
        top1: rank[0]?.loja.nome || "—",
        top2: rank[1]?.loja.nome || "—",
        top3: rank[2]?.loja.nome || "—",
      };
    }).reverse();
  }, [data]);

  const totalPremiacaoAno = data?.premiacoes.reduce((s, p) => s + p.valor * ((p.pct1 ?? 100) + (p.pct2 ?? 70) + (p.pct3 ?? 50)) / 100, 0) || 0;

  if (!data) return <div style={{ color: "var(--text-secondary)", padding: 40 }}>Carregando...</div>;

  return (
    <div style={{ maxWidth: 1100 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--olive-light)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>
            🎁 Recompensas
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>Premiação</h1>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {Object.entries(MESES_LABEL).map(([m, l]) => (
            <button key={m} onClick={() => setMesSel(m)} className={mesSel === m ? "btn-primary" : "btn-ghost"} style={{ padding: "8px 14px", fontSize: 13 }}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
        {[
          { label: "🥇 1º Lugar", val: premiacao ? fmt(premiacao.valor) : "—", sub: "100% do incentivo", color: "#D9B504" },
          { label: "🥈 2º Lugar", val: premiacao ? fmt(premiacao.valor * (premiacao.pct2 ?? 70) / 100) : "—", sub: `${premiacao?.pct2 ?? 70}% do incentivo`, color: "#9ca3af" },
          { label: "🥉 3º Lugar", val: premiacao ? fmt(premiacao.valor * (premiacao.pct3 ?? 50) / 100) : "—", sub: `${premiacao?.pct3 ?? 50}% do incentivo`, color: "#cd7f32" },
          { label: "Total do Mês", val: premiacao ? fmt(premiacao.valor * ((premiacao.pct1 ?? 100) + (premiacao.pct2 ?? 70) + (premiacao.pct3 ?? 50)) / 100) : "—", sub: "Premiação total paga", color: "var(--olive-light)" },
        ].map(({ label, val, sub, color }) => (
          <div key={label} className="card" style={{ padding: "20px" }}>
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 8 }}>{label}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color, letterSpacing: "-0.02em" }}>{val}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* Regras */}
      <div className="card" style={{ padding: "20px 24px", marginBottom: 24 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>
          Regras do Programa
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
          {[
            { icon: "🏆", title: "Top 3 Ganham", desc: "Apenas as 3 unidades com maior pontuação mensal recebem o incentivo." },
            { icon: "📊", title: "100 Pontos Máx.", desc: "Comercial (50) + NPS (20) + Gente (15) + Auditoria (10) + Inventário (5)." },
            { icon: "⚡", title: "Bateu, Levou", desc: "A maioria dos indicadores é binária: bater a meta = pontos completos." },
          ].map(({ icon, title, desc }) => (
            <div key={title} style={{ background: "var(--bg-surface)", borderRadius: 10, padding: "16px", border: "1px solid var(--border)" }}>
              <div style={{ fontSize: 24, marginBottom: 8 }}>{icon}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)", marginBottom: 6 }}>{title}</div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>{desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Ganhadores do mês */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 24 }}>
        <div className="card" style={{ padding: "20px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>
            Ganhadores — {MESES_LABEL[mesSel]}
          </div>
          {ranking.slice(0, 3).map((r, i) => {
            if (!r || !premiacao) return null;
            const mult = i === 0 ? (premiacao.pct1 ?? 100) / 100 : i === 1 ? (premiacao.pct2 ?? 70) / 100 : (premiacao.pct3 ?? 50) / 100;
            return (
              <div key={r.lojaId} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 0", borderBottom: i < 2 ? "1px solid var(--border)" : "none" }}>
                <MedalBadge rank={i + 1} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>{r.loja.nome}</div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{r.loja.gerente} · {r.pontos.total} pts</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "var(--olive-light)" }}>{fmt(premiacao.valor * mult)}</div>
                  <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{(mult * 100).toFixed(0)}% do incentivo</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Histórico chart */}
        <div className="card" style={{ padding: "20px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>
            Histórico de Premiação
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={historico} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="mes" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => `R$ ${(v/1000).toFixed(0)}k`} tick={{ fill: "var(--text-secondary)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                formatter={(v: unknown) => [fmt(v as number)]}
              />
              <Bar dataKey="1º Lugar" fill="#D9B504" radius={[3,3,0,0]} barSize={18} />
              <Bar dataKey="2º Lugar" fill="#9ca3af" radius={[3,3,0,0]} barSize={18} />
              <Bar dataKey="3º Lugar" fill="#cd7f32" radius={[3,3,0,0]} barSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Histórico tabela */}
      <div className="card" style={{ overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Histórico Completo · Total Distribuído: {fmt(totalPremiacaoAno)}
          </span>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Mês</th>
              <th>🥇 1º Lugar</th>
              <th>Premiação</th>
              <th>🥈 2º Lugar</th>
              <th>Premiação</th>
              <th>🥉 3º Lugar</th>
              <th>Premiação</th>
              <th>Total Pago</th>
            </tr>
          </thead>
          <tbody>
            {historico.map(h => (
              <tr key={h.mes}>
                <td style={{ fontWeight: 600 }}>{h.mes}</td>
                <td>{h.top1}</td>
                <td style={{ color: "#D9B504", fontWeight: 600 }}>{fmt(h["1º Lugar"])}</td>
                <td>{h.top2}</td>
                <td style={{ color: "#9ca3af", fontWeight: 600 }}>{fmt(h["2º Lugar"])}</td>
                <td>{h.top3}</td>
                <td style={{ color: "#cd7f32", fontWeight: 600 }}>{fmt(h["3º Lugar"])}</td>
                <td style={{ color: "var(--olive-light)", fontWeight: 700 }}>{fmt(h.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
