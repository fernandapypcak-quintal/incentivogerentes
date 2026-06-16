"use client";

export type Loja = {
  id: string;
  nome: string;
  regiao: string;
  gerente: string;
  metaFaturamento: number;
};

export type ResultadoMensal = {
  id: string;
  lojaId: string;
  mes: string; // "2026-06"
  // Comercial (50 pts)
  faturamentoReal: number;
  produtoEspecificoPerc: number; // % venda produto específico
  superLojaIfood: boolean;
  // Nível de Serviço (20 pts)
  nps: number;
  // Gente (15 pts)
  headcountReal: number;
  headcountIdeal: number;
  admitidos: number;
  desligados: number;
  totalAtivos: number;
  vendaFreela: number;
  custoFreela: number;
  // Auditoria (10 pts)
  auditoriaExpertise: number; // 0-100
  auditoriaRegionais: number;
  auditoriaInventario: number;
  // Inventário (5 pts)
  desperdicio: number; // valor R$
  metaDesperdicio: number; // % meta
};

export type Premiacao = {
  mes: string;
  valor: number; // valor do incentivo 100%
};

// ── Cálculo de pontos ────────────────────────────────────────────────
export function calcularPontos(r: ResultadoMensal, loja: Loja): {
  comercial: number;
  nivelServico: number;
  gente: number;
  auditoria: number;
  inventario: number;
  total: number;
  detalhes: {
    faturamento: number;
    produtoEspecifico: number;
    superLojaIfood: number;
    nps: number;
    headcount: number;
    turnover: number;
    freela: number;
    auditoria: number;
    desperdicio: number;
  };
} {
  // Faturamento: 30 pts (bateu, levou)
  const ptsFaturamento = r.faturamentoReal >= loja.metaFaturamento ? 30 : 0;

  // Produto específico: 10 pts — ranking top 3 (calculado externamente, aqui guardamos resultado)
  // Por ora, calculamos se está no top 3 via ranking externo
  const ptsProdutoEspec = 0; // preenchido no ranking

  // Super Loja iFood: 10 pts
  const ptsSuperLoja = r.superLojaIfood ? 10 : 0;

  // NPS: 20 pts
  const ptsNPS = r.nps >= 88 ? 20 : 0;

  // Headcount: 5 pts — Real >= 90% do ideal
  const ptsHC = r.headcountReal >= r.headcountIdeal * 0.9 ? 5 : 0;

  // Turnover: 5 pts — (Adm + Des) / 2 / Total <= 35%
  const turnoverPerc = (r.admitidos + r.desligados) / 2 / (r.totalAtivos || 1);
  const ptsTurnover = turnoverPerc <= 0.35 ? 5 : 0;

  // Freela: 5 pts — ranking top 3 (calculado externamente)
  const ptsFreela = 0;

  // Auditoria: 10 pts — média >= 90%
  const mediaAuditoria = (r.auditoriaExpertise + r.auditoriaRegionais + r.auditoriaInventario) / 3;
  const ptsAuditoria = mediaAuditoria >= 90 ? 10 : 0;

  // Desperdício: 5 pts — % real < meta individual
  const percDesperdicio = r.faturamentoReal > 0 ? r.desperdicio / r.faturamentoReal : 0;
  const ptsDesperdicio = percDesperdicio <= r.metaDesperdicio / 100 ? 5 : 0;

  const comercial = ptsFaturamento + ptsProdutoEspec + ptsSuperLoja;
  const nivelServico = ptsNPS;
  const gente = ptsHC + ptsTurnover + ptsFreela;
  const auditoria = ptsAuditoria;
  const inventario = ptsDesperdicio;

  return {
    comercial,
    nivelServico,
    gente,
    auditoria,
    inventario,
    total: comercial + nivelServico + gente + auditoria + inventario,
    detalhes: {
      faturamento: ptsFaturamento,
      produtoEspecifico: ptsProdutoEspec,
      superLojaIfood: ptsSuperLoja,
      nps: ptsNPS,
      headcount: ptsHC,
      turnover: ptsTurnover,
      freela: ptsFreela,
      auditoria: ptsAuditoria,
      desperdicio: ptsDesperdicio,
    }
  };
}

// ── Ranking com pontos de ranking ───────────────────────────────────
export function calcularRankingCompleto(resultados: ResultadoMensal[], lojas: Loja[]) {
  // Produto específico ranking top 3
  const sorted_produto = [...resultados].sort((a, b) => b.produtoEspecificoPerc - a.produtoEspecificoPerc);
  const top3Produto = new Set(sorted_produto.slice(0, 3).map(r => r.id));

  // Freela × Faturamento ranking top 3
  const freela_calc = resultados.map(r => ({
    id: r.id,
    eficiencia: r.faturamentoReal > 0 ? (r.vendaFreela - r.custoFreela) / r.faturamentoReal : 0
  }));
  const sorted_freela = [...freela_calc].sort((a, b) => b.eficiencia - a.eficiencia);
  const top3Freela = new Set(sorted_freela.slice(0, 3).map(r => r.id));

  return resultados.map(r => {
    const loja = lojas.find(l => l.id === r.lojaId)!;
    if (!loja) return null;
    const pts = calcularPontos(r, loja);

    // Adicionar pontos de ranking
    if (top3Produto.has(r.id)) pts.detalhes.produtoEspecifico = 10;
    if (top3Freela.has(r.id)) pts.detalhes.freela = 5;

    const ptsProdutoRank = top3Produto.has(r.id) ? 10 : 0;
    const ptsFreelRank = top3Freela.has(r.id) ? 5 : 0;

    const totalFinal = pts.total + ptsProdutoRank + ptsFreelRank;

    return {
      lojaId: r.lojaId,
      loja,
      resultado: r,
      pontos: { ...pts, comercial: pts.comercial + ptsProdutoRank, gente: pts.gente + ptsFreelRank, total: totalFinal },
      faturamentoPerc: loja.metaFaturamento > 0 ? (r.faturamentoReal / loja.metaFaturamento) * 100 : 0,
    };
  }).filter(Boolean).sort((a, b) => b!.pontos.total - a!.pontos.total);
}

// ── Dados de exemplo ─────────────────────────────────────────────────
export const LOJAS_INICIAIS: Loja[] = [
  { id: "carinhas", nome: "Carinhas", regiao: "Norte", gerente: "Ana Paula Santos", metaFaturamento: 420000 },
  { id: "chacara", nome: "Chácara", regiao: "Sul", gerente: "Bruno Ferreira", metaFaturamento: 380000 },
  { id: "lapa", nome: "Lapa", regiao: "Oeste", gerente: "Carla Mendes", metaFaturamento: 350000 },
  { id: "madalena", nome: "Madalena", regiao: "Oeste", gerente: "Diego Oliveira", metaFaturamento: 390000 },
  { id: "mariana", nome: "Mariana", regiao: "Sul", gerente: "Elisa Rocha", metaFaturamento: 310000 },
  { id: "pavao", nome: "Pavão", regiao: "Centro", gerente: "Felipe Costa", metaFaturamento: 440000 },
  { id: "perdizes", nome: "Perdizes", regiao: "Oeste", gerente: "Gabriela Lima", metaFaturamento: 400000 },
  { id: "santana", nome: "Santana", regiao: "Norte", gerente: "Henrique Neves", metaFaturamento: 365000 },
  { id: "santo-andre", nome: "Santo André", regiao: "ABCD", gerente: "Isabela Torres", metaFaturamento: 330000 },
  { id: "tatua", nome: "Tatuapé", regiao: "Leste", gerente: "Jonas Pires", metaFaturamento: 410000 },
];

export const PREMIACOES_INICIAIS: Premiacao[] = [
  { mes: "2026-06", valor: 3500 },
  { mes: "2026-05", valor: 3200 },
  { mes: "2026-04", valor: 3000 },
];

function makeResultado(lojaId: string, mes: string, overrides: Partial<ResultadoMensal> = {}): ResultadoMensal {
  const loja = LOJAS_INICIAIS.find(l => l.id === lojaId)!;
  return {
    id: `${lojaId}-${mes}`,
    lojaId,
    mes,
    faturamentoReal: loja.metaFaturamento * (0.85 + Math.random() * 0.3),
    produtoEspecificoPerc: 15 + Math.random() * 30,
    superLojaIfood: Math.random() > 0.4,
    nps: 82 + Math.random() * 15,
    headcountReal: Math.floor(28 + Math.random() * 8),
    headcountIdeal: 32,
    admitidos: Math.floor(Math.random() * 4),
    desligados: Math.floor(Math.random() * 5),
    totalAtivos: Math.floor(28 + Math.random() * 8),
    vendaFreela: 15000 + Math.random() * 20000,
    custoFreela: 8000 + Math.random() * 8000,
    auditoriaExpertise: 82 + Math.random() * 15,
    auditoriaRegionais: 85 + Math.random() * 12,
    auditoriaInventario: 80 + Math.random() * 18,
    desperdicio: 1200 + Math.random() * 1800,
    metaDesperdicio: 0.5,
    ...overrides,
  };
}

export const RESULTADOS_INICIAIS: ResultadoMensal[] = [
  // Junho 2026
  ...LOJAS_INICIAIS.map(l => makeResultado(l.id, "2026-06")),
  // Maio 2026
  ...LOJAS_INICIAIS.map(l => makeResultado(l.id, "2026-05")),
  // Abril 2026
  ...LOJAS_INICIAIS.map(l => makeResultado(l.id, "2026-04")),
  // Março 2026
  ...LOJAS_INICIAIS.map(l => makeResultado(l.id, "2026-03")),
];

// ── Local Storage helpers ────────────────────────────────────────────
const STORAGE_KEY = "qe_incentivo_data";

export type AppData = {
  lojas: Loja[];
  resultados: ResultadoMensal[];
  premiacoes: Premiacao[];
};

export function loadData(): AppData {
  if (typeof window === "undefined") {
    return { lojas: LOJAS_INICIAIS, resultados: RESULTADOS_INICIAIS, premiacoes: PREMIACOES_INICIAIS };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { lojas: LOJAS_INICIAIS, resultados: RESULTADOS_INICIAIS, premiacoes: PREMIACOES_INICIAIS };
    return JSON.parse(raw);
  } catch {
    return { lojas: LOJAS_INICIAIS, resultados: RESULTADOS_INICIAIS, premiacoes: PREMIACOES_INICIAIS };
  }
}

export function saveData(data: AppData) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
