import React, { useState } from 'react';
import { useCrm } from '../context/CrmContext';
import { Produto, TipoEstabelecimento, TipoCobranca, ModuloProduto } from '../types/crm';
import { CurrencyInput } from './CurrencyInput';
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  X,
  Fuel,
  Store,
  Building,
  Layers,
  Coins
} from 'lucide-react';

export const ProdutosView: React.FC = () => {
  const { produtos, addProduto, updateProduto, deleteProduto, addToast } = useCrm();

  const [filterTipo, setFilterTipo] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduto, setEditingProduto] = useState<Produto | null>(null);

  // Form State
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<TipoEstabelecimento>('posto');
  const [tipoCobranca, setTipoCobranca] = useState<TipoCobranca>('licenca');
  const [preco, setPreco] = useState<number>(0);
  const [implantacao, setImplantacao] = useState<number>(0);
  const [mensalidade, setMensalidade] = useState<number>(0);
  const [descricao, setDescricao] = useState('');
  const [modulos, setModulos] = useState<ModuloProduto[]>([]);

  // New module input
  const [modNome, setModNome] = useState('');
  const [modDesc, setModDesc] = useState('');
  const [modQtd, setModQtd] = useState<number>(1);
  const [modPreco, setModPreco] = useState<number>(0);

  const normalizeModulo = (m: any): ModuloProduto => {
    if (typeof m === 'string') {
      return { nome: m, descricao: '', preco: 0, quantidade: 1 };
    }
    return {
      nome: m?.nome || '',
      descricao: m?.descricao || '',
      preco: Number(m?.preco) || 0,
      quantidade: Number(m?.quantidade) > 0 ? Number(m.quantidade) : 1
    };
  };

  const totalModulos = modulos.reduce(
    (sum, m) => sum + (Number(m.preco) || 0) * (Number(m.quantidade) || 1),
    0
  );

  const formatMoney = (v: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
  };

  const openNewModal = () => {
    setEditingProduto(null);
    setNome('');
    setTipo('posto');
    setTipoCobranca('licenca');
    setPreco(0);
    setImplantacao(0);
    setMensalidade(0);
    setDescricao('');
    setModulos([]);
    setModNome('');
    setModDesc('');
    setModQtd(1);
    setModPreco(0);
    setIsModalOpen(true);
  };

  const openEditModal = (p: Produto) => {
    setEditingProduto(p);
    setNome(p.nome);
    setTipo(p.tipo || p.categoria || 'posto');
    setTipoCobranca(p.tipoCobranca || 'licenca');
    setPreco(p.preco);
    setImplantacao(p.implantacao);
    setMensalidade(p.mensalidade);
    setDescricao(p.descricao);
    setModulos((p.modulos || []).map(normalizeModulo));
    setModNome('');
    setModDesc('');
    setModQtd(1);
    setModPreco(0);
    setIsModalOpen(true);
  };

  const handleAddModulo = () => {
    if (!modNome.trim()) {
      addToast('Informe o nome do módulo/item.', 'error');
      return;
    }
    const novoItem: ModuloProduto = {
      nome: modNome.trim(),
      descricao: modDesc.trim(),
      quantidade: Number(modQtd) > 0 ? Number(modQtd) : 1,
      preco: Number(modPreco) || 0
    };
    setModulos(prev => [...prev, novoItem]);
    setModNome('');
    setModDesc('');
    setModQtd(1);
    setModPreco(0);
  };

  const handleUpdateModulo = (index: number, patch: Partial<ModuloProduto>) => {
    setModulos(prev => prev.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  };

  const handleRemoveModulo = (index: number) => {
    setModulos(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      addToast('Preencha o nome do sistema.', 'error');
      return;
    }

    const mensalidadeFinal = tipoCobranca === 'venda' ? 0 : (Number(mensalidade) || 0);

    if (editingProduto) {
      updateProduto(editingProduto.id, {
        nome: nome.trim(),
        tipo,
        categoria: tipo,
        tipoCobranca,
        preco: Number(preco) || 0,
        implantacao: Number(implantacao) || 0,
        mensalidade: mensalidadeFinal,
        descricao: descricao.trim(),
        modulos
      });
    } else {
      addProduto({
        nome: nome.trim(),
        tipo,
        categoria: tipo,
        tipoCobranca,
        preco: Number(preco) || 0,
        implantacao: Number(implantacao) || 0,
        mensalidade: mensalidadeFinal,
        descricao: descricao.trim(),
        modulos
      });
    }
    setIsModalOpen(false);
  };

  const filtered = produtos.filter(p => {
    if (filterTipo && p.tipo !== filterTipo) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-zinc-900 border border-zinc-800 p-3.5 rounded-xl">
        <div className="flex items-center gap-3">
          <select
            value={filterTipo}
            onChange={e => setFilterTipo(e.target.value)}
            className="px-2.5 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-[#3ecf8e]"
          >
            <option value="">Todos os Sistemas</option>
            <option value="posto">Postos de Combustíveis</option>
            <option value="conveniencia">Lojas de Conveniência</option>
            <option value="ambos">Integrados (Posto + Loja)</option>
          </select>
        </div>

        <button
          onClick={openNewModal}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#3ecf8e] hover:bg-[#34b27b] text-black text-xs font-semibold rounded-lg transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Cadastrar Sistema / Módulo</span>
        </button>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(p => (
          <div
            key={p.id}
            className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col justify-between hover:border-[#3ecf8e]/40 transition-all shadow-sm"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-950 border border-zinc-800 text-zinc-300">
                    {p.tipo === 'posto' && <Fuel className="w-3 h-3 text-amber-400" />}
                    {p.tipo === 'conveniencia' && <Store className="w-3 h-3 text-purple-400" />}
                    {p.tipo === 'ambos' && <Building className="w-3 h-3 text-blue-400" />}
                    <span>{p.tipo === 'posto' ? 'Posto' : p.tipo === 'conveniencia' ? 'Conveniência' : 'Integrado'}</span>
                  </span>
                  {p.tipoCobranca === 'venda' && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/15 border border-sky-400/40 text-sky-300">
                      Venda + Implantação
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEditModal(p)}
                    className="p-1 rounded text-zinc-400 hover:text-white transition-colors"
                    title="Editar"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Excluir sistema "${p.nome}"?`)) {
                        deleteProduto(p.id);
                      }
                    }}
                    className="p-1 rounded text-rose-400 hover:text-rose-300 transition-colors"
                    title="Excluir"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <h4 className="font-bold text-base text-zinc-100">{p.nome}</h4>
              <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{p.descricao}</p>

              {/* Modules list */}
              {p.modulos && p.modulos.length > 0 && (
                <div className="mt-3 pt-3 border-t border-zinc-800/80">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">
                    Itens / Módulos Inclusos ({p.modulos.length})
                  </span>
                  <div className="space-y-1">
                    {p.modulos.map((rawMod, idx) => {
                      const m = normalizeModulo(rawMod);
                      const qtdMod = m.quantidade || 1;
                      const subtotalMod = (m.preco || 0) * qtdMod;
                      return (
                        <div key={idx} className="flex items-start justify-between gap-2 text-xs text-zinc-200">
                          <div className="flex items-start gap-1.5 min-w-0">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#3ecf8e] shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <strong>
                                {qtdMod > 1 ? `${qtdMod}x ` : ''}
                                {m.nome}
                              </strong>
                              {m.descricao && <span className="text-[11px] text-zinc-400"> — {m.descricao}</span>}
                            </div>
                          </div>
                          {subtotalMod > 0 && (
                            <span className="text-[11px] font-semibold text-emerald-400 shrink-0 tabular-nums">
                              {formatMoney(subtotalMod)}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Pricing details */}
            {p.tipoCobranca === 'venda' ? (
              <div className="mt-4 pt-3 border-t border-zinc-800 grid grid-cols-2 gap-2 text-center bg-zinc-950 p-2.5 rounded-lg">
                <div>
                  <span className="text-[10px] text-zinc-400 block">Venda</span>
                  <strong className="text-xs text-emerald-400 font-bold">{formatMoney(p.preco)}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 block">Implantação</span>
                  <strong className="text-xs text-zinc-200">{formatMoney(p.implantacao)}</strong>
                </div>
              </div>
            ) : (
              <div className="mt-4 pt-3 border-t border-zinc-800 grid grid-cols-3 gap-2 text-center bg-zinc-950 p-2.5 rounded-lg">
                <div>
                  <span className="text-[10px] text-zinc-400 block">Licença</span>
                  <strong className="text-xs text-emerald-400 font-bold">{formatMoney(p.preco)}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 block">Implantação</span>
                  <strong className="text-xs text-zinc-200">{formatMoney(p.implantacao)}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 block">Mensalidade</span>
                  <strong className="text-xs text-[#3ecf8e] font-bold">{formatMoney(p.mensalidade)}</strong>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal: Cadastrar / Editar Produto */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-xs">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-950">
              <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                <Package className="w-4 h-4 text-[#3ecf8e]" />
                <span>{editingProduto ? 'Editar Sistema' : 'Novo Sistema no Catálogo'}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Nome do Sistema *</label>
                  <input
                    type="text"
                    required
                    value={nome}
                    onChange={e => setNome(e.target.value)}
                    placeholder="Ex: Linx Postos / AutoSystem"
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-[#3ecf8e]"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Tipo de Aplicação</label>
                  <select
                    value={tipo}
                    onChange={e => setTipo(e.target.value as TipoEstabelecimento)}
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-[#3ecf8e]"
                  >
                    <option value="posto">Posto de Combustível</option>
                    <option value="conveniencia">Loja de Conveniência</option>
                    <option value="ambos">Posto + Conveniência</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 font-semibold mb-1">Descrição Comercial</label>
                <textarea
                  rows={2}
                  value={descricao}
                  onChange={e => setDescricao(e.target.value)}
                  placeholder="Visão geral dos benefícios e abrangência da solução..."
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-[#3ecf8e]"
                />
              </div>

              {/* Modalidade Comercial */}
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1.5">Modalidade Comercial</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTipoCobranca('licenca')}
                      className={`px-3 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                        tipoCobranca === 'licenca'
                          ? 'bg-[#3ecf8e]/15 border-[#3ecf8e] text-white font-semibold'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="text-xs font-bold">Licença + Implantação + Mensalidade</div>
                      <div className="text-[10px] opacity-80">Para sistemas com licenciamento e recorrência</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTipoCobranca('venda');
                        setMensalidade(0);
                      }}
                      className={`px-3 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                        tipoCobranca === 'venda'
                          ? 'bg-[#3ecf8e]/15 border-[#3ecf8e] text-white font-semibold'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="text-xs font-bold">Venda + Implantação (sem licença)</div>
                      <div className="text-[10px] opacity-80">Para venda direta de pacote ou equipamentos</div>
                    </button>
                  </div>
                </div>

                <div className={`grid gap-3 ${tipoCobranca === 'venda' ? 'grid-cols-2' : 'grid-cols-3'}`}>
                  <div>
                    <label className="block text-zinc-400 font-semibold mb-1">
                      {tipoCobranca === 'venda' ? 'Valor de Venda (R$)' : 'Licença (R$)'}
                    </label>
                    <CurrencyInput
                      value={preco}
                      onChange={setPreco}
                      className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-[#3ecf8e]"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-400 font-semibold mb-1">Implantação (R$)</label>
                    <CurrencyInput
                      value={implantacao}
                      onChange={setImplantacao}
                      className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-[#3ecf8e]"
                    />
                  </div>

                  {tipoCobranca !== 'venda' && (
                    <div>
                      <label className="block text-zinc-400 font-semibold mb-1">Mensalidade (R$)</label>
                      <CurrencyInput
                        value={mensalidade}
                        onChange={setMensalidade}
                        className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-[#3ecf8e]"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Modulos / Itens Manager */}
              <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-zinc-100 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#3ecf8e]" />
                    <span>Itens / Módulos do Sistema ({modulos.length})</span>
                  </label>
                  {totalModulos > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-zinc-400">
                        Soma dos itens:{' '}
                        <strong className="text-emerald-400">{formatMoney(totalModulos)}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPreco(totalModulos);
                          addToast(
                            `Valor ${tipoCobranca === 'venda' ? 'de Venda' : 'da Licença'} atualizado para ${formatMoney(totalModulos)}.`,
                            'success'
                          );
                        }}
                        className="px-2 py-1 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[10px] font-semibold transition-colors cursor-pointer"
                      >
                        Aplicar no {tipoCobranca === 'venda' ? 'Valor de Venda' : 'Valor da Licença'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Form para adicionar novo item com valor */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={modNome}
                    onChange={e => setModNome(e.target.value)}
                    placeholder="Nome do Item / Módulo (Ex: Concentrador)"
                    className="sm:col-span-5 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-[#3ecf8e]"
                  />
                  <input
                    type="text"
                    value={modDesc}
                    onChange={e => setModDesc(e.target.value)}
                    placeholder="Descrição (opcional)"
                    className="sm:col-span-3 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-[#3ecf8e]"
                  />
                  <input
                    type="number"
                    min="1"
                    value={modQtd}
                    onChange={e => setModQtd(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    title="Quantidade"
                    placeholder="Qtd"
                    className="sm:col-span-1 px-2 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 text-center focus:outline-none focus:border-[#3ecf8e]"
                  />
                  <CurrencyInput
                    value={modPreco}
                    onChange={setModPreco}
                    placeholder="Valor (R$)"
                    className="sm:col-span-3 px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 text-right focus:outline-none focus:border-[#3ecf8e]"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddModulo}
                    className="px-3.5 py-1.5 bg-[#3ecf8e] hover:bg-[#34b27b] text-black font-semibold rounded-lg shrink-0 transition-colors shadow-sm cursor-pointer"
                  >
                    + Adicionar Item
                  </button>
                </div>

                {modulos.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {modulos.map((rawMod, idx) => {
                      const m = normalizeModulo(rawMod);
                      const qtdItem = m.quantidade || 1;
                      const subItem = (m.preco || 0) * qtdItem;
                      return (
                        <div
                          key={idx}
                          className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 p-2 rounded-lg bg-zinc-900 border border-zinc-800"
                        >
                          <div className="sm:col-span-5 min-w-0">
                            <input
                              type="text"
                              value={m.nome}
                              onChange={e => handleUpdateModulo(idx, { nome: e.target.value })}
                              placeholder="Nome do item"
                              className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 font-semibold text-xs focus:outline-none focus:border-[#3ecf8e]"
                            />
                            {m.descricao ? (
                              <div className="text-[10px] text-zinc-400 mt-0.5 truncate px-1">{m.descricao}</div>
                            ) : null}
                          </div>

                          <div className="sm:col-span-2 flex items-center gap-1">
                            <span className="text-[10px] text-zinc-400 shrink-0">Qtd:</span>
                            <input
                              type="number"
                              min="1"
                              value={qtdItem}
                              onChange={e =>
                                handleUpdateModulo(idx, {
                                  quantidade: Math.max(1, parseInt(e.target.value, 10) || 1)
                                })
                              }
                              className="w-full px-1.5 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 text-center text-xs focus:outline-none focus:border-[#3ecf8e]"
                            />
                          </div>

                          <div className="sm:col-span-3 flex items-center gap-1">
                            <span className="text-[10px] text-zinc-400 shrink-0">R$</span>
                            <CurrencyInput
                              value={m.preco || 0}
                              onChange={val => handleUpdateModulo(idx, { preco: val })}
                              placeholder="0,00"
                              className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 text-right text-xs focus:outline-none focus:border-[#3ecf8e]"
                            />
                          </div>

                          <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2">
                            <span className="text-[11px] font-bold text-emerald-400 tabular-nums truncate" title="Subtotal do item">
                              {subItem > 0 ? formatMoney(subItem) : 'Incluso'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveModulo(idx)}
                              className="text-rose-400 hover:text-rose-300 transition-colors shrink-0 p-1 cursor-pointer"
                              title="Remover item"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-zinc-700 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#3ecf8e] hover:bg-[#34b27b] text-black font-semibold shadow-sm transition-colors"
                >
                  Salvar Sistema
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
