'use client';

import React from 'react';
import { Atleta, Mensalidade, Despesa, ResumoFinanceiroMes } from '@/types';
import { 
  Users, 
  CreditCard, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle2, 
  Calendar, 
  ArrowRight, 
  MessageSquare, 
  UserPlus, 
  Plus, 
  ExternalLink
} from 'lucide-react';
import { formatDate, buildWhatsAppMessage } from '@/lib/utils';
import { TabType } from './Sidebar';
import { PixConfig } from '@/types';
import { usePrivacy } from '@/context/PrivacyContext';
import { PrivacyToggleButton } from './PrivacyToggleButton';

interface DashboardViewProps {
  atletas: Atleta[];
  mensalidades: Mensalidade[];
  despesas: Despesa[];
  resumo: ResumoFinanceiroMes;
  pixConfig?: PixConfig;
  setActiveTab: (tab: TabType) => void;
  onDarBaixaRapida: (mensalidade: Mensalidade) => void;
}

export function DashboardView({
  atletas,
  mensalidades,
  despesas,
  resumo,
  pixConfig,
  setActiveTab,
  onDarBaixaRapida,
}: DashboardViewProps) {
  const { ocultarValores, displayCurrency } = usePrivacy();
  const atletasAtivos = atletas.filter(a => a.status === 'ativo');
  const atletasCadastradosIds = new Set(atletas.map(a => a.id));
  const atrasadas = mensalidades.filter(m => m.status === 'atrasado');
  const pendentesProximas = mensalidades.filter(m => m.status === 'pendente').slice(0, 5);

  const mesesNomes = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-3xl p-6 shadow-xl border border-slate-700/60 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold tracking-wider uppercase mb-1">
              <span>Painel do Administrador</span>
              <span>•</span>
              <span>Assessoria Zezé Moreira</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white">
              Olá, André Gianotti! 👋
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Aqui está o panorama financeiro e operacional da assessoria em {mesesNomes[resumo.mes - 1]} de {resumo.ano}.
              A régua automática de cobrança via WhatsApp está ativa e monitorando os vencimentos.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <PrivacyToggleButton variant="dark" />
            <button
              onClick={() => setActiveTab('atletas')}
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-lg shadow-emerald-950/40 transition-colors flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              Novo Atleta
            </button>
            <button
              onClick={() => setActiveTab('despesas')}
              className="px-4 py-2 text-xs font-semibold text-slate-200 bg-white/10 hover:bg-white/20 rounded-xl backdrop-blur-sm transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Registrar Gasto
            </button>
          </div>
        </div>
      </div>

      {/* 5 Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Atletas Ativos */}
        <div 
          onClick={() => setActiveTab('atletas')}
          className="bg-white p-4 lg:p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Atletas Ativos</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl lg:text-2xl font-black text-slate-900 mt-2">{atletasAtivos.length}</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1 truncate">
            {atletas.length} atletas totais na base
          </p>
        </div>

        {/* Receitas Confirmadas */}
        <div 
          onClick={() => setActiveTab('mensalidades')}
          className="bg-white p-4 lg:p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Recebido (Pago)</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg lg:text-xl xl:text-2xl font-black text-emerald-700 mt-2 truncate">{displayCurrency(resumo.total_recebido)}</p>
          <p className="text-[11px] text-slate-400 mt-1 truncate">
            de {displayCurrency(resumo.total_previsto)} previsto
          </p>
        </div>

        {/* Despesas do Mês (Indicador Dedicado no Painel Geral) */}
        <div 
          onClick={() => setActiveTab('despesas')}
          className="bg-white p-4 lg:p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:border-rose-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">Despesas</span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg lg:text-xl xl:text-2xl font-black text-rose-700 mt-2 truncate">{displayCurrency(resumo.total_despesas)}</p>
          <p className="text-[11px] text-rose-600 font-medium mt-1 truncate">
            {despesas.length} gasto(s) no mês
          </p>
        </div>

        {/* Em Atraso / Pendentes */}
        <div 
          onClick={() => setActiveTab('mensalidades')}
          className="bg-white p-4 lg:p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:border-amber-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Em Atraso</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg lg:text-xl xl:text-2xl font-black text-amber-700 mt-2 truncate">{displayCurrency(resumo.total_atrasado)}</p>
          <p className="text-[11px] text-amber-600 font-medium mt-1 truncate">
            {atrasadas.length} atleta(s) para cobrança
          </p>
        </div>

        {/* Saldo Líquido do Mês */}
        <div 
          onClick={() => setActiveTab('fechamento')}
          className="bg-white p-4 lg:p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Resultado Líquido</span>
            <div className={`p-2 rounded-xl transition-colors ${
              resumo.saldo_liquido >= 0 
                ? 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-700 group-hover:text-white' 
                : 'bg-rose-50 text-rose-700 group-hover:bg-rose-700 group-hover:text-white'
            }`}>
              {resumo.saldo_liquido >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            </div>
          </div>
          <p className={`text-lg lg:text-xl xl:text-2xl font-black mt-2 truncate ${
            ocultarValores ? 'text-slate-700' : resumo.saldo_liquido >= 0 ? 'text-emerald-700' : 'text-rose-700'
          }`}>
            {displayCurrency(resumo.saldo_liquido)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 truncate">
            Recebido - Despesas
          </p>
        </div>
      </div>

      {/* Two Columns: Inadimplentes e Próximos Vencimentos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card Alerta de Inadimplência */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <h2 className="font-bold text-sm text-slate-900">
                Atletas com Mensalidade em Atraso ({atrasadas.length})
              </h2>
            </div>
            <button
              onClick={() => setActiveTab('mensalidades')}
              className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
            >
              Ver todas <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {atrasadas.length === 0 ? (
            <div className="text-center py-8 text-emerald-700 font-medium text-xs flex flex-col items-center gap-1">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              <span>Parabéns! Nenhuma mensalidade em atraso no momento.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {atrasadas.slice(0, 4).map((m) => {
                const cleanPhone = (m.atleta_whatsapp || '').replace(/\D/g, '');
                const msg = buildWhatsAppMessage('atraso_2d', {
                  nomeAtleta: m.atleta_nome || 'Atleta',
                  valor: m.valor,
                  dataVencimento: m.data_vencimento,
                  pixConfig: pixConfig,
                });
                const waLink = `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(msg)}`;

                return (
                  <div key={m.id} className="p-3 bg-rose-50/50 rounded-xl border border-rose-100 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                        <span>{m.atleta_nome}</span>
                        {!atletasCadastradosIds.has(m.atleta_id) && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-slate-200 text-slate-700 border border-slate-300">
                            Ex-atleta
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Venceu em {formatDate(m.data_vencimento)} • {displayCurrency(m.valor)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold rounded-lg flex items-center gap-1 shadow-sm"
                      >
                        <MessageSquare className="w-3 h-3" />
                        Cobrar
                      </a>
                      <button
                        onClick={() => onDarBaixaRapida(m)}
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-semibold rounded-lg"
                      >
                        Dar Baixa
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Card Próximos Vencimentos */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <h2 className="font-bold text-sm text-slate-900">
                Próximos Vencimentos do Mês
              </h2>
            </div>
            <button
              onClick={() => setActiveTab('mensalidades')}
              className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
            >
              Ver todas <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {pendentesProximas.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs">
              Todas as mensalidades do mês já foram quitadas!
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendentesProximas.map((m) => (
                <div key={m.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                      <span>{m.atleta_nome}</span>
                      {!atletasCadastradosIds.has(m.atleta_id) && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-slate-200 text-slate-700 border border-slate-300">
                          Ex-atleta
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Vencimento: {formatDate(m.data_vencimento)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-bold text-xs text-slate-800">
                      {displayCurrency(m.valor)}
                    </span>
                    <button
                      onClick={() => onDarBaixaRapida(m)}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold rounded-lg"
                    >
                      Dar Baixa
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
