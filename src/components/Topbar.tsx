import React, { useState } from 'react';
import { useCrm } from '../context/CrmContext';
import {
  Menu,
  Search,
  Plus,
  Database,
  UserPlus,
  MapPin,
  FileSignature,
  Building2,
  CalendarCheck,
  Package,
  RefreshCw,
  Cloud,
  HardDrive,
  Briefcase,
  Palette
} from 'lucide-react';
import { THEME_OPTIONS } from '../types/crm';
import { PWAInstallButton } from './PWAInstallButton';

interface Props {
  onToggleMobileMenu: () => void;
  onOpenSupabase: () => void;
  onNewAction: (actionType: 'lead' | 'visita' | 'proposta' | 'cliente' | 'atividade' | 'produto') => void;
  onOpenBackup: (tab?: 'backup' | 'planilhas') => void;
  onOpenTheme: () => void;
}

export const Topbar: React.FC<Props> = ({
  onToggleMobileMenu,
  onOpenSupabase,
  onNewAction,
  onOpenBackup,
  onOpenTheme
}) => {
  const { activePage, setActivePage, searchQuery, setSearchQuery, supabaseConfig, isServerConnected, isSyncing, refreshFromServer, theme } = useCrm();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const activeThemeOption = THEME_OPTIONS.find(o => o.id === theme);

  const getPageTitle = () => {
    switch (activePage) {
      case 'dashboard': return 'Painel de Vendas';
      case 'leads': return 'Leads & Prospectos';
      case 'visitas': return 'Postos Visitados & Prospecção';
      case 'clientes': return 'Clientes Ativos';
      case 'pipeline': return 'Funil de Vendas (Pipeline)';
      case 'produtos': return 'Catálogo de Sistemas & Módulos';
      case 'propostas': return 'Propostas Comerciais';
      case 'atividades': return 'Atividades & Follow-ups';
      case 'empresa': return 'Configuração da Empresa';
      default: return 'CRM';
    }
  };

  return (
    <header
      id="crm-topbar-main"
      className="crm-topbar-lightblue h-16 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 shadow-xs"
      style={{
        backgroundColor: '#002446',
        backgroundImage: 'linear-gradient(180deg, #002b54 0%, #002446 100%)',
        borderBottom: '1px solid #0e3f6e'
      }}
    >
      {/* Left side: Hamburger + Title */}
      <div className="flex items-center gap-3">
        <button
          id="btn-topbar-mobile-menu"
          onClick={onToggleMobileMenu}
          className="p-2 rounded-lg bg-[#001a34] border border-[#12487a] text-white hover:bg-[#053563] lg:hidden shadow-xs cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-sm sm:text-base font-bold text-white tracking-tight">
          {getPageTitle()}
        </h1>
      </div>

      {/* Right side: Search, Supabase quick button, New Action Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Search input */}
        <div className="relative hidden md:block w-56 lg:w-72">
          <Search className="w-4 h-4 text-sky-300/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="topbar-search-input"
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Buscar leads, postos, clientes..."
            className="w-full pl-9 pr-3 py-1.5 bg-[#001a34] border border-[#12487a] rounded-lg text-xs text-white placeholder-sky-200/50 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400/40 transition-colors shadow-xs"
          />
        </div>

        {/* Central Sync & Status Indicator */}
        <button
          id="btn-topbar-sync"
          onClick={() => refreshFromServer()}
          disabled={isSyncing}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer shadow-xs ${
            isServerConnected
              ? 'bg-[#001a34]/90 border-[#12487a] text-white hover:bg-[#053563] hover:border-sky-400/60'
              : 'bg-amber-500/15 border-amber-400/40 text-amber-200'
          }`}
          title={isServerConnected ? 'Dados sincronizados entre navegadores e computadores. Clique para forçar atualização.' : 'Conectando ao servidor central...'}
        >
          {isSyncing ? (
            <RefreshCw className="w-3.5 h-3.5 text-sky-300 animate-spin" />
          ) : (
            <Cloud className={`w-3.5 h-3.5 ${isServerConnected ? 'text-sky-300' : 'text-amber-400'}`} />
          )}
          <span className="hidden xl:inline text-[11px] text-white">
            {isSyncing ? 'Sincronizando...' : isServerConnected ? 'Compartilhado' : 'Reconectando...'}
          </span>
          <span className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-sky-400 animate-pulse' : isServerConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
        </button>

        {/* Install App (PC & Mobile PWA) Button */}
        <PWAInstallButton variant="topbar" />

        {/* Theme / Colors Button */}
        <button
          id="btn-topbar-colors"
          onClick={onOpenTheme}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold bg-[#001a34]/90 border-[#12487a] text-white hover:bg-[#053563] hover:border-sky-400/60 transition-all cursor-pointer shadow-xs"
          title={`Personalizar Cores do Layout (Atual: ${activeThemeOption?.name || 'Tema'})`}
        >
          <Palette className="w-3.5 h-3.5 text-sky-300" />
          <span className="hidden sm:inline text-white">Cores</span>
          <span
            className="w-2 h-2 rounded-full border border-white/40 shadow-xs shrink-0"
            style={{ backgroundColor: activeThemeOption?.primaryColor || '#1d75d8' }}
          />
        </button>

        {/* Empresa Hub Button */}
        <button
          id="btn-topbar-empresa"
          onClick={() => setActivePage('empresa')}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer shadow-xs ${
            activePage === 'empresa'
              ? 'bg-[#1d75d8] text-white border-sky-400/60 shadow-sm'
              : 'bg-[#001a34]/90 border-[#12487a] text-white hover:bg-[#053563] hover:border-sky-400/60'
          }`}
          title="Menu Empresa: Dados Cadastrais, Logomarca e Controle de Usuários"
        >
          <Briefcase className={`w-3.5 h-3.5 ${activePage === 'empresa' ? 'text-white' : 'text-sky-300'}`} />
          <span className="text-white">Empresa</span>
        </button>

        {/* Backup & Export Hub Button */}
        <button
          id="btn-topbar-backup"
          onClick={() => onOpenBackup('backup')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold bg-[#001a34]/90 border-[#12487a] text-white hover:bg-[#053563] hover:border-sky-400/60 transition-all cursor-pointer shadow-xs"
          title="Central de Backup e Exportação para Excel (CSV) e JSON"
        >
          <HardDrive className="w-3.5 h-3.5 text-sky-300" />
          <span className="hidden sm:inline text-white">Backup / Exportar</span>
        </button>

        {/* Supabase Hub Button */}
        <button
          id="btn-topbar-supabase"
          onClick={onOpenSupabase}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer shadow-xs ${
            supabaseConfig.enabled && supabaseConfig.url
              ? 'bg-[#06386b] border-sky-400/60 text-white hover:bg-[#0a4685]'
              : 'bg-[#001a34]/90 border-[#12487a] text-white hover:bg-[#053563] hover:border-sky-400/60'
          }`}
          title="Configuração e Publicação no Supabase"
        >
          <Database className="w-3.5 h-3.5 text-sky-300" />
          <span className="hidden sm:inline text-white">Supabase</span>
          {supabaseConfig.enabled && supabaseConfig.url && (
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          )}
        </button>

        {/* New Action Button with Dropdown */}
        <div className="relative">
          <button
            id="btn-topbar-novo-dropdown"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1d75d8] hover:bg-[#2589f5] text-white text-xs font-bold rounded-lg transition-colors shadow-sm cursor-pointer border border-sky-400/40"
          >
            <Plus className="w-4 h-4" />
            <span>Novo</span>
          </button>

          {dropdownOpen && (
            <>
              <div
                onClick={() => setDropdownOpen(false)}
                className="fixed inset-0 z-30"
              />
              <div className="absolute right-0 mt-2 w-48 bg-[#042d56] border border-[#1a548c] rounded-xl shadow-2xl py-1.5 z-40 text-xs text-white">
                <button
                  id="btn-topbar-novo-lead"
                  onClick={() => { onNewAction('lead'); setDropdownOpen(false); }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-[#0a4278] text-left transition-colors font-medium text-white"
                >
                  <UserPlus className="w-3.5 h-3.5 text-sky-300" />
                  <span>Novo Lead</span>
                </button>
                <button
                  id="btn-topbar-novo-visita"
                  onClick={() => { onNewAction('visita'); setDropdownOpen(false); }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-[#0a4278] text-left transition-colors font-medium text-white"
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>Nova Visita / Posto</span>
                </button>
                <button
                  id="btn-topbar-novo-proposta"
                  onClick={() => { onNewAction('proposta'); setDropdownOpen(false); }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-[#0a4278] text-left transition-colors font-medium text-white"
                >
                  <FileSignature className="w-3.5 h-3.5 text-sky-300" />
                  <span>Nova Proposta</span>
                </button>
                <button
                  id="btn-topbar-novo-cliente"
                  onClick={() => { onNewAction('cliente'); setDropdownOpen(false); }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-[#0a4278] text-left transition-colors font-medium text-white"
                >
                  <Building2 className="w-3.5 h-3.5 text-indigo-300" />
                  <span>Novo Cliente</span>
                </button>
                <button
                  id="btn-topbar-novo-atividade"
                  onClick={() => { onNewAction('atividade'); setDropdownOpen(false); }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-[#0a4278] text-left transition-colors font-medium text-white"
                >
                  <CalendarCheck className="w-3.5 h-3.5 text-purple-300" />
                  <span>Nova Atividade</span>
                </button>
                <div className="border-t border-[#12487a] my-1" />
                <button
                  id="btn-topbar-novo-produto"
                  onClick={() => { onNewAction('produto'); setDropdownOpen(false); }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-[#0a4278] text-left transition-colors font-medium text-white"
                >
                  <Package className="w-3.5 h-3.5 text-orange-400" />
                  <span>Novo Sistema</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
