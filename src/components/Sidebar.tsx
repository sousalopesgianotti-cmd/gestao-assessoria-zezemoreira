'use client';

import React from 'react';
import Image from 'next/image';
import { 
  Users, 
  CreditCard, 
  TrendingDown, 
  PieChart, 
  MessageSquare, 
  Activity,
  ShieldCheck,
  Smartphone,
  ChevronRight,
  Settings,
  KeyRound,
  LogOut,
  CalendarDays,
  Waves,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Cloud,
  CloudOff,
  UploadCloud,
  RefreshCw
} from 'lucide-react';
import { PixConfig } from '@/types';
import { usePrivacy } from '@/context/PrivacyContext';
import { useTheme } from '@/context/ThemeContext';

export type TabType = 'dashboard' | 'atletas' | 'treinos' | 'mensalidades' | 'despesas' | 'fechamento' | 'whatsapp';

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  totalAtletas: number;
  totalTreinos?: number;
  totalAtrasadas: number;
  whatsAppConectado: boolean;
  pixConfig?: PixConfig;
  onOpenPixConfig?: () => void;
  onOpenAlterarCredenciais?: () => void;
  onLogout?: () => void;
  usuarioNome?: string;
  usuarioEmail?: string;
  nuvemConectada?: boolean;
  publicandoNuvem?: boolean;
  onPublicarNuvem?: () => void;
}

export function Sidebar({ 
  activeTab, 
  setActiveTab, 
  totalAtletas, 
  totalTreinos,
  totalAtrasadas, 
  whatsAppConectado,
  pixConfig,
  onOpenPixConfig,
  onOpenAlterarCredenciais,
  onLogout,
  usuarioNome,
  usuarioEmail,
  nuvemConectada = false,
  publicandoNuvem = false,
  onPublicarNuvem
}: SidebarProps) {
  const { ocultarValores, toggleOcultarValores } = usePrivacy();
  const { isDark, toggleTheme } = useTheme();

  const menuItems: Array<{
    id: TabType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    badgeColor?: string;
  }> = [
    { id: 'dashboard', label: 'Painel Geral', icon: Activity },
    { id: 'atletas', label: 'Atletas', icon: Users, badge: totalAtletas, badgeColor: 'bg-emerald-100 text-emerald-800' },
    { 
      id: 'treinos', 
      label: 'Calendário de Treinos', 
      icon: CalendarDays, 
      badge: totalTreinos ? `${totalTreinos}` : undefined,
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
    },
    { 
      id: 'mensalidades', 
      label: 'Mensalidades & Cobrança', 
      icon: CreditCard, 
      badge: totalAtrasadas > 0 ? `${totalAtrasadas} pend.` : undefined,
      badgeColor: 'bg-amber-100 text-amber-800'
    },
    { id: 'despesas', label: 'Despesas & Gastos', icon: TrendingDown },
    { id: 'fechamento', label: 'Fechamento Mensal', icon: PieChart },
    { 
      id: 'whatsapp', 
      label: 'Conexão WhatsApp', 
      icon: MessageSquare,
      badge: whatsAppConectado ? 'Ativo' : 'Offline',
      badgeColor: whatsAppConectado ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
    },
  ];

  return (
    <aside className="w-[276px] bg-slate-900 text-slate-100 flex flex-col shrink-0 h-screen sticky top-0 border-r border-slate-800 shadow-xl justify-between overflow-hidden">
      {/* Brand Header */}
      <div className="px-4 py-2.5 border-b border-slate-800/80 shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 rounded-xl overflow-hidden bg-slate-950 border border-slate-700 shadow-lg shadow-emerald-900/30 shrink-0">
            <Image
              src="/images/touca_zeze_moreira.jpg"
              alt="Team Zezé Moreira"
              fill
              className="object-cover object-center scale-110"
            />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-wide text-white leading-tight">
              ZEZÉ MOREIRA
            </h1>
            <p className="text-[10px] text-emerald-400 font-semibold tracking-wider uppercase">
              Assessoria Esportiva
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 min-h-0 px-3 py-1.5 space-y-0.5 overflow-y-auto">
        <div className="pb-1.5 mb-1 border-b border-slate-800/80 space-y-1">
          <button
            type="button"
            onClick={toggleOcultarValores}
            title={ocultarValores ? 'Mostrar valores financeiros nesta sessão' : 'Ocultar todos os valores financeiros'}
            className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
              ocultarValores
                ? 'bg-slate-800/80 text-slate-200 border-slate-700/80 hover:bg-slate-800 hover:border-emerald-500/40'
                : 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40 hover:bg-emerald-950'
            }`}
          >
            <div className="flex items-center gap-2">
              {ocultarValores ? <EyeOff className="w-3.5 h-3.5 text-amber-400" /> : <Eye className="w-3.5 h-3.5 text-emerald-400" />}
              <span>{ocultarValores ? 'Valores Ocultos' : 'Valores Visíveis'}</span>
            </div>
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
              ocultarValores ? 'bg-slate-700 text-slate-300' : 'bg-emerald-500/20 text-emerald-300'
            }`}>
              {ocultarValores ? 'Mostrar' : 'Ocultar'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Alternar para Modo Claro' : 'Alternar para Modo Escuro'}
            className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
              isDark
                ? 'bg-slate-800/90 text-amber-200 border-amber-500/30 hover:bg-slate-800'
                : 'bg-slate-800/60 text-slate-200 border-slate-700/80 hover:bg-slate-800 hover:border-cyan-500/40'
            }`}
          >
            <div className="flex items-center gap-2">
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5 text-cyan-300" />}
              <span>{isDark ? 'Modo Escuro' : 'Modo Claro'}</span>
            </div>
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
              isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-700 text-slate-300'
            }`}>
              {isDark ? 'Claro' : 'Escuro'}
            </span>
          </button>
        </div>

        <p className="px-3 py-0.5 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
          Módulos de Gestão
        </p>

        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all group ${
                isActive
                  ? 'bg-emerald-600 text-white font-semibold shadow-md shadow-emerald-950/40'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {item.badge !== undefined && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${item.badgeColor || 'bg-slate-800 text-slate-300'}`}>
                    {item.badge}
                  </span>
                )}
                {isActive && <ChevronRight className="w-3.5 h-3.5 text-emerald-200 shrink-0" />}
              </div>
            </button>
          );
        })}
      </nav>

      {/* WhatsApp Quick Status & Pix */}
      <div className="p-2 mx-3 mb-1.5 bg-slate-800/70 rounded-xl border border-slate-700/60 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-200 font-semibold whitespace-nowrap min-w-0">
            <Smartphone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">WhatsApp</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">11 95304-7051</span>
            <span className="flex h-2 w-2 relative shrink-0">
              {whatsAppConectado && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              )}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${whatsAppConectado ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
            </span>
          </div>
        </div>

        {/* Chave Pix e Botão de Configuração */}
        <div className="mt-1.5 pt-1.5 border-t border-slate-700/60 flex items-center justify-between">
          <div className="min-w-0 pr-1.5">
            <span className="text-[9px] uppercase font-bold text-emerald-400 tracking-wider block">
              Pix ({pixConfig?.tipo || 'Celular'})
            </span>
            <p className="text-[11px] font-mono text-slate-200 truncate font-medium" title={pixConfig?.chave}>
              {pixConfig?.chave || '11 95304-7051'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPixConfig}
            className="p-1.5 rounded-lg bg-slate-700/80 hover:bg-emerald-600 text-slate-300 hover:text-white transition-all shadow-xs cursor-pointer"
            title="Alterar Chave Pix & Cobrança"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Status Nuvem Multi-dispositivo & Publicação PC → Nuvem */}
        <div className="mt-1.5 pt-1.5 border-t border-slate-700/60 space-y-1.5">
          <div className="flex items-center justify-between text-[10px]">
            <div className="flex items-center gap-1.5 font-semibold">
              {nuvemConectada ? (
                <>
                  <Cloud className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-300">Nuvem Conectada</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3 h-3 text-amber-400" />
                  <span className="text-amber-300">Modo Local (Offline)</span>
                </>
              )}
            </div>
            <span
              className={`w-2 h-2 rounded-full ${
                nuvemConectada ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
          </div>

          {onPublicarNuvem && (
            <button
              type="button"
              disabled={publicandoNuvem}
              onClick={onPublicarNuvem}
              title="Enviar todos os atletas, mensalidades, treinos e Pix deste PC para o Supabase"
              className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                nuvemConectada
                  ? 'bg-emerald-600/25 hover:bg-emerald-600 text-emerald-200 hover:text-white border border-emerald-500/40'
                  : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/40'
              }`}
            >
              {publicandoNuvem ? (
                <>
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  <span>Publicando...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Publicar PC → Nuvem</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* User / Admin Profile */}
      <div className="px-3.5 py-2 border-t border-slate-800/80 bg-slate-950/70 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-emerald-400 shrink-0">
            {usuarioNome ? usuarioNome.split(' ').map(n => n[0]).slice(0, 2).join('') : 'AG'}
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-semibold text-white truncate" title={usuarioEmail}>
              {usuarioNome || 'André Gianotti'}
            </p>
            <p className="text-[10px] text-slate-400 flex items-center gap-1">
              <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" />
              Administrador
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenAlterarCredenciais}
            title="Alterar Senha e Acesso"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            title="Encerrar Sessão (Sair)"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
