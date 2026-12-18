import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  Monitor,
  Smartphone,
  Share,
  PlusSquare,
  MoreVertical,
  X,
  CheckCircle2,
  Copy,
  Check
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useCrm } from '../context/CrmContext';

interface Props {
  variant?: 'topbar' | 'sidebar' | 'login';
}

type GuideTab = 'pc' | 'android' | 'ios';

export const PWAInstallButton: React.FC<Props> = ({ variant = 'topbar' }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } = usePWAInstall();
  const { addToast } = useCrm();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [activeTab, setActiveTab] = useState<GuideTab>(() => (isIOS ? 'ios' : isAndroid ? 'android' : 'pc'));
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Oculta o botão automaticamente quando já estiver rodando como App instalado
  if (isInstalled) {
    return null;
  }

  const openGuideForCurrentDevice = () => {
    setActiveTab(isIOS ? 'ios' : isAndroid ? 'android' : 'pc');
    setShowGuideModal(true);
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      const result = await install();
      if (result === 'accepted') {
        addToast('FERA CRM instalado com sucesso! Já está disponível na sua tela inicial.', 'success');
      } else if (result === 'unavailable') {
        openGuideForCurrentDevice();
      }
      return;
    }

    openGuideForCurrentDevice();
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      addToast('Link do sistema copiado! Abra no navegador para instalar.', 'success');
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      addToast('Não foi possível copiar o link automaticamente.', 'error');
    }
  };

  const renderTrigger = () => {
    if (variant === 'sidebar') {
      return (
        <button
          id="btn-sidebar-install-pwa"
          type="button"
          onClick={handleInstallClick}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#063563] hover:bg-[#0b4884] border border-sky-400/50 hover:border-sky-300 text-xs font-semibold text-white transition-all shadow-sm group cursor-pointer"
          title="Instalar o FERA CRM como aplicativo no PC ou no Celular"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Download className="w-4 h-4 text-emerald-300 shrink-0 group-hover:translate-y-0.5 transition-transform" />
            <span className="text-white truncate">Instalar no PC / Celular</span>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#001a34] text-emerald-300 border border-emerald-400/30 font-mono font-bold shrink-0">
            APP
          </span>
        </button>
      );
    }

    if (variant === 'login') {
      return (
        <button
          id="btn-login-install-pwa"
          type="button"
          onClick={handleInstallClick}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-[#063563] hover:bg-[#0b4884] border border-sky-400/40 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-emerald-300" />
          <span>Instalar App no PC ou Celular</span>
        </button>
      );
    }

    return (
      <button
        id="btn-topbar-install-pwa"
        type="button"
        onClick={handleInstallClick}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold bg-emerald-500/15 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/25 hover:border-emerald-300 hover:text-white transition-all cursor-pointer shadow-xs"
        title="Instalar o FERA CRM como aplicativo no PC ou Celular"
      >
        <Download className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
        <span className="hidden sm:inline text-white">Instalar App</span>
      </button>
    );
  };

  const modal = showGuideModal
    ? createPortal(
        <div
          onClick={() => setShowGuideModal(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#042d56] border border-[#1a548c] text-white shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-[#001c38] border-b border-[#0e3f6e]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                  <Download className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white leading-tight">
                    Instalar FERA CRM
                  </h3>
                  <p className="text-[11px] text-sky-200/80">
                    Use como aplicativo no Computador e no Celular
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-sky-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 text-xs">
              {isInstallable && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await install();
                    if (res === 'accepted') {
                      setShowGuideModal(false);
                      addToast('FERA CRM instalado com sucesso!', 'success');
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Instalar Agora com 1 Clique</span>
                </button>
              )}

              {isInIframe && !isInstallable && (
                <div className="p-3 rounded-xl bg-sky-950/70 border border-sky-400/30 space-y-2">
                  <p className="text-[11px] text-sky-100 leading-relaxed">
                    Para ativar a instalação direta com 1 clique, abra o sistema diretamente no navegador do seu PC ou celular (fora da pré-visualização).
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1d75d8] hover:bg-[#2589f5] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedUrl ? 'Link copiado!' : 'Copiar link do sistema'}</span>
                  </button>
                </div>
              )}

              {/* Device Selector Tabs */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#001a34] border border-[#0e3f6e]">
                <button
                  type="button"
                  onClick={() => setActiveTab('pc')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    activeTab === 'pc'
                      ? 'bg-[#1d75d8] text-white shadow-sm'
                      : 'text-sky-200/80 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>PC / Mac</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('android')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    activeTab === 'android'
                      ? 'bg-[#1d75d8] text-white shadow-sm'
                      : 'text-sky-200/80 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Android</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ios')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    activeTab === 'ios'
                      ? 'bg-[#1d75d8] text-white shadow-sm'
                      : 'text-sky-200/80 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>iPhone / iPad</span>
                </button>
              </div>

              {/* Instructions per Platform */}
              {activeTab === 'pc' && (
                <div className="space-y-2.5 p-3.5 rounded-xl bg-[#001a34]/90 border border-[#0e3f6e]">
                  <div className="font-bold text-white flex items-center gap-2">
                    <Monitor className="w-4 h-4 text-sky-300" />
                    <span>Google Chrome ou Microsoft Edge (Windows / Mac)</span>
                  </div>
                  <ol className="space-y-2 text-sky-100/90 list-decimal list-inside leading-relaxed">
                    <li>
                      Clique no ícone de <strong>Instalar</strong> (computador com seta para baixo) no lado direito da barra de endereço do navegador.
                    </li>
                    <li>
                      Ou abra o menu <strong>⋮</strong> (3 pontinhos) &rarr; <strong>Salvar e compartilhar</strong> &rarr; <strong>Instalar FERA CRM</strong>.
                    </li>
                    <li>
                      Confirme clicando em <strong>Instalar</strong>. Um atalho será criado na sua Área de Trabalho.
                    </li>
                  </ol>
                </div>
              )}

              {activeTab === 'android' && (
                <div className="space-y-2.5 p-3.5 rounded-xl bg-[#001a34]/90 border border-[#0e3f6e]">
                  <div className="font-bold text-white flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-300" />
                    <span>Android (Google Chrome)</span>
                  </div>
                  <ol className="space-y-2 text-sky-100/90 leading-relaxed">
                    <li className="flex items-start gap-1.5">
                      <span className="font-bold text-sky-300">1.</span>
                      <span>
                        Toque no menu <MoreVertical className="w-3.5 h-3.5 inline text-sky-300" /> (3 pontinhos) no canto superior direito do Chrome.
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="font-bold text-sky-300">2.</span>
                      <span>
                        Toque em <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="font-bold text-sky-300">3.</span>
                      <span>
                        Confirme tocando em <strong>Instalar</strong> para abrir em tela cheia como um app nativo.
                      </span>
                    </li>
                  </ol>
                </div>
              )}

              {activeTab === 'ios' && (
                <div className="space-y-2.5 p-3.5 rounded-xl bg-[#001a34]/90 border border-[#0e3f6e]">
                  <div className="font-bold text-white flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-sky-300" />
                    <span>iPhone e iPad (Safari)</span>
                  </div>
                  <ol className="space-y-2 text-sky-100/90 leading-relaxed">
                    <li className="flex items-start gap-1.5">
                      <span className="font-bold text-sky-300">1.</span>
                      <span>
                        Abra o sistema no navegador <strong>Safari</strong> e toque no botão{' '}
                        <strong>Compartilhar</strong>{' '}
                        <Share className="w-3.5 h-3.5 inline text-sky-300" /> na barra inferior.
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="font-bold text-sky-300">2.</span>
                      <span>
                        Role a lista para baixo e toque em{' '}
                        <strong>Adicionar à Tela de Início</strong>{' '}
                        <PlusSquare className="w-3.5 h-3.5 inline text-sky-300" />.
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="font-bold text-sky-300">3.</span>
                      <span>
                        Toque em <strong>Adicionar</strong> no canto superior direito.
                      </span>
                    </li>
                  </ol>
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="px-4 py-2 rounded-lg bg-[#001a34] hover:bg-[#063563] border border-[#12487a] text-white font-semibold transition-colors cursor-pointer"
                >
                  Entendi
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      {renderTrigger()}
      {modal}
    </>
  );
};
