"use client";

import { useState, useEffect } from "react";
import { loadData, saveData, type AppData, type ResultadoMensal, type Loja, type Premiacao } from "@/lib/store";
import { Plus, Save, Trash2, RefreshCw, CheckCircle, Store, Target, ClipboardList, Gift } from "lucide-react";

const MESES = ["2026-06", "2026-05", "2026-04", "2026-03"];

export default function AdminPage() {
  const [data, setData] = useState<AppData | null>(null);
  const [tab, setTab] = useState<"lojas" | "resultados" | "premiacoes">("resultados");
  const [saved, setSaved] = useState(false);
  const [mesSel, setMesSel] = useState("2026-06");

  // Form: resultado
  const emptyRes = (): Partial<ResultadoMensal> => ({
    mes: mesSel, lojaId: "",
    faturamentoReal: 0, produtoEspecificoPerc: 0, superLojaIfood: false,
    nps: 0, headcountReal: 0, headcountIdeal: 32, admitidos: 0, desligados: 0, totalAtivos: 0,
    vendaFreela: 0, custoFreela: 0,
    auditoriaExpertise: 0, auditoriaRegionais: 0, auditoriaInventario: 0,
    desperdicio: 0, metaDesperdicio: 0.5,
  });
  const [resForm, setResForm] = useState<Partial<ResultadoMensal>>(emptyRes());

  useEffect(() => { setData(loadData()); }, []);
  useEffect(() => { setResForm(f => ({ ...f, mes: mesSel })); }, [mesSel]);

  const persist = (d: AppData) => {
    saveData(d);
    setData(d);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  // Lojas
  const [lojaForm, setLojaForm] = useState<Partial<Loja>>({ nome: "", regiao: "", gerente: "", metaFaturamento: 0 });

  // Premiação
  const [premForm, setPremForm] = useState<Premiacao>({ mes: "2026-06", valor: 3000 });

  if (!data) return <div style={{ color: "var(--text-secondary)", padding: 40 }}>Carregando...</div>;

  const tabs = [
    { key: "resultados", label: "Resultados", icon: ClipboardList },
    { key: "lojas", label: "Lojas", icon: Store },
    { key: "premiacoes", label: "Premiação", icon: Gift },
  ] as const;

  const resultadosMes = data.resultados.filter(r => r.mes === mesSel);

  const handleSaveRes = () => {
    if (!resForm.lojaId) return alert("Selecione uma loja");
    const id = `${resForm.lojaId}-${resForm.mes}`;
    const newRes: ResultadoMensal = { ...emptyRes(), ...resForm, id } as ResultadoMensal;
    const filtered = data.resultados.filter(r => r.id !== id);
    persist({ ...data, resultados: [...filtered, newRes] });
    setResForm(emptyRes());
  };

  const handleDeleteRes = (id: string) => {
    if (!confirm("Remover resultado?")) return;
    persist({ ...data, resultados: data.resultados.filter(r => r.id !== id) });
  };

  const handleEditRes = (r: ResultadoMensal) => {
    setResForm(r);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveLoja = () => {
    if (!lojaForm.nome || !lojaForm.id) return alert("Preencha ID e Nome");
    const exists = data.lojas.find(l => l.id === lojaForm.id);
    const lojas = exists
      ? data.lojas.map(l => l.id === lojaForm.id ? { ...l, ...lojaForm } as Loja : l)
      : [...data.lojas, lojaForm as Loja];
    persist({ ...data, lojas });
    setLojaForm({ nome: "", regiao: "", gerente: "", metaFaturamento: 0 });
  };

  const handleDeleteLoja = (id: string) => {
    if (!confirm("Remover loja?")) return;
    persist({ ...data, lojas: data.lojas.filter(l => l.id !== id) });
  };

  const handleSavePrem = () => {
    const exists = data.premiacoes.find(p => p.mes === premForm.mes);
    const premiacoes = exists
      ? data.premiacoes.map(p => p.mes === premForm.mes ? premForm : p)
      : [...data.premiacoes, premForm];
    persist({ ...data, premiacoes });
  };

  const handleResetData = () => {
    if (!confirm("Resetar TODOS os dados para os valores padrão?")) return;
    localStorage.removeItem("qe_incentivo_data");
    window.location.reload();
  };

  const inp = (label: string, val: string | number | boolean, onChange: (v: string) => void, type = "text", opts?: { step?: string }) => (
    <div>
      <label>{label}</label>
      <input type={type} value={String(val)} onChange={e => onChange(e.target.value)} step={opts?.step} />
    </div>
  );

  return (
    <div style={{ maxWidth: 1000 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--olive-light)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>
            ⚙️ Admin
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>Administração</h1>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {saved && (
            <span style={{ fontSize: 13, color: "var(--olive-light)", display: "flex", alignItems: "center", gap: 6 }}>
              <CheckCircle size={14} /> Salvo!
            </span>
          )}
          <button onClick={handleResetData} className="btn-ghost" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <RefreshCw size={14} /> Resetar Dados
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 6, marginBottom: 24, borderBottom: "1px solid var(--border)", paddingBottom: 0 }}>
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            style={{
              background: "none", border: "none", cursor: "pointer",
              padding: "10px 16px", fontSize: 14, fontWeight: 600,
              color: tab === key ? "var(--olive-light)" : "var(--text-secondary)",
              borderBottom: tab === key ? "2px solid var(--olive)" : "2px solid transparent",
              display: "flex", alignItems: "center", gap: 7,
              transition: "all 0.15s",
              marginBottom: -1,
            }}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {/* Resultados Tab */}
      {tab === "resultados" && (
        <div>
          {/* Filtro mês */}
          <div style={{ display: "flex", gap: 8, marginBottom: 22 }}>
            {MESES.map(m => (
              <button key={m} onClick={() => setMesSel(m)} className={mesSel === m ? "btn-primary" : "btn-ghost"} style={{ padding: "7px 14px", fontSize: 13 }}>
                {m}
              </button>
            ))}
          </div>

          {/* Form */}
          <div className="card" style={{ padding: "22px 24px", marginBottom: 24 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 18, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {resForm.id ? "✏️ Editando resultado" : "➕ Novo resultado"} — {mesSel}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
              <div>
                <label>Loja</label>
                <select value={resForm.lojaId || ""} onChange={e => setResForm(f => ({ ...f, lojaId: e.target.value }))}>
                  <option value="">Selecione...</option>
                  {data.lojas.map(l => <option key={l.id} value={l.id}>{l.nome}</option>)}
                </select>
              </div>
              {inp("Faturamento Real (R$)", resForm.faturamentoReal || 0, v => setResForm(f => ({ ...f, faturamentoReal: parseFloat(v) || 0 })), "number")}
              {inp("Produto Específico (%)", resForm.produtoEspecificoPerc || 0, v => setResForm(f => ({ ...f, produtoEspecificoPerc: parseFloat(v) || 0 })), "number", { step: "0.1" })}
              <div>
                <label>Super Loja iFood</label>
                <select value={resForm.superLojaIfood ? "sim" : "nao"} onChange={e => setResForm(f => ({ ...f, superLojaIfood: e.target.value === "sim" }))}>
                  <option value="sim">Sim ✓</option>
                  <option value="nao">Não ✗</option>
                </select>
              </div>
              {inp("NPS", resForm.nps || 0, v => setResForm(f => ({ ...f, nps: parseFloat(v) || 0 })), "number", { step: "0.1" })}
              {inp("Headcount Real", resForm.headcountReal || 0, v => setResForm(f => ({ ...f, headcountReal: parseInt(v) || 0 })), "number")}
              {inp("Headcount Ideal", resForm.headcountIdeal || 32, v => setResForm(f => ({ ...f, headcountIdeal: parseInt(v) || 32 })), "number")}
              {inp("Admitidos", resForm.admitidos || 0, v => setResForm(f => ({ ...f, admitidos: parseInt(v) || 0 })), "number")}
              {inp("Desligados", resForm.desligados || 0, v => setResForm(f => ({ ...f, desligados: parseInt(v) || 0 })), "number")}
              {inp("Total Ativos", resForm.totalAtivos || 0, v => setResForm(f => ({ ...f, totalAtivos: parseInt(v) || 0 })), "number")}
              {inp("Venda Freela (R$)", resForm.vendaFreela || 0, v => setResForm(f => ({ ...f, vendaFreela: parseFloat(v) || 0 })), "number")}
              {inp("Custo Freela (R$)", resForm.custoFreela || 0, v => setResForm(f => ({ ...f, custoFreela: parseFloat(v) || 0 })), "number")}
              {inp("Auditoria Expertise (%)", resForm.auditoriaExpertise || 0, v => setResForm(f => ({ ...f, auditoriaExpertise: parseFloat(v) || 0 })), "number", { step: "0.1" })}
              {inp("Auditoria Regionais (%)", resForm.auditoriaRegionais || 0, v => setResForm(f => ({ ...f, auditoriaRegionais: parseFloat(v) || 0 })), "number", { step: "0.1" })}
              {inp("Auditoria Inventário (%)", resForm.auditoriaInventario || 0, v => setResForm(f => ({ ...f, auditoriaInventario: parseFloat(v) || 0 })), "number", { step: "0.1" })}
              {inp("Desperdício (R$)", resForm.desperdicio || 0, v => setResForm(f => ({ ...f, desperdicio: parseFloat(v) || 0 })), "number")}
              {inp("Meta Desperdício (%)", resForm.metaDesperdicio || 0.5, v => setResForm(f => ({ ...f, metaDesperdicio: parseFloat(v) || 0 })), "number", { step: "0.01" })}
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
              <button className="btn-primary" onClick={handleSaveRes} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <Save size={15} /> {resForm.id ? "Salvar Alterações" : "Adicionar Resultado"}
              </button>
              {resForm.id && (
                <button className="btn-ghost" onClick={() => setResForm(emptyRes())}>Cancelar</button>
              )}
            </div>
          </div>

          {/* Lista */}
          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Resultados Cadastrados — {mesSel} ({resultadosMes.length} lojas)
              </span>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Loja</th>
                  <th>Faturamento</th>
                  <th>NPS</th>
                  <th>iFood</th>
                  <th>Auditoria Média</th>
                  <th style={{ width: 100 }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {resultadosMes.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: 24 }}>Nenhum resultado cadastrado para este mês</td></tr>
                ) : resultadosMes.map(r => {
                  const loja = data.lojas.find(l => l.id === r.lojaId);
                  return (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 600 }}>{loja?.nome || r.lojaId}</td>
                      <td>{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(r.faturamentoReal)}</td>
                      <td style={{ color: r.nps >= 88 ? "var(--olive-light)" : "var(--amber)" }}>{r.nps.toFixed(0)}</td>
                      <td style={{ color: r.superLojaIfood ? "var(--olive-light)" : "#e53e3e" }}>{r.superLojaIfood ? "Sim" : "Não"}</td>
                      <td style={{ color: (r.auditoriaExpertise+r.auditoriaRegionais+r.auditoriaInventario)/3 >= 90 ? "var(--olive-light)" : "var(--amber)" }}>
                        {((r.auditoriaExpertise+r.auditoriaRegionais+r.auditoriaInventario)/3).toFixed(1)}%
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button onClick={() => handleEditRes(r)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--olive-light)", fontSize: 12, padding: "4px 8px" }}>Editar</button>
                          <button onClick={() => handleDeleteRes(r.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#e53e3e", fontSize: 12, padding: "4px 8px" }}>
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

      {/* Lojas Tab */}
      {tab === "lojas" && (
        <div>
          <div className="card" style={{ padding: "22px 24px", marginBottom: 24 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 18, textTransform: "uppercase", letterSpacing: "0.06em" }}>➕ Adicionar / Editar Loja</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
              <div>
                <label>ID (slug)</label>
                <input value={lojaForm.id || ""} onChange={e => setLojaForm(f => ({ ...f, id: e.target.value.toLowerCase().replace(/\s/g, "-") }))} placeholder="ex: vila-mariana" />
              </div>
              <div>
                <label>Nome</label>
                <input value={lojaForm.nome || ""} onChange={e => setLojaForm(f => ({ ...f, nome: e.target.value }))} placeholder="ex: Vila Mariana" />
              </div>
              <div>
                <label>Região</label>
                <input value={lojaForm.regiao || ""} onChange={e => setLojaForm(f => ({ ...f, regiao: e.target.value }))} placeholder="ex: Sul" />
              </div>
              <div>
                <label>Gerente</label>
                <input value={lojaForm.gerente || ""} onChange={e => setLojaForm(f => ({ ...f, gerente: e.target.value }))} placeholder="Nome do gerente" />
              </div>
              <div>
                <label>Meta Faturamento (R$)</label>
                <input type="number" value={lojaForm.metaFaturamento || 0} onChange={e => setLojaForm(f => ({ ...f, metaFaturamento: parseFloat(e.target.value) || 0 }))} />
              </div>
            </div>
            <button className="btn-primary" onClick={handleSaveLoja} style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 7 }}>
              <Plus size={15} /> Salvar Loja
            </button>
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
                    <td>{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(l.metaFaturamento)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => setLojaForm(l)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--olive-light)", fontSize: 12, padding: "4px 8px" }}>Editar</button>
                        <button onClick={() => handleDeleteLoja(l.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#e53e3e", padding: "4px 8px" }}>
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

      {/* Premiacoes Tab */}
      {tab === "premiacoes" && (
        <div>
          <div className="card" style={{ padding: "22px 24px", marginBottom: 24 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-secondary)", marginBottom: 18, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              Valor do Incentivo por Mês
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "200px 200px auto", gap: 14, alignItems: "flex-end" }}>
              <div>
                <label>Mês</label>
                <input value={premForm.mes} onChange={e => setPremForm(f => ({ ...f, mes: e.target.value }))} placeholder="2026-07" />
              </div>
              <div>
                <label>Valor Base (100%) R$</label>
                <input type="number" value={premForm.valor} onChange={e => setPremForm(f => ({ ...f, valor: parseFloat(e.target.value) || 0 }))} />
              </div>
              <button className="btn-primary" onClick={handleSavePrem} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <Save size={15} /> Salvar
              </button>
            </div>
            {premForm.valor > 0 && (
              <div style={{ marginTop: 14, padding: "12px 16px", background: "var(--bg-surface)", borderRadius: 8, border: "1px solid var(--border)", display: "flex", gap: 24, fontSize: 13 }}>
                <span>🥇 1º: <strong style={{ color: "#D9B504" }}>{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(premForm.valor)}</strong></span>
                <span>🥈 2º: <strong style={{ color: "#9ca3af" }}>{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(premForm.valor * 0.7)}</strong></span>
                <span>🥉 3º: <strong style={{ color: "#cd7f32" }}>{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(premForm.valor * 0.5)}</strong></span>
                <span>Total: <strong style={{ color: "var(--olive-light)" }}>{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(premForm.valor * 2.2)}</strong></span>
              </div>
            )}
          </div>

          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Valores Cadastrados
              </span>
            </div>
            <table className="data-table">
              <thead>
                <tr><th>Mês</th><th>1º Lugar (100%)</th><th>2º Lugar (70%)</th><th>3º Lugar (50%)</th><th>Total</th></tr>
              </thead>
              <tbody>
                {data.premiacoes.map(p => (
                  <tr key={p.mes}>
                    <td style={{ fontWeight: 600 }}>{p.mes}</td>
                    <td style={{ color: "#D9B504", fontWeight: 600 }}>{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(p.valor)}</td>
                    <td style={{ color: "#9ca3af" }}>{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(p.valor * 0.7)}</td>
                    <td style={{ color: "#cd7f32" }}>{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(p.valor * 0.5)}</td>
                    <td style={{ color: "var(--olive-light)", fontWeight: 700 }}>{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(p.valor * 2.2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
