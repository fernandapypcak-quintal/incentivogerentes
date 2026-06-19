import { NextRequest, NextResponse } from "next/server";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const PptxGenJS = require("pptxgenjs");

// ── Paleta Quintal ────────────────────────────────────────────────────
const C = {
  bgDark:    "0D0F14",
  bgCard:    "13161E",
  bgSurface: "1A1F2E",
  olive:     "97A624",
  oliveL:    "B8CC2A",
  amber:     "D9B504",
  red:       "8C1414",
  white:     "F0F2F8",
  muted:     "8892A4",
  gold:      "D9B504",
  silver:    "9CA3AF",
  bronze:    "CD7F32",
  green:     "34D399",
  blue:      "60A5FA",
  purple:    "A78BFA",
};

type RankEntry = {
  posicao: number; loja: string; gerente: string;
  pontos: number; comercial: number; nivelServico: number;
  gente: number; auditoria: number; inventario: number;
  faturamentoReal: number; faturamentoMeta: number; faturamentoPerc: number;
  nps: number; superLojaIfood: boolean;
  headcountReal: number; headcountIdeal: number;
  turnoverPerc: number; auditoriaMedia: number;
  desperdicioPerc: number; produtoEspecificoPerc: number;
  premVal: number | null;
};

type Payload = {
  mes: string; mesLabel: string;
  ranking: RankEntry[];
  premiacao: { valor: number; pct1: number; pct2: number; pct3: number } | null;
};

const fmt = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(n);
const fmtPct = (n: number, dec = 1) => `${n.toFixed(dec)}%`;

export async function POST(req: NextRequest) {
  const payload: Payload = await req.json();
  const { ranking, premiacao, mesLabel } = payload;

  const pres = new PptxGenJS();
  pres.layout = "LAYOUT_WIDE"; // 13.3" × 7.5"
  pres.title = `Quintal do Espeto — Ranking ${mesLabel}`;

  const W = 13.3;
  const H = 7.5;

  // ── helper: slide background padrão ─────────────────────────────────
  function darkBg(slide: ReturnType<typeof pres.addSlide>) {
    slide.background = { color: C.bgDark };
  }

  // ── helper: rodapé ────────────────────────────────────────────────────
  function addFooter(slide: ReturnType<typeof pres.addSlide>, left = "Quintal do Espeto") {
    slide.addText(left, { x: 0.4, y: H - 0.32, w: 5, h: 0.25, fontSize: 9, color: C.muted, fontFace: "Calibri" });
    slide.addText(`Programa de Incentivo · ${mesLabel}`, { x: W - 4.5, y: H - 0.32, w: 4.1, h: 0.25, fontSize: 9, color: C.muted, fontFace: "Calibri", align: "right" });
  }

  // ── helper: chip de pontos ────────────────────────────────────────────
  function addPtsChip(slide: ReturnType<typeof pres.addSlide>, x: number, y: number, pts: number, max: number, cor: string) {
    const w = 1.0; const h = 0.38;
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: cor, transparency: 82 }, line: { color: cor, width: 1 }, rectRadius: 0.06 });
    slide.addText(`${pts}/${max}`, { x, y, w, h, fontSize: 11, bold: true, color: cor, fontFace: "Calibri", align: "center", valign: "middle", margin: 0 });
  }

  // ════════════════════════════════════════════════════════════════════
  // SLIDE 1 — Capa
  // ════════════════════════════════════════════════════════════════════
  const s1 = pres.addSlide();
  darkBg(s1);

  // Fundo decorativo — círculo grande translúcido no canto
  s1.addShape(pres.shapes.OVAL, { x: W - 4.5, y: -1.5, w: 6, h: 6, fill: { color: C.olive, transparency: 92 }, line: { color: "FFFFFF", transparency: 100 } });
  s1.addShape(pres.shapes.OVAL, { x: -1.5, y: H - 3.5, w: 5, h: 5, fill: { color: C.amber, transparency: 94 }, line: { color: "FFFFFF", transparency: 100 } });

  s1.addText("PROGRAMA DE INCENTIVO", { x: 0.7, y: 1.6, w: 9, h: 0.45, fontSize: 11, bold: true, color: C.olive, fontFace: "Calibri", charSpacing: 6 });
  s1.addText("Ranking Geral", { x: 0.7, y: 2.1, w: 10, h: 1.3, fontSize: 56, bold: true, color: C.white, fontFace: "Cambria" });
  s1.addText(mesLabel, { x: 0.7, y: 3.4, w: 4, h: 0.6, fontSize: 28, bold: false, color: C.amber, fontFace: "Calibri" });
  s1.addText("Gerentes de Unidade · Quintal do Espeto", { x: 0.7, y: 4.15, w: 8, h: 0.4, fontSize: 14, color: C.muted, fontFace: "Calibri" });

  // Premiação destaque
  if (premiacao) {
    const px = W - 4.6; const py = 2.0;
    s1.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: px, y: py, w: 4.0, h: 2.5, fill: { color: C.bgCard }, line: { color: C.amber, width: 1 }, rectRadius: 0.12, shadow: { type: "outer", color: "000000", blur: 18, offset: 4, angle: 135, opacity: 0.5 } });
    s1.addText("🏆 Premiação do Mês", { x: px + 0.15, y: py + 0.2, w: 3.7, h: 0.35, fontSize: 11, bold: true, color: C.amber, fontFace: "Calibri", align: "center" });
    const rows = [
      { label: "🥇 1º Lugar", val: fmt(premiacao.valor * premiacao.pct1 / 100), cor: C.gold },
      { label: "🥈 2º Lugar", val: fmt(premiacao.valor * premiacao.pct2 / 100), cor: C.silver },
      { label: "🥉 3º Lugar", val: fmt(premiacao.valor * premiacao.pct3 / 100), cor: C.bronze },
    ];
    rows.forEach((row, i) => {
      const ry = py + 0.72 + i * 0.56;
      s1.addText(row.label, { x: px + 0.2, y: ry, w: 1.9, h: 0.38, fontSize: 12, color: C.muted, fontFace: "Calibri", valign: "middle" });
      s1.addText(row.val, { x: px + 2.1, y: ry, w: 1.7, h: 0.38, fontSize: 14, bold: true, color: row.cor, fontFace: "Calibri", align: "right", valign: "middle" });
    });
  }

  addFooter(s1, "");

  // ════════════════════════════════════════════════════════════════════
  // SLIDE 2 — Pódio Top 3
  // ════════════════════════════════════════════════════════════════════
  const top3 = ranking.slice(0, 3);
  const s2 = pres.addSlide();
  darkBg(s2);

  s2.addText("🏆  PÓDIO DO MÊS", { x: 0.5, y: 0.28, w: 6, h: 0.38, fontSize: 11, bold: true, color: C.olive, fontFace: "Calibri", charSpacing: 5 });
  s2.addText("Top 3 — Classificação Final", { x: 0.5, y: 0.65, w: 10, h: 0.7, fontSize: 32, bold: true, color: C.white, fontFace: "Cambria" });

  // Posição visual: [2º, 1º, 3º]
  const podioOrder = [1, 0, 2];
  const podioX = [0.4, 4.55, 8.7];
  const podioW = 3.9;
  const cardColors = [C.silver, C.gold, C.bronze];
  const podioHeights = [1.3, 1.7, 1.0]; // altura do pedestal em polegadas
  const medalEmojis = ["🥇", "🥈", "🥉"];

  podioOrder.forEach((rankIdx, vi) => {
    const r = top3[rankIdx];
    if (!r) return;
    const cx = podioX[vi];
    const cor = cardColors[rankIdx]; // cor = posição no ranking
    const cardY = 1.6;
    const cardH = 3.2;

    // Card
    const isFirst = rankIdx === 0;
    s2.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: cx, y: cardY, w: podioW, h: cardH,
      fill: { color: isFirst ? C.bgSurface : C.bgCard },
      line: { color: cor, width: isFirst ? 2 : 1 },
      rectRadius: 0.12,
      shadow: { type: "outer", color: "000000", blur: 14, offset: 3, angle: 135, opacity: 0.4 },
    });

    // Medalha
    s2.addText(medalEmojis[rankIdx], { x: cx, y: cardY + 0.18, w: podioW, h: 0.6, fontSize: 28, align: "center", fontFace: "Calibri" });
    // Nome
    s2.addText(r.loja, { x: cx + 0.15, y: cardY + 0.85, w: podioW - 0.3, h: 0.45, fontSize: 18, bold: true, color: C.white, fontFace: "Cambria", align: "center" });
    // Gerente
    s2.addText(r.gerente, { x: cx + 0.15, y: cardY + 1.3, w: podioW - 0.3, h: 0.32, fontSize: 11, color: C.muted, fontFace: "Calibri", align: "center" });
    // Pontos
    s2.addText(String(r.pontos), { x: cx + 0.15, y: cardY + 1.65, w: podioW - 0.3, h: 0.72, fontSize: 42, bold: true, color: cor, fontFace: "Cambria", align: "center" });
    s2.addText("/ 100 pts", { x: cx + 0.15, y: cardY + 2.35, w: podioW - 0.3, h: 0.3, fontSize: 11, color: C.muted, fontFace: "Calibri", align: "center" });

    // Premiação
    if (r.premVal !== null) {
      s2.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: cx + 0.25, y: cardY + 2.72, w: podioW - 0.5, h: 0.38, fill: { color: C.olive, transparency: 82 }, line: { color: C.olive, width: 1 }, rectRadius: 0.06 });
      s2.addText(fmt(r.premVal), { x: cx + 0.25, y: cardY + 2.72, w: podioW - 0.5, h: 0.38, fontSize: 13, bold: true, color: C.oliveL, fontFace: "Calibri", align: "center", valign: "middle", margin: 0 });
    }

    // Pedestal
    const pestY = cardY + cardH + 0.06;
    const pestH = podioHeights[vi];
    s2.addShape(pres.shapes.RECTANGLE, {
      x: cx + 0.5, y: pestY, w: podioW - 1.0, h: pestH,
      fill: { color: cor, transparency: 82 }, line: { color: cor, width: 1 },
    });
    s2.addText(`${rankIdx + 1}º`, { x: cx + 0.5, y: pestY + pestH - 0.45, w: podioW - 1.0, h: 0.38, fontSize: 18, bold: true, color: cor, fontFace: "Cambria", align: "center", margin: 0 });
  });

  addFooter(s2);

  // ════════════════════════════════════════════════════════════════════
  // SLIDE 3 — Ranking Completo (tabela)
  // ════════════════════════════════════════════════════════════════════
  const s3 = pres.addSlide();
  darkBg(s3);

  s3.addText("CLASSIFICAÇÃO COMPLETA", { x: 0.5, y: 0.28, w: 8, h: 0.38, fontSize: 11, bold: true, color: C.olive, fontFace: "Calibri", charSpacing: 5 });
  s3.addText("Ranking por Pontuação", { x: 0.5, y: 0.62, w: 10, h: 0.6, fontSize: 28, bold: true, color: C.white, fontFace: "Cambria" });

  const tableRows: (string | { text: string; options: object })[][] = [];

  // Header
  tableRows.push([
    { text: "#",           options: { bold: true, color: C.white, fill: { color: C.bgSurface }, align: "center" } },
    { text: "Unidade",     options: { bold: true, color: C.white, fill: { color: C.bgSurface } } },
    { text: "Gerente",     options: { bold: true, color: C.white, fill: { color: C.bgSurface } } },
    { text: "Fat. Real",   options: { bold: true, color: C.white, fill: { color: C.bgSurface }, align: "right" } },
    { text: "% Meta",      options: { bold: true, color: C.white, fill: { color: C.bgSurface }, align: "center" } },
    { text: "Comercial",   options: { bold: true, color: C.white, fill: { color: C.bgSurface }, align: "center" } },
    { text: "NPS",         options: { bold: true, color: C.white, fill: { color: C.bgSurface }, align: "center" } },
    { text: "Gente",       options: { bold: true, color: C.white, fill: { color: C.bgSurface }, align: "center" } },
    { text: "Aud.",        options: { bold: true, color: C.white, fill: { color: C.bgSurface }, align: "center" } },
    { text: "Inv.",        options: { bold: true, color: C.white, fill: { color: C.bgSurface }, align: "center" } },
    { text: "Total",       options: { bold: true, color: C.white, fill: { color: C.bgSurface }, align: "center" } },
    { text: "Premiação",   options: { bold: true, color: C.white, fill: { color: C.bgSurface }, align: "right" } },
  ]);

  const rowColors = [
    { bg: "191700", txt: C.gold },   // 1º
    { bg: "161616", txt: C.silver }, // 2º
    { bg: "1A1100", txt: C.bronze }, // 3º
  ];

  ranking.forEach((r, i) => {
    const rc = i < 3 ? rowColors[i] : { bg: i % 2 === 0 ? C.bgCard : C.bgDark, txt: C.white };
    const cell = (text: string, extra?: object) => ({
      text,
      options: { color: rc.txt, fill: { color: rc.bg }, fontFace: "Calibri", fontSize: 11, ...extra },
    });
    const medals = ["🥇", "🥈", "🥉"];
    tableRows.push([
      cell(i < 3 ? `${medals[i]} ${i + 1}º` : `${i + 1}º`, { align: "center", bold: i < 3 }),
      cell(r!.loja, { bold: true }),
      cell(r!.gerente, { color: C.muted }),
      cell(fmt(r!.faturamentoReal), { align: "right" }),
      cell(fmtPct(r!.faturamentoPerc), { align: "center", color: r!.faturamentoPerc >= 100 ? C.oliveL : C.amber }),
      cell(String(r!.comercial), { align: "center", color: r!.comercial > 0 ? C.olive : C.muted }),
      cell(String(r!.nivelServico), { align: "center", color: r!.nivelServico > 0 ? C.amber : C.muted }),
      cell(String(r!.gente), { align: "center", color: r!.gente > 0 ? C.blue : C.muted }),
      cell(String(r!.auditoria), { align: "center", color: r!.auditoria > 0 ? C.purple : C.muted }),
      cell(String(r!.inventario), { align: "center", color: r!.inventario > 0 ? C.green : C.muted }),
      cell(String(r!.pontos), { align: "center", bold: true, fontSize: 13, color: i < 3 ? rc.txt : C.white }),
      cell(r!.premVal ? fmt(r!.premVal) : "—", { align: "right", color: r!.premVal ? C.oliveL : C.muted }),
    ]);
  });

  s3.addTable(tableRows, {
    x: 0.4, y: 1.35, w: W - 0.8,
    rowH: 0.38,
    colW: [0.65, 1.55, 1.4, 1.3, 0.75, 0.85, 0.6, 0.65, 0.6, 0.5, 0.65, 1.1],
    border: { pt: 0.5, color: C.bgSurface },
    fontSize: 11,
    fontFace: "Calibri",
  });

  addFooter(s3);

  // ════════════════════════════════════════════════════════════════════
  // SLIDES 4..N — Detalhamento individual Top 3
  // ════════════════════════════════════════════════════════════════════
  top3.forEach((r, rankIdx) => {
    const s = pres.addSlide();
    darkBg(s);

    const medalLabel = ["🥇 1º Lugar", "🥈 2º Lugar", "🥉 3º Lugar"][rankIdx];
    const corHex = [C.gold, C.silver, C.bronze][rankIdx];

    // Header
    s.addText(`DETALHAMENTO · ${medalLabel.toUpperCase()}`, { x: 0.5, y: 0.28, w: 9, h: 0.38, fontSize: 11, bold: true, color: corHex, fontFace: "Calibri", charSpacing: 4 });
    s.addText(r.loja, { x: 0.5, y: 0.65, w: 9, h: 0.75, fontSize: 38, bold: true, color: C.white, fontFace: "Cambria" });
    s.addText(r.gerente, { x: 0.5, y: 1.38, w: 6, h: 0.38, fontSize: 14, color: C.muted, fontFace: "Calibri" });

    // Pontuação grande
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: W - 3.4, y: 0.3, w: 2.9, h: 1.6, fill: { color: C.bgCard }, line: { color: corHex, width: 2 }, rectRadius: 0.12 });
    s.addText(String(r.pontos), { x: W - 3.4, y: 0.42, w: 2.9, h: 0.9, fontSize: 52, bold: true, color: corHex, fontFace: "Cambria", align: "center" });
    s.addText("/ 100 PONTOS", { x: W - 3.4, y: 1.3, w: 2.9, h: 0.35, fontSize: 10, bold: true, color: C.muted, fontFace: "Calibri", align: "center", charSpacing: 2 });

    // Grid de indicadores — 2 colunas
    const areas = [
      { label: "Comercial",          pts: r.comercial,      max: 50, cor: C.olive },
      { label: "Nível de Serviço",   pts: r.nivelServico,   max: 20, cor: C.amber },
      { label: "Gente",              pts: r.gente,          max: 15, cor: C.blue },
      { label: "Auditoria",          pts: r.auditoria,      max: 10, cor: C.purple },
      { label: "Inventário",         pts: r.inventario,     max: 5,  cor: C.green },
    ];

    const indicadores = [
      { label: "Faturamento",   val: fmt(r.faturamentoReal),          sub: fmtPct(r.faturamentoPerc) + " da meta",   ok: r.faturamentoPerc >= 100 },
      { label: "NPS",           val: r.nps.toFixed(1),                sub: "meta ≥ 88",                               ok: r.nps >= 88 },
      { label: "iFood",         val: r.superLojaIfood ? "Super Loja" : "Não classificado", sub: "",                   ok: r.superLojaIfood },
      { label: "Headcount",     val: `${r.headcountReal}/${r.headcountIdeal}`,             sub: "meta ≥ 90%",          ok: r.headcountReal >= r.headcountIdeal * 0.9 },
      { label: "Turnover",      val: fmtPct(r.turnoverPerc),          sub: "meta ≤ 35%",                              ok: r.turnoverPerc <= 35 },
      { label: "Auditoria",     val: fmtPct(r.auditoriaMedia),        sub: "meta ≥ 90%",                              ok: r.auditoriaMedia >= 90 },
      { label: "Desperdício",   val: `${r.desperdicioPerc.toFixed(3)}%`, sub: "meta ≤ 0,4%",                          ok: r.desperdicioPerc <= 0.4 },
      { label: "Prod. Espec.",  val: fmtPct(r.produtoEspecificoPerc), sub: "ranking Top 3",                           ok: null },
    ];

    // Coluna esquerda — barras de área
    s.addText("Pontuação por Área", { x: 0.5, y: 1.9, w: 5.5, h: 0.3, fontSize: 10, bold: true, color: C.muted, fontFace: "Calibri", charSpacing: 3 });
    areas.forEach((a, ai) => {
      const ay = 2.28 + ai * 0.56;
      const pct = a.pts / a.max;
      const barW = 4.0;
      // Fundo da barra
      s.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: ay + 0.22, w: barW, h: 0.14, fill: { color: C.bgSurface }, line: { color: "FFFFFF", transparency: 100 } });
      // Preenchimento
      if (pct > 0) s.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: ay + 0.22, w: barW * pct, h: 0.14, fill: { color: a.cor }, line: { color: "FFFFFF", transparency: 100 } });
      s.addText(a.label, { x: 0.5, y: ay, w: 3.0, h: 0.25, fontSize: 11, color: C.muted, fontFace: "Calibri", valign: "middle" });
      s.addText(`${a.pts}/${a.max}`, { x: 4.55, y: ay, w: 0.9, h: 0.25, fontSize: 12, bold: true, color: a.pts === a.max ? a.cor : C.muted, fontFace: "Calibri", align: "right", valign: "middle" });
    });

    // Coluna direita — indicadores
    s.addText("Indicadores", { x: 6.4, y: 1.9, w: 5.5, h: 0.3, fontSize: 10, bold: true, color: C.muted, fontFace: "Calibri", charSpacing: 3 });
    indicadores.forEach((ind, ii) => {
      const iy = 2.24 + ii * 0.55;
      const col = ii < 4 ? 6.4 : 9.8;
      const rowY = iy < 4.5 ? iy : 2.24 + (ii - 4) * 0.55;
      const fx = ii >= 4 ? col : 6.4;

      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: fx, y: rowY, w: 3.1, h: 0.44, fill: { color: C.bgCard }, line: { color: C.bgSurface, width: 0.5 }, rectRadius: 0.06 });
      s.addText(ind.label, { x: fx + 0.12, y: rowY + 0.02, w: 1.6, h: 0.22, fontSize: 9, color: C.muted, fontFace: "Calibri", valign: "middle" });
      s.addText(ind.val, { x: fx + 0.12, y: rowY + 0.2, w: 2.0, h: 0.22, fontSize: 12, bold: true, color: ind.ok === null ? C.purple : ind.ok ? C.oliveL : "E53E3E", fontFace: "Calibri", valign: "middle" });
      if (ind.sub) s.addText(ind.sub, { x: fx + 2.1, y: rowY + 0.1, w: 0.9, h: 0.28, fontSize: 8, color: C.muted, fontFace: "Calibri", align: "right", valign: "middle" });
    });

    // Premiação
    if (r.premVal !== null) {
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.5, y: H - 1.05, w: 3.8, h: 0.58, fill: { color: C.bgCard }, line: { color: C.olive, width: 1 }, rectRadius: 0.08 });
      s.addText("Premiação:", { x: 0.65, y: H - 1.05, w: 1.5, h: 0.58, fontSize: 11, color: C.muted, fontFace: "Calibri", valign: "middle" });
      s.addText(fmt(r.premVal), { x: 2.1, y: H - 1.05, w: 2.05, h: 0.58, fontSize: 18, bold: true, color: C.oliveL, fontFace: "Cambria", valign: "middle" });
    }

    addFooter(s, r.loja);
  });

  // ════════════════════════════════════════════════════════════════════
  // SLIDE FINAL — Gráfico de barras pontuação
  // ════════════════════════════════════════════════════════════════════
  const sFinal = pres.addSlide();
  darkBg(sFinal);

  sFinal.addText("VISÃO GERAL", { x: 0.5, y: 0.28, w: 8, h: 0.38, fontSize: 11, bold: true, color: C.olive, fontFace: "Calibri", charSpacing: 5 });
  sFinal.addText("Pontuação por Unidade", { x: 0.5, y: 0.65, w: 10, h: 0.6, fontSize: 28, bold: true, color: C.white, fontFace: "Cambria" });

  const chartLabels = ranking.map(r => r!.loja);
  const chartValues = ranking.map(r => r!.pontos);
  const chartColors = ranking.map((_, i) =>
    i === 0 ? C.gold : i === 1 ? C.silver : i === 2 ? C.bronze : "3A4A6B"
  );

  sFinal.addChart(pres.charts.BAR, [{ name: "Pontos", labels: chartLabels, values: chartValues }], {
    x: 0.5, y: 1.38, w: W - 1.0, h: H - 2.1,
    barDir: "col",
    chartColors,
    chartArea: { fill: { color: C.bgCard } },
    plotArea: { fill: { color: C.bgCard } },
    catAxisLabelColor: C.muted,
    valAxisLabelColor: C.muted,
    valAxisMinVal: 0,
    valAxisMaxVal: 100,
    valGridLine: { color: C.bgSurface, size: 0.5 },
    catGridLine: { style: "none" },
    showValue: true,
    dataLabelPosition: "outEnd",
    dataLabelColor: C.white,
    dataLabelFontSize: 11,
    showLegend: false,
  });

  addFooter(sFinal);

  // ── Gerar buffer e retornar ─────────────────────────────────────────
  const buffer: Buffer = await pres.write({ outputType: "nodebuffer" });
  const uint8 = new Uint8Array(buffer);

  return new NextResponse(uint8, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "Content-Disposition": `attachment; filename="quintal-ranking-${payload.mes}.pptx"`,
    },
  });
}
