import { jsPDF } from 'jspdf';
import { EmpresaConfig, Proposta } from '../types/crm';

interface NormalizedModulo {
  nome: string;
  descricao?: string;
  preco: number;
  quantidade: number;
}

interface CobrancaInfo {
  isOnlyVenda: boolean;
  isMixed: boolean;
  labelColuna: string;
  labelLongo: string;
  labelBase: string;
}

interface ProposalTotals {
  vLic: number;
  vImp: number;
  vMen: number;
  dLicVal: number;
  dLicPct: number;
  dImpVal: number;
  dImpPct: number;
  dMenVal: number;
  dMenPct: number;
  legacyVal: number;
  legacyPct?: number;
  aplicarEm: 'investimento' | 'licenca' | 'implantacao' | 'mensalidade';
  hasDedicatedDiscount: boolean;
  hasLegacyDiscount: boolean;
  finalLicLiquida: number;
  finalImpLiquida: number;
  finalMenLiquida: number;
  finalInvestimento: number;
  finalMensalidade: number;
  hideMensCol: boolean;
  cob: CobrancaInfo;
}

function formatMoney(v: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
}

function normalizeModulosList(mods: any): NormalizedModulo[] {
  if (!Array.isArray(mods)) return [];
  return mods
    .map((m: any) =>
      typeof m === 'string'
        ? { nome: m, descricao: '', preco: 0, quantidade: 1 }
        : {
            nome: String(m?.nome || ''),
            descricao: String(m?.descricao || ''),
            preco: Number(m?.preco) || 0,
            quantidade: Number(m?.quantidade) > 0 ? Number(m.quantidade) : 1
          }
    )
    .filter((m) => m.nome.trim().length > 0);
}

function getPropostaCobrancaInfo(itemsList?: any[]): CobrancaInfo {
  const list = Array.isArray(itemsList) ? itemsList : [];
  const hasVenda = list.some((it) => it?.tipoCobranca === 'venda');
  const hasLicenca = list.some((it) => it?.tipoCobranca !== 'venda');
  const isOnlyVenda = list.length > 0 && hasVenda && !hasLicenca;
  const isMixed = hasVenda && hasLicenca;
  return {
    isOnlyVenda,
    isMixed,
    labelColuna: isOnlyVenda ? 'Valor' : isMixed ? 'Valor / Licença' : 'Licença',
    labelLongo: isOnlyVenda ? 'Valor' : isMixed ? 'Valor / Licenças' : 'Licenças de Software',
    labelBase: isOnlyVenda ? 'Valor' : isMixed ? 'Valor / Licenças' : 'Licenças'
  };
}

function computeTotals(p: Proposta): ProposalTotals {
  const items = Array.isArray(p.itens) ? p.itens : [];
  const cob = getPropostaCobrancaInfo(items);

  const vLic =
    typeof p.valorTotalLicenca === 'number' && p.valorTotalLicenca > 0
      ? p.valorTotalLicenca
      : typeof p.valorLicencaCadastro === 'number' && p.valorLicencaCadastro > 0
        ? p.valorLicencaCadastro
        : items.reduce((s, it: any) => s + (it.quantidade || it.qtd || 1) * (it.precoUnitario ?? it.preco ?? 0), 0);

  const vImp =
    typeof p.valorTotalImplantacao === 'number'
      ? p.valorTotalImplantacao
      : typeof p.valorImplantacaoCadastro === 'number'
        ? p.valorImplantacaoCadastro
        : items.reduce((s, it: any) => s + (it.quantidade || it.qtd || 1) * (it.implantacao ?? 0), 0);

  const vMen =
    typeof p.valorTotalMensalidade === 'number'
      ? p.valorTotalMensalidade
      : typeof p.valorMensalidadeCadastro === 'number'
        ? p.valorMensalidadeCadastro
        : items.reduce((s, it: any) => s + (it.quantidade || it.qtd || 1) * (it.mensalidade ?? 0), 0);

  const dLicVal = p.descontoLicencaValor ?? 0;
  const dLicPct = p.descontoLicencaPercentual ?? 0;
  const dImpVal = p.descontoImplantacaoValor ?? p.descontoImplantacao ?? 0;
  const dImpPct = p.descontoImplantacaoPercentual ?? 0;
  const dMenVal = p.descontoMensalidadeValor ?? p.descontoMensalidade ?? 0;
  const dMenPct = p.descontoMensalidadePercentual ?? 0;

  const legacyVal = p.descontoValor ?? p.desconto ?? 0;
  const legacyPct = p.descontoPercentual;
  const aplicarEm = p.descontoAplicarEm || 'investimento';

  const hasDedicatedDiscount = dLicVal > 0 || dImpVal > 0 || dMenVal > 0;
  const hasLegacyDiscount = !hasDedicatedDiscount && legacyVal > 0;

  const vTotalInvestimento = vLic + vImp;
  const finalLicLiquida = Math.max(0, vLic - dLicVal);
  const finalImpLiquida = Math.max(0, vImp - dImpVal);
  const finalMenLiquida = Math.max(0, vMen - dMenVal);

  const finalInvestimento = hasDedicatedDiscount
    ? finalLicLiquida + finalImpLiquida
    : aplicarEm !== 'mensalidade'
      ? Math.max(0, vTotalInvestimento - legacyVal)
      : vTotalInvestimento;

  const finalMensalidade =
    dMenVal > 0
      ? finalMenLiquida
      : hasLegacyDiscount && aplicarEm === 'mensalidade'
        ? Math.max(0, vMen - legacyVal)
        : vMen;

  const hideMensCol = cob.isOnlyVenda && vMen === 0;

  return {
    vLic,
    vImp,
    vMen,
    dLicVal,
    dLicPct,
    dImpVal,
    dImpPct,
    dMenVal,
    dMenPct,
    legacyVal,
    legacyPct,
    aplicarEm,
    hasDedicatedDiscount,
    hasLegacyDiscount,
    finalLicLiquida,
    finalImpLiquida,
    finalMenLiquida,
    finalInvestimento,
    finalMensalidade,
    hideMensCol,
    cob
  };
}

function buildEmpresaContactLine(empresa: EmpresaConfig): string {
  const parts: string[] = [];
  parts.push(`CNPJ: ${empresa.cnpj || '08.323.625/0001-04'}`);
  if (empresa.telefone && empresa.telefone.trim()) {
    parts.push(empresa.telefone.trim());
  }
  if (empresa.email && empresa.email.trim()) {
    parts.push(empresa.email.trim());
  }
  return parts.join(' • ');
}

function buildProposalFilename(proposta: Proposta): string {
  const nomeCliente = (proposta.clienteEmpresa || proposta.empresa || 'Cliente')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'Cliente';
  const numProp = (proposta.numero || 'PROP').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `Proposta_${numProp}_${nomeCliente}.pdf`;
}

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSafeImageFormat(dataUrl?: string): 'PNG' | 'JPEG' | 'WEBP' | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return null;
}

/**
 * Gera e baixa o PDF vetorial diretamente via jsPDF (sem html2canvas),
 * evitando travamentos com Tailwind CSS v4 (oklch) e modais fixos.
 */
export async function downloadProposalPdf(proposta: Proposta, empresa: EmpresaConfig): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210
  const pageHeight = doc.internal.pageSize.getHeight(); // 297
  const marginX = 11;
  const marginTop = 10;
  const marginBottom = 12;
  const contentWidth = pageWidth - marginX * 2; // 188
  const maxY = pageHeight - marginBottom;

  const totals = computeTotals(proposta);
  const emissaoStr = new Date(proposta.dataCriacao || proposta.criadoEm || Date.now()).toLocaleDateString('pt-BR');
  const validadeDias = proposta.validadeDias || 15;
  const clienteEmpresa = (proposta.clienteEmpresa || proposta.empresa || '—').toUpperCase();
  const clienteNome = (proposta.clienteNome || proposta.contato || '—').toUpperCase();
  const clienteCnpj = proposta.clienteCnpj || proposta.cnpj || '';
  const clienteCidade = (proposta.clienteCidade || proposta.cidade || '—').toUpperCase();
  const clienteTelefone = proposta.clienteTelefone || proposta.telefone || '—';
  const clienteEmail = proposta.clienteEmail || proposta.email || '—';

  const brandGreen: [number, number, number] = [4, 120, 87]; // #047857
  const emeraldText: [number, number, number] = [5, 150, 105]; // #059669
  const slate900: [number, number, number] = [15, 23, 42];
  const slate700: [number, number, number] = [51, 65, 85];
  const slate600: [number, number, number] = [71, 85, 105];
  const slate500: [number, number, number] = [100, 116, 139];
  const slate400: [number, number, number] = [148, 163, 184];
  const borderLight: [number, number, number] = [226, 232, 240];
  const borderMed: [number, number, number] = [203, 213, 225];
  const bgSubtle: [number, number, number] = [248, 250, 252];
  const bgHeader: [number, number, number] = [241, 245, 249];

  let y = marginTop;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > maxY) {
      doc.addPage();
      y = marginTop;
    }
  };

  // --- HEADER ---
  let headerTextX = marginX;
  const logoFormat = getSafeImageFormat(empresa.logo);
  if (logoFormat && empresa.logo) {
    try {
      doc.addImage(empresa.logo, logoFormat, marginX, y, 16, 13, undefined, 'FAST');
      headerTextX = marginX + 19;
    } catch {
      headerTextX = marginX;
    }
  }

  const headerRightW = 48;
  const headerLeftMaxW = contentWidth - (headerTextX - marginX) - headerRightW - 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...brandGreen);
  const nomeFantasia = (empresa.nomeFantasia || 'FERA SISTEMA DO BRASIL — LINX/TOTVS').toUpperCase();
  const fantasiaLines = doc.splitTextToSize(nomeFantasia, headerLeftMaxW);
  doc.text(fantasiaLines, headerTextX, y + 4.5);

  const fantasiaBottomY = y + 4.5 + (fantasiaLines.length - 1) * 5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...slate700);
  doc.text((empresa.razaoSocial || 'FERA SISTEMA DO BRASIL').toUpperCase(), headerTextX, fantasiaBottomY + 4.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...slate500);
  const contactLine = buildEmpresaContactLine(empresa);
  const contactLines = doc.splitTextToSize(contactLine, headerLeftMaxW);
  doc.text(contactLines, headerTextX, fantasiaBottomY + 8.0);

  // Proposal number & dates on right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...slate900);
  doc.text(proposta.numero || 'PROP', pageWidth - marginX, y + 4.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...slate600);
  doc.text(`Emissão: ${emissaoStr}`, pageWidth - marginX, y + 9.2, { align: 'right' });
  doc.text(`Validade: ${validadeDias} dias`, pageWidth - marginX, y + 13.0, { align: 'right' });

  const leftBottomY = fantasiaBottomY + 8.0 + (contactLines.length - 1) * 3.5 + 2.2;
  y = Math.max(leftBottomY, y + 15.5);

  // Green Divider Line
  doc.setDrawColor(...brandGreen);
  doc.setLineWidth(0.75);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 3.5;

  // --- CLIENT INFO CARD ---
  const clientColW = (contentWidth - 10) / 2;
  const col1X = marginX + 3.5;
  const col2X = marginX + 3.5 + clientColW + 3;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  const empLines = doc.splitTextToSize(clienteEmpresa, clientColW);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const acLines = doc.splitTextToSize(`A/C: ${clienteNome}`, clientColW);
  const cidLines = doc.splitTextToSize(clienteCidade, clientColW);
  const telLines = doc.splitTextToSize(clienteTelefone, clientColW);
  const mailLines = doc.splitTextToSize(clienteEmail, clientColW);

  const leftCardH = 4 + empLines.length * 3.8 + acLines.length * 3.4 + (clienteCnpj ? 3.6 : 0) + 3.5;
  const rightCardH = 4 + cidLines.length * 3.6 + telLines.length * 3.5 + mailLines.length * 3.5 + 3.5;
  const clientCardH = Math.max(leftCardH, rightCardH, 19);

  doc.setFillColor(...bgSubtle);
  doc.setDrawColor(...borderLight);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, y, contentWidth, clientCardH, 2, 2, 'FD');

  let cyL = y + 4.2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...slate500);
  doc.text('CLIENTE / POSTO:', col1X, cyL);
  cyL += 3.8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...slate900);
  doc.text(empLines, col1X, cyL);
  cyL += empLines.length * 3.8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...slate600);
  doc.text(acLines, col1X, cyL);
  cyL += acLines.length * 3.5;

  if (clienteCnpj) {
    doc.text(`CNPJ: ${clienteCnpj}`, col1X, cyL);
  }

  let cyR = y + 4.2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...slate500);
  doc.text('CONTATO & LOCALIDADE:', col2X, cyR);
  cyR += 3.8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...slate700);
  doc.text(cidLines, col2X, cyR);
  cyR += cidLines.length * 3.6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...slate700);
  doc.text(telLines, col2X, cyR);
  cyR += telLines.length * 3.5;
  doc.text(mailLines, col2X, cyR);

  y += clientCardH + 3.5;

  // --- FILIAIS CARD (optional) ---
  if (proposta.replicarFiliais && proposta.filiais && proposta.filiais.length > 0) {
    const filialEntries = [
      `• Matriz: ${clienteCnpj || '00.000.000/0001-00'}`,
      ...proposta.filiais.map((f) => `• ${f.nome}: ${f.cnpj}`)
    ];
    const rowsCount = Math.ceil(filialEntries.length / 2);
    const filCardH = 7 + rowsCount * 3.8 + 2;
    ensureSpace(filCardH + 3);

    doc.setFillColor(...bgSubtle);
    doc.setDrawColor(...borderLight);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, y, contentWidth, filCardH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...slate500);
    doc.text('UNIDADES / FILIAIS INCLUSAS NESTA PROPOSTA:', marginX + 3.5, y + 4.3);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...slate700);
    filialEntries.forEach((entry, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = col === 0 ? col1X : col2X;
      const ty = y + 8.3 + row * 3.8;
      const truncated = doc.splitTextToSize(entry, clientColW)[0] || entry;
      doc.text(truncated, tx, ty);
    });

    y += filCardH + 3.5;
  }

  // --- ITEMS TABLE ---
  const hideMens = totals.hideMensCol;
  const colQtdW = 11;
  const colLicW = 26;
  const colImpW = 26;
  const colMenW = hideMens ? 0 : 28;
  const colDescW = contentWidth - colQtdW - colLicW - colImpW - colMenW;

  const xDesc = marginX;
  const xQtdCenter = xDesc + colDescW + colQtdW / 2;
  const xLicRight = xDesc + colDescW + colQtdW + colLicW - 2;
  const xImpRight = xDesc + colDescW + colQtdW + colLicW + colImpW - 2;
  const xMenRight = pageWidth - marginX - 2;

  const drawTableHeader = () => {
    const headerH = 7;
    doc.setFillColor(...bgHeader);
    doc.rect(marginX, y, contentWidth, headerH, 'F');
    doc.setDrawColor(...borderLight);
    doc.setLineWidth(0.3);
    doc.line(marginX, y, pageWidth - marginX, y);
    doc.line(marginX, y + headerH, pageWidth - marginX, y + headerH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...slate900);
    const ty = y + 4.7;
    doc.text('Sistema / Solução', xDesc + 2.5, ty);
    doc.text('Qtd', xQtdCenter, ty, { align: 'center' });
    doc.text(totals.cob.labelColuna, xLicRight, ty, { align: 'right' });
    doc.text('Implantação', xImpRight, ty, { align: 'right' });
    if (!hideMens) {
      doc.text('Mensalidade', xMenRight, ty, { align: 'right' });
    }
    y += headerH;
  };

  ensureSpace(18);
  drawTableHeader();

  const itemsList = Array.isArray(proposta.itens) ? proposta.itens : [];
  for (let idx = 0; idx < itemsList.length; idx++) {
    const it = itemsList[idx];
    const qtd = it.quantidade || it.qtd || 1;
    const preco = it.precoUnitario ?? it.preco ?? 0;
    const impl = it.implantacao ?? 0;
    const mens = it.mensalidade ?? 0;
    const modulosDet = normalizeModulosList(it.modulosDetalhes || it.modulos || it.modulosInclusos);
    const hasModPrices = modulosDet.some((m) => m.preco > 0);

    const descMaxW = colDescW - 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    const titleLines: string[] = doc.splitTextToSize(String(it.nome || 'Sistema'), descMaxW);

    interface ModLineEntry {
      lines: string[];
      priceStr: string;
    }
    const pricedEntries: ModLineEntry[] = [];
    let unpricedLines: string[] = [];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);

    if (hasModPrices) {
      for (const m of modulosDet) {
        const mQtd = (m.quantidade || 1) * qtd;
        const mSub = m.preco * mQtd;
        const label = `• ${mQtd > 1 ? `${mQtd}x ` : ''}${m.nome}${m.descricao ? ` (${m.descricao})` : ''}`;
        const priceStr = mSub > 0 ? formatMoney(mSub) : '';
        const textW = priceStr ? descMaxW - 22 : descMaxW - 3;
        const wrapped = doc.splitTextToSize(label, textW);
        pricedEntries.push({ lines: wrapped, priceStr });
      }
    } else if (modulosDet.length > 0) {
      const modJoined = `Módulos: ${modulosDet.map((m) => m.nome).join(' • ')}`;
      unpricedLines = doc.splitTextToSize(modJoined, descMaxW);
    } else if (it.descricao) {
      unpricedLines = doc.splitTextToSize(String(it.descricao), descMaxW);
    }

    const titleH = titleLines.length * 3.8;
    const detailH = hasModPrices
      ? pricedEntries.reduce((acc, e) => acc + e.lines.length * 3.3 + 0.7, 1.5)
      : unpricedLines.length > 0
        ? unpricedLines.length * 3.3 + 1.2
        : 0;
    const rowH = Math.max(8, 3.2 + titleH + detailH + 2.2);

    // If a single item fits on a fresh page, move it cleanly; if it's taller than a page, render progressively
    if (y + rowH > maxY && rowH < maxY - marginTop - 15) {
      doc.addPage();
      y = marginTop;
      drawTableHeader();
    }

    const rowStartY = y;
    let curY = y + 4.2;

    // Item name
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(...slate900);
    doc.text(titleLines, xDesc + 2.5, curY);

    // Numeric columns aligned with item name
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...slate700);
    doc.text(String(qtd), xQtdCenter, curY, { align: 'center' });
    doc.setTextColor(...slate900);
    doc.text(formatMoney(preco * qtd), xLicRight, curY, { align: 'right' });
    doc.text(formatMoney(impl * qtd), xImpRight, curY, { align: 'right' });
    if (!hideMens) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...emeraldText);
      const mensText = it.tipoCobranca === 'venda' && mens === 0 ? '—' : `${formatMoney(mens * qtd)}/mês`;
      doc.text(mensText, xMenRight, curY, { align: 'right' });
    }

    curY += titleH + 0.8;

    // Modules or description
    if (hasModPrices && pricedEntries.length > 0) {
      const modBlockStartY = curY - 2.2;
      for (const entry of pricedEntries) {
        const entryH = entry.lines.length * 3.3 + 0.7;
        if (curY + entryH > maxY) {
          doc.addPage();
          y = marginTop;
          drawTableHeader();
          curY = y + 4;
        }
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.4);
        doc.setTextColor(...slate600);
        doc.text(entry.lines, xDesc + 4.5, curY);
        if (entry.priceStr) {
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(...slate900);
          doc.text(entry.priceStr, xDesc + colDescW - 2.5, curY, { align: 'right' });
        }
        curY += entryH;
      }
      // Subtle vertical guide line next to priced modules when on same page
      if (curY > modBlockStartY && curY - modBlockStartY < 180) {
        doc.setDrawColor(...borderLight);
        doc.setLineWidth(0.4);
        doc.line(xDesc + 3.1, modBlockStartY, xDesc + 3.1, curY - 2.2);
      }
    } else if (unpricedLines.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(...slate500);
      for (const line of unpricedLines) {
        if (curY + 3.6 > maxY) {
          doc.addPage();
          y = marginTop;
          drawTableHeader();
          curY = y + 4;
        }
        doc.text(line, xDesc + 2.5, curY);
        curY += 3.3;
      }
    }

    y = Math.max(rowStartY + 8, curY + 1.2);
    doc.setDrawColor(...borderLight);
    doc.setLineWidth(0.25);
    doc.line(marginX, y, pageWidth - marginX, y);
  }

  // --- TOTALS / FOOTER ROWS ---
  const drawSummaryRow = (
    bg: [number, number, number],
    borderTopColor: [number, number, number],
    borderTopWidth: number,
    height: number,
    renderFn: (textY: number) => void
  ) => {
    ensureSpace(height + 1);
    doc.setFillColor(...bg);
    doc.rect(marginX, y, contentWidth, height, 'F');
    doc.setDrawColor(...borderTopColor);
    doc.setLineWidth(borderTopWidth);
    doc.line(marginX, y, pageWidth - marginX, y);
    renderFn(y + height / 2 + 1.3);
    y += height;
  };

  // Subtotal row
  drawSummaryRow(bgSubtle, borderMed, 0.5, 7.5, (ty) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...slate600);
    doc.text('SUBTOTAL DA PROPOSTA:', xDesc + colDescW + colQtdW - 2, ty, { align: 'right' });

    doc.setFontSize(8.4);
    doc.setTextColor(...slate900);
    doc.text(formatMoney(totals.vLic), xLicRight, ty, { align: 'right' });
    doc.text(formatMoney(totals.vImp), xImpRight, ty, { align: 'right' });
    if (!hideMens) {
      doc.setTextColor(...emeraldText);
      doc.text(`${formatMoney(totals.vMen)}/mês`, xMenRight, ty, { align: 'right' });
    }
  });

  const amberBg: [number, number, number] = [255, 251, 235];
  const amberDark: [number, number, number] = [146, 64, 14];
  const emeraldBg: [number, number, number] = [236, 253, 245];
  const emeraldDark: [number, number, number] = [6, 95, 70];

  if (!totals.hasDedicatedDiscount && !totals.hasLegacyDiscount) {
    if (hideMens) {
      drawSummaryRow(emeraldBg, emeraldText, 0.55, 8.2, (ty) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(...emeraldDark);
        doc.text('TOTAL GERAL (VENDA + IMPLANTAÇÃO):', xDesc + colDescW + colQtdW - 2, ty, { align: 'right' });
        doc.setFontSize(9.2);
        doc.text(formatMoney(totals.vLic + totals.vImp), xImpRight, ty, { align: 'right' });
      });
    }
  } else {
    if (totals.dLicVal > 0) {
      drawSummaryRow(amberBg, borderLight, 0.25, 7.0, (ty) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.6);
        doc.setTextColor(...amberDark);
        const pct = totals.dLicPct ? ` [-${totals.dLicPct}%]` : '';
        doc.text(`Desconto Comercial (${totals.cob.labelLongo})${pct}:`, xDesc + colDescW + colQtdW - 2, ty, { align: 'right' });
        doc.text(`- ${formatMoney(totals.dLicVal)}`, xLicRight, ty, { align: 'right' });
        doc.setFont('helvetica', 'normal');
        doc.text(`Líquido: ${formatMoney(totals.finalLicLiquida)}`, hideMens ? xImpRight : xMenRight, ty, { align: 'right' });
      });
    }

    if (totals.dImpVal > 0) {
      drawSummaryRow(amberBg, borderLight, 0.25, 7.0, (ty) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.6);
        doc.setTextColor(...amberDark);
        const pct = totals.dImpPct ? ` [-${totals.dImpPct}%]` : '';
        doc.text(`Desconto Comercial (Implantação)${pct}:`, xDesc + colDescW + colQtdW - 2, ty, { align: 'right' });
        doc.text(`- ${formatMoney(totals.dImpVal)}`, xImpRight, ty, { align: 'right' });
        if (!hideMens) {
          doc.setFont('helvetica', 'normal');
          doc.text(`Líquido: ${formatMoney(totals.finalImpLiquida)}`, xMenRight, ty, { align: 'right' });
        }
      });
    }

    if (!hideMens && totals.dMenVal > 0) {
      drawSummaryRow(amberBg, borderLight, 0.25, 7.0, (ty) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.6);
        doc.setTextColor(...amberDark);
        const pct = totals.dMenPct ? ` [-${totals.dMenPct}%]` : '';
        doc.text(`Desconto Comercial (Mensalidade)${pct}:`, xDesc + colDescW + colQtdW - 2, ty, { align: 'right' });
        doc.setFont('helvetica', 'normal');
        doc.text(`Líquido: ${formatMoney(totals.finalMenLiquida)}/mês`, xImpRight, ty, { align: 'right' });
        doc.setFont('helvetica', 'bold');
        doc.text(`- ${formatMoney(totals.dMenVal)}/mês`, xMenRight, ty, { align: 'right' });
      });
    }

    if (totals.hasLegacyDiscount) {
      drawSummaryRow(amberBg, borderLight, 0.25, 7.0, (ty) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.6);
        doc.setTextColor(...amberDark);
        const pct = totals.legacyPct ? ` [-${totals.legacyPct}%]` : '';
        doc.text(`Desconto Comercial (${totals.aplicarEm})${pct}:`, xDesc + colDescW + colQtdW - 2, ty, { align: 'right' });
        const suffix = totals.aplicarEm === 'mensalidade' ? '/mês' : '';
        doc.text(`- ${formatMoney(totals.legacyVal)}${suffix}`, hideMens ? xImpRight : xMenRight, ty, { align: 'right' });
      });
    }

    drawSummaryRow(emeraldBg, emeraldText, 0.55, 8.2, (ty) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...emeraldDark);
      doc.text('TOTAL LÍQUIDO FINAL:', xDesc + colDescW + colQtdW - 2, ty, { align: 'right' });

      doc.setFontSize(8.8);
      const investLabel = hideMens
        ? `Total: ${formatMoney(totals.finalInvestimento)}`
        : `Investimento: ${formatMoney(totals.finalInvestimento)}`;
      doc.text(investLabel, xImpRight, ty, { align: 'right' });

      if (!hideMens) {
        doc.text(`${formatMoney(totals.finalMensalidade)}/mês`, xMenRight, ty, { align: 'right' });
      }
    });
  }

  y += 4;

  // --- CONDITIONS & TERMS SIDE BY SIDE ---
  const boxGap = 3.5;
  const halfBoxW = (contentWidth - boxGap) / 2;
  const condText = proposta.condicoesPagamento || 'Conforme alinhamento comercial.';
  const obsText = proposta.observacoes || 'Inclusos suporte técnico homologado e atualizações legais Linx / TOTVS.';

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  const condLines = doc.splitTextToSize(condText, halfBoxW - 6);
  const obsLines = doc.splitTextToSize(obsText, halfBoxW - 6);
  const condBoxH = Math.max(15, 7.5 + Math.max(condLines.length, obsLines.length) * 3.5 + 2.5);

  ensureSpace(condBoxH + 4);

  doc.setFillColor(...bgSubtle);
  doc.setDrawColor(...borderLight);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, y, halfBoxW, condBoxH, 1.8, 1.8, 'FD');
  doc.roundedRect(marginX + halfBoxW + boxGap, y, halfBoxW, condBoxH, 1.8, 1.8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...slate900);
  doc.text('Condições de Pagamento:', marginX + 3, y + 4.5);
  doc.text('Termos Comerciais, Suporte e Garantia:', marginX + halfBoxW + boxGap + 3, y + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...slate700);
  doc.text(condLines, marginX + 3, y + 8.5);
  doc.text(obsLines, marginX + halfBoxW + boxGap + 3, y + 8.5);

  y += condBoxH + 4;

  // --- ACCEPTANCE & SIGNATURES BLOCK (kept intact) ---
  const termoText =
    'Termo de Aceite: Declaramos expressamente estar cientes e de acordo com as especificações dos sistemas, quantidades de unidades/bombas, investimentos de implantação e valores de mensalidade descritos nesta proposta comercial, autorizando o faturamento e o agendamento da implantação.';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  const termoLines = doc.splitTextToSize(termoText, contentWidth - 11);
  const termoBoxH = termoLines.length * 3.3 + 4.5;
  const sigBlockH = 8 + 9 + termoBoxH + 13 + 22;

  ensureSpace(sigBlockH + 2);

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...borderMed);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, y, contentWidth, sigBlockH, 2, 2, 'FD');

  let sy = y + 5.2;

  // Title dot + heading
  doc.setFillColor(...emeraldText);
  doc.circle(marginX + 4.2, sy - 0.9, 0.9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...slate900);
  doc.text('OPÇÕES DE ASSINATURA & MODALIDADE DE ACEITE DO CLIENTE', marginX + 6.5, sy);
  sy += 3;

  // Checkboxes bar
  doc.setFillColor(...bgSubtle);
  doc.setDrawColor(...borderLight);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX + 3, sy, contentWidth - 6, 7.2, 1.2, 1.2, 'FD');

  // Checkbox 1
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...slate400);
  doc.rect(marginX + 5.5, sy + 2, 3.1, 3.1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...slate700);
  doc.text('Assinatura Digital', marginX + 10, sy + 4.5);
  doc.setFont('helvetica', 'normal');
  doc.text('(Gov.br, ZapSign, ClickSign, DocuSign)', marginX + 33.5, sy + 4.5);

  // Checkbox 2
  const cb2X = marginX + contentWidth / 2 + 2;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...slate400);
  doc.rect(cb2X, sy + 2, 3.1, 3.1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.text('Assinatura Física / Manuscrita', cb2X + 4.5, sy + 4.5);
  doc.setFont('helvetica', 'normal');
  doc.text('(Impressa e digitalizada)', cb2X + 43.5, sy + 4.5);

  sy += 9.5;

  // Termo de Aceite amber box
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(253, 230, 138);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX + 3, sy, contentWidth - 6, termoBoxH, 1.2, 1.2, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...slate600);
  doc.text(termoLines, marginX + 5.5, sy + 4.1);

  sy += termoBoxH + 4.2;

  // 3 Billing/Technical Contact Columns
  const thirdW = (contentWidth - 12) / 3;
  const f1X = marginX + 3;
  const f2X = f1X + thirdW + 3;
  const f3X = f2X + thirdW + 3;

  const drawSmallField = (fx: number, label: string, val: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...slate500);
    doc.text(label, fx, sy);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...slate900);
    const valLine = doc.splitTextToSize(val, thirdW)[0] || val;
    doc.text(valLine, fx, sy + 3.6);

    doc.setDrawColor(...borderMed);
    doc.setLineWidth(0.25);
    doc.line(fx, sy + 5.0, fx + thirdW, sy + 5.0);
  };

  drawSmallField(f1X, 'RESPONSÁVEL PELA IMPLANTAÇÃO / PISTA:', proposta.clienteNome || proposta.contato || '______________________');
  drawSmallField(f2X, 'E-MAIL ENVIO NF-E & BOLETOS:', proposta.clienteEmail || proposta.email || '______________________');
  drawSmallField(f3X, 'DATA DESEJADA PARA INÍCIO:', '____ / ____ / ________');

  sy += 14.5;

  // Two Signature Lines
  const sigW = (contentWidth - 22) / 2;
  const sigLeftX = marginX + 5;
  const sigRightX = marginX + contentWidth - 5 - sigW;

  doc.setDrawColor(...slate900);
  doc.setLineWidth(0.35);
  doc.line(sigLeftX, sy, sigLeftX + sigW, sy);
  doc.line(sigRightX, sy, sigRightX + sigW, sy);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...slate900);
  const leftSigName = doc.splitTextToSize(empresa.nomeFantasia || 'FERA SISTEMA DO BRASIL', sigW)[0] || '';
  const rightSigName = doc.splitTextToSize(clienteEmpresa, sigW)[0] || '';
  doc.text(leftSigName, sigLeftX + sigW / 2, sy + 3.8, { align: 'center' });
  doc.text(rightSigName, sigRightX + sigW / 2, sy + 3.8, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...slate600);
  doc.text(
    `CNPJ: ${empresa.cnpj || '00.000.000/0001-00'} • Consultor Comercial Autorizado`,
    sigLeftX + sigW / 2,
    sy + 7.2,
    { align: 'center' }
  );
  doc.text(
    `CNPJ: ${clienteCnpj || '___.___.___/____-__'} • Aceite do Cliente / Repr. Legal`,
    sigRightX + sigW / 2,
    sy + 7.2,
    { align: 'center' }
  );

  doc.setTextColor(...slate400);
  doc.text('Data: _____/_____/_________', sigLeftX + sigW / 2, sy + 10.6, { align: 'center' });
  doc.text('Nome Legível & CPF: ___________________________', sigRightX + sigW / 2, sy + 10.6, { align: 'center' });

  // Add subtle page numbering if multi-page
  const totalPages = doc.getNumberOfPages();
  if (totalPages > 1) {
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(...slate400);
      doc.text(
        `${proposta.numero || 'Proposta Comercial'} — Página ${p} de ${totalPages}`,
        pageWidth - marginX,
        pageHeight - 5,
        { align: 'right' }
      );
    }
  }

  const filename = buildProposalFilename(proposta);
  doc.save(filename);
  return filename;
}

/**
 * Monta um HTML limpo e isolado (sem Tailwind oklch nem layout do modal)
 * e dispara a impressão por um iframe oculto para evitar travamento no Salvar como PDF.
 */
export function printProposalDocument(proposta: Proposta, empresa: EmpresaConfig): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const totals = computeTotals(proposta);
      const emissaoStr = new Date(proposta.dataCriacao || proposta.criadoEm || Date.now()).toLocaleDateString('pt-BR');
      const validadeDias = proposta.validadeDias || 15;
      const clienteEmpresa = proposta.clienteEmpresa || proposta.empresa || '—';
      const clienteNome = (proposta.clienteNome || proposta.contato || '—').toUpperCase();
      const clienteCnpj = proposta.clienteCnpj || proposta.cnpj || '';
      const clienteCidade = (proposta.clienteCidade || proposta.cidade || '—').toUpperCase();
      const clienteTelefone = proposta.clienteTelefone || proposta.telefone || '—';
      const clienteEmail = proposta.clienteEmail || proposta.email || '—';
      const contactLine = buildEmpresaContactLine(empresa);
      const hideMens = totals.hideMensCol;

      const logoHtml =
        empresa.logo && getSafeImageFormat(empresa.logo)
          ? `<img src="${escapeHtml(empresa.logo)}" alt="Logo" class="brand-logo" />`
          : '';

      const filiaisHtml =
        proposta.replicarFiliais && proposta.filiais && proposta.filiais.length > 0
          ? `<div class="card filiais-card">
               <div class="label-xs">Unidades / Filiais Inclusas nesta Proposta:</div>
               <ul class="filiais-grid">
                 <li>• Matriz: ${escapeHtml(clienteCnpj || '00.000.000/0001-00')}</li>
                 ${proposta.filiais.map((f) => `<li>• ${escapeHtml(f.nome)}: ${escapeHtml(f.cnpj)}</li>`).join('')}
               </ul>
             </div>`
          : '';

      const itemsRowsHtml = (proposta.itens || [])
        .map((it: any) => {
          const qtd = it.quantidade || it.qtd || 1;
          const preco = it.precoUnitario ?? it.preco ?? 0;
          const impl = it.implantacao ?? 0;
          const mens = it.mensalidade ?? 0;
          const modulosDet = normalizeModulosList(it.modulosDetalhes || it.modulos || it.modulosInclusos);
          const hasModPrices = modulosDet.some((m) => m.preco > 0);

          let detailHtml = '';
          if (hasModPrices) {
            detailHtml = `<div class="mod-priced-list">
              ${modulosDet
                .map((m) => {
                  const mQtd = (m.quantidade || 1) * qtd;
                  const mSub = m.preco * mQtd;
                  return `<div class="mod-priced-row">
                    <span>• ${mQtd > 1 ? `${mQtd}x ` : ''}${escapeHtml(m.nome)}${m.descricao ? ` (${escapeHtml(m.descricao)})` : ''}</span>
                    ${mSub > 0 ? `<span class="mod-price">${escapeHtml(formatMoney(mSub))}</span>` : ''}
                  </div>`;
                })
                .join('')}
            </div>`;
          } else if (modulosDet.length > 0) {
            detailHtml = `<div class="mod-inline">Módulos: ${escapeHtml(modulosDet.map((m) => m.nome).join(' • '))}</div>`;
          } else if (it.descricao) {
            detailHtml = `<div class="mod-inline">${escapeHtml(it.descricao)}</div>`;
          }

          return `<tr>
            <td>
              <div class="item-name">${escapeHtml(it.nome)}</div>
              ${detailHtml}
            </td>
            <td class="text-center">${escapeHtml(qtd)}</td>
            <td class="text-right">${escapeHtml(formatMoney(preco * qtd))}</td>
            <td class="text-right">${escapeHtml(formatMoney(impl * qtd))}</td>
            ${
              !hideMens
                ? `<td class="text-right text-emerald bold">${
                    it.tipoCobranca === 'venda' && mens === 0 ? '—' : `${escapeHtml(formatMoney(mens * qtd))}/mês`
                  }</td>`
                : ''
            }
          </tr>`;
        })
        .join('');

      let discountRowsHtml = '';
      if (!totals.hasDedicatedDiscount && !totals.hasLegacyDiscount) {
        if (hideMens) {
          discountRowsHtml = `<tr class="total-row">
            <td colspan="2" class="text-right uppercase">Total Geral (Venda + Implantação):</td>
            <td colspan="2" class="text-right total-amount">${escapeHtml(formatMoney(totals.vLic + totals.vImp))}</td>
          </tr>`;
        }
      } else {
        if (totals.dLicVal > 0) {
          discountRowsHtml += `<tr class="discount-row">
            <td colspan="2" class="text-right bold">Desconto Comercial Especial (${escapeHtml(totals.cob.labelLongo)})${totals.dLicPct ? ` [ -${totals.dLicPct}% ]` : ''}:</td>
            <td class="text-right bold">- ${escapeHtml(formatMoney(totals.dLicVal))}</td>
            <td colspan="${hideMens ? 1 : 2}" class="text-right">Líquido ${escapeHtml(totals.cob.labelBase)}: ${escapeHtml(formatMoney(totals.finalLicLiquida))}</td>
          </tr>`;
        }
        if (totals.dImpVal > 0) {
          discountRowsHtml += `<tr class="discount-row">
            <td colspan="2" class="text-right bold">Desconto Comercial Especial (Serviços de Implantação)${totals.dImpPct ? ` [ -${totals.dImpPct}% ]` : ''}:</td>
            <td></td>
            <td class="text-right bold">- ${escapeHtml(formatMoney(totals.dImpVal))}</td>
            ${!hideMens ? `<td class="text-right">Líquido Implantação: ${escapeHtml(formatMoney(totals.finalImpLiquida))}</td>` : ''}
          </tr>`;
        }
        if (!hideMens && totals.dMenVal > 0) {
          discountRowsHtml += `<tr class="discount-row">
            <td colspan="2" class="text-right bold">Desconto Comercial Especial (Mensalidade Recorrente)${totals.dMenPct ? ` [ -${totals.dMenPct}% ]` : ''}:</td>
            <td colspan="2" class="text-right">Líquido Mensal: ${escapeHtml(formatMoney(totals.finalMenLiquida))}/mês</td>
            <td class="text-right bold">- ${escapeHtml(formatMoney(totals.dMenVal))}/mês</td>
          </tr>`;
        }
        if (totals.hasLegacyDiscount) {
          discountRowsHtml += `<tr class="discount-row">
            <td colspan="2" class="text-right bold">Desconto Comercial Especial (${escapeHtml(totals.aplicarEm)})${totals.legacyPct ? ` [ -${totals.legacyPct}% ]` : ''}:</td>
            <td colspan="${hideMens ? 2 : 3}" class="text-right bold">- ${escapeHtml(formatMoney(totals.legacyVal))}${totals.aplicarEm === 'mensalidade' ? '/mês' : ''}</td>
          </tr>`;
        }

        discountRowsHtml += `<tr class="total-row">
          <td colspan="2" class="text-right uppercase">Total Líquido Final:</td>
          <td colspan="2" class="text-right total-amount">${
            hideMens
              ? `Total (Venda + Implantação): ${escapeHtml(formatMoney(totals.finalInvestimento))}`
              : `Investimento Inicial: ${escapeHtml(formatMoney(totals.finalInvestimento))}`
          }</td>
          ${!hideMens ? `<td class="text-right total-amount">${escapeHtml(formatMoney(totals.finalMensalidade))}/mês</td>` : ''}
        </tr>`;
      }

      const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Proposta ${escapeHtml(proposta.numero)} - ${escapeHtml(clienteEmpresa)}</title>
  <style>
    @page { size: A4 portrait; margin: 8mm 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 10.5px;
      line-height: 1.38;
    }
    .doc-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding-bottom: 6px; }
    .brand-left { display: flex; align-items: flex-start; gap: 10px; }
    .brand-logo { max-height: 44px; max-width: 90px; object-fit: contain; }
    .brand-title { font-size: 17px; font-weight: 900; color: #047857; text-transform: uppercase; letter-spacing: -0.02em; margin: 0; line-height: 1.15; }
    .brand-sub { font-size: 10px; font-weight: 700; color: #334155; text-transform: uppercase; margin: 2px 0 0; }
    .brand-meta { font-size: 9.5px; color: #64748b; margin: 2px 0 0; }
    .prop-right { text-align: right; flex-shrink: 0; }
    .prop-num { font-size: 17px; font-weight: 900; color: #0f172a; line-height: 1.15; }
    .prop-date { font-size: 10px; color: #475569; margin-top: 2px; }
    .divider { height: 2px; background: #047857; width: 100%; margin: 6px 0 8px; }
    .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 9px 11px; margin-bottom: 8px; }
    .client-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .label-xs { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.04em; margin-bottom: 2px; }
    .client-name { font-size: 11.5px; font-weight: 900; color: #0f172a; text-transform: uppercase; }
    .client-sub { font-size: 10px; color: #475569; margin-top: 2px; }
    .filiais-grid { list-style: none; padding: 0; margin: 4px 0 0; display: grid; grid-template-columns: 1fr 1fr; gap: 3px 12px; font-size: 9.5px; color: #334155; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 8px; font-size: 10px; }
    thead tr { background: #f1f5f9; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; }
    th { padding: 6px 8px; text-align: left; font-weight: 700; color: #1e293b; font-size: 9.5px; }
    td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    .text-center { text-align: center; }
    .text-right { text-align: right; white-space: nowrap; }
    .text-emerald { color: #059669; }
    .bold { font-weight: 700; }
    .uppercase { text-transform: uppercase; }
    .item-name { font-weight: 700; color: #0f172a; font-size: 10.5px; }
    .mod-inline { font-size: 9px; color: #64748b; margin-top: 3px; line-height: 1.35; }
    .mod-priced-list { margin-top: 4px; padding-left: 6px; border-left: 2px solid #cbd5e1; }
    .mod-priced-row { display: flex; justify-content: space-between; gap: 8px; font-size: 9px; color: #475569; line-height: 1.35; margin-bottom: 1px; }
    .mod-price { font-weight: 600; color: #1e293b; white-space: nowrap; }
    .subtotal-row td { background: #f8fafc; border-top: 2px solid #cbd5e1; font-weight: 700; color: #0f172a; }
    .discount-row td { background: #fffbeb; color: #92400e; font-size: 9.5px; }
    .total-row td { background: #ecfdf5; border-top: 2px solid #059669; color: #064e3b; font-weight: 800; }
    .total-amount { font-size: 11px; color: #065f46; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px; }
    .info-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; font-size: 9.5px; }
    .info-box-title { font-weight: 700; color: #0f172a; margin-bottom: 3px; }
    .info-box p { margin: 0; color: #334155; }
    .sig-box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; background: #ffffff; break-inside: avoid; page-break-inside: avoid; }
    .sig-heading { font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #0f172a; display: flex; align-items: center; gap: 6px; margin: 0 0 6px; }
    .dot { width: 6px; height: 6px; border-radius: 999px; background: #059669; display: inline-block; }
    .check-bar { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px; padding: 6px 8px; margin-bottom: 7px; font-size: 9.5px; color: #334155; }
    .check-item { display: flex; align-items: center; gap: 6px; }
    .checkbox { width: 12px; height: 12px; border: 1px solid #94a3b8; border-radius: 2px; background: #ffffff; display: inline-block; flex-shrink: 0; }
    .termo-box { background: #fffbeb; border: 1px solid #fde68a; border-radius: 5px; padding: 6px 8px; font-size: 9px; color: #475569; margin-bottom: 8px; }
    .fields-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-bottom: 14px; }
    .field-item { border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }
    .field-label { font-size: 8.5px; font-weight: 700; text-transform: uppercase; color: #64748b; display: block; }
    .field-val { font-size: 9.5px; color: #1e293b; font-weight: 500; }
    .sig-lines { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; padding-top: 12px; text-align: center; }
    .sig-line { border-top: 1px solid #1e293b; padding-top: 4px; font-weight: 700; font-size: 9.5px; color: #0f172a; }
    .sig-sub { font-size: 8.5px; color: #475569; margin-top: 2px; }
    .sig-muted { font-size: 8.5px; color: #94a3b8; margin-top: 2px; }
  </style>
</head>
<body>
  <div class="doc-header">
    <div class="brand-left">
      ${logoHtml}
      <div>
        <h1 class="brand-title">${escapeHtml(empresa.nomeFantasia || 'FERA SISTEMA DO BRASIL — LINX/TOTVS')}</h1>
        <p class="brand-sub">${escapeHtml(empresa.razaoSocial || 'FERA SISTEMA DO BRASIL')}</p>
        <p class="brand-meta">${escapeHtml(contactLine)}</p>
      </div>
    </div>
    <div class="prop-right">
      <div class="prop-num">${escapeHtml(proposta.numero)}</div>
      <div class="prop-date">Emissão: ${escapeHtml(emissaoStr)}</div>
      <div class="prop-date">Validade: ${escapeHtml(validadeDias)} dias</div>
    </div>
  </div>
  <div class="divider"></div>

  <div class="card client-grid">
    <div>
      <div class="label-xs">Cliente / Posto:</div>
      <div class="client-name">${escapeHtml(clienteEmpresa)}</div>
      <div class="client-sub">A/C: ${escapeHtml(clienteNome)}</div>
      ${clienteCnpj ? `<div class="client-sub">CNPJ: ${escapeHtml(clienteCnpj)}</div>` : ''}
    </div>
    <div>
      <div class="label-xs">Contato &amp; Localidade:</div>
      <div class="client-sub bold">${escapeHtml(clienteCidade)}</div>
      <div class="client-sub">${escapeHtml(clienteTelefone)}</div>
      <div class="client-sub">${escapeHtml(clienteEmail)}</div>
    </div>
  </div>

  ${filiaisHtml}

  <table>
    <thead>
      <tr>
        <th>Sistema / Solução</th>
        <th class="text-center" style="width:44px">Qtd</th>
        <th class="text-right" style="width:92px">${escapeHtml(totals.cob.labelColuna)}</th>
        <th class="text-right" style="width:92px">Implantação</th>
        ${!hideMens ? '<th class="text-right" style="width:105px">Mensalidade</th>' : ''}
      </tr>
    </thead>
    <tbody>
      ${itemsRowsHtml}
    </tbody>
    <tfoot>
      <tr class="subtotal-row">
        <td colspan="2" class="text-right uppercase" style="color:#475569;font-size:9.5px">Subtotal da Proposta:</td>
        <td class="text-right">${escapeHtml(formatMoney(totals.vLic))}</td>
        <td class="text-right">${escapeHtml(formatMoney(totals.vImp))}</td>
        ${!hideMens ? `<td class="text-right text-emerald">${escapeHtml(formatMoney(totals.vMen))}/mês</td>` : ''}
      </tr>
      ${discountRowsHtml}
    </tfoot>
  </table>

  <div class="two-col">
    <div class="info-box">
      <div class="info-box-title">Condições de Pagamento:</div>
      <p>${escapeHtml(proposta.condicoesPagamento || 'Conforme alinhamento comercial.')}</p>
    </div>
    <div class="info-box">
      <div class="info-box-title">Termos Comerciais, Suporte e Garantia:</div>
      <p>${escapeHtml(proposta.observacoes || 'Inclusos suporte técnico homologado e atualizações legais Linx / TOTVS.')}</p>
    </div>
  </div>

  <div class="sig-box">
    <h4 class="sig-heading"><span class="dot"></span>Opções de Assinatura &amp; Modalidade de Aceite do Cliente</h4>
    <div class="check-bar">
      <div class="check-item"><span class="checkbox"></span><span><strong>Assinatura Digital</strong> (Gov.br, ZapSign, ClickSign, DocuSign)</span></div>
      <div class="check-item"><span class="checkbox"></span><span><strong>Assinatura Física / Manuscrita</strong> (Impressa e digitalizada)</span></div>
    </div>
    <div class="termo-box">
      <strong>Termo de Aceite:</strong> Declaramos expressamente estar cientes e de acordo com as especificações dos sistemas, quantidades de unidades/bombas, investimentos de implantação e valores de mensalidade descritos nesta proposta comercial, autorizando o faturamento e o agendamento da implantação.
    </div>
    <div class="fields-grid">
      <div class="field-item">
        <span class="field-label">Responsável pela Implantação / Pista:</span>
        <span class="field-val">${escapeHtml(proposta.clienteNome || proposta.contato || '______________________')}</span>
      </div>
      <div class="field-item">
        <span class="field-label">E-mail Envio NF-e &amp; Boletos:</span>
        <span class="field-val">${escapeHtml(proposta.clienteEmail || proposta.email || '______________________')}</span>
      </div>
      <div class="field-item">
        <span class="field-label">Data Desejada para Início:</span>
        <span class="field-val">____ / ____ / ________</span>
      </div>
    </div>
    <div class="sig-lines">
      <div>
        <div class="sig-line">${escapeHtml(empresa.nomeFantasia || 'FERA SISTEMA DO BRASIL')}</div>
        <div class="sig-sub">CNPJ: ${escapeHtml(empresa.cnpj || '00.000.000/0001-00')} • Consultor Comercial Autorizado</div>
        <div class="sig-muted">Data: _____/_____/_________</div>
      </div>
      <div>
        <div class="sig-line">${escapeHtml(clienteEmpresa)}</div>
        <div class="sig-sub">CNPJ: ${escapeHtml(clienteCnpj || '___.___.___/____-__')} • Aceite do Cliente / Repr. Legal</div>
        <div class="sig-muted">Nome Legível &amp; CPF: ___________________________</div>
      </div>
    </div>
  </div>
</body>
</html>`;

      // Remove any previous print iframe
      const existing = document.getElementById('fera-print-proposal-iframe');
      if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }

      const iframe = document.createElement('iframe');
      iframe.id = 'fera-print-proposal-iframe';
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';
      document.body.appendChild(iframe);

      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      };

      const win = iframe.contentWindow;
      const doc = iframe.contentDocument || win?.document;
      if (!win || !doc) {
        cleanup();
        reject(new Error('Não foi possível preparar o documento para impressão.'));
        return;
      }

      doc.open();
      doc.write(html);
      doc.close();

      let printed = false;
      const triggerPrint = () => {
        if (printed) return;
        printed = true;
        try {
          win.addEventListener('afterprint', () => {
            setTimeout(cleanup, 300);
          });
          win.focus();
          win.print();
          resolve();
          // Fallback cleanup after 60s in case browser does not fire afterprint
          setTimeout(cleanup, 60000);
        } catch (err) {
          cleanup();
          reject(err);
        }
      };

      // Wait briefly for iframe layout/logo to finish painting
      const imgs = Array.from(doc.images || []);
      if (imgs.length > 0 && imgs.some((img) => !img.complete)) {
        let settled = false;
        const onReady = () => {
          if (settled) return;
          settled = true;
          setTimeout(triggerPrint, 60);
        };
        Promise.all(
          imgs.map(
            (img) =>
              new Promise<void>((res) => {
                if (img.complete) return res();
                img.onload = () => res();
                img.onerror = () => res();
              })
          )
        ).then(onReady);
        setTimeout(onReady, 500);
      } else {
        setTimeout(triggerPrint, 60);
      }
    } catch (err) {
      reject(err);
    }
  });
}
