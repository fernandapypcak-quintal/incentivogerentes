"use client";

import { useState, useEffect, useMemo } from "react";
import { loadData, calcularRankingCompleto, calcProdutoEspecificoPerc, calcDesperdicioPerc, calcAuditoriaMedia, calcTurnoverPerc, type AppData } from "@/lib/store";
import { MedalBadge } from "@/components/ProgressBar";
import { PontosBreakdown } from "@/components/PontosBreakdown";
import { Trophy, ChevronDown, ChevronUp } from "lucide-react";

const fmt = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(n);
const fmtPct = (n: number) => `${n.toFixed(1)}%`;

const MESES: Record<string, string> = {
  "2026-06": "Jun/26", "2026-05": "Mai/26", "2026-04": "Abr/26", "2026-03": "Mar/26",
};

export default function RankingPage() {
  const [data, setData] = useState<AppData | null>(null);
  const [mesSel, setMesSel] = useState("2026-06");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => { setData(loadData()); }, []);

  const ranking = useMemo(() => {
    if (!data) return [];
    const res = data.resultados.filter(r => r.mes === mesSel);
    return calcularRankingCompleto(res, data.lojas);
  }, [data, mesSel]);

  const premiacao = data?.premiacoes.find(p => p.mes === mesSel);

  if (!data) return <div style={{ color: "var(--text-secondary)", padding: 40 }}>Carregando...</div>;

  return (
    <div style={{ maxWidth: 1100 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--olive-light)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>
            🏆 Competição
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", margin: 0, letterSpacing: "-0.02em" }}>
            Ranking Geral
          </h1>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {Object.entries(MESES).map(([m, label]) => (
            <button key={m} onClick={() => setMesSel(m)} className={mesSel === m ? "btn-primary" : "btn-ghost"} style={{ padding: "8px 14px", fontSize: 13 }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Top 3 visual */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 1fr", gap: 12, marginBottom: 28 }}>
        {[1, 0, 2].map(idx => {
          const r = ranking[idx];
          if (!r) return <div key={idx} />;
          const mult = idx === 0 ? 1 : idx === 1 ? 0.7 : 0.5;
          const premVal = premiacao ? premiacao.valor * mult : null;
          const heights = [120, 160, 100];
          const colors = ["#9ca3af", "#D9B504", "#cd7f32"];
          const rank = idx + 1;
          return (
            <div key={idx} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{
                background: idx === 0 ? "rgba(217,181,4,0.08)" : "var(--bg-card)",
                border: `1px solid ${idx === 0 ? "rgba(217,181,4,0.3)" : "var(--border)"}`,
                borderRadius: 12,
                padding: "20px 18px",
                textAlign: "center",
                width: "100%",
              }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>{["🥈", "🥇", "🥉"][idx]}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text-primary)", marginBottom: 2 }}>{r.loja.nome}</div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 12 }}>{r.loja.gerente}</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: colors[idx], letterSpacing: "-0.03em" }}>
                  {r.pontos.total}
                  <span style={{ fontSize: 14, color: "var(--text-secondary)", fontWeight: 500 }}>/100</span>
                </div>
                {premVal && (
                  <div style={{ marginTop: 10, padding: "6px 12px", background: "var(--olive-dim)", border: "1px solid rgba(151,166,36,0.25)", borderRadius: 6 }}>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Premiação</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--olive-light)" }}>{fmt(premVal)}</div>
                  </div>
                )}
                <div style={{ marginTop: 12 }}>
                  <PontosBreakdown {...r.pontos} compact />
                </div>
              </div>
              {/* podio bar */}
              <div style={{ width: "80%", height: heights[idx], background: colors[idx] + "22", border: `1px solid ${colors[idx]}33`, borderBottom: "none", borderRadius: "4px 4px 0 0", display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 8 }}>
                <span style={{ fontSize: 22, fontWeight: 800, color: colors[idx] }}>{rank}º</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Table */}
      <div className="card" style={{ overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Classificação Completa
          </span>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 50 }}>#</th>
              <th>Unidade</th>
              <th>Gerente</th>
              <th>Fat. Real</th>
              <th>% Meta Fat.</th>
              <th style={{ textAlign: "center" }}>Comercial</th>
              <th style={{ textAlign: "center" }}>NPS</th>
              <th style={{ textAlign: "center" }}>Gente</th>
              <th style={{ textAlign: "center" }}>Auditoria</th>
              <th style={{ textAlign: "center" }}>Inv.</th>
              <th style={{ textAlign: "center" }}>Total</th>
              <th>Premiação</th>
              <th style={{ width: 40 }}></th>
            </tr>
          </thead>
          <tbody>
            {ranking.map((r, i) => {
              if (!r) return null;
              const mult = i === 0 ? (premiacao?.pct1 ?? 100) / 100 : i === 1 ? (premiacao?.pct2 ?? 70) / 100 : i === 2 ? (premiacao?.pct3 ?? 50) / 100 : 0;
              const premVal = premiacao && mult > 0 ? premiacao.valor * mult : null;
              const expanded = expandedId === r.lojaId;
              return (
                <>
                  <tr key={r.lojaId} className={i < 3 ? `rank-${i + 1}` : ""} onClick={() => setExpandedId(expanded ? null : r.lojaId)} style={{ cursor: "pointer" }}>
                    <td><MedalBadge rank={i + 1} /></td>
                    <td style={{ fontWeight: 600 }}>{r.loja.nome}</td>
                    <td style={{ color: "var(--text-secondary)", fontSize: 13 }}>{r.loja.gerente}</td>
                    <td>{fmt(r.resultado.faturamentoReal)}</td>
                    <td>
                      <span style={{ color: r.faturamentoPerc >= 100 ? "var(--olive-light)" : "var(--amber)", fontWeight: 600 }}>
                        {fmtPct(r.faturamentoPerc)}
                      </span>
                    </td>
                    {(["comercial", "nivelServico", "gente", "auditoria", "inventario"] as const).map((k, ki) => (
                      <td key={k} style={{ textAlign: "center" }}>
                        <span style={{ fontWeight: 600, color: r.pontos[k] > 0 ? ["#97A624","#D9B504","#60a5fa","#a78bfa","#34d399"][ki] : "var(--text-muted)" }}>
                          {r.pontos[k]}
                        </span>
                      </td>
                    ))}
                    <td style={{ textAlign: "center" }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: i < 3 ? ["#D9B504","#9ca3af","#cd7f32"][i] : "var(--text-primary)" }}>
                        {r.pontos.total}
                      </span>
                    </td>
                    <td style={{ color: premVal ? "var(--olive-light)" : "var(--text-muted)", fontWeight: premVal ? 600 : 400 }}>
                      {premVal ? fmt(premVal) : "—"}
                    </td>
                    <td>
                      {expanded ? <ChevronUp size={14} color="var(--text-secondary)" /> : <ChevronDown size={14} color="var(--text-secondary)" />}
                    </td>
                  </tr>
                  {expanded && (
                    <tr key={`${r.lojaId}-exp`}>
                      <td colSpan={14} style={{ background: "var(--bg-surface)", padding: "18px 24px" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.06em" }}>Detalhamento de Pontos</div>
                            <PontosBreakdown {...r.pontos} />
                          </div>
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.06em" }}>Indicadores</div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                              {[
                                ["NPS", `${r.resultado.nps.toFixed(0)}`, r.resultado.nps >= 88],
                                ["Super Loja iFood", r.resultado.superLojaIfood ? "Sim ✓" : "Não ✗", r.resultado.superLojaIfood],
                                ["Headcount", `${r.resultado.headcountReal}/${r.resultado.headcountIdeal} (${r.resultado.headcountIdeal > 0 ? ((r.resultado.headcountReal/r.resultado.headcountIdeal)*100).toFixed(0) : 0}%)`, r.resultado.headcountReal >= r.resultado.headcountIdeal * 0.9],
                                ["Turnover", fmtPct(calcTurnoverPerc(r.resultado)), calcTurnoverPerc(r.resultado) <= 35],
                                ["Auditoria Média", fmtPct(calcAuditoriaMedia(r.resultado)), calcAuditoriaMedia(r.resultado) >= 90],
                                ["Produto Específico %", fmtPct(calcProdutoEspecificoPerc(r.resultado)), null as unknown as boolean],
                                ["Desperdício", `${calcDesperdicioPerc(r.resultado).toFixed(3)}% (meta ≤ 0,4%)`, calcDesperdicioPerc(r.resultado) <= 0.4],
                              ].map(([label, val, ok]) => (
                                <div key={String(label)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                  <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{label}</span>
                                  <span style={{ fontSize: 13, fontWeight: 600, color: ok ? "var(--olive-light)" : "#e53e3e" }}>{val}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
