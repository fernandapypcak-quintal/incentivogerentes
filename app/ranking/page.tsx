"use client";

import { useState, useEffect, useMemo } from "react";
import {
  loadData, calcularRankingCompleto,
  calcProdutoEspecificoPerc, calcDesperdicioPerc, calcAuditoriaMedia, calcTurnoverPerc,
  type AppData, type RankingItem,
} from "@/lib/store";
import { MedalBadge } from "@/components/ProgressBar";
import { PontosBreakdown } from "@/components/PontosBreakdown";
import { ChevronDown, ChevronUp, Download, Loader } from "lucide-react";

const fmt = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(n);
const fmtPct = (n: number) => `${n.toFixed(1)}%`;

// Apenas o mês atual — remover navegação entre meses anteriores
const MES_ATUAL = "2026-06";
const MES_LABEL = "Jun/26";

export default function RankingPage() {
  const [data, setData] = useState<AppData | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => { setData(loadData()); }, []);

  const ranking = useMemo(() => {
    if (!data) return [];
    const res = data.resultados.filter(r => r.mes === MES_ATUAL);
    return calcularRankingCompleto(res, data.lojas);
  }, [data]);

  const premiacao = data?.premiacoes.find(p => p.mes === MES_ATUAL);

  // Pódio: posição visual = [2º lugar, 1º lugar, 3º lugar]
  // Separamos claramente: posição visual 0→ranking[1], posição visual 1→ranking[0], posição visual 2→ranking[2]
  const podioSlots: { rankIdx: number; visualOrder: number }[] = [
    { rankIdx: 1, visualOrder: 0 }, // 2º lugar — coluna esquerda
    { rankIdx: 0, visualOrder: 1 }, // 1º lugar — coluna centro (maior)
    { rankIdx: 2, visualOrder: 2 }, // 3º lugar — coluna direita
  ];

  const medalEmojis = ["🥇", "🥈", "🥉"];
  const medalColors = ["D9B504", "9ca3af", "cd7f32"];
  const medalHeights = [110, 155, 90]; // altura do pedestal por posição visual (1º mais alto)

  function getPremVal(rankIdx: number): number | null {
    if (!premiacao) return null;
    const pcts = [premiacao.pct1 ?? 100, premiacao.pct2 ?? 70, premiacao.pct3 ?? 50];
    return rankIdx < 3 ? premiacao.valor * pcts[rankIdx] / 100 : null;
  }

  async function handleExportPPT() {
    if (!data || ranking.length === 0) return;
    setExporting(true);
    try {
      const payload = {
        mes: MES_ATUAL,
        mesLabel: MES_LABEL,
        ranking: ranking.slice(0, 10).map((r, i) => ({
          posicao: i + 1,
          loja: r!.loja.nome,
          gerente: r!.loja.gerente,
          pontos: r!.pontos.total,
          comercial: r!.pontos.comercial,
          nivelServico: r!.pontos.nivelServico,
          gente: r!.pontos.gente,
          auditoria: r!.pontos.auditoria,
          inventario: r!.pontos.inventario,
          faturamentoReal: r!.resultado.faturamentoReal,
          faturamentoMeta: r!.loja.metaFaturamento,
          faturamentoPerc: r!.faturamentoPerc,
          nps: r!.resultado.nps,
          superLojaIfood: r!.resultado.superLojaIfood,
          headcountReal: r!.resultado.headcountReal,
          headcountIdeal: r!.resultado.headcountIdeal,
          turnoverPerc: r!.turnoverPerc,
          auditoriaMedia: r!.auditoriaMedia,
          desperdicioPerc: r!.desperdicioPerc,
          produtoEspecificoPerc: r!.produtoEspecificoPerc,
          premVal: getPremVal(i),
        })),
        premiacao: premiacao ? {
          valor: premiacao.valor,
          pct1: premiacao.pct1 ?? 100,
          pct2: premiacao.pct2 ?? 70,
          pct3: premiacao.pct3 ?? 50,
        } : null,
      };

      const res = await fetch("/api/exportar-ppt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Falha na geração do PPT");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `quintal-ranking-${MES_ATUAL}.pptx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert("Erro ao gerar PPT. Verifique o console.");
      console.error(e);
    } finally {
      setExporting(false);
    }
  }

  if (!data) return <div style={{ color: "var(--text-secondary)", padding: 40 }}>Carregando...</div>;

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--olive-light)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>
            🏆 Competição
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", margin: 0, letterSpacing: "-0.02em" }}>
            Ranking Geral
          </h1>
          <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 3 }}>{MES_LABEL}</div>
        </div>
        <button
          onClick={handleExportPPT}
          disabled={exporting || ranking.length === 0}
          className="btn-primary"
          style={{ display: "flex", alignItems: "center", gap: 8, opacity: exporting ? 0.7 : 1 }}
        >
          {exporting
            ? <><Loader size={15} style={{ animation: "spin 1s linear infinite" }} /> Gerando PPT...</>
            : <><Download size={15} /> Exportar PPT</>
          }
        </button>
      </div>

      {/* ── Pódio ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.15fr 1fr", gap: 14, marginBottom: 28 }}>
        {podioSlots.map(({ rankIdx, visualOrder }) => {
          const r = ranking[rankIdx] as RankingItem | undefined;
          const altura = medalHeights[visualOrder];
          const corHex = medalColors[rankIdx]; // cor = posição no ranking, não visual
          const cor = `#${corHex}`;
          const premVal = getPremVal(rankIdx);
          const isFirst = rankIdx === 0;

          return (
            <div key={visualOrder} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              {/* Card info */}
              <div style={{
                width: "100%",
                background: isFirst ? "rgba(217,181,4,0.07)" : "var(--bg-card)",
                border: `1px solid ${isFirst ? "rgba(217,181,4,0.3)" : "var(--border)"}`,
                borderRadius: 12,
                padding: "20px 18px",
                textAlign: "center",
                minHeight: 200,
              }}>
                {r ? (
                  <>
                    <div style={{ fontSize: 30, marginBottom: 6 }}>{medalEmojis[rankIdx]}</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)", marginBottom: 2 }}>{r.loja.nome}</div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 12 }}>{r.loja.gerente}</div>
                    <div style={{ fontSize: 34, fontWeight: 800, color: cor, letterSpacing: "-0.03em", lineHeight: 1 }}>
                      {r.pontos.total}
                      <span style={{ fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>/100</span>
                    </div>
                    {premVal !== null && (
                      <div style={{
                        marginTop: 10, padding: "6px 12px",
                        background: "rgba(151,166,36,0.1)", border: "1px solid rgba(151,166,36,0.22)", borderRadius: 6,
                      }}>
                        <div style={{ fontSize: 10, color: "var(--text-secondary)", marginBottom: 1 }}>Premiação</div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--olive-light)" }}>{fmt(premVal)}</div>
                      </div>
                    )}
                    <div style={{ marginTop: 12 }}>
                      <PontosBreakdown {...r.pontos} compact />
                    </div>
                  </>
                ) : (
                  <div style={{ color: "var(--text-muted)", fontSize: 13, paddingTop: 40 }}>Sem dados</div>
                )}
              </div>

              {/* Pedestal */}
              <div style={{
                width: "78%",
                height: altura,
                background: `${cor}18`,
                border: `1px solid ${cor}30`,
                borderBottom: "none",
                borderRadius: "6px 6px 0 0",
                display: "flex", alignItems: "flex-end", justifyContent: "center",
                paddingBottom: 10,
              }}>
                <span style={{ fontSize: 20, fontWeight: 800, color: cor }}>
                  {rankIdx + 1}º
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Tabela ── */}
      <div className="card" style={{ overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Classificação Completa — {MES_LABEL}
          </span>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 50 }}>#</th>
              <th>Unidade</th>
              <th>Gerente</th>
              <th>Fat. Real</th>
              <th>% Meta</th>
              <th style={{ textAlign: "center" }}>Comercial</th>
              <th style={{ textAlign: "center" }}>NPS</th>
              <th style={{ textAlign: "center" }}>Gente</th>
              <th style={{ textAlign: "center" }}>Aud.</th>
              <th style={{ textAlign: "center" }}>Inv.</th>
              <th style={{ textAlign: "center" }}>Total</th>
              <th>Premiação</th>
              <th style={{ width: 40 }}></th>
            </tr>
          </thead>
          <tbody>
            {ranking.map((r, i) => {
              if (!r) return null;
              const premVal = getPremVal(i);
              const expanded = expandedId === r.lojaId;
              const corTotal = i < 3 ? `#${medalColors[i]}` : "var(--text-primary)";
              return (
                <>
                  <tr
                    key={r.lojaId}
                    className={i < 3 ? `rank-${i + 1}` : ""}
                    onClick={() => setExpandedId(expanded ? null : r.lojaId)}
                    style={{ cursor: "pointer" }}
                  >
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
                        <span style={{ fontWeight: 600, color: r.pontos[k] > 0 ? ["97A624","D9B504","60a5fa","a78bfa","34d399"].map(c => `#${c}`)[ki] : "var(--text-muted)" }}>
                          {r.pontos[k]}
                        </span>
                      </td>
                    ))}
                    <td style={{ textAlign: "center" }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: corTotal }}>{r.pontos.total}</span>
                    </td>
                    <td style={{ color: premVal ? "var(--olive-light)" : "var(--text-muted)", fontWeight: premVal ? 600 : 400 }}>
                      {premVal ? fmt(premVal) : "—"}
                    </td>
                    <td>
                      {expanded
                        ? <ChevronUp size={14} color="var(--text-secondary)" />
                        : <ChevronDown size={14} color="var(--text-secondary)" />}
                    </td>
                  </tr>
                  {expanded && (
                    <tr key={`${r.lojaId}-exp`}>
                      <td colSpan={13} style={{ background: "var(--bg-surface)", padding: "18px 24px" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
                              Detalhamento de Pontos
                            </div>
                            <PontosBreakdown {...r.pontos} />
                          </div>
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
                              Indicadores
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                              {([
                                ["NPS", r.resultado.nps.toFixed(1), r.resultado.nps >= 88, "(meta ≥ 88)"],
                                ["iFood Super Loja", r.resultado.superLojaIfood ? "Sim ✓" : "Não ✗", r.resultado.superLojaIfood, ""],
                                ["Headcount", `${r.resultado.headcountReal}/${r.resultado.headcountIdeal}`, r.resultado.headcountReal >= r.resultado.headcountIdeal * 0.9, "(meta ≥ 90%)"],
                                ["Turnover", fmtPct(r.turnoverPerc), r.turnoverPerc <= 35, "(meta ≤ 35%)"],
                                ["Auditoria", fmtPct(r.auditoriaMedia), r.auditoriaMedia >= 90, "(meta ≥ 90%)"],
                                ["Prod. Específico", fmtPct(r.produtoEspecificoPerc), null, "(ranking)"],
                                ["Desperdício", `${r.desperdicioPerc.toFixed(3)}%`, r.desperdicioPerc <= 0.4, "(meta ≤ 0,4%)"],
                              ] as [string, string, boolean | null, string][]).map(([label, val, ok, sub]) => (
                                <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: "1px solid var(--border)" }}>
                                  <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{label} <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{sub}</span></span>
                                  <span style={{ fontSize: 13, fontWeight: 600, color: ok === null ? "#a78bfa" : ok ? "var(--olive-light)" : "#e53e3e" }}>
                                    {val}
                                  </span>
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

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
