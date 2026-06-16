"use client";

import { useState, useEffect, useMemo } from "react";
import {
  loadData, saveData, calcularPontos, calcularRankingCompleto,
  calcProdutoEspecificoPerc, calcTurnoverPerc, calcFreelaEficiencia,
  calcDesperdicioPerc, calcAuditoriaMedia,
  type AppData, type ResultadoMensal, type Loja, type Premiacao,
} from "@/lib/store";
import {
  Save, Trash2, RefreshCw, CheckCircle, Store, ClipboardList,
  Gift, Plus, ChevronDown, ChevronUp, Eye, Target,
} from "lucide-react";

const MESES = ["2026-06", "2026-05", "2026-04", "2026-03"];
const MESES_LABEL: Record<string, string> = {
  "2026-06": "Jun/26", "2026-05": "Mai/26", "2026-04": "Abr/26", "2026-03": "Mar/26",
};

const fmt = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(n);
const fmtPct = (n: number) => `${n.toFixed(2)}%`;

// ── Componentes utilitários inline ───────────────────────────────────
function SectionHeader({ pts, maxPts, title, icon, rule }: {
  pts: number; maxPts: number; title: string; icon: string; rule: "Bateu, Levou" | "Ranking Top 3";
}) {
  const ok = pts === maxPts;
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 12, padding: "12px 16px",
      background: ok ? "rgba(151,166,36,0.07)" : "var(--bg-surface)",
      border: `1px solid ${ok ? "rgba(151,166,36,0.3)" : "var(--border)"}`,
      borderRadius: "10px 10px 0 0", borderBottom: "none",
    }}>
      <span style={{ fontSize: 20 }}>{icon}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>{title}</div>
        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
          Regra: <span style={{
            color: rule === "Ranking Top 3" ? "#a78bfa" : "#60a5fa",
            fontWeight: 600,
          }}>{rule}</span>
        </div>
      </div>
      <div style={{ textAlign: "right" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: ok ? "var(--olive-light)" : "var(--text-muted)", letterSpacing: "-0.02em" }}>
          {pts}<span style={{ fontSize: 12, color: "var(--text-muted)" }}>/{maxPts}</span>
        </div>
        <div style={{ fontSize: 10, color: "var(--text-secondary)" }}>pontos</div>
      </div>
    </div>
  );
}

function Campo({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ marginBottom: 3 }}>{label}</label>
      {sub && <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 5 }}>{sub}</div>}
      {children}
    </div>
  );
}

function ResultBadge({ ok, sim, nao }: { ok: boolean; sim?: string; nao?: string }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "3px 8px", borderRadius: 6, fontSize: 12, fontWeight: 700,
      background: ok ? "rgba(151,166,36,0.12)" : "rgba(229,62,62,0.1)",
      color: ok ? "var(--olive-light)" : "#e53e3e",
      border: `1px solid ${ok ? "rgba(151,166,36,0.3)" : "rgba(229,62,62,0.25)"}`,
    }}>
      {ok ? (sim ?? "✓ Bate a meta") : (nao ?? "✗ Não bate a meta")}
    </span>
  );
}

// ── Preview de pontuação em tempo real ───────────────────────────────
function PontuacaoPreview({ form, loja }: { form: Partial<ResultadoMensal>; loja: Loja | undefined }) {
  if (!loja) return null;
  const r = { ...emptyResultado("", ""), ...form } as ResultadoMensal;
  const pts = calcularPontos(r, loja);

  // derivados
  const percProduto = calcProdutoEspecificoPerc(r);
  const percTurnover = calcTurnoverPerc(r);
  const eficienciaFreela = calcFreelaEficiencia(r);
  const percDesperdicio = calcDesperdicioPerc(r);
  const mediaAuditoria = calcAuditoriaMedia(r);

  const rows = [
    { label: "Faturamento",      pts: pts.detalhes.faturamento,    max: 30, val: `${(r.faturamentoReal / (loja.metaFaturamento || 1) * 100).toFixed(1)}% da meta`, ok: pts.detalhes.faturamento > 0 },
    { label: "Prod. Específico", pts: "—",                          max: 10, val: `${percProduto.toFixed(2)}% da categoria`, ok: null },
    { label: "Super Loja iFood", pts: pts.detalhes.superLojaIfood,  max: 10, val: r.superLojaIfood ? "Sim" : "Não", ok: r.superLojaIfood },
    { label: "NPS",              pts: pts.detalhes.nps,             max: 20, val: `${r.nps.toFixed(1)} (meta ≥ 88)`, ok: pts.detalhes.nps > 0 },
    { label: "Headcount",        pts: pts.detalhes.headcount,       max: 5,  val: `${r.headcountReal}/${r.headcountIdeal} = ${r.headcountIdeal > 0 ? ((r.headcountReal/r.headcountIdeal)*100).toFixed(0) : 0}%`, ok: pts.detalhes.headcount > 0 },
    { label: "Turnover",         pts: pts.detalhes.turnover,        max: 5,  val: `${percTurnover.toFixed(1)}% (meta ≤ 35%)`, ok: pts.detalhes.turnover > 0 },
    { label: "Freela Efic.",     pts: "—",                          max: 5,  val: `${eficienciaFreela.toFixed(2)}% do fat.`, ok: null },
    { label: "Auditoria",        pts: pts.detalhes.auditoria,       max: 10, val: `Média ${mediaAuditoria.toFixed(1)}% (meta ≥ 90%)`, ok: pts.detalhes.auditoria > 0 },
    { label: "Desperdício",      pts: pts.detalhes.desperdicio,     max: 5,  val: `${percDesperdicio.toFixed(3)}% do fat. (meta ≤ 0,4%)`, ok: pts.detalhes.desperdicio > 0 },
  ];

  const subtotal = Object.values(pts.detalhes)
    .filter(v => typeof v === "number")
    .reduce((s, v) => s + (v as number), 0);

  return (
    <div style={{
      background: "var(--bg-surface)", border: "1px solid var(--border)",
      borderRadius: 10, overflow: "hidden",
    }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
          Preview de Pontuação
        </span>
        <span style={{ fontSize: 16, fontWeight: 800, color: "var(--olive-light)" }}>
          ~{subtotal}<span style={{ fontSize: 11, color: "var(--text-muted)" }}>/100 pts*</span>
        </span>
      </div>
      {rows.map(row => (
        <div key={row.label} style={{ display: "flex", alignItems: "center", padding: "8px 16px", borderBottom: "1px solid var(--border)" }}>
          <div style={{ flex: 1, fontSize: 12, color: "var(--text-secondary)" }}>{row.label}</div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginRight: 12 }}>{row.val}</div>
          <div style={{ minWidth: 60, textAlign: "right" }}>
            {row.ok === null ? (
              <span style={{ fontSize: 11, color: "#a78bfa", fontWeight: 600 }}>Ranking</span>
            ) : (
              <span style={{ fontSize: 13, fontWeight: 700, color: row.ok ? "var(--olive-light)" : "var(--text-muted)" }}>
                {typeof row.pts === "number" ? row.pts : "—"}/{row.max}
              </span>
            )}
          </div>
        </div>
      ))}
      <div style={{ padding: "8px 16px" }}>
        <div style={{ fontSize: 10, color: "var(--text-muted)" }}>
          * Produto Específico e Freela dependem do ranking entre lojas — calculados ao salvar.
        </div>
      </div>
    </div>
  );
}

// ── Formulário padrão vazio ──────────────────────────────────────────
function emptyResultado(mes: string, lojaId: string): ResultadoMensal {
  return {
    id: "", lojaId, mes,
    faturamentoReal: 0,
    vendaProdutoEspecifico: 0,
    totalCategoria: 0,
    superLojaIfood: false,
    nps: 0,
    headcountReal: 0,
    headcountIdeal: 32,
    admitidos: 0,
    desligados: 0,
    totalAtivos: 0,
    vendaFreela: 0,
    custoFreela: 0,
    auditoriaExpertise: 0,
    auditoriaRegionais: 0,
    auditoriaInventario: 0,
    desperdicio: 0,
  };
}

// ═══════════════════════════════════════════════════════════════════
export default function AdminPage() {
  const [data, setData]     = useState<AppData | null>(null);
  const [tab, setTab]       = useState<"resultados" | "lojas" | "premiacoes">("resultados");
  const [saved, setSaved]   = useState(false);
  const [mesSel, setMesSel] = useState("2026-06");
  const [showPreview, setShowPreview] = useState(true);

  // Formulário de resultado
  const [form, setForm] = useState<ResultadoMensal>(emptyResultado("2026-06", ""));

  // Formulário de loja
  const [lojaForm, setLojaForm] = useState<Partial<Loja>>({});

  // Formulário de premiação
  const [premForm, setPremForm] = useState<Premiacao>({ mes: "", valor: 0, pct1: 100, pct2: 70, pct3: 50 });

  useEffect(() => { setData(loadData()); }, []);
  useEffect(() => { setForm(f => ({ ...f, mes: mesSel })); }, [mesSel]);

  const persist = (d: AppData) => {
    saveData(d); setData(d); setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  if (!data) return <div style={{ color: "var(--text-secondary)", padding: 40 }}>Carregando...</div>;

  const lojaAtual = data.lojas.find(l => l.id === form.lojaId);
  const resultadosMes = data.resultados.filter(r => r.mes === mesSel);

  // derivados do form para feedback imediato
  const percProduto    = form.totalCategoria > 0 ? (form.vendaProdutoEspecifico / form.totalCategoria) * 100 : 0;
  const percTurnover   = calcTurnoverPerc(form as ResultadoMensal);
  const eficFreela     = form.faturamentoReal > 0 ? ((form.vendaFreela - form.custoFreela) / form.faturamentoReal) * 100 : 0;
  const percDesperdicio = form.faturamentoReal > 0 ? (form.desperdicio / form.faturamentoReal) * 100 : 0;
  const mediaAuditoria = (form.auditoriaExpertise + form.auditoriaRegionais + form.auditoriaInventario) / 3;

  const handleSave = () => {
    if (!form.lojaId) return alert("Selecione uma loja");
    const id = `${form.lojaId}-${form.mes}`;
    const novoRes: ResultadoMensal = { ...form, id };
    const filtered = data.resultados.filter(r => r.id !== id);
    persist({ ...data, resultados: [...filtered, novoRes] });
    setForm(emptyResultado(mesSel, ""));
  };

  const handleEdit = (r: ResultadoMensal) => {
    setForm(r);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Remover este resultado?")) return;
    persist({ ...data, resultados: data.resultados.filter(r => r.id !== id) });
  };

  const handleSaveLoja = () => {
    if (!lojaForm.id || !lojaForm.nome) return alert("Preencha ID e Nome");
    const exists = data.lojas.find(l => l.id === lojaForm.id);
    const lojas = exists
      ? data.lojas.map(l => l.id === lojaForm.id ? { ...l, ...lojaForm } as Loja : l)
      : [...data.lojas, lojaForm as Loja];
    persist({ ...data, lojas });
    setLojaForm({});
  };

  const handleSavePrem = () => {
    const exists = data.premiacoes.find(p => p.mes === premForm.mes);
    const premiacoes = exists
      ? data.premiacoes.map(p => p.mes === premForm.mes ? premForm : p)
      : [...data.premiacoes, premForm];
    persist({ ...data, premiacoes });
  };

  const handleReset = () => {
    if (!confirm("Resetar TODOS os dados para os valores padrão?\n\nEsta ação não pode ser desfeita.")) return;
    localStorage.removeItem("qe_incentivo_data");
    window.location.reload();
  };

  // ── Tabs config ──────────────────────────────────────────────────
  const TABS = [
    { key: "resultados" as const, label: "Lançar Resultados", icon: ClipboardList },
    { key: "lojas"      as const, label: "Lojas",             icon: Store },
    { key: "premiacoes" as const, label: "Premiação",          icon: Gift },
  ];

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--olive-light)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>
            ⚙️ Admin
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>Administração</h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: "4px 0 0" }}>
            Cadastre resultados mensais por indicador — pontuação calculada automaticamente
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {saved && (
            <span style={{ fontSize: 13, color: "var(--olive-light)", display: "flex", alignItems: "center", gap: 5 }}>
              <CheckCircle size={14} /> Salvo!
            </span>
          )}
          <button onClick={handleReset} className="btn-ghost" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
            <RefreshCw size={13} /> Resetar Dados
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 28, borderBottom: "1px solid var(--border)" }}>
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key)} style={{
            background: "none", border: "none", cursor: "pointer",
            padding: "10px 18px", fontSize: 14, fontWeight: 600,
            color: tab === key ? "var(--olive-light)" : "var(--text-secondary)",
            borderBottom: tab === key ? "2px solid var(--olive)" : "2px solid transparent",
            display: "flex", alignItems: "center", gap: 7,
            transition: "color 0.15s", marginBottom: -1,
          }}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════
          TAB: RESULTADOS
      ══════════════════════════════════════════════════ */}
      {tab === "resultados" && (
        <div>
          {/* Seletor de mês */}
          <div style={{ display: "flex", gap: 8, marginBottom: 22 }}>
            {MESES.map(m => (
              <button key={m} onClick={() => setMesSel(m)}
                className={mesSel === m ? "btn-primary" : "btn-ghost"}
                style={{ padding: "7px 16px", fontSize: 13 }}>
                {MESES_LABEL[m]}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: showPreview ? "1fr 320px" : "1fr", gap: 18, alignItems: "start" }}>

            {/* ── Formulário ── */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

              {/* Cabeçalho do form */}
              <div className="card" style={{ padding: "16px 20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: form.id ? "var(--amber)" : "var(--olive-light)" }}>
                    {form.id ? "✏️ Editando resultado" : "➕ Novo resultado"} — {MESES_LABEL[mesSel]}
                  </span>
                  <button onClick={() => setShowPreview(p => !p)} className="btn-ghost" style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6, padding: "6px 12px" }}>
                    <Eye size={13} /> {showPreview ? "Ocultar preview" : "Ver preview"}
                  </button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label>Loja</label>
                    <select value={form.lojaId} onChange={e => setForm(f => ({ ...f, lojaId: e.target.value }))}>
                      <option value="">Selecione a unidade...</option>
                      {data.lojas.map(l => <option key={l.id} value={l.id}>{l.nome}</option>)}
                    </select>
                  </div>
                  {lojaAtual && (
                    <div style={{ padding: "8px 12px", background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }}>
                      <div style={{ color: "var(--text-secondary)", fontSize: 11, marginBottom: 3 }}>Meta de Faturamento</div>
                      <div style={{ fontWeight: 700, color: "var(--olive-light)" }}>{fmt(lojaAtual.metaFaturamento)}</div>
                      <div style={{ color: "var(--text-secondary)", fontSize: 11, marginTop: 1 }}>Gerente: {lojaAtual.gerente}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* ─────────────────────────────────────────
                  ÁREA COMERCIAL — 50 pontos
              ───────────────────────────────────────── */}
              <div>
                <SectionHeader
                  icon="💰" title="Área Comercial" pts={
                    (form.faturamentoReal >= (lojaAtual?.metaFaturamento ?? Infinity) ? 30 : 0)
                    + (form.superLojaIfood ? 10 : 0)
                    // produto e freela são ranking — não somamos aqui
                  } maxPts={50} rule="Bateu, Levou"
                />
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "0 0 10px 10px", padding: "18px 20px", display: "flex", flexDirection: "column", gap: 18 }}>

                  {/* Faturamento */}
                  <div style={{ padding: 14, background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>📊 Faturamento Total</div>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>30 pts · Bateu, Levou · Salão + Delivery + Plug</div>
                      </div>
                      {lojaAtual && form.faturamentoReal > 0 && (
                        <ResultBadge
                          ok={form.faturamentoReal >= lojaAtual.metaFaturamento}
                          sim={`✓ +30 pts`}
                          nao={`✗ 0 pts (falta ${fmt(lojaAtual.metaFaturamento - form.faturamentoReal)})`}
                        />
                      )}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <Campo label="Faturamento Realizado (R$)" sub="Total do mês: salão + delivery + plug">
                        <input type="number" value={form.faturamentoReal || ""} placeholder="ex: 425000"
                          onChange={e => setForm(f => ({ ...f, faturamentoReal: parseFloat(e.target.value) || 0 }))} />
                      </Campo>
                      <div style={{ padding: "8px 12px", background: "var(--bg-base)", borderRadius: 8, border: "1px solid var(--border)", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Meta desta loja</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text-primary)" }}>
                          {lojaAtual ? fmt(lojaAtual.metaFaturamento) : "—"}
                        </div>
                        {lojaAtual && form.faturamentoReal > 0 && (
                          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                            Atingimento: <strong style={{ color: form.faturamentoReal >= lojaAtual.metaFaturamento ? "var(--olive-light)" : "var(--amber)" }}>
                              {((form.faturamentoReal / lojaAtual.metaFaturamento) * 100).toFixed(1)}%
                            </strong>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Produto Específico */}
                  <div style={{ padding: 14, background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>🥩 Produto Específico</div>
                      <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                        10 pts · <span style={{ color: "#a78bfa", fontWeight: 600 }}>Ranking Top 3</span> ·
                        Cálculo: venda produto ÷ total categoria
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <Campo label="Venda do Produto Específico (R$)" sub="ex: total vendido de Vinho Quente no mês">
                        <input type="number" value={form.vendaProdutoEspecifico || ""} placeholder="ex: 18500"
                          onChange={e => setForm(f => ({ ...f, vendaProdutoEspecifico: parseFloat(e.target.value) || 0 }))} />
                      </Campo>
                      <Campo label="Total da Categoria (R$)" sub="ex: total de Bebidas Alcoólicas vendidas">
                        <input type="number" value={form.totalCategoria || ""} placeholder="ex: 75000"
                          onChange={e => setForm(f => ({ ...f, totalCategoria: parseFloat(e.target.value) || 0 }))} />
                      </Campo>
                    </div>
                    {form.totalCategoria > 0 && (
                      <div style={{ marginTop: 10, padding: "8px 12px", background: "var(--bg-base)", borderRadius: 6, border: "1px solid var(--border)", display: "flex", gap: 20, fontSize: 13 }}>
                        <span style={{ color: "var(--text-secondary)" }}>% produto na categoria:</span>
                        <strong style={{ color: "#a78bfa" }}>{percProduto.toFixed(2)}%</strong>
                        <span style={{ color: "var(--text-muted)", fontSize: 11 }}>Pontuação definida pelo ranking entre lojas</span>
                      </div>
                    )}
                  </div>

                  {/* Super Loja iFood */}
                  <div style={{ padding: 14, background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>🛵 Super Loja iFood</div>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>10 pts · Bateu, Levou · Meta: estar classificado como Super Loja</div>
                      </div>
                      <ResultBadge
                        ok={form.superLojaIfood}
                        sim="✓ Super Loja → 10 pts"
                        nao="✗ Não é Super Loja → 0 pts"
                      />
                    </div>
                    <div style={{ display: "flex", gap: 10 }}>
                      {[true, false].map(v => (
                        <button key={String(v)} onClick={() => setForm(f => ({ ...f, superLojaIfood: v }))}
                          style={{
                            padding: "10px 22px", borderRadius: 8, border: `2px solid ${form.superLojaIfood === v ? (v ? "var(--olive)" : "#e53e3e") : "var(--border)"}`,
                            background: form.superLojaIfood === v ? (v ? "rgba(151,166,36,0.12)" : "rgba(229,62,62,0.1)") : "var(--bg-base)",
                            color: form.superLojaIfood === v ? (v ? "var(--olive-light)" : "#e53e3e") : "var(--text-secondary)",
                            fontSize: 14, fontWeight: 700, cursor: "pointer", transition: "all 0.15s",
                          }}>
                          {v ? "✓ Sim" : "✗ Não"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* ─────────────────────────────────────────
                  NÍVEL DE SERVIÇO — 20 pontos
              ───────────────────────────────────────── */}
              <div>
                <SectionHeader icon="⭐" title="Nível de Serviço — NPS" pts={form.nps >= 88 ? 20 : 0} maxPts={20} rule="Bateu, Levou" />
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "0 0 10px 10px", padding: "18px 20px" }}>
                  <div style={{ padding: 14, background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>⭐ NPS — Net Promoter Score</div>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>20 pts · Meta: NPS ≥ 88 · Fonte: Clientela</div>
                      </div>
                      {form.nps > 0 && <ResultBadge ok={form.nps >= 88} sim={`✓ ${form.nps.toFixed(0)} ≥ 88 → 20 pts`} nao={`✗ ${form.nps.toFixed(0)} < 88 → 0 pts`} />}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <Campo label="NPS do Mês" sub="Coletado pela plataforma Clientela (0–100)">
                        <input type="number" value={form.nps || ""} placeholder="ex: 91.5" step="0.1"
                          onChange={e => setForm(f => ({ ...f, nps: parseFloat(e.target.value) || 0 }))} />
                      </Campo>
                      <div style={{ padding: "8px 12px", background: "var(--bg-base)", borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }}>
                        <div style={{ color: "var(--text-secondary)", marginBottom: 4, fontSize: 11 }}>Referência</div>
                        <div style={{ color: "var(--text-secondary)" }}>Meta: <strong style={{ color: "var(--text-primary)" }}>≥ 88</strong></div>
                        <div style={{ color: "var(--text-secondary)" }}>Benchmark do setor alimentação</div>
                        <div style={{ color: "var(--text-secondary)" }}>Igual para todas as lojas</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ─────────────────────────────────────────
                  GENTE — 15 pontos
              ───────────────────────────────────────── */}
              <div>
                <SectionHeader icon="👥" title="Área Gente" pts={
                  (form.headcountReal >= form.headcountIdeal * 0.9 ? 5 : 0) +
                  (percTurnover <= 35 ? 5 : 0)
                } maxPts={15} rule="Bateu, Levou" />
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "0 0 10px 10px", padding: "18px 20px", display: "flex", flexDirection: "column", gap: 14 }}>

                  {/* Headcount */}
                  <div style={{ padding: 14, background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>👤 Headcount (HC)</div>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>5 pts · Bateu, Levou · Fórmula: real ÷ ideal ≥ 90%</div>
                      </div>
                      {form.headcountReal > 0 && (
                        <ResultBadge
                          ok={form.headcountReal >= form.headcountIdeal * 0.9}
                          sim={`✓ ${((form.headcountReal/form.headcountIdeal)*100).toFixed(0)}% ≥ 90% → 5 pts`}
                          nao={`✗ ${((form.headcountReal/form.headcountIdeal)*100).toFixed(0)}% < 90% → 0 pts`}
                        />
                      )}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <Campo label="Headcount Real" sub="Colaboradores ativos ao fechar o mês">
                        <input type="number" value={form.headcountReal || ""} placeholder="ex: 29"
                          onChange={e => setForm(f => ({ ...f, headcountReal: parseInt(e.target.value) || 0 }))} />
                      </Campo>
                      <Campo label="Quadro Ideal (HC Ideal)" sub="Quadro previsto para esta unidade">
                        <input type="number" value={form.headcountIdeal || ""} placeholder="ex: 32"
                          onChange={e => setForm(f => ({ ...f, headcountIdeal: parseInt(e.target.value) || 32 }))} />
                      </Campo>
                    </div>
                  </div>

                  {/* Turnover */}
                  <div style={{ padding: 14, background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>🔄 Turnover</div>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>5 pts · Bateu, Levou · Fórmula: ((admitidos + desligados) / 2) / total ativos ≤ 35%</div>
                      </div>
                      {(form.admitidos > 0 || form.desligados > 0) && (
                        <ResultBadge
                          ok={percTurnover <= 35}
                          sim={`✓ ${percTurnover.toFixed(1)}% ≤ 35% → 5 pts`}
                          nao={`✗ ${percTurnover.toFixed(1)}% > 35% → 0 pts`}
                        />
                      )}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                      <Campo label="Admitidos no Mês" sub="Novas contratações">
                        <input type="number" value={form.admitidos || ""} placeholder="0"
                          onChange={e => setForm(f => ({ ...f, admitidos: parseInt(e.target.value) || 0 }))} />
                      </Campo>
                      <Campo label="Desligados no Mês" sub="Saídas (demissão + pedido)">
                        <input type="number" value={form.desligados || ""} placeholder="0"
                          onChange={e => setForm(f => ({ ...f, desligados: parseInt(e.target.value) || 0 }))} />
                      </Campo>
                      <Campo label="Total de Ativos" sub="Base do mês para o cálculo">
                        <input type="number" value={form.totalAtivos || ""} placeholder="ex: 30"
                          onChange={e => setForm(f => ({ ...f, totalAtivos: parseInt(e.target.value) || 0 }))} />
                      </Campo>
                    </div>
                    {form.totalAtivos > 0 && (
                      <div style={{ marginTop: 10, padding: "8px 12px", background: "var(--bg-base)", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12, display: "flex", gap: 16, flexWrap: "wrap" }}>
                        <span style={{ color: "var(--text-secondary)" }}>
                          Cálculo: (({form.admitidos} + {form.desligados}) / 2) / {form.totalAtivos} =
                          <strong style={{ color: percTurnover <= 35 ? "var(--olive-light)" : "#e53e3e", marginLeft: 4 }}>{percTurnover.toFixed(1)}%</strong>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Freela */}
                  <div style={{ padding: 14, background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>⚡ Freela × Faturamento</div>
                      <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                        5 pts · <span style={{ color: "#a78bfa", fontWeight: 600 }}>Ranking Top 3</span> · Fórmula: (venda freela − custo freela) ÷ faturamento total
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <Campo label="Venda do Freela (R$)" sub="Receita gerada pelo freela no mês">
                        <input type="number" value={form.vendaFreela || ""} placeholder="ex: 22000"
                          onChange={e => setForm(f => ({ ...f, vendaFreela: parseFloat(e.target.value) || 0 }))} />
                      </Campo>
                      <Campo label="Custo do Freela (R$)" sub="Custo total do freela no mês">
                        <input type="number" value={form.custoFreela || ""} placeholder="ex: 9500"
                          onChange={e => setForm(f => ({ ...f, custoFreela: parseFloat(e.target.value) || 0 }))} />
                      </Campo>
                    </div>
                    {form.faturamentoReal > 0 && (
                      <div style={{ marginTop: 10, padding: "8px 12px", background: "var(--bg-base)", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12, display: "flex", gap: 16, flexWrap: "wrap" }}>
                        <span style={{ color: "var(--text-secondary)" }}>
                          Lucro freela: <strong style={{ color: "var(--text-primary)" }}>{fmt(form.vendaFreela - form.custoFreela)}</strong>
                        </span>
                        <span style={{ color: "var(--text-secondary)" }}>
                          Eficiência: <strong style={{ color: "#a78bfa" }}>{eficFreela.toFixed(2)}% do faturamento</strong>
                        </span>
                        <span style={{ color: "var(--text-muted)", fontSize: 11 }}>Pontuação por ranking entre lojas</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ─────────────────────────────────────────
                  AUDITORIA — 10 pontos
              ───────────────────────────────────────── */}
              <div>
                <SectionHeader icon="🔍" title="Auditoria" pts={mediaAuditoria >= 90 ? 10 : 0} maxPts={10} rule="Bateu, Levou" />
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "0 0 10px 10px", padding: "18px 20px" }}>
                  <div style={{ padding: 14, background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>🔍 Média das 3 Auditorias</div>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>10 pts · Bateu, Levou · Fórmula: (Expertise + Regionais + Inventário) ÷ 3 ≥ 90%</div>
                      </div>
                      {(form.auditoriaExpertise > 0 || form.auditoriaRegionais > 0 || form.auditoriaInventario > 0) && (
                        <ResultBadge
                          ok={mediaAuditoria >= 90}
                          sim={`✓ Média ${mediaAuditoria.toFixed(1)}% ≥ 90% → 10 pts`}
                          nao={`✗ Média ${mediaAuditoria.toFixed(1)}% < 90% → 0 pts`}
                        />
                      )}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                      <Campo label="Auditoria Expertise (%)" sub="Resp: Nutricionista">
                        <input type="number" value={form.auditoriaExpertise || ""} placeholder="ex: 93.5" step="0.1"
                          onChange={e => setForm(f => ({ ...f, auditoriaExpertise: parseFloat(e.target.value) || 0 }))} />
                      </Campo>
                      <Campo label="Auditoria Regionais (%)" sub="Resp: Gerente Regional">
                        <input type="number" value={form.auditoriaRegionais || ""} placeholder="ex: 91.0" step="0.1"
                          onChange={e => setForm(f => ({ ...f, auditoriaRegionais: parseFloat(e.target.value) || 0 }))} />
                      </Campo>
                      <Campo label="Auditoria Inventário (%)" sub="Resp: Time de Inventário">
                        <input type="number" value={form.auditoriaInventario || ""} placeholder="ex: 88.5" step="0.1"
                          onChange={e => setForm(f => ({ ...f, auditoriaInventario: parseFloat(e.target.value) || 0 }))} />
                      </Campo>
                    </div>
                    {(form.auditoriaExpertise > 0 || form.auditoriaRegionais > 0 || form.auditoriaInventario > 0) && (
                      <div style={{ marginTop: 10, padding: "8px 12px", background: "var(--bg-base)", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12, display: "flex", gap: 16 }}>
                        <span style={{ color: "var(--text-secondary)" }}>
                          Média: ({form.auditoriaExpertise.toFixed(1)} + {form.auditoriaRegionais.toFixed(1)} + {form.auditoriaInventario.toFixed(1)}) ÷ 3 =
                          <strong style={{ color: mediaAuditoria >= 90 ? "var(--olive-light)" : "#e53e3e", marginLeft: 4 }}>{mediaAuditoria.toFixed(1)}%</strong>
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ─────────────────────────────────────────
                  INVENTÁRIO — 5 pontos
              ───────────────────────────────────────── */}
              <div>
                <SectionHeader icon="📦" title="Inventário — Desperdício" pts={percDesperdicio <= 0.4 && form.faturamentoReal > 0 ? 5 : 0} maxPts={5} rule="Bateu, Levou" />
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "0 0 10px 10px", padding: "18px 20px" }}>
                  <div style={{ padding: 14, background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>📦 % Desperdício</div>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>5 pts · Bateu, Levou · Fórmula: desperdício (R$) ÷ faturamento ≤ 0,4%</div>
                      </div>
                      {form.desperdicio > 0 && form.faturamentoReal > 0 && (
                        <ResultBadge
                          ok={percDesperdicio <= 0.4}
                          sim={`✓ ${percDesperdicio.toFixed(3)}% ≤ 0,4% → 5 pts`}
                          nao={`✗ ${percDesperdicio.toFixed(3)}% > 0,4% → 0 pts`}
                        />
                      )}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <Campo label="Desperdício do Mês (R$)" sub="Valor em reais do desperdício registrado">
                        <input type="number" value={form.desperdicio || ""} placeholder="ex: 1850"
                          onChange={e => setForm(f => ({ ...f, desperdicio: parseFloat(e.target.value) || 0 }))} />
                      </Campo>
                      <div style={{ padding: "8px 12px", background: "var(--bg-base)", borderRadius: 8, border: "1px solid var(--border)", fontSize: 13, display: "flex", flexDirection: "column", justifyContent: "center" }}>
                        <div style={{ color: "var(--text-secondary)", fontSize: 11, marginBottom: 3 }}>Meta fixa para todas as lojas</div>
                        <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>≤ 0,4% do faturamento</div>
                        {form.faturamentoReal > 0 && (
                          <div style={{ color: "var(--text-secondary)", fontSize: 12, marginTop: 4 }}>
                            = máx. {fmt(form.faturamentoReal * 0.004)} este mês
                          </div>
                        )}
                      </div>
                    </div>
                    {form.desperdicio > 0 && form.faturamentoReal > 0 && (
                      <div style={{ marginTop: 10, padding: "8px 12px", background: "var(--bg-base)", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12, display: "flex", gap: 20 }}>
                        <span style={{ color: "var(--text-secondary)" }}>
                          {fmt(form.desperdicio)} ÷ {fmt(form.faturamentoReal)} =
                          <strong style={{ color: percDesperdicio <= 0.4 ? "var(--olive-light)" : "#e53e3e", marginLeft: 4 }}>
                            {percDesperdicio.toFixed(3)}%
                          </strong>
                        </span>
                        {percDesperdicio > 0.4 && (
                          <span style={{ color: "#e53e3e" }}>
                            Excesso: {fmt(form.desperdicio - form.faturamentoReal * 0.004)}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Botão salvar */}
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn-primary" onClick={handleSave} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <Save size={15} /> {form.id ? "Salvar Alterações" : "Salvar Resultado"}
                </button>
                {form.id && (
                  <button className="btn-ghost" onClick={() => setForm(emptyResultado(mesSel, ""))}>Cancelar Edição</button>
                )}
              </div>
            </div>

            {/* ── Preview ── */}
            {showPreview && (
              <div style={{ position: "sticky", top: 24 }}>
                <PontuacaoPreview form={form} loja={lojaAtual} />
              </div>
            )}
          </div>

          {/* Tabela resultados cadastrados */}
          <div className="card" style={{ overflow: "hidden", marginTop: 28 }}>
            <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Resultados cadastrados — {MESES_LABEL[mesSel]}
              </span>
              <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {resultadosMes.length} de {data.lojas.length} lojas
              </span>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Loja</th>
                  <th>Fat. Real</th>
                  <th>NPS</th>
                  <th>iFood</th>
                  <th>HC%</th>
                  <th>Turnover</th>
                  <th>Auditoria</th>
                  <th>Desperdício</th>
                  <th>Prod. Espec.</th>
                  <th style={{ width: 100 }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {resultadosMes.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: "center", color: "var(--text-muted)", padding: 32 }}>
                      Nenhum resultado cadastrado para {MESES_LABEL[mesSel]}
                    </td>
                  </tr>
                ) : resultadosMes.map(r => {
                  const loja = data.lojas.find(l => l.id === r.lojaId);
                  const hcPct = r.headcountIdeal > 0 ? (r.headcountReal / r.headcountIdeal) * 100 : 0;
                  const tv = calcTurnoverPerc(r);
                  const aud = calcAuditoriaMedia(r);
                  const desp = calcDesperdicioPerc(r);
                  const prodPct = calcProdutoEspecificoPerc(r);
                  const ok = (v: boolean) => ({ color: v ? "var(--olive-light)" : "#e53e3e", fontWeight: 600 });
                  return (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 600 }}>{loja?.nome ?? r.lojaId}</td>
                      <td style={ok(loja ? r.faturamentoReal >= loja.metaFaturamento : false)}>
                        {fmt(r.faturamentoReal)}
                      </td>
                      <td style={ok(r.nps >= 88)}>{r.nps.toFixed(0)}</td>
                      <td style={ok(r.superLojaIfood)}>{r.superLojaIfood ? "Sim" : "Não"}</td>
                      <td style={ok(hcPct >= 90)}>{hcPct.toFixed(0)}%</td>
                      <td style={ok(tv <= 35)}>{tv.toFixed(1)}%</td>
                      <td style={ok(aud >= 90)}>{aud.toFixed(1)}%</td>
                      <td style={ok(desp <= 0.4)}>{desp.toFixed(3)}%</td>
                      <td style={{ color: "#a78bfa", fontWeight: 600 }}>{prodPct.toFixed(2)}%</td>
                      <td>
                        <div style={{ display: "flex", gap: 4 }}>
                          <button onClick={() => handleEdit(r)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--olive-light)", fontSize: 12, padding: "4px 8px" }}>Editar</button>
                          <button onClick={() => handleDelete(r.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#e53e3e", padding: "4px 8px" }}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB: LOJAS
      ══════════════════════════════════════════════════ */}
      {tab === "lojas" && (
        <div>
          <div className="card" style={{ padding: "22px 24px", marginBottom: 24 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 18, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {lojaForm.id && data.lojas.find(l => l.id === lojaForm.id) ? "✏️ Editando loja" : "➕ Nova loja"}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
              <Campo label="ID (slug)" sub="Identificador único, sem espaços">
                <input value={lojaForm.id || ""} placeholder="ex: vila-mariana"
                  onChange={e => setLojaForm(f => ({ ...f, id: e.target.value.toLowerCase().replace(/\s/g, "-") }))} />
              </Campo>
              <Campo label="Nome da Unidade">
                <input value={lojaForm.nome || ""} placeholder="ex: Vila Mariana"
                  onChange={e => setLojaForm(f => ({ ...f, nome: e.target.value }))} />
              </Campo>
              <Campo label="Região">
                <input value={lojaForm.regiao || ""} placeholder="ex: Sul"
                  onChange={e => setLojaForm(f => ({ ...f, regiao: e.target.value }))} />
              </Campo>
              <Campo label="Nome do Gerente">
                <input value={lojaForm.gerente || ""} placeholder="Nome completo"
                  onChange={e => setLojaForm(f => ({ ...f, gerente: e.target.value }))} />
              </Campo>
              <Campo label="Meta de Faturamento (R$)" sub="Meta mensal desta unidade">
                <input type="number" value={lojaForm.metaFaturamento || 0}
                  onChange={e => setLojaForm(f => ({ ...f, metaFaturamento: parseFloat(e.target.value) || 0 }))} />
              </Campo>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
              <button className="btn-primary" onClick={handleSaveLoja} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <Plus size={15} /> Salvar Loja
              </button>
              {lojaForm.id && <button className="btn-ghost" onClick={() => setLojaForm({})}>Cancelar</button>}
            </div>
          </div>

          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Lojas Cadastradas ({data.lojas.length})
              </span>
            </div>
            <table className="data-table">
              <thead>
                <tr><th>ID</th><th>Nome</th><th>Região</th><th>Gerente</th><th>Meta Fat.</th><th></th></tr>
              </thead>
              <tbody>
                {data.lojas.map(l => (
                  <tr key={l.id}>
                    <td style={{ fontFamily: "monospace", fontSize: 12, color: "var(--text-secondary)" }}>{l.id}</td>
                    <td style={{ fontWeight: 600 }}>{l.nome}</td>
                    <td style={{ color: "var(--text-secondary)" }}>{l.regiao}</td>
                    <td style={{ color: "var(--text-secondary)" }}>{l.gerente}</td>
                    <td>{fmt(l.metaFaturamento)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button onClick={() => setLojaForm(l)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--olive-light)", fontSize: 12, padding: "4px 8px" }}>Editar</button>
                        <button onClick={() => {
                          if (!confirm("Remover loja?")) return;
                          persist({ ...data, lojas: data.lojas.filter(x => x.id !== l.id) });
                        }} style={{ background: "none", border: "none", cursor: "pointer", color: "#e53e3e", padding: "4px 8px" }}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB: PREMIAÇÃO
      ══════════════════════════════════════════════════ */}
      {tab === "premiacoes" && (
        <div>
          <div className="card" style={{ padding: "22px 24px", marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: data.premiacoes.find(p => p.mes === premForm.mes) ? "var(--amber)" : "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  {data.premiacoes.find(p => p.mes === premForm.mes) ? "✏️ Editando premiação" : "➕ Nova premiação"}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
                  Valor base (= 100%) · Sistema calcula: 🥇 100% · 🥈 70% · 🥉 50%
                </div>
              </div>
              {data.premiacoes.find(p => p.mes === premForm.mes) && (
                <button className="btn-ghost" onClick={() => setPremForm({ mes: "", valor: 0, pct1: 100, pct2: 70, pct3: 50 })} style={{ fontSize: 12 }}>
                  Cancelar edição
                </button>
              )}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr auto", gap: 12, alignItems: "flex-end" }}>
              <Campo label="Mês (AAAA-MM)" sub="ex: 2026-07">
                <input value={premForm.mes} placeholder="2026-07"
                  onChange={e => setPremForm(f => ({ ...f, mes: e.target.value }))} />
              </Campo>
              <Campo label="Valor Base (R$)" sub="Referência = 100%">
                <input type="number" value={premForm.valor || ""} placeholder="ex: 3500"
                  onChange={e => setPremForm(f => ({ ...f, valor: parseFloat(e.target.value) || 0 }))} />
              </Campo>
              <Campo label="🥇 1º lugar (%)" sub="Padrão: 100%">
                <input type="number" value={premForm.pct1} min={0} max={200} step={5}
                  onChange={e => setPremForm(f => ({ ...f, pct1: parseFloat(e.target.value) || 0 }))} />
              </Campo>
              <Campo label="🥈 2º lugar (%)" sub="Padrão: 70%">
                <input type="number" value={premForm.pct2} min={0} max={200} step={5}
                  onChange={e => setPremForm(f => ({ ...f, pct2: parseFloat(e.target.value) || 0 }))} />
              </Campo>
              <Campo label="🥉 3º lugar (%)" sub="Padrão: 50%">
                <input type="number" value={premForm.pct3} min={0} max={200} step={5}
                  onChange={e => setPremForm(f => ({ ...f, pct3: parseFloat(e.target.value) || 0 }))} />
              </Campo>
              <button className="btn-primary" onClick={handleSavePrem} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <Save size={15} /> {data.premiacoes.find(p => p.mes === premForm.mes) ? "Salvar Alteração" : "Adicionar"}
              </button>
            </div>
            {premForm.valor > 0 && (
              <div style={{ marginTop: 14, padding: "12px 16px", background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)", display: "flex", gap: 20, fontSize: 13, flexWrap: "wrap", alignItems: "center" }}>
                <span>🥇 1º: <strong style={{ color: "#D9B504" }}>{fmt(premForm.valor * premForm.pct1 / 100)}</strong> <span style={{ color: "var(--text-muted)", fontSize: 11 }}>({premForm.pct1}%)</span></span>
                <span>🥈 2º: <strong style={{ color: "#9ca3af" }}>{fmt(premForm.valor * premForm.pct2 / 100)}</strong> <span style={{ color: "var(--text-muted)", fontSize: 11 }}>({premForm.pct2}%)</span></span>
                <span>🥉 3º: <strong style={{ color: "#cd7f32" }}>{fmt(premForm.valor * premForm.pct3 / 100)}</strong> <span style={{ color: "var(--text-muted)", fontSize: 11 }}>({premForm.pct3}%)</span></span>
                <span style={{ marginLeft: "auto" }}>Total pago: <strong style={{ color: "var(--olive-light)" }}>{fmt(premForm.valor * (premForm.pct1 + premForm.pct2 + premForm.pct3) / 100)}</strong></span>
              </div>
            )}
          </div>

          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Valores Configurados</span>
            </div>
            <table className="data-table">
              <thead>
                <tr><th>Mês</th><th>Valor Base</th><th>🥇 1º lugar</th><th>🥈 2º lugar</th><th>🥉 3º lugar</th><th>Total Pago</th><th style={{ width: 110 }}></th></tr>
              </thead>
              <tbody>
                {data.premiacoes.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--text-muted)", padding: 24 }}>Nenhuma premiação cadastrada</td></tr>
                ) : data.premiacoes.map(p => {
                  const p1 = p.pct1 ?? 100;
                  const p2 = p.pct2 ?? 70;
                  const p3 = p.pct3 ?? 50;
                  return (
                    <tr key={p.mes} style={{ background: premForm.mes === p.mes ? "rgba(151,166,36,0.05)" : undefined }}>
                      <td style={{ fontWeight: 600 }}>{p.mes}</td>
                      <td style={{ color: "var(--text-secondary)" }}>{fmt(p.valor)}</td>
                      <td>
                        <span style={{ color: "#D9B504", fontWeight: 600 }}>{fmt(p.valor * p1 / 100)}</span>
                        <span style={{ color: "var(--text-muted)", fontSize: 11, marginLeft: 5 }}>{p1}%</span>
                      </td>
                      <td>
                        <span style={{ color: "#9ca3af", fontWeight: 600 }}>{fmt(p.valor * p2 / 100)}</span>
                        <span style={{ color: "var(--text-muted)", fontSize: 11, marginLeft: 5 }}>{p2}%</span>
                      </td>
                      <td>
                        <span style={{ color: "#cd7f32", fontWeight: 600 }}>{fmt(p.valor * p3 / 100)}</span>
                        <span style={{ color: "var(--text-muted)", fontSize: 11, marginLeft: 5 }}>{p3}%</span>
                      </td>
                      <td style={{ color: "var(--olive-light)", fontWeight: 700 }}>{fmt(p.valor * (p1 + p2 + p3) / 100)}</td>
                      <td>
                        <div style={{ display: "flex", gap: 4 }}>
                          <button
                            onClick={() => { setPremForm({ mes: p.mes, valor: p.valor, pct1: p1, pct2: p2, pct3: p3 }); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--olive-light)", fontSize: 12, padding: "4px 8px" }}
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => {
                              if (!confirm(`Remover premiação de ${p.mes}?`)) return;
                              persist({ ...data, premiacoes: data.premiacoes.filter(x => x.mes !== p.mes) });
                            }}
                            style={{ background: "none", border: "none", cursor: "pointer", color: "#e53e3e", padding: "4px 8px" }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
