import { getAuthHeaders } from './authToken';

export interface CnpjData {
  cnpj: string;
  cnpjLimpo: string;
  razaoSocial: string;
  nomeFantasia: string;
  empresa: string;
  telefone: string;
  email: string;
  endereco: string;
  logradouro: string;
  numero: string;
  bairro: string;
  cidade: string;
  municipio: string;
  uf: string;
  cep: string;
  contato: string;
  atividadePrincipal: string;
  tipoSugerido: 'posto' | 'conveniencia' | 'ambos';
  situacao: string;
}

/**
 * Formata string para máscara de CNPJ: 00.000.000/0000-00
 */
export function formatCnpj(value: string): string {
  const digits = (value || '').replace(/\D/g, '').slice(0, 14);
  if (!digits) return '';
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`;
}

function formatPhone(tel?: string): string {
  if (!tel) return '';
  const digits = tel.replace(/\D/g, '');
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return tel;
}

function detectBusinessType(text: string): 'posto' | 'conveniencia' | 'ambos' {
  const s = text.toLowerCase();
  const hasPosto = /combust|posto|petro|abastec|gasolin|diesel|etanol|lubrific|bomba/i.test(s);
  const hasConv = /conveni|minimercad|mercearia|alimento|bebida|padaria|snack/i.test(s);
  if (hasPosto && hasConv) return 'ambos';
  if (hasConv) return 'conveniencia';
  return 'posto';
}

/**
 * Consulta os dados da empresa via CNPJ na API local (Node.js)
 * com fallback automático direto para a BrasilAPI (funciona em hospedagem estática na Hostinger).
 */
export async function fetchCnpjData(rawCnpj: string): Promise<{ ok: boolean; data?: CnpjData; error?: string }> {
  const clean = (rawCnpj || '').replace(/\D/g, '');
  if (clean.length !== 14) {
    return { ok: false, error: 'O CNPJ deve conter 14 dígitos.' };
  }

  // 1. Tenta o backend Node.js (/api/cnpj/:cnpj)
  try {
    const res = await fetch(`/api/cnpj/${clean}`, {
      credentials: 'include',
      headers: getAuthHeaders()
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        return { ok: true, data: json.data };
      }
      if (res.status === 400 || res.status === 404) {
        // Se a rota existir e retornou 404 de CNPJ não encontrado (não erro de rota ausente), tenta fallback abaixo apenas se não tiver mensagem de negócio
        if (json.error && !json.error.includes('Rota API')) {
          return { ok: false, error: json.error };
        }
      }
    }
  } catch {
    // Segue para fallback direto no navegador (hospedagem estática)
  }

  // 2. Fallback direto no navegador via BrasilAPI (suporta CORS)
  try {
    const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${clean}`);
    if (!res.ok) {
      return { ok: false, error: 'Empresa não encontrada para este CNPJ.' };
    }
    const data: any = await res.json();
    const formattedCnpj = formatCnpj(clean);
    const razaoSocial = data.razao_social || '';
    const nomeFantasia = data.nome_fantasia || '';
    const empresaNome = nomeFantasia.trim() ? nomeFantasia : razaoSocial;

    const logradouro = data.logradouro || '';
    const numero = data.numero || 'S/N';
    const complemento = data.complemento ? ` (${data.complemento})` : '';
    const bairro = data.bairro ? ` - ${data.bairro}` : '';
    const municipio = data.municipio || '';
    const uf = data.uf || '';
    const cep = data.cep ? String(data.cep).replace(/^(\d{5})(\d{3})$/, '$1-$2') : '';
    const endereco = logradouro ? `${logradouro}, ${numero}${complemento}${bairro}` : '';
    const cidade = municipio && uf ? `${municipio} / ${uf}` : municipio || uf;
    const telefone = formatPhone(data.ddd_telefone_1 || data.ddd_telefone_2 || '');

    let contato = '';
    if (Array.isArray(data.qsa) && data.qsa.length > 0) {
      const principal =
        data.qsa.find((s: any) => /administrador|diretor|presidente|titular|socio-gerente/i.test(s.qualificacao_socio || '')) ||
        data.qsa[0];
      if (principal?.nome_socio) {
        contato = String(principal.nome_socio)
          .split(' ')
          .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' ');
      }
    }

    const allActivityText = `${razaoSocial} ${nomeFantasia} ${data.cnae_fiscal_descricao || ''} ${JSON.stringify(data.cnaes_secundarios || [])}`;

    return {
      ok: true,
      data: {
        cnpj: formattedCnpj,
        cnpjLimpo: clean,
        razaoSocial,
        nomeFantasia,
        empresa: empresaNome,
        telefone,
        email: (data.email || '').toLowerCase(),
        endereco,
        logradouro,
        numero,
        bairro: data.bairro || '',
        cidade,
        municipio,
        uf,
        cep,
        contato,
        atividadePrincipal: data.cnae_fiscal_descricao || '',
        tipoSugerido: detectBusinessType(allActivityText),
        situacao: data.descricao_situacao_cadastral || 'ATIVA',
      },
    };
  } catch {
    return { ok: false, error: 'Não foi possível conectar ao serviço de busca de CNPJ.' };
  }
}
