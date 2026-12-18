import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Suporte a proxy reverso (Hostinger LiteSpeed / Nginx / Cloud)
app.set('trust proxy', 1);

// Body parser
app.use(express.json({ limit: '50mb' }));

// Directory and data store paths
const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'crm_store.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial seed data generator
function getInitialStore() {
  const envUrl = process.env.VITE_SUPABASE_URL || '';
  const envKey = process.env.VITE_SUPABASE_ANON_KEY || '';

  return {
    lastUpdated: Date.now(),
    supabaseConfig: {
      url: envUrl,
      anonKey: envKey,
      enabled: Boolean(envUrl && envKey)
    },
    users: [],
    empresa: {
      razaoSocial: 'FERA SISTEMA DO BRASIL',
      nomeFantasia: 'FERA SISTEMA DO BRASIL — LINX/TOTVS',
      cnpj: '08.323.625/0001-04',
      inscricaoEstadual: '123.456.789.000',
      telefone: '(11) 98765-4321',
      email: 'comercial@ferasistemas.com.br',
      site: 'https://ferasistemas.com.br',
      endereco: 'Av. Paulista, 1000 - Bela Vista',
      cidade: 'São Paulo',
      uf: 'SP',
      cep: '01310-100',
      responsavel: 'Diretoria Comercial',
      slogan: 'Sistemas inteligentes para postos de combustíveis e conveniências',
      logo: ''
    },
    produtos: [
      {
        id: 'p-linx-autosystem',
        nome: 'Linx- TOTVS-Autosystem PRO + GLOUD',
        descricao: 'Suite em nuvem com Autosystem pro, emissão fiscal, TEF, conciliação e app gestor.',
        preco: 0,
        implantacao: 3000,
        mensalidade: 1340,
        categoria: 'ambos',
        icone: 'Layers',
        modulos: [
          { nome: 'Autosystem pro', preco: 0 },
          { nome: 'SNAST-POS', preco: 0 },
          { nome: 'NAFC-E MENSAL', preco: 0 },
          { nome: 'Equals', preco: 0 },
          { nome: 'QR code', preco: 0 },
          { nome: 'Linx-autosystem GLOUD (NUVEM)', preco: 0 },
          { nome: 'Gestor app', preco: 0 }
        ]
      },
      {
        id: 'p1',
        nome: 'Sistema PDV Posto',
        descricao: 'Ponto de venda completo para bombas, com integração de tanques, nota fiscal e controle de turno.',
        preco: 8900,
        implantacao: 2500,
        mensalidade: 350,
        categoria: 'posto',
        icone: 'CashRegister',
        modulos: [
          { nome: 'Frente de caixa', preco: 0 },
          { nome: 'Controle de bombas', preco: 500 },
          { nome: 'Nota fiscal (NFC-e / SAT)', preco: 0 },
          { nome: 'Controle de turno e sangria', preco: 0 },
          { nome: 'Relatórios gerenciais de venda', preco: 0 },
          { nome: 'Integração direta com tanques', preco: 400 }
        ]
      },
      {
        id: 'p2',
        nome: 'Gestão de Combustível',
        descricao: 'Controle de estoque de combustível, medição de tanques, alertas de reposição e conciliação.',
        preco: 6500,
        implantacao: 1800,
        mensalidade: 280,
        categoria: 'posto',
        icone: 'Fuel',
        modulos: [
          { nome: 'Estoque de combustível LMC', preco: 0 },
          { nome: 'Medição automática de tanques', preco: 600 },
          { nome: 'Alertas de reposição e estoque mínimo', preco: 0 },
          { nome: 'Conciliação de volume físico x contábil', preco: 300 },
          { nome: 'Entrada de cargas com nota eletrônica', preco: 0 },
          { nome: 'Controle de perdas e sobras térmicas', preco: 450 }
        ]
      },
      {
        id: 'p3',
        nome: 'PDV Conveniência',
        descricao: 'Sistema de frente de caixa para loja de conveniência com balança, código de barras e promoções.',
        preco: 4900,
        implantacao: 1200,
        mensalidade: 220,
        categoria: 'conveniencia',
        icone: 'Store',
        modulos: [
          { nome: 'Frente de caixa ágil', preco: 0 },
          { nome: 'Integração com balança checkout', preco: 250 },
          { nome: 'Promoções e combos automáticos', preco: 200 },
          { nome: 'Controle de estoque básico', preco: 0 },
          { nome: 'NFC-e com contingência offline', preco: 0 },
          { nome: 'Sangria, suprimento e fechamento cego', preco: 0 }
        ]
      },
      {
        id: 'p4',
        nome: 'Gestão de Estoque Avançado',
        descricao: 'Controle completo de estoque, compras, fornecedores, inventário com coletor e curva ABC para conveniência.',
        preco: 3200,
        implantacao: 800,
        mensalidade: 150,
        categoria: 'conveniencia',
        icone: 'Boxes',
        modulos: [
          { nome: 'Cadastro com tributação por NCM', preco: 0 },
          { nome: 'Sugestão de compra inteligente', preco: 350 },
          { nome: 'Inventário com leitor móvel', preco: 400 },
          { nome: 'Curva ABC de produtos e lucratividade', preco: 0 },
          { nome: 'Transferência entre postos da rede', preco: 300 }
        ]
      },
      {
        id: 'p5',
        nome: 'Suite Completa Posto + Loja',
        descricao: 'Pacote integrado: PDV posto + gestão de combustível + PDV conveniência + estoque unificado.',
        preco: 18900,
        implantacao: 4500,
        mensalidade: 690,
        categoria: 'ambos',
        icone: 'Layers',
        modulos: [
          { nome: 'PDV Posto Integrado', preco: 0 },
          { nome: 'Gestão de Combustível e LMC', preco: 0 },
          { nome: 'PDV Loja de Conveniência', preco: 0 },
          { nome: 'Gestão de Estoque e Compras', preco: 0 },
          { nome: 'Relatórios consolidados matriz/filiais', preco: 800 },
          { nome: 'Multi-empresa e retaguarda web', preco: 1000 }
        ]
      },
      {
        id: 'p6',
        nome: 'App Mobile Gestor',
        descricao: 'Aplicativo para o dono acompanhar faturamento, volume vendido e estoque em tempo real pelo celular.',
        preco: 1500,
        implantacao: 0,
        mensalidade: 99,
        categoria: 'ambos',
        icone: 'Smartphone',
        modulos: [
          { nome: 'Dashboard em tempo real', preco: 0 },
          { nome: 'Alertas de tanques e sangrias', preco: 0 },
          { nome: 'Preços de bomba e alteração remota', preco: 250 }
        ]
      },
      {
        id: 'p7',
        nome: 'Automação de Bombas (Concentrador)',
        descricao: 'Automação homologada para concentradores Wayne, Gilbarco, Laser, Companytec. Bloqueio e pré-determinação.',
        preco: 14500,
        implantacao: 4500,
        mensalidade: 450,
        categoria: 'posto',
        icone: 'Cpu',
        modulos: [
          { nome: 'Comunicação direta com concentrador', preco: 0 },
          { nome: 'Pré-determinação de abastecimento', preco: 500 },
          { nome: 'Captura automática de volume e valor', preco: 0 },
          { nome: 'Bloqueio de bombas após abastecer', preco: 400 },
          { nome: 'Identificação de frentista por tag RFID', preco: 600 }
        ]
      },
      {
        id: 'p8',
        nome: 'Medidor Automático de Tanques (ATG)',
        descricao: 'Sistema de medição ATG: nível milimétrico, volume compensado, temperatura, borra e alertas de vazamento.',
        preco: 9800,
        implantacao: 3200,
        mensalidade: 320,
        categoria: 'posto',
        icone: 'Gauge',
        modulos: [
          { nome: 'Nível e volume em tempo real', preco: 0 },
          { nome: 'Sensor de temperatura e densidade', preco: 300 },
          { nome: 'Detecção de água no fundo do tanque', preco: 350 },
          { nome: 'Alerta ambiental de vazamento', preco: 500 },
          { nome: 'Histórico de descargas de caminhão tanque', preco: 0 }
        ]
      }
    ],
    leads: [
      {
        id: 'lead-1',
        nome: 'Carlos Mendes',
        empresa: 'Posto Estrela do Sul',
        tipo: 'posto',
        telefone: '(11) 98765-4321',
        email: 'carlos@estreladosul.com.br',
        cidade: 'São Paulo / SP',
        cnpj: '12.345.678/0001-90',
        filiais: [
          { cnpj: '12.345.678/0002-71', nome: 'Posto Estrela do Sul - Filial Aeroporto' }
        ],
        bombas: '8 bombas',
        tamanhoLoja: '',
        origem: 'Indicação',
        status: 'proposta',
        valorEstimado: 23400,
        valorImplantacao: 6000,
        valorMensalidade: 890,
        observacoes: 'Interessado na automação completa + PDV de pista para 2 postos.',
        historico: [
          { data: new Date(Date.now() - 86400000 * 4).toISOString(), texto: 'Lead cadastrado no sistema' },
          { data: new Date(Date.now() - 86400000 * 2).toISOString(), texto: 'Visita técnica realizada no posto' },
          { data: new Date(Date.now() - 86400000).toISOString(), texto: 'Proposta PROP-2026-001 gerada com 2 unidades' }
        ],
        criadoEm: new Date(Date.now() - 86400000 * 4).toISOString()
      },
      {
        id: 'lead-2',
        nome: 'Ana Paula Rocha',
        empresa: 'Conveniência 24 Horas Centro',
        tipo: 'conveniencia',
        telefone: '(21) 99887-6655',
        email: 'ana@conv24h.com.br',
        cidade: 'Rio de Janeiro / RJ',
        cnpj: '98.765.432/0001-10',
        filiais: [],
        bombas: '',
        tamanhoLoja: '120m²',
        origem: 'Site',
        status: 'qualificado',
        valorEstimado: 8100,
        valorImplantacao: 2000,
        valorMensalidade: 370,
        observacoes: 'Precisa de PDV + controle de estoque com leitor de código de barras.',
        historico: [
          { data: new Date(Date.now() - 86400000 * 6).toISOString(), texto: 'Lead cadastrado via formulário' },
          { data: new Date(Date.now() - 86400000 * 3).toISOString(), texto: 'Qualificação aprovada pelo consultor' }
        ],
        criadoEm: new Date(Date.now() - 86400000 * 6).toISOString()
      },
      {
        id: 'lead-3',
        nome: 'Roberto Lima',
        empresa: 'Rede Postos Horizonte',
        tipo: 'ambos',
        telefone: '(31) 97777-1234',
        email: 'roberto@horizontepostos.com.br',
        cidade: 'Belo Horizonte / MG',
        cnpj: '11.222.333/0001-44',
        filiais: [
          { cnpj: '11.222.333/0002-25', nome: 'Posto Horizonte Contagem' },
          { cnpj: '11.222.333/0003-06', nome: 'Posto Horizonte Betim' }
        ],
        bombas: '18 bombas',
        tamanhoLoja: '3 lojas',
        origem: 'Feira / Evento',
        status: 'negociacao',
        valorEstimado: 56700,
        valorImplantacao: 13500,
        valorMensalidade: 2070,
        observacoes: 'Negociação com desconto para padronizar toda a rede de 3 postos com suite integrada.',
        historico: [
          { data: new Date(Date.now() - 86400000 * 10).toISOString(), texto: 'Contato inicial na feira de combustíveis' },
          { data: new Date(Date.now() - 86400000 * 5).toISOString(), texto: 'Demonstração do ERP e Automação' },
          { data: new Date(Date.now() - 86400000 * 1).toISOString(), texto: 'Em negociação de fechamento com a diretoria' }
        ],
        criadoEm: new Date(Date.now() - 86400000 * 10).toISOString()
      }
    ],
    clientes: [
      {
        id: 'cli-1',
        leadId: null,
        nome: 'Fernando Alves',
        empresa: 'Auto Posto Bandeira Branca',
        tipo: 'posto',
        telefone: '(19) 95555-0001',
        email: 'fernando@bandeirabranca.com.br',
        cidade: 'Campinas / SP',
        cnpj: '22.333.444/0001-55',
        bombas: '6 bombas',
        tamanhoLoja: '',
        status: 'ativo',
        sistemas: ['Sistema PDV Posto', 'Gestão de Combustível'],
        produtosIds: ['p1', 'p2'],
        modulos: ['Frente de caixa', 'Controle de bombas', 'LMC', 'Medição de tanques'],
        valorContrato: 15400,
        valorImplantacao: 4300,
        valorMensalidade: 630,
        dataFechamento: new Date(Date.now() - 86400000 * 60).toISOString(),
        observacoes: 'Cliente ativo em dia. Suporte técnico via WhatsApp.'
      },
      {
        id: 'cli-2',
        leadId: null,
        nome: 'Mariana Souza',
        empresa: 'Mini Mercado & Conveniência Express',
        tipo: 'conveniencia',
        telefone: '(19) 94444-3322',
        email: 'mariana@expresstore.com.br',
        cidade: 'Piracicaba / SP',
        cnpj: '33.444.555/0001-66',
        bombas: '',
        tamanhoLoja: '80m²',
        status: 'ativo',
        sistemas: ['PDV Conveniência', 'Gestão de Estoque Avançado'],
        produtosIds: ['p3', 'p4'],
        modulos: ['Frente de caixa', 'Balança', 'Controle de estoque'],
        valorContrato: 8100,
        valorImplantacao: 2000,
        valorMensalidade: 370,
        dataFechamento: new Date(Date.now() - 86400000 * 90).toISOString(),
        observacoes: 'Excelente relação. Sugerido App mobile para o gestor.'
      }
    ],
    deals: [
      {
        id: 'deal-lead-1',
        leadId: 'lead-1',
        titulo: 'Posto Estrela do Sul',
        contato: 'Carlos Mendes',
        valor: 23400,
        stage: 'proposta',
        tipo: 'posto',
        criadoEm: new Date(Date.now() - 86400000 * 4).toISOString()
      },
      {
        id: 'deal-lead-2',
        leadId: 'lead-2',
        titulo: 'Conveniência 24 Horas Centro',
        contato: 'Ana Paula Rocha',
        valor: 8100,
        stage: 'qualificado',
        tipo: 'conveniencia',
        criadoEm: new Date(Date.now() - 86400000 * 6).toISOString()
      },
      {
        id: 'deal-lead-3',
        leadId: 'lead-3',
        titulo: 'Rede Postos Horizonte',
        contato: 'Roberto Lima',
        valor: 56700,
        stage: 'negociacao',
        tipo: 'ambos',
        criadoEm: new Date(Date.now() - 86400000 * 10).toISOString()
      }
    ],
    propostas: [
      {
        id: 'prop-1',
        numero: 'PROP-2026-001',
        leadId: 'lead-1',
        empresa: 'Posto Estrela do Sul',
        clienteEmpresa: 'Posto Estrela do Sul',
        contato: 'Carlos Mendes',
        clienteNome: 'Carlos Mendes',
        telefone: '(11) 98765-4321',
        clienteTelefone: '(11) 98765-4321',
        email: 'carlos@estreladosul.com.br',
        clienteEmail: 'carlos@estreladosul.com.br',
        cnpj: '12.345.678/0001-90',
        clienteCnpj: '12.345.678/0001-90',
        cidade: 'São Paulo / SP',
        clienteCidade: 'São Paulo / SP',
        cnpjs: [
          { cnpj: '12.345.678/0001-90', nome: 'Matriz' },
          { cnpj: '12.345.678/0002-71', nome: 'Filial Aeroporto' }
        ],
        itens: [
          {
            produtoId: 'p7',
            nome: 'Automação de Bombas (Concentrador)',
            preco: 14500,
            precoUnitario: 14500,
            implantacao: 4500,
            mensalidade: 450,
            qtd: 1,
            quantidade: 1,
            modulos: [
              { nome: 'Comunicação direta com concentrador', preco: 0 },
              { nome: 'Pré-determinação de abastecimento', preco: 500 }
            ],
            modulosInclusos: ['Comunicação direta com concentrador', 'Pré-determinação de abastecimento']
          },
          {
            produtoId: 'p1',
            nome: 'Sistema PDV Posto',
            preco: 8900,
            precoUnitario: 8900,
            implantacao: 2500,
            mensalidade: 350,
            qtd: 1,
            quantidade: 1,
            modulos: [
              { nome: 'Frente de caixa', preco: 0 },
              { nome: 'Controle de bombas', preco: 500 }
            ],
            modulosInclusos: ['Frente de caixa', 'Controle de bombas']
          }
        ],
        desconto: 5,
        descontoImplantacao: 10,
        descontoMensalidade: 0,
        replicarFiliais: false,
        unidadesRede: 1,
        status: 'enviada',
        validade: new Date(Date.now() + 86400000 * 15).toISOString(),
        validadeDias: 15,
        condicoesPagamento: 'Entrada 50% + 50% na conclusão da implantação. Mensalidade dia 10.',
        observacoes: 'Instalação física com concentrador homologado e treinamento da equipe de pista e caixa.',
        valorTotalLicenca: 22230,
        valorTotalImplantacao: 7000,
        valorTotalMensalidade: 800,
        criadoEm: new Date(Date.now() - 86400000).toISOString(),
        dataCriacao: new Date(Date.now() - 86400000).toISOString()
      }
    ],
    visitas: [
      {
        id: 'vis-1',
        data: new Date(Date.now() - 86400000 * 2).toISOString(),
        tipoVisita: 'Visita presencial',
        empresa: 'Posto Boa Vista',
        contato: 'Roberto Lima',
        cnpj: '45.678.901/0001-23',
        telefone: '(11) 97777-6666',
        email: 'contato@postoboavista.com.br',
        cidade: 'Guarulhos / SP',
        endereco: 'Rodovia Presidente Dutra, km 220',
        lat: -23.4628,
        lng: -46.5333,
        tipo: 'posto',
        bombas: '8 bombas',
        tamanhoLoja: '',
        sistemaAtual: 'Sistema legado em DOS sem suporte',
        interesse: 'alto',
        produtosIds: ['p1', 'p7'],
        produtosNomes: ['Sistema PDV Posto', 'Automação de Bombas (Concentrador)'],
        resultado: 'Demonstrou alto interesse em trocar o sistema antigo pelo FERA. Solicitou visita com demonstração da automação.',
        observacoes: 'Posto com bandeira branca, 8 bicos de abastecimento.',
        leadId: null,
        clienteId: null,
        criadoEm: new Date(Date.now() - 86400000 * 2).toISOString()
      },
      {
        id: 'vis-2',
        data: new Date(Date.now() - 86400000 * 5).toISOString(),
        tipoVisita: 'Cold call no local',
        empresa: 'Auto Posto Central da Rodovia',
        contato: 'Fernanda Oliveira',
        telefone: '(11) 96666-5555',
        email: 'fernanda@postocentral.com.br',
        cidade: 'São Paulo / SP',
        endereco: 'Av. Marginal Tietê, 4500',
        lat: -23.5187,
        lng: -46.6234,
        tipo: 'ambos',
        bombas: '12 bombas',
        tamanhoLoja: '60m²',
        sistemaAtual: 'Planilha Excel e PDV avulso',
        interesse: 'medio',
        produtosIds: ['p5'],
        produtosNomes: ['Suite Completa Posto + Loja'],
        resultado: 'Proprietária pediu envio de apresentação e retorno na próxima semana.',
        observacoes: 'Grande fluxo de veículos de passeio e caminhões.',
        leadId: null,
        clienteId: null,
        criadoEm: new Date(Date.now() - 86400000 * 5).toISOString()
      }
    ],
    atividades: [
      {
        id: 'ativ-1',
        tipo: 'ligacao',
        titulo: 'Ligação de follow-up da proposta PROP-2026-001',
        descricao: 'Verificar se Carlos Mendes tirou dúvidas sobre os prazos de entrega do concentrador.',
        resultado: 'positivo',
        relacionado: 'Posto Estrela do Sul',
        leadId: 'lead-1',
        data: new Date(Date.now() + 86400000 * 1).toISOString(),
        concluida: false
      },
      {
        id: 'ativ-2',
        tipo: 'reuniao',
        titulo: 'Demonstração online da Suite Completa',
        descricao: 'Apresentar módulo de conveniência e controle de estoque para Ana Paula.',
        resultado: '',
        relacionado: 'Conveniência 24 Horas Centro',
        leadId: 'lead-2',
        data: new Date(Date.now() + 86400000 * 2).toISOString(),
        concluida: false
      },
      {
        id: 'ativ-3',
        tipo: 'whatsapp',
        titulo: 'Envio de catálogo em PDF para Posto Boa Vista',
        descricao: 'Enviar comparativo técnico do concentrador de bombas.',
        resultado: 'positivo',
        relacionado: 'Posto Boa Vista',
        data: new Date(Date.now() - 86400000).toISOString(),
        concluida: true
      }
    ]
  };
}

// Read database store from disk
function readStore(): any {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const initial = getInitialStore();
      fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf-8');
      return initial;
    }
    const content = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error('Erro ao ler data store:', error);
    return getInitialStore();
  }
}

// Write database store to disk
function writeStore(data: any): boolean {
  try {
    const tempFile = `${DATA_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempFile, DATA_FILE);
    return true;
  } catch (error) {
    console.error('Erro ao salvar data store:', error);
    return false;
  }
}

// ==========================================
// AUTHENTICATION, HASHING & SESSION SECURITY
// ==========================================

const SESSION_SECRET =
  (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length >= 6
      ? crypto.createHash('sha256').update(`fera-crm-session:${process.env.ADMIN_PASSCODE.trim()}`).digest('hex')
      : crypto.randomBytes(32).toString('hex'));

const SESSION_COOKIE_NAME = 'crm_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 horas
const revokedTokens = new Map<string, number>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

const LOGIN_MAX_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

interface AuthTokenPayload {
  uid: string;
  user: string;
  role: string;
  jti: string;
  iat: number;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: any;
  authPayload?: AuthTokenPayload;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash?: string): boolean {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.startsWith('scrypt:')) {
    return false;
  }
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifySecretString(candidate: string, expected: string): boolean {
  const hashA = crypto.createHash('sha256').update(candidate).digest();
  const hashB = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64').toString('utf8');
}

function signSessionToken(user: { id: string; user: string; role: string }): string {
  const now = Date.now();
  const payload: AuthTokenPayload = {
    uid: user.id,
    user: user.user,
    role: user.role,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + SESSION_TTL_MS
  };
  const headerPart = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadPart = base64UrlEncode(JSON.stringify(payload));
  const data = `${headerPart}.${payloadPart}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest();
  return `${data}.${base64UrlEncode(sig)}`;
}

function verifySessionToken(token: string): AuthTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, sigPart] = parts;
  const data = `${headerPart}.${payloadPart}`;
  try {
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', SESSION_SECRET).update(data).digest()
    );
    const sigBuf = Buffer.from(sigPart);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(base64UrlDecode(payloadPart)) as AuthTokenPayload;
    if (!payload?.uid || !payload?.jti || !payload?.exp) return null;
    if (payload.exp <= Date.now()) return null;
    if (revokedTokens.has(payload.jti)) return null;
    return payload;
  } catch {
    return null;
  }
}

function pruneSecurityMaps() {
  const now = Date.now();
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= now) revokedTokens.delete(jti);
  }
  for (const [ip, rec] of loginAttempts.entries()) {
    if (rec.resetAt <= now) loginAttempts.delete(ip);
  }
}

function getEnvAdminConfig() {
  const passcode = (process.env.ADMIN_PASSCODE || '').trim();
  const username = (process.env.ADMIN_USER || 'admin').trim().toLowerCase() || 'admin';
  return { passcode, username };
}

function sanitizeUser(u: any) {
  if (!u || typeof u !== 'object') return null;
  return {
    id: String(u.id || ''),
    nome: String(u.nome || u.user || ''),
    user: String(u.user || '').toLowerCase(),
    email: u.email ? String(u.email) : '',
    cargo: u.cargo ? String(u.cargo) : '',
    telefone: u.telefone ? String(u.telefone) : '',
    role: u.role || 'user',
    ativo: u.ativo !== false,
    permissoes: u.permissoes || undefined,
    criadoEm: u.criadoEm || undefined
  };
}

function migrateLegacyUsersInStore(store: any): any {
  if (!Array.isArray(store.users)) {
    store.users = [];
    return store;
  }
  let changed = false;
  store.users = store.users.map((u: any) => {
    if (!u || typeof u !== 'object') return u;
    const rawPass = typeof u.pass === 'string' && u.pass.trim()
      ? u.pass.trim()
      : typeof u.senha === 'string' && u.senha.trim()
        ? u.senha.trim()
        : '';
    if (!u.passwordHash && rawPass) {
      changed = true;
      const copy = { ...u, passwordHash: hashPassword(rawPass) };
      delete copy.pass;
      delete copy.senha;
      return copy;
    }
    if ('pass' in u || 'senha' in u) {
      changed = true;
      const copy = { ...u };
      delete copy.pass;
      delete copy.senha;
      return copy;
    }
    return u;
  });

  if (changed) {
    writeStore(store);
  }
  return store;
}

function hasConfiguredAdminInStore(store: any): boolean {
  if (!Array.isArray(store.users)) return false;
  return store.users.some(
    (u: any) =>
      u &&
      u.ativo !== false &&
      u.role === 'admin' &&
      typeof u.passwordHash === 'string' &&
      u.passwordHash.startsWith('scrypt:')
  );
}

function needsFirstRunSetup(store: any): boolean {
  const { passcode } = getEnvAdminConfig();
  if (passcode) return false;
  return !hasConfiguredAdminInStore(store);
}

function isHttpsRequest(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return req.secure || proto === 'https';
}

function setSessionCookie(req: Request, res: Response, token: string) {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
    secure ? 'SameSite=None' : 'SameSite=Lax'
  ];
  if (secure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response) {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    secure ? 'SameSite=None' : 'SameSite=Lax'
  ];
  if (secure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function parseCookieToken(req: Request): string | null {
  const raw = req.headers.cookie;
  if (!raw || typeof raw !== 'string') return null;
  const cookies = raw.split(';');
  for (const part of cookies) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    if (key === SESSION_COOKIE_NAME) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim()) || null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

function extractAuthToken(req: Request): { token: string | null; source: 'bearer' | 'cookie' | null } {
  const auth = req.headers.authorization;
  if (auth && typeof auth === 'string' && auth.startsWith('Bearer ')) {
    const t = auth.slice(7).trim();
    if (t) return { token: t, source: 'bearer' };
  }
  const cookieToken = parseCookieToken(req);
  if (cookieToken) return { token: cookieToken, source: 'cookie' };
  return { token: null, source: null };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const { token, source } = extractAuthToken(req);
  if (!token) {
    return res.status(401).json({ success: false, error: 'Autenticação necessária. Faça login para continuar.' });
  }

  // Proteção contra CSRF em requisições mutáveis autenticadas exclusivamente via cookie
  if (source === 'cookie' && !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) {
    if (req.headers['x-crm-client'] !== '1') {
      return res.status(403).json({ success: false, error: 'Cabeçalho de segurança ausente.' });
    }
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    return res.status(401).json({ success: false, error: 'Sessão inválida ou expirada. Faça login novamente.' });
  }

  const store = migrateLegacyUsersInStore(readStore());
  const { passcode, username } = getEnvAdminConfig();

  if (payload.uid === 'env-admin' && passcode) {
    req.authUser = {
      id: 'env-admin',
      nome: 'Administrador',
      user: username,
      role: 'admin',
      ativo: true
    };
    req.authPayload = payload;
    return next();
  }

  const found = (store.users || []).find((u: any) => u.id === payload.uid);
  if (!found || found.ativo === false) {
    return res.status(401).json({ success: false, error: 'Usuário inativo ou não encontrado.' });
  }

  req.authUser = found;
  req.authPayload = payload;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const role = req.authUser?.role;
  if (role !== 'admin' && role !== 'gerente') {
    return res.status(403).json({ success: false, error: 'Acesso restrito a administradores.' });
  }
  next();
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(ip: string): { allowed: boolean; retryMinutes?: number } {
  pruneSecurityMaps();
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || rec.resetAt <= now) {
    return { allowed: true };
  }
  if (rec.count >= LOGIN_MAX_ATTEMPTS) {
    const retryMinutes = Math.max(1, Math.ceil((rec.resetAt - now) / 60000));
    return { allowed: false, retryMinutes };
  }
  return { allowed: true };
}

function recordFailedLogin(ip: string) {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || rec.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    rec.count += 1;
    loginAttempts.set(ip, rec);
  }
}

function clearFailedLogins(ip: string) {
  loginAttempts.delete(ip);
}

// Ensure store is initialized and any legacy plaintext users are migrated to scrypt hashes
migrateLegacyUsersInStore(readStore());

// ==========================================
// API ROUTES
// ==========================================

// Healthcheck (public)
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Public auth status + non-sensitive branding for Login screen
app.get('/api/auth/status', (_req, res) => {
  const store = migrateLegacyUsersInStore(readStore());
  const { passcode } = getEnvAdminConfig();
  res.json({
    success: true,
    needsSetup: needsFirstRunSetup(store),
    hasEnvAdmin: Boolean(passcode),
    empresa: {
      nomeFantasia: store.empresa?.nomeFantasia || 'FERA SISTEMA DO BRASIL',
      slogan: store.empresa?.slogan || 'Sistemas para Postos e Conveniências',
      logo: store.empresa?.logo || ''
    }
  });
});

// One-time First-Run Admin Setup (locks permanently once claimed or if ADMIN_PASSCODE is set)
app.post('/api/auth/setup', (req, res) => {
  try {
    const store = migrateLegacyUsersInStore(readStore());
    if (!needsFirstRunSetup(store)) {
      return res.status(403).json({
        success: false,
        error: 'O administrador inicial já foi configurado. Faça login com suas credenciais.'
      });
    }

    const { nome, user, pass } = req.body || {};
    const cleanUser = String(user || 'admin').trim().toLowerCase();
    const cleanNome = String(nome || 'Administrador').trim();
    const rawPass = String(pass || '');

    if (!/^[a-z0-9._-]{3,40}$/.test(cleanUser)) {
      return res.status(400).json({
        success: false,
        error: 'O login deve ter entre 3 e 40 caracteres (letras, números, ponto, traço ou sublinhado).'
      });
    }
    if (rawPass.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'A senha do administrador deve ter pelo menos 6 caracteres.'
      });
    }

    const adminUser = {
      id: 'u_admin_' + crypto.randomBytes(4).toString('hex'),
      nome: cleanNome || 'Administrador',
      user: cleanUser,
      passwordHash: hashPassword(rawPass),
      role: 'admin',
      ativo: true,
      criadoEm: new Date().toISOString()
    };

    store.users = Array.isArray(store.users)
      ? [adminUser, ...store.users.filter((u: any) => u.user?.toLowerCase() !== cleanUser)]
      : [adminUser];
    store.lastUpdated = Date.now();

    if (!writeStore(store)) {
      return res.status(500).json({ success: false, error: 'Erro ao salvar credenciais no servidor.' });
    }

    const token = signSessionToken(adminUser);
    setSessionCookie(req, res, token);
    res.json({
      success: true,
      token,
      user: sanitizeUser(adminUser)
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Erro ao configurar administrador.' });
  }
});

// Login route (rate-limited, scrypt + timingSafeEqual)
app.post('/api/auth/login', (req, res) => {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      return res.status(429).json({
        success: false,
        error: `Muitas tentativas inválidas. Aguarde ${rate.retryMinutes} minuto(s) e tente novamente.`
      });
    }

    const { user, pass } = req.body || {};
    const cleanUser = String(user || '').trim().toLowerCase();
    const rawPass = String(pass || '');

    if (!cleanUser || !rawPass) {
      return res.status(400).json({ success: false, error: 'Informe usuário e senha.' });
    }

    const store = migrateLegacyUsersInStore(readStore());
    const { passcode, username } = getEnvAdminConfig();

    // process.env.ADMIN_PASSCODE sempre sobrescreve qualquer senha local para o usuário administrador configurado
    if (passcode && cleanUser === username) {
      if (verifySecretString(rawPass, passcode)) {
        clearFailedLogins(ip);
        const existingAdmin = (store.users || []).find(
          (u: any) => u.user?.toLowerCase() === cleanUser && u.role === 'admin'
        );
        const adminAccount = existingAdmin
          ? { ...existingAdmin, ativo: true }
          : { id: 'env-admin', nome: 'Administrador', user: username, role: 'admin', ativo: true };
        const token = signSessionToken(adminAccount);
        setSessionCookie(req, res, token);
        return res.json({
          success: true,
          token,
          user: sanitizeUser(adminAccount)
        });
      }
      recordFailedLogin(ip);
      return res.status(401).json({ success: false, error: 'Usuário ou senha incorretos.' });
    }

    const found = (store.users || []).find((u: any) => String(u.user || '').toLowerCase() === cleanUser);
    if (!found || !verifyPassword(rawPass, found.passwordHash)) {
      recordFailedLogin(ip);
      return res.status(401).json({ success: false, error: 'Usuário ou senha incorretos.' });
    }

    if (found.ativo === false) {
      return res.status(403).json({
        success: false,
        error: 'Este usuário está inativo/bloqueado. Entre em contato com o administrador.'
      });
    }

    clearFailedLogins(ip);
    const token = signSessionToken(found);
    setSessionCookie(req, res, token);
    res.json({
      success: true,
      token,
      user: sanitizeUser(found)
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Erro interno no login.' });
  }
});

// Logout route (revokes current session token & clears HttpOnly cookie)
app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.authPayload?.jti) {
    revokedTokens.set(req.authPayload.jti, req.authPayload.exp);
  }
  clearSessionCookie(req, res);
  res.json({ success: true });
});

// Current authenticated user info
app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ success: true, user: sanitizeUser(req.authUser) });
});

// Change own password
app.post('/api/auth/change-password', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const { oldPassword, newPassword } = req.body || {};
    const oldPass = String(oldPassword || '');
    const newPass = String(newPassword || '');

    if (newPass.length < 6) {
      return res.status(400).json({ success: false, error: 'A nova senha deve ter no mínimo 6 caracteres.' });
    }
    if (req.authUser?.id === 'env-admin') {
      return res.status(400).json({
        success: false,
        error: 'A senha do administrador está definida por variável de ambiente (ADMIN_PASSCODE).'
      });
    }

    const store = migrateLegacyUsersInStore(readStore());
    const idx = (store.users || []).findIndex((u: any) => u.id === req.authUser?.id);
    if (idx < 0) {
      return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
    }

    if (!verifyPassword(oldPass, store.users[idx].passwordHash)) {
      return res.status(401).json({ success: false, error: 'Senha atual incorreta.' });
    }

    store.users[idx].passwordHash = hashPassword(newPass);
    delete store.users[idx].pass;
    delete store.users[idx].senha;
    store.lastUpdated = Date.now();
    writeStore(store);

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Erro ao alterar senha.' });
  }
});

// List users (admin/gerente only, sanitized)
app.get('/api/auth/users', requireAuth, requireAdmin, (_req, res) => {
  const store = migrateLegacyUsersInStore(readStore());
  res.json({
    success: true,
    users: (store.users || []).map(sanitizeUser).filter(Boolean)
  });
});

// Create or update user (admin/gerente only, password hashed on server)
app.post('/api/auth/users', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const body = req.body || {};
    const cleanUser = String(body.user || '').trim().toLowerCase();
    const cleanNome = String(body.nome || cleanUser).trim();
    const rawPass = String(body.pass || body.senha || '').trim();
    const validRoles = ['admin', 'gerente', 'vendedor', 'operador', 'user'];
    const targetRole = validRoles.includes(body.role) ? body.role : 'vendedor';

    if (!/^[a-z0-9._-]{3,40}$/.test(cleanUser)) {
      return res.status(400).json({
        success: false,
        error: 'Login inválido. Use 3 a 40 caracteres (letras, números, ponto, traço ou sublinhado).'
      });
    }

    const store = migrateLegacyUsersInStore(readStore());
    const users = Array.isArray(store.users) ? [...store.users] : [];

    const duplicate = users.find((u: any) => u.user?.toLowerCase() === cleanUser && u.id !== body.id);
    if (duplicate) {
      return res.status(409).json({
        success: false,
        error: `O login "${cleanUser}" já está em uso por outro colaborador.`
      });
    }

    if (body.id) {
      const idx = users.findIndex((u: any) => u.id === body.id);
      if (idx < 0) {
        return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
      }
      if (rawPass && rawPass.length < 6) {
        return res.status(400).json({ success: false, error: 'A nova senha deve ter no mínimo 6 caracteres.' });
      }
      const existing = users[idx];
      users[idx] = {
        ...existing,
        nome: cleanNome,
        user: cleanUser,
        email: body.email !== undefined ? String(body.email).trim() : existing.email || '',
        cargo: body.cargo !== undefined ? String(body.cargo).trim() : existing.cargo || '',
        telefone: body.telefone !== undefined ? String(body.telefone).trim() : existing.telefone || '',
        role: targetRole,
        ativo: body.ativo !== undefined ? Boolean(body.ativo) : existing.ativo !== false,
        permissoes: body.permissoes ?? existing.permissoes,
        passwordHash: rawPass ? hashPassword(rawPass) : existing.passwordHash
      };
      delete users[idx].pass;
      delete users[idx].senha;
    } else {
      if (rawPass.length < 6) {
        return res.status(400).json({
          success: false,
          error: 'Informe uma senha com pelo menos 6 caracteres para o novo usuário.'
        });
      }
      users.push({
        id: 'u_' + crypto.randomBytes(6).toString('hex'),
        nome: cleanNome,
        user: cleanUser,
        passwordHash: hashPassword(rawPass),
        email: String(body.email || '').trim(),
        cargo: String(body.cargo || '').trim(),
        telefone: String(body.telefone || '').trim(),
        role: targetRole,
        ativo: body.ativo !== false,
        permissoes: body.permissoes,
        criadoEm: new Date().toISOString()
      });
    }

    store.users = users;
    store.lastUpdated = Date.now();
    if (!writeStore(store)) {
      return res.status(500).json({ success: false, error: 'Erro ao gravar usuário no servidor.' });
    }

    res.json({
      success: true,
      users: users.map(sanitizeUser).filter(Boolean)
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Erro ao salvar usuário.' });
  }
});

// Toggle user active status (admin/gerente only)
app.post('/api/auth/users/:id/toggle', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    if (req.authUser?.id === id) {
      return res.status(400).json({ success: false, error: 'Você não pode bloquear o seu próprio usuário.' });
    }

    const store = migrateLegacyUsersInStore(readStore());
    const users = Array.isArray(store.users) ? [...store.users] : [];
    const idx = users.findIndex((u: any) => u.id === id);
    if (idx < 0) {
      return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
    }

    const target = users[idx];
    const nextActive = target.ativo === false;
    if (!nextActive && target.role === 'admin') {
      const otherActiveAdmins = users.filter((u: any) => u.id !== id && u.role === 'admin' && u.ativo !== false);
      if (otherActiveAdmins.length === 0 && !getEnvAdminConfig().passcode) {
        return res.status(400).json({ success: false, error: 'É necessário manter ao menos um administrador ativo.' });
      }
    }

    users[idx] = { ...target, ativo: nextActive };
    store.users = users;
    store.lastUpdated = Date.now();
    writeStore(store);

    res.json({
      success: true,
      users: users.map(sanitizeUser).filter(Boolean)
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Erro ao alterar status do usuário.' });
  }
});

// Delete user (admin/gerente only)
app.delete('/api/auth/users/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    if (req.authUser?.id === id) {
      return res.status(400).json({ success: false, error: 'Você não pode excluir o usuário conectado.' });
    }

    const store = migrateLegacyUsersInStore(readStore());
    const users = Array.isArray(store.users) ? [...store.users] : [];
    const target = users.find((u: any) => u.id === id);
    if (!target) {
      return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
    }

    if (target.role === 'admin') {
      const otherActiveAdmins = users.filter((u: any) => u.id !== id && u.role === 'admin' && u.ativo !== false);
      if (otherActiveAdmins.length === 0 && !getEnvAdminConfig().passcode) {
        return res.status(400).json({ success: false, error: 'Não é possível remover o último administrador ativo.' });
      }
    }

    const remaining = users.filter((u: any) => u.id !== id);
    store.users = remaining;
    store.lastUpdated = Date.now();
    writeStore(store);

    res.json({
      success: true,
      users: remaining.map(sanitizeUser).filter(Boolean)
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Erro ao excluir usuário.' });
  }
});

// Get current state of CRM data (requires valid login; never exposes password hashes)
app.get('/api/crm/data', requireAuth, (req: AuthenticatedRequest, res) => {
  const store = migrateLegacyUsersInStore(readStore());
  const isAdmin = req.authUser?.role === 'admin' || req.authUser?.role === 'gerente';
  const safeData = {
    ...store,
    users: isAdmin ? (store.users || []).map(sanitizeUser).filter(Boolean) : []
  };
  res.json({
    success: true,
    data: safeData
  });
});

// Lightweight check for updates (requires valid login)
app.get('/api/crm/status', requireAuth, (_req, res) => {
  const store = readStore();
  res.json({
    success: true,
    lastUpdated: store.lastUpdated || 0,
    leadsCount: store.leads?.length || 0,
    clientesCount: store.clientes?.length || 0,
    propostasCount: store.propostas?.length || 0,
    visitasCount: store.visitas?.length || 0
  });
});

// Save updated state of CRM data (requires valid login; never allows overwriting users/credentials via generic sync)
app.post('/api/crm/data', requireAuth, (req, res) => {
  try {
    const incoming = req.body;
    if (!incoming || typeof incoming !== 'object') {
      return res.status(400).json({ success: false, error: 'Dados inválidos' });
    }

    const current = migrateLegacyUsersInStore(readStore());

    // Safeguard propostas: If server already has proposals and incoming sends empty array or undefined, preserve existing proposals
    let safePropostas = current.propostas || [];
    if (Array.isArray(incoming.propostas) && incoming.propostas.length > 0) {
      safePropostas = incoming.propostas;
    } else if (incoming.propostas && Array.isArray(incoming.propostas) && incoming.allowEmptyPropostas) {
      safePropostas = [];
    }

    // Never allow generic data sync to overwrite user credentials or Supabase config
    const { users: _ignoredUsers, supabaseConfig: _ignoredSupabase, ...safeIncoming } = incoming;

    const updated = {
      ...current,
      ...safeIncoming,
      users: current.users,
      supabaseConfig: current.supabaseConfig,
      propostas: safePropostas,
      lastUpdated: Date.now()
    };

    const saved = writeStore(updated);
    if (!saved) {
      return res.status(500).json({ success: false, error: 'Erro ao gravar no disco' });
    }

    res.json({
      success: true,
      lastUpdated: updated.lastUpdated
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Erro interno' });
  }
});

// Dedicated endpoint to save/update a single lead (and optional deal) immediately to disk
app.post('/api/crm/lead', requireAuth, (req, res) => {
  try {
    const { lead, deal } = req.body || {};
    if (!lead || typeof lead !== 'object' || !lead.id) {
      return res.status(400).json({ success: false, error: 'Lead inválido' });
    }

    const current = readStore();
    const leads = Array.isArray(current.leads) ? [...current.leads] : [];
    const idx = leads.findIndex((l: any) => l.id === lead.id);

    if (idx >= 0) {
      leads[idx] = { ...leads[idx], ...lead };
    } else {
      leads.unshift(lead);
    }
    current.leads = leads;

    if (deal && typeof deal === 'object' && deal.id) {
      const deals = Array.isArray(current.deals) ? [...current.deals] : [];
      const dIdx = deals.findIndex((d: any) => d.id === deal.id || (deal.leadId && d.leadId === deal.leadId));
      if (dIdx >= 0) {
        deals[dIdx] = { ...deals[dIdx], ...deal };
      } else {
        deals.unshift(deal);
      }
      current.deals = deals;
    }

    current.lastUpdated = Date.now();
    const saved = writeStore(current);
    if (!saved) {
      return res.status(500).json({ success: false, error: 'Erro ao gravar lead no disco' });
    }

    res.json({
      success: true,
      lead: idx >= 0 ? leads[idx] : lead,
      lastUpdated: current.lastUpdated
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Erro interno ao salvar lead' });
  }
});

// Dedicated endpoint to delete a lead immediately from disk
app.delete('/api/crm/lead/:id', requireAuth, (req, res) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) {
      return res.status(400).json({ success: false, error: 'ID inválido' });
    }

    const current = readStore();
    current.leads = Array.isArray(current.leads) ? current.leads.filter((l: any) => l.id !== id) : [];
    current.deals = Array.isArray(current.deals) ? current.deals.filter((d: any) => d.leadId !== id) : [];
    current.lastUpdated = Date.now();

    const saved = writeStore(current);
    if (!saved) {
      return res.status(500).json({ success: false, error: 'Erro ao remover lead do disco' });
    }

    res.json({
      success: true,
      lastUpdated: current.lastUpdated
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Erro interno ao remover lead' });
  }
});

// Dedicated endpoint to save/update a single proposta immediately and reliably to disk
app.post('/api/crm/proposta', requireAuth, (req, res) => {
  try {
    const { proposta } = req.body || {};
    if (!proposta || typeof proposta !== 'object' || !proposta.id) {
      return res.status(400).json({ success: false, error: 'Proposta inválida' });
    }

    const current = readStore();
    const propostas = Array.isArray(current.propostas) ? [...current.propostas] : [];
    const idx = propostas.findIndex((p: any) => p.id === proposta.id || (p.numero && p.numero === proposta.numero));

    if (idx >= 0) {
      propostas[idx] = { ...propostas[idx], ...proposta };
    } else {
      propostas.unshift(proposta);
    }

    current.propostas = propostas;
    current.lastUpdated = Date.now();

    const saved = writeStore(current);
    if (!saved) {
      return res.status(500).json({ success: false, error: 'Erro ao gravar proposta no disco' });
    }

    res.json({
      success: true,
      propostas: current.propostas,
      lastUpdated: current.lastUpdated
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Erro interno' });
  }
});

// Dedicated endpoint to delete a proposta immediately and reliably from disk
app.delete('/api/crm/proposta/:id', requireAuth, (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ success: false, error: 'ID inválido' });
    }

    const current = readStore();
    const propostas = Array.isArray(current.propostas) ? current.propostas.filter((p: any) => p.id !== id && p.numero !== id) : [];

    current.propostas = propostas;
    current.lastUpdated = Date.now();

    const saved = writeStore(current);
    if (!saved) {
      return res.status(500).json({ success: false, error: 'Erro ao deletar proposta do disco' });
    }

    res.json({
      success: true,
      propostas: current.propostas,
      lastUpdated: current.lastUpdated
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Erro interno' });
  }
});

// Dedicated endpoint to safely batch sync/merge propostas
app.post('/api/crm/propostas/batch', requireAuth, (req, res) => {
  try {
    const { propostas } = req.body || {};
    if (!Array.isArray(propostas)) {
      return res.status(400).json({ success: false, error: 'Lista de propostas inválida' });
    }

    const current = readStore();
    const existing = Array.isArray(current.propostas) ? [...current.propostas] : [];
    const map = new Map<string, any>();

    // Put current server proposals
    existing.forEach((p: any) => {
      const key = p.id || p.numero;
      if (key) map.set(key, p);
    });

    // Merge or overwrite with incoming
    propostas.forEach((p: any) => {
      const key = p.id || p.numero;
      if (key) map.set(key, { ...(map.get(key) || {}), ...p });
    });

    current.propostas = Array.from(map.values());
    current.lastUpdated = Date.now();

    const saved = writeStore(current);
    if (!saved) {
      return res.status(500).json({ success: false, error: 'Erro ao gravar propostas no disco' });
    }

    res.json({
      success: true,
      propostas: current.propostas,
      lastUpdated: current.lastUpdated
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Erro interno' });
  }
});

// Save shared Supabase credentials across all computers (admin only)
app.post('/api/crm/supabase-config', requireAuth, requireAdmin, (req, res) => {
  try {
    const { url, anonKey, enabled } = req.body || {};
    const current = readStore();
    current.supabaseConfig = {
      url: url || '',
      anonKey: anonKey || '',
      enabled: enabled !== undefined ? Boolean(enabled) : Boolean(url && anonKey)
    };
    current.lastUpdated = Date.now();
    writeStore(current);

    res.json({ success: true, supabaseConfig: current.supabaseConfig });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message });
  }
});

// Reset data to defaults (admin only; preserves user accounts)
app.post('/api/crm/reset', requireAuth, requireAdmin, (_req, res) => {
  try {
    const current = migrateLegacyUsersInStore(readStore());
    const initial = {
      ...getInitialStore(),
      users: current.users || []
    };
    writeStore(initial);
    res.json({
      success: true,
      data: {
        ...initial,
        users: (initial.users || []).map(sanitizeUser).filter(Boolean)
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message });
  }
});

// ==========================================
// CONSULTA DE CNPJ (BrasilAPI com fallback para ReceitaWS)
// ==========================================
app.get('/api/cnpj/:cnpj', requireAuth, async (req, res) => {
  const rawCnpj = Array.isArray(req.params.cnpj) ? req.params.cnpj[0] : (req.params.cnpj || '');
  const cleanCnpj = String(rawCnpj).replace(/\D/g, '');

  if (cleanCnpj.length !== 14) {
    return res.status(400).json({
      success: false,
      error: 'CNPJ inválido. Digite os 14 dígitos numéricos.'
    });
  }

  // Format CNPJ helper
  const formattedCnpj = cleanCnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');

  // Helper to format phone
  const formatPhone = (ddd?: string, tel?: string) => {
    if (!tel) return '';
    const cleanTel = (tel || '').replace(/\D/g, '');
    const cleanDdd = (ddd || '').replace(/\D/g, '');
    let full = cleanDdd ? `${cleanDdd}${cleanTel}` : cleanTel;
    if (full.length === 11) {
      return `(${full.slice(0, 2)}) ${full.slice(2, 7)}-${full.slice(7)}`;
    }
    if (full.length === 10) {
      return `(${full.slice(0, 2)}) ${full.slice(2, 6)}-${full.slice(6)}`;
    }
    return tel;
  };

  // Helper to detect business type
  const detectBusinessType = (text: string): 'posto' | 'conveniencia' | 'ambos' => {
    const s = text.toLowerCase();
    const hasPosto = /combust|posto|petro|abastec|gasolin|diesel|etanol|lubrific|bomba/i.test(s);
    const hasConv = /conveni|minimercad|mercearia|alimento|bebida|padaria|snack/i.test(s);
    if (hasPosto && hasConv) return 'ambos';
    if (hasConv) return 'conveniencia';
    return 'posto';
  };

  // 1. Try BrasilAPI
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cleanCnpj}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'FERA-CRM/1.0' }
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data: any = await response.json();
      const razaoSocial = data.razao_social || '';
      const nomeFantasia = data.nome_fantasia || '';
      const empresaNome = nomeFantasia && nomeFantasia.trim().length > 0 ? nomeFantasia : razaoSocial;

      const logradouro = data.logradouro || '';
      const numero = data.numero || 'S/N';
      const complemento = data.complemento ? ` (${data.complemento})` : '';
      const bairro = data.bairro ? ` - ${data.bairro}` : '';
      const municipio = data.municipio || '';
      const uf = data.uf || '';
      const cep = data.cep ? data.cep.replace(/^(\d{5})(\d{3})$/, '$1-$2') : '';

      const endereco = logradouro ? `${logradouro}, ${numero}${complemento}${bairro}` : '';
      const cidade = municipio && uf ? `${municipio} / ${uf}` : municipio || uf;

      // Detect phone
      let telefone = '';
      if (data.ddd_telefone_1) {
        telefone = formatPhone('', data.ddd_telefone_1);
      } else if (data.ddd_telefone_2) {
        telefone = formatPhone('', data.ddd_telefone_2);
      }

      // Detect primary contact name from QSA partners
      let contato = '';
      if (Array.isArray(data.qsa) && data.qsa.length > 0) {
        const principal = data.qsa.find((s: any) => /administrador|diretor|presidente|titular|socio-gerente/i.test(s.qualificacao_socio || '')) || data.qsa[0];
        if (principal?.nome_socio) {
          contato = principal.nome_socio.split(' ').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
        }
      }

      const allActivityText = `${razaoSocial} ${nomeFantasia} ${data.cnae_fiscal_descricao || ''} ${JSON.stringify(data.cnaes_secundarios || [])}`;
      const tipoSugerido = detectBusinessType(allActivityText);

      return res.json({
        success: true,
        source: 'BrasilAPI',
        data: {
          cnpj: formattedCnpj,
          cnpjLimpo: cleanCnpj,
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
          tipoSugerido,
          situacao: data.descricao_situacao_cadastral || 'ATIVA'
        }
      });
    }
  } catch (err) {
    // Continue to fallback
  }

  // 2. Fallback to ReceitaWS
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    const response = await fetch(`https://receitaws.com.br/v1/cnpj/${cleanCnpj}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'FERA-CRM/1.0' }
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data: any = await response.json();
      if (data.status !== 'ERROR') {
        const razaoSocial = data.nome || '';
        const nomeFantasia = data.fantasia || '';
        const empresaNome = nomeFantasia && nomeFantasia.trim().length > 0 ? nomeFantasia : razaoSocial;

        const logradouro = data.logradouro || '';
        const numero = data.numero || 'S/N';
        const complemento = data.complemento ? ` (${data.complemento})` : '';
        const bairro = data.bairro ? ` - ${data.bairro}` : '';
        const municipio = data.municipio || '';
        const uf = data.uf || '';
        const cep = data.cep || '';

        const endereco = logradouro ? `${logradouro}, ${numero}${complemento}${bairro}` : '';
        const cidade = municipio && uf ? `${municipio} / ${uf}` : municipio || uf;
        const telefone = data.telefone || '';

        let contato = '';
        if (Array.isArray(data.qsa) && data.qsa.length > 0) {
          contato = data.qsa[0].nome || '';
        }

        const atividadeDesc = Array.isArray(data.atividade_principal) && data.atividade_principal[0] ? data.atividade_principal[0].text : '';
        const allActivityText = `${razaoSocial} ${nomeFantasia} ${atividadeDesc}`;
        const tipoSugerido = detectBusinessType(allActivityText);

        return res.json({
          success: true,
          source: 'ReceitaWS',
          data: {
            cnpj: formattedCnpj,
            cnpjLimpo: cleanCnpj,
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
            atividadePrincipal: atividadeDesc,
            tipoSugerido,
            situacao: data.situacao || 'ATIVA'
          }
        });
      }
    }
  } catch (err) {
    // Both failed
  }

  return res.status(404).json({
    success: false,
    error: 'Empresa não encontrada para este CNPJ ou serviço da Receita indisponível momentaneamente.'
  });
});

// ==========================================
// VITE MIDDLEWARE & STATIC SERVING
// ==========================================
async function startServer() {
  const isBundledServer = process.argv[1]?.endsWith('.cjs') || process.argv[1]?.endsWith('server.js');
  const isProduction = process.env.NODE_ENV === 'production' || isBundledServer;

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const cwdDist = path.join(process.cwd(), 'dist');
    const distPath = fs.existsSync(path.join(cwdDist, 'index.html'))
      ? cwdDist
      : process.cwd();

    app.use(express.static(distPath, { maxAge: '7d', index: false }));
    app.get('*all', (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ success: false, error: 'Rota API não encontrada' });
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[CRM Server] Servidor ativo em http://0.0.0.0:${PORT} (${isProduction ? 'produção' : 'desenvolvimento'})`);
  });
}

startServer();
