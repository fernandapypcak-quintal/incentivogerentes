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

  // ── COMERCIAL (50 pts) ───────────────────────────────────────────
  // 1. Faturamento Total — 30 pts — Bateu, Levou
  faturamentoReal: number;
  // 2. Produto Específico — 10 pts — Ranking Top 3
  //    % = vendaProdutoEspecifico / totalCategoria
  vendaProdutoEspecifico: number;   // R$ vendido do produto específico
  totalCategoria: number;           // R$ total da categoria (ex: total bebidas alcoólicas)
  // 3. Super Loja iFood — 10 pts — Bateu, Levou (meta = SIM)
  superLojaIfood: boolean;

  // ── NÍVEL DE SERVIÇO (20 pts) ────────────────────────────────────
  // 4. NPS — 20 pts — Bateu, Levou (meta ≥ 88)
  nps: number;

  // ── GENTE (15 pts) ───────────────────────────────────────────────
  // 5. Headcount — 5 pts — Bateu, Levou (meta: real ≥ 90% do ideal)
  headcountReal: number;
  headcountIdeal: number;
  // 6. Turnover — 5 pts — Bateu, Levou (meta ≤ 35%)
  //    fórmula: ((admitidos + desligados) / 2) / totalAtivos
  admitidos: number;
  desligados: number;
  totalAtivos: number;
  // 7. Freela × Faturamento — 5 pts — Ranking Top 3
  //    fórmula: (vendaFreela - custoFreela) / faturamentoReal
  vendaFreela: number;
  custoFreela: number;

  // ── AUDITORIA (10 pts) ───────────────────────────────────────────
  // 8. Média das 3 auditorias — 10 pts — Bateu, Levou (meta: média ≥ 90%)
  auditoriaExpertise: number;   // % 0-100
  auditoriaRegionais: number;   // % 0-100
  auditoriaInventario: number;  // % 0-100

  // ── INVENTÁRIO (5 pts) ───────────────────────────────────────────
  // 9. Desperdício — 5 pts — Bateu, Levou (meta: desperdício/faturamento ≤ 0,4%)
  desperdicio: number;          // R$ valor do desperdício
  // meta é FIXA em 0,4% para todas as lojas (conforme PPT)
};

export type Premiacao = {
  mes: string;
  valor: number; // valor base do incentivo (= 100%)
  pct1: number;  // % do 1º lugar (default 100)
  pct2: number;  // % do 2º lugar (default 70)
  pct3: number;  // % do 3º lugar (default 50)
};

// ── Helpers de cálculo por indicador ────────────────────────────────
export function calcProdutoEspecificoPerc(r: ResultadoMensal): number {
  return r.totalCategoria > 0 ? (r.vendaProdutoEspecifico / r.totalCategoria) * 100 : 0;
}

export function calcTurnoverPerc(r: ResultadoMensal): number {
  return r.totalAtivos > 0 ? ((r.admitidos + r.desligados) / 2 / r.totalAtivos) * 100 : 0;
}

export function calcFreelaEficiencia(r: ResultadoMensal): number {
  return r.faturamentoReal > 0 ? ((r.vendaFreela - r.custoFreela) / r.faturamentoReal) * 100 : 0;
}

export function calcDesperdicioPerc(r: ResultadoMensal): number {
  return r.faturamentoReal > 0 ? (r.desperdicio / r.faturamentoReal) * 100 : 0;
}

export function calcAuditoriaMedia(r: ResultadoMensal): number {
  return (r.auditoriaExpertise + r.auditoriaRegionais + r.auditoriaInventario) / 3;
}

// ── Cálculo de pontos ────────────────────────────────────────────────
export type PontosResult = {
  comercial: number;
  nivelServico: number;
  gente: number;
  auditoria: number;
  inventario: number;
  total: number;
  detalhes: {
    faturamento: number;
    produtoEspecifico: number;   // preenchido pelo ranking externo
    superLojaIfood: number;
    nps: number;
    headcount: number;
    turnover: number;
    freela: number;              // preenchido pelo ranking externo
    auditoria: number;
    desperdicio: number;
  };
};

export function calcularPontos(r: ResultadoMensal, loja: Loja): PontosResult {
  // 1. Faturamento — Bateu, Levou
  const ptsFaturamento = r.faturamentoReal >= loja.metaFaturamento ? 30 : 0;

  // 2. Produto Específico — calculado no ranking (Top 3)
  const ptsProdutoEspec = 0; // será sobrescrito em calcularRankingCompleto

  // 3. Super Loja iFood — Bateu, Levou
  const ptsSuperLoja = r.superLojaIfood ? 10 : 0;

  // 4. NPS — Bateu, Levou (meta ≥ 88)
  const ptsNPS = r.nps >= 88 ? 20 : 0;

  // 5. Headcount — Bateu, Levou (real ≥ 90% do ideal)
  const ptsHC = r.headcountReal >= r.headcountIdeal * 0.9 ? 5 : 0;

  // 6. Turnover — Bateu, Levou (≤ 35%)
  const turnoverPerc = calcTurnoverPerc(r);
  const ptsTurnover = turnoverPerc <= 35 ? 5 : 0;

  // 7. Freela × Faturamento — calculado no ranking (Top 3)
  const ptsFreela = 0;

  // 8. Auditoria — Bateu, Levou (média ≥ 90%)
  const mediaAuditoria = calcAuditoriaMedia(r);
  const ptsAuditoria = mediaAuditoria >= 90 ? 10 : 0;

  // 9. Desperdício — Bateu, Levou (desperdício/faturamento ≤ 0,4%)
  const percDesperdicio = calcDesperdicioPerc(r);
  const ptsDesperdicio = percDesperdicio <= 0.4 ? 5 : 0;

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

// ── Ranking com pontos de ranking (Top 3) ───────────────────────────
export type RankingItem = {
  lojaId: string;
  loja: Loja;
  resultado: ResultadoMensal;
  pontos: PontosResult;
  faturamentoPerc: number;
  produtoEspecificoPerc: number;
  freelaEficiencia: number;
  turnoverPerc: number;
  auditoriaMedia: number;
  desperdicioPerc: number;
};

export function calcularRankingCompleto(resultados: ResultadoMensal[], lojas: Loja[]): RankingItem[] {
  // Ranking Top 3 — Produto Específico
  const sortedProduto = [...resultados].sort((a, b) =>
    calcProdutoEspecificoPerc(b) - calcProdutoEspecificoPerc(a)
  );
  const top3Produto = new Set(sortedProduto.slice(0, 3).map(r => r.id));

  // Ranking Top 3 — Freela × Faturamento
  const sortedFreela = [...resultados].sort((a, b) =>
    calcFreelaEficiencia(b) - calcFreelaEficiencia(a)
  );
  const top3Freela = new Set(sortedFreela.slice(0, 3).map(r => r.id));

  const items = resultados.map(r => {
    const loja = lojas.find(l => l.id === r.lojaId);
    if (!loja) return null;

    const pts = calcularPontos(r, loja);

    // Aplica pontos de ranking
    const ptsProduto = top3Produto.has(r.id) ? 10 : 0;
    const ptsFreel = top3Freela.has(r.id) ? 5 : 0;

    pts.detalhes.produtoEspecifico = ptsProduto;
    pts.detalhes.freela = ptsFreel;
    pts.comercial = pts.detalhes.faturamento + ptsProduto + pts.detalhes.superLojaIfood;
    pts.gente = pts.detalhes.headcount + pts.detalhes.turnover + ptsFreel;
    pts.total = pts.comercial + pts.nivelServico + pts.gente + pts.auditoria + pts.inventario;

    return {
      lojaId: r.lojaId,
      loja,
      resultado: r,
      pontos: pts,
      faturamentoPerc: loja.metaFaturamento > 0 ? (r.faturamentoReal / loja.metaFaturamento) * 100 : 0,
      produtoEspecificoPerc: calcProdutoEspecificoPerc(r),
      freelaEficiencia: calcFreelaEficiencia(r),
      turnoverPerc: calcTurnoverPerc(r),
      auditoriaMedia: calcAuditoriaMedia(r),
      desperdicioPerc: calcDesperdicioPerc(r),
    } satisfies RankingItem;
  }).filter((x): x is RankingItem => x !== null);

  return items.sort((a, b) => b.pontos.total - a.pontos.total);
}

// ── Dados de exemplo ─────────────────────────────────────────────────
export const LOJAS_INICIAIS: Loja[] = [
  { id: "carinhas", nome: "Carinhas",    regiao: "Norte",  gerente: "Ana Paula Santos",  metaFaturamento: 420000 },
  { id: "chacara",  nome: "Chácara",     regiao: "Sul",    gerente: "Bruno Ferreira",    metaFaturamento: 380000 },
  { id: "lapa",     nome: "Lapa",        regiao: "Oeste",  gerente: "Carla Mendes",      metaFaturamento: 350000 },
  { id: "madalena", nome: "Madalena",    regiao: "Oeste",  gerente: "Diego Oliveira",    metaFaturamento: 390000 },
  { id: "mariana",  nome: "Mariana",     regiao: "Sul",    gerente: "Elisa Rocha",       metaFaturamento: 310000 },
  { id: "pavao",    nome: "Pavão",       regiao: "Centro", gerente: "Felipe Costa",      metaFaturamento: 440000 },
  { id: "perdizes", nome: "Perdizes",    regiao: "Oeste",  gerente: "Gabriela Lima",     metaFaturamento: 400000 },
  { id: "santana",  nome: "Santana",     regiao: "Norte",  gerente: "Henrique Neves",    metaFaturamento: 365000 },
  { id: "santo-andre", nome: "Santo André", regiao: "ABCD", gerente: "Isabela Torres",  metaFaturamento: 330000 },
  { id: "tatua",    nome: "Tatuapé",     regiao: "Leste",  gerente: "Jonas Pires",       metaFaturamento: 410000 },
];

export const PREMIACOES_INICIAIS: Premiacao[] = [
  { mes: "2026-06", valor: 3500, pct1: 100, pct2: 70, pct3: 50 },
  { mes: "2026-05", valor: 3200, pct1: 100, pct2: 70, pct3: 50 },
  { mes: "2026-04", valor: 3000, pct1: 100, pct2: 70, pct3: 50 },
];

function rnd(min: number, max: number) { return min + Math.random() * (max - min); }

function makeResultado(lojaId: string, mes: string): ResultadoMensal {
  const loja = LOJAS_INICIAIS.find(l => l.id === lojaId)!;
  const fat = loja.metaFaturamento * rnd(0.85, 1.18);
  const totalCat = fat * rnd(0.18, 0.28);       // 18-28% do fat é a categoria
  const vendaProd = totalCat * rnd(0.12, 0.42); // % do produto na categoria
  const ativos = Math.floor(rnd(26, 36));
  return {
    id: `${lojaId}-${mes}`,
    lojaId,
    mes,
    faturamentoReal: fat,
    vendaProdutoEspecifico: vendaProd,
    totalCategoria: totalCat,
    superLojaIfood: Math.random() > 0.35,
    nps: rnd(83, 97),
    headcountReal: ativos,
    headcountIdeal: 32,
    admitidos: Math.floor(rnd(0, 4)),
    desligados: Math.floor(rnd(0, 5)),
    totalAtivos: ativos,
    vendaFreela: rnd(12000, 32000),
    custoFreela: rnd(7000, 15000),
    auditoriaExpertise:  rnd(82, 98),
    auditoriaRegionais:  rnd(84, 99),
    auditoriaInventario: rnd(80, 97),
    desperdicio: fat * rnd(0.002, 0.007), // 0,2% a 0,7% do fat
  };
}

export const RESULTADOS_INICIAIS: ResultadoMensal[] = [
  ...LOJAS_INICIAIS.map(l => makeResultado(l.id, "2026-06")),
  ...LOJAS_INICIAIS.map(l => makeResultado(l.id, "2026-05")),
  ...LOJAS_INICIAIS.map(l => makeResultado(l.id, "2026-04")),
  ...LOJAS_INICIAIS.map(l => makeResultado(l.id, "2026-03")),
];

// ── LocalStorage ─────────────────────────────────────────────────────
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
