"use client";

import { useState, useEffect, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Cell, Legend,
} from "recharts";
import { Trophy, TrendingUp, Store, Users, AlertTriangle, Target, DollarSign, Award } from "lucide-react";
import { loadData, calcularRankingCompleto, type AppData } from "@/lib/store";
import { KpiCard } from "@/components/KpiCard";
import { MedalBadge, ProgressBar } from "@/components/ProgressBar";
import { PontosBreakdown } from "@/components/PontosBreakdown";

const fmt = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(n);

const fmtPct = (n: number) => `${n.toFixed(1)}%`;

const MESES = ["2026-06", "2026-05", "2026-04", "2026-03"];
const MESES_LABEL: Record<string, string> = {
  "2026-06": "Jun/26", "2026-05": "Mai/26", "2026-04": "Abr/26", "2026-03": "Mar/26",
};

const AREA_COLORS = {
  comercial: "#97A624",
  nivelServico: "#D9B504",
  gente: "#60a5fa",
  auditoria: "#a78bfa",
  inventario: "#34d399",
};

export default function DashboardPage() {
  const [data, setData] = useState<AppData | null>(null);
  const [mesSel, setMesSel] = useState("2026-06");

  useEffect(() => { setData(loadData()); }, []);

  const ranking = useMemo(() => {
    if (!data) return [];
    const res = data.resultados.filter(r => r.mes === mesSel);
    return calcularRankingCompleto(res, data.lojas);
  }, [data, mesSel]);

  const top3 = ranking.slice(0, 3);

  const premiacao = data?.premiacoes.find(p => p.mes === mesSel);

  // KPIs globais
  const totalFaturamentoMeta = useMemo(() => data?.lojas.reduce((s, l) => s + l.metaFaturamento, 0) || 0, [data]);
  const totalFaturamentoReal = useMemo(() => {
    return data?.resultados.filter(r => r.mes === mesSel).reduce((s, r) => s + r.faturamentoReal, 0) || 0;
  }, [data, mesSel]);
  const pctFat = totalFaturamentoMeta > 0 ? (totalFaturamentoReal / totalFaturamentoMeta) * 100 : 0;
  const gap = totalFaturamentoMeta - totalFaturamentoReal;

  // Evolução mensal (pontos médios)
  const evolucaoMensal = useMemo(() => {
    if (!data) return [];
    return MESES.slice().reverse().map(mes => {
      const res = data.resultados.filter(r => r.mes === mes);
      const rank = calcularRankingCompleto(res, data.lojas);
      const media = rank.length > 0 ? rank.reduce((s, r) => s + r!.pontos.total, 0) / rank.length : 0;
      const fat = res.reduce((s, r) => s + r.faturamentoReal, 0);
      return { mes: MESES_LABEL[mes], mediaPontos: parseFloat(media.toFixed(1)), faturamento: fat };
    });
  }, [data]);

  // Distribuição por área (média do mês)
  const distribuicaoArea = useMemo(() => {
    if (!ranking.length) return [];
    const n = ranking.length;
    const avg = (key: "comercial"|"nivelServico"|"gente"|"auditoria"|"inventario") =>
      ranking.reduce((s, r) => s + (r!.pontos[key] ?? 0), 0) / n;
    return [
      { area: "Comercial", pts: parseFloat(avg("comercial").toFixed(1)), max: 50 },
      { area: "NPS", pts: parseFloat(avg("nivelServico").toFixed(1)), max: 20 },
      { area: "Gente", pts: parseFloat(avg("gente").toFixed(1)), max: 15 },
      { area: "Auditoria", pts: parseFloat(avg("auditoria").toFixed(1)), max: 10 },
      { area: "Inventário", pts: parseFloat(avg("inventario").toFixed(1)), max: 5 },
    ];
  }, [ranking]);

  // Ranking faturamento por loja
  const rankFat = useMemo(() => {
    return ranking.map(r => ({
      nome: r!.loja.nome,
      real: r!.resultado.faturamentoReal,
      meta: r!.loja.metaFaturamento,
      pct: r!.faturamentoPerc,
    })).sort((a, b) => b.real - a.real);
  }, [ranking]);

  if (!data) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh", color: "var(--text-secondary)" }}>
      Carregando...
    </div>
  );

  return (
    <div style={{ maxWidth: 1400 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--olive-light)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>
            🏆 Programa de Incentivo
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", margin: 0, letterSpacing: "-0.02em" }}>
            Dashboard Executivo
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: "4px 0 0" }}>
            Acompanhamento de metas — Gerentes de Unidade
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {MESES.map(m => (
            <button
              key={m}
              onClick={() => setMesSel(m)}
              className={mesSel === m ? "btn-primary" : "btn-ghost"}
              style={{ padding: "8px 14px", fontSize: 13 }}
            >
              {MESES_LABEL[m]}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 24 }}>
        <KpiCard label="Meta Total" value={fmt(totalFaturamentoMeta)} icon={<Target size={18} />} accent="default" delay={0} />
        <KpiCard label="Resultado Atual" value={fmt(totalFaturamentoReal)} icon={<DollarSign size={18} />} accent="olive" delay={50} />
        <KpiCard
          label="% Atingimento"
          value={fmtPct(pctFat)}
          sub={pctFat >= 100 ? "Meta batida!" : "Abaixo da meta"}
          icon={<TrendingUp size={18} />}
          accent={pctFat >= 100 ? "olive" : "amber"}
          delay={100}
        />
        <KpiCard
          label="Gap p/ Meta"
          value={fmt(Math.abs(gap))}
          sub={gap <= 0 ? "Superado" : "Faltando"}
          icon={<AlertTriangle size={18} />}
          accent={gap <= 0 ? "olive" : "red"}
          delay={150}
        />
        <KpiCard
          label="Líder do Mês"
          value={top3[0]?.loja.nome || "—"}
          sub={top3[0] ? `${top3[0].pontos.total} pts` : ""}
          icon={<Trophy size={18} />}
          accent="amber"
          delay={200}
        />
        <KpiCard
          label="Premiação Top 3"
          value={premiacao ? fmt(premiacao.valor) : "—"}
          sub={premiacao ? `1º: ${premiacao.pct1}% · 2º: ${premiacao.pct2}% · 3º: ${premiacao.pct3}%` : "Valor base"}
          icon={<Award size={18} />}
          accent="olive"
          delay={250}
        />
      </div>

      {/* Top 3 Pódio */}
      <div className="card animate-fade-up" style={{ padding: "22px 24px", marginBottom: 24, animationDelay: "100ms" }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 18 }}>
          🏆 Pódio — {MESES_LABEL[mesSel]}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
          {top3.map((r, i) => {
            if (!r) return null;
            const mult = i === 0 ? (premiacao?.pct1 ?? 100) / 100 : i === 1 ? (premiacao?.pct2 ?? 70) / 100 : (premiacao?.pct3 ?? 50) / 100;
            const premVal = premiacao ? premiacao.valor * mult : null;
            const medalColors = ["#D9B504", "#9ca3af", "#cd7f32"];
            return (
              <div key={r.lojaId} style={{
                background: i === 0 ? "rgba(217,181,4,0.06)" : "var(--bg-surface)",
                border: `1px solid ${i === 0 ? "rgba(217,181,4,0.25)" : "var(--border)"}`,
                borderRadius: 10,
                padding: "16px 18px",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <MedalBadge rank={i + 1} />
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)" }}>{r.loja.nome}</div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{r.loja.gerente}</div>
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <span style={{ fontSize: 28, fontWeight: 700, color: medalColors[i], letterSpacing: "-0.02em" }}>
                    {r.pontos.total}
                    <span style={{ fontSize: 14, color: "var(--text-secondary)", fontWeight: 500 }}>/100</span>
                  </span>
                  {premVal && (
                    <span style={{ fontSize: 13, fontWeight: 700, color: "var(--olive-light)" }}>
                      {fmt(premVal)}
                    </span>
                  )}
                </div>
                <ProgressBar value={r.pontos.total} max={100} color={medalColors[i]} height={4} />
                <div style={{ marginTop: 12 }}>
                  <PontosBreakdown {...r.pontos} compact />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        {/* Evolução mensal */}
        <div className="card" style={{ padding: "20px 22px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>
            Pontuação Média — Evolução
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={evolucaoMensal}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="mes" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: "var(--text-secondary)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: "var(--text-secondary)" }}
                itemStyle={{ color: "var(--olive-light)" }}
              />
              <Line type="monotone" dataKey="mediaPontos" name="Média pts" stroke="var(--olive)" strokeWidth={2.5} dot={{ fill: "var(--olive)", r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Distribuição por área */}
        <div className="card" style={{ padding: "20px 22px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>
            Aproveitamento por Área
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={distribuicaoArea} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="area" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "var(--text-secondary)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                formatter={(v: unknown) => [`${v as number}/${0} pts`, "Média"]}
              />
              <Bar dataKey="pts" radius={[4, 4, 0, 0]}>
                {distribuicaoArea.map((_, i) => (
                  <Cell key={i} fill={["#97A624", "#D9B504", "#60a5fa", "#a78bfa", "#34d399"][i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Faturamento Meta x Real */}
      <div className="card" style={{ padding: "20px 22px", marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>
          Faturamento: Meta × Realizado por Loja
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={rankFat} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="nome" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={v => `R$ ${(v / 1000).toFixed(0)}k`} tick={{ fill: "var(--text-secondary)", fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
              formatter={(v: unknown) => [fmt(v as number)]}
              labelStyle={{ color: "var(--text-secondary)" }}
            />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: "var(--text-secondary)" }} />
            <Bar dataKey="meta" name="Meta" fill="var(--border-light)" radius={[3, 3, 0, 0]} barSize={18} />
            <Bar dataKey="real" name="Realizado" fill="var(--olive)" radius={[3, 3, 0, 0]} barSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Ranking completo mini */}
      <div className="card" style={{ overflow: "hidden" }}>
        <div style={{ padding: "18px 20px 14px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Ranking Completo — {MESES_LABEL[mesSel]}
          </div>
          <a href="/ranking" style={{ fontSize: 12, color: "var(--olive-light)", textDecoration: "none" }}>Ver completo →</a>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Unidade</th>
              <th>Gerente</th>
              <th>Faturamento</th>
              <th>% Meta</th>
              <th>Pontos</th>
              <th>Premiação</th>
            </tr>
          </thead>
          <tbody>
            {ranking.map((r, i) => {
              if (!r) return null;
              const mult = i === 0 ? 1 : i === 1 ? 0.7 : i === 2 ? 0.5 : 0;
              const premVal = premiacao && mult > 0 ? premiacao.valor * mult : null;
              return (
                <tr key={r.lojaId} className={i < 3 ? `rank-${i + 1}` : ""}>
                  <td><MedalBadge rank={i + 1} /></td>
                  <td style={{ fontWeight: 600 }}>{r.loja.nome}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{r.loja.gerente}</td>
                  <td>{fmt(r.resultado.faturamentoReal)}</td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ color: r.faturamentoPerc >= 100 ? "var(--olive-light)" : "var(--amber)", fontWeight: 600, minWidth: 44 }}>
                        {fmtPct(r.faturamentoPerc)}
                      </span>
                      <div style={{ width: 60, height: 4, background: "var(--border)", borderRadius: 99, overflow: "hidden" }}>
                        <div style={{ width: `${Math.min(100, r.faturamentoPerc)}%`, height: "100%", background: r.faturamentoPerc >= 100 ? "var(--olive)" : "var(--amber)", borderRadius: 99 }} />
                      </div>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontWeight: 700, color: i < 3 ? ["#D9B504", "#9ca3af", "#cd7f32"][i] : "var(--text-primary)" }}>
                      {r.pontos.total}
                    </span>
                    <span style={{ color: "var(--text-muted)", fontSize: 12 }}>/100</span>
                  </td>
                  <td style={{ color: premVal ? "var(--olive-light)" : "var(--text-muted)", fontWeight: premVal ? 600 : 400 }}>
                    {premVal ? fmt(premVal) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
