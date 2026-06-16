"use client";

import { useState, useEffect, useMemo } from "react";
import { loadData, calcularRankingCompleto, calcularPontos, type AppData } from "@/lib/store";
import { PontosBreakdown } from "@/components/PontosBreakdown";
import { ProgressBar } from "@/components/ProgressBar";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from "recharts";

const fmt = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(n);

const MESES: Record<string, string> = {
  "2026-06": "Jun/26", "2026-05": "Mai/26", "2026-04": "Abr/26", "2026-03": "Mar/26",
};

export default function UnidadesPage() {
  const [data, setData] = useState<AppData | null>(null);
  const [mesSel, setMesSel] = useState("2026-06");
  const [lojaFocus, setLojaFocus] = useState<string | null>(null);

  useEffect(() => { setData(loadData()); }, []);

  const ranking = useMemo(() => {
    if (!data) return [];
    const res = data.resultados.filter(r => r.mes === mesSel);
    return calcularRankingCompleto(res, data.lojas);
  }, [data, mesSel]);

  const focused = lojaFocus ? ranking.find(r => r?.lojaId === lojaFocus) : null;

  const radarData = focused ? [
    { area: "Comercial", value: (focused.pontos.comercial / 50) * 100, max: 100 },
    { area: "NPS", value: (focused.pontos.nivelServico / 20) * 100, max: 100 },
    { area: "Gente", value: (focused.pontos.gente / 15) * 100, max: 100 },
    { area: "Auditoria", value: (focused.pontos.auditoria / 10) * 100, max: 100 },
    { area: "Inventário", value: (focused.pontos.inventario / 5) * 100, max: 100 },
  ] : [];

  if (!data) return <div style={{ color: "var(--text-secondary)", padding: 40 }}>Carregando...</div>;

  return (
    <div style={{ maxWidth: 1200 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--olive-light)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>
            🏪 Performance
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>Unidades</h1>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {Object.entries(MESES).map(([m, l]) => (
            <button key={m} onClick={() => setMesSel(m)} className={mesSel === m ? "btn-primary" : "btn-ghost"} style={{ padding: "8px 14px", fontSize: 13 }}>
              {l}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: focused ? "1fr 360px" : "1fr", gap: 18 }}>
        {/* Cards grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
          {ranking.map((r, i) => {
            if (!r) return null;
            const isFocused = lojaFocus === r.lojaId;
            const pct = r.faturamentoPerc;
            return (
              <div
                key={r.lojaId}
                onClick={() => setLojaFocus(isFocused ? null : r.lojaId)}
                style={{
                  background: isFocused ? "rgba(151,166,36,0.06)" : "var(--bg-card)",
                  border: `1px solid ${isFocused ? "var(--olive)" : "var(--border)"}`,
                  borderRadius: 12,
                  padding: "18px 20px",
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)" }}>{r.loja.nome}</div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{r.loja.gerente}</div>
                  </div>
                  <div style={{
                    background: i < 3 ? ["rgba(217,181,4,0.15)", "rgba(156,163,175,0.12)", "rgba(205,127,50,0.12)"][i] : "var(--bg-surface)",
                    color: i < 3 ? ["#D9B504", "#9ca3af", "#cd7f32"][i] : "var(--text-secondary)",
                    borderRadius: 6, padding: "4px 10px", fontSize: 13, fontWeight: 700,
                    border: `1px solid ${i < 3 ? ["rgba(217,181,4,0.3)", "rgba(156,163,175,0.2)", "rgba(205,127,50,0.2)"][i] : "var(--border)"}`,
                  }}>
                    {i + 1}º — {r.pontos.total} pts
                  </div>
                </div>

                <div style={{ marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>Faturamento</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: pct >= 100 ? "var(--olive-light)" : "var(--amber)" }}>
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                  <ProgressBar value={pct} max={100} color={pct >= 100 ? "var(--olive)" : "var(--amber)"} />
                  <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
                    {fmt(r.resultado.faturamentoReal)} / {fmt(r.loja.metaFaturamento)}
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span style={{ color: "var(--text-secondary)" }}>NPS: <strong style={{ color: r.resultado.nps >= 88 ? "var(--olive-light)" : "var(--amber)" }}>{r.resultado.nps.toFixed(0)}</strong></span>
                  <span style={{ color: "var(--text-secondary)" }}>iFood: <strong style={{ color: r.resultado.superLojaIfood ? "var(--olive-light)" : "#e53e3e" }}>{r.resultado.superLojaIfood ? "✓" : "✗"}</strong></span>
                  <span style={{ color: "var(--text-secondary)" }}>Regiao: <strong style={{ color: "var(--text-primary)" }}>{r.loja.regiao}</strong></span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Drill down */}
        {focused && (
          <div style={{ position: "sticky", top: 0 }}>
            <div className="card" style={{ padding: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 18 }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text-primary)" }}>{focused.loja.nome}</div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{focused.loja.gerente}</div>
                </div>
                <button onClick={() => setLojaFocus(null)} className="btn-ghost" style={{ padding: "4px 10px", fontSize: 12 }}>×</button>
              </div>

              <ResponsiveContainer width="100%" height={200}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="var(--border)" />
                  <PolarAngleAxis dataKey="area" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="Score" dataKey="value" stroke="var(--olive)" fill="var(--olive)" fillOpacity={0.2} strokeWidth={2} />
                  <Tooltip contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} formatter={(v: unknown) => [`${(v as number).toFixed(0)}%`, "Aproveitamento"] as [string,string]} />
                </RadarChart>
              </ResponsiveContainer>

              <div style={{ marginTop: 16 }}>
                <PontosBreakdown {...focused.pontos} />
              </div>

              <div style={{ marginTop: 16, padding: "14px", background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>Indicadores</div>
                {[
                  ["NPS", `${focused.resultado.nps.toFixed(0)} (meta: ≥ 88)`, focused.resultado.nps >= 88],
                  ["iFood Super Loja", focused.resultado.superLojaIfood ? "Sim" : "Não", focused.resultado.superLojaIfood],
                  ["Headcount", `${focused.resultado.headcountReal}/${focused.resultado.headcountIdeal}`, focused.resultado.headcountReal >= focused.resultado.headcountIdeal * 0.9],
                  ["Turnover", `${(((focused.resultado.admitidos+focused.resultado.desligados)/2/(focused.resultado.totalAtivos||1))*100).toFixed(1)}% (meta: ≤ 35%)`, ((focused.resultado.admitidos+focused.resultado.desligados)/2/(focused.resultado.totalAtivos||1)) <= 0.35],
                  ["Auditoria", `${((focused.resultado.auditoriaExpertise+focused.resultado.auditoriaRegionais+focused.resultado.auditoriaInventario)/3).toFixed(1)}% (meta: ≥ 90%)`, (focused.resultado.auditoriaExpertise+focused.resultado.auditoriaRegionais+focused.resultado.auditoriaInventario)/3 >= 90],
                  ["Desperdício", `${((focused.resultado.desperdicio/focused.resultado.faturamentoReal)*100).toFixed(2)}% (meta: ≤ ${focused.resultado.metaDesperdicio}%)`, (focused.resultado.desperdicio/focused.resultado.faturamentoReal) <= focused.resultado.metaDesperdicio/100],
                ].map(([l, v, ok]) => (
                  <div key={String(l)} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
                    <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{l}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: ok ? "var(--olive-light)" : "#e53e3e" }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
