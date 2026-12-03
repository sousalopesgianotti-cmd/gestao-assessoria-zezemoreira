'use client';

import React from 'react';
import { ResumoFinanceiroMes, Mensalidade, Despesa } from '@/types';
import { 
  PieChart, 
  ArrowUpRight, 
  ArrowDownRight, 
  Wallet, 
  Printer, 
  TrendingUp, 
  TrendingDown,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { usePrivacy } from '@/context/PrivacyContext';
import { PrivacyToggleButton } from '@/components/PrivacyToggleButton';

interface FechamentoMensalViewProps {
  resumo: ResumoFinanceiroMes;
  mensalidades: Mensalidade[];
  despesas: Despesa[];
  mesSelecionado: number;
  anoSelecionado: number;
  onChangeMes: (mes: number, ano: number) => void;
}

export function FechamentoMensalView({
  resumo,
  mensalidades,
  despesas,
  mesSelecionado,
  anoSelecionado,
  onChangeMes,
}: FechamentoMensalViewProps) {
  const { ocultarValores, displayCurrency, displayPercent } = usePrivacy();
  const mesesNomes = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const handlePrint = () => {
    window.print();
  };

  const handlePrevMes = () => {
    if (mesSelecionado === 1) {
      onChangeMes(12, anoSelecionado - 1);
    } else {
      onChangeMes(mesSelecionado - 1, anoSelecionado);
    }
  };

  const handleNextMes = () => {
    if (mesSelecionado === 12) {
      onChangeMes(1, anoSelecionado + 1);
    } else {
      onChangeMes(mesSelecionado + 1, anoSelecionado);
    }
  };

  // Agrupamento de despesas por categoria
  const despesasPorCategoria = despesas.reduce((acc, d) => {
    acc[d.categoria] = (acc[d.categoria] || 0) + d.valor;
    return acc;
  }, {} as Record<string, number>);

  const isLucro = resumo.saldo_liquido >= 0;

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Top Card */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 print:flex-row print:items-center print:shadow-none print:border-slate-300 print-avoid-break">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl">
            <PieChart className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900">Fechamento Mensal Consolidado</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                {mesesNomes[mesSelecionado - 1]} / {anoSelecionado}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Demonstrativo Financeiro (DRE • Caixa Real) da Assessoria Zezé Moreira — {mesesNomes[mesSelecionado - 1]} / {anoSelecionado}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap print:hidden">
          <PrivacyToggleButton />

          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-700">
            <button
              onClick={handlePrevMes}
              className="px-2.5 py-1 hover:bg-white rounded-lg transition-colors"
            >
              ← Anterior
            </button>
            <span className="px-2">{mesesNomes[mesSelecionado - 1]}</span>
            <button
              onClick={handleNextMes}
              className="px-2.5 py-1 hover:bg-white rounded-lg transition-colors"
            >
              Próximo →
            </button>
          </div>

          <button
            onClick={handlePrint}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-2"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            Imprimir / Exportar Extrato
          </button>
        </div>
      </div>

      {/* Main KPI Highlight: Saldo Líquido */}
      <div className={`p-6 rounded-3xl border shadow-md print:shadow-none print-avoid-break ${
        isLucro 
          ? 'bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 border-emerald-800 text-white' 
          : 'bg-gradient-to-r from-rose-950 to-slate-900 border-rose-800 text-white'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="text-xs font-semibold tracking-wider uppercase text-emerald-300">
              Resultado Líquido do Mês (Caixa Real)
            </span>
            <div className="flex items-center gap-3 mt-1">
              <h2 className="text-3xl font-extrabold tracking-tight">
                {displayCurrency(resumo.saldo_liquido)}
              </h2>
              {!ocultarValores && (
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                  isLucro ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                }`}>
                  {isLucro ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                  {isLucro ? 'Saldo Positivo' : 'Déficit no Mês'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 mt-2">
              Calculado a partir de: Receitas Efetivamente Pagas ({displayCurrency(resumo.total_recebido)}) - Total de Despesas ({displayCurrency(resumo.total_despesas)})
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-left md:text-right">
            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
              <span className="text-[10px] text-slate-300 block uppercase font-medium">Receitas Entradas</span>
              <span className="text-base font-bold text-emerald-300">{ocultarValores ? displayCurrency(resumo.total_recebido) : `+${displayCurrency(resumo.total_recebido)}`}</span>
            </div>
            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
              <span className="text-[10px] text-slate-300 block uppercase font-medium">Despesas Saídas</span>
              <span className="text-base font-bold text-rose-300">{ocultarValores ? displayCurrency(resumo.total_despesas) : `-${displayCurrency(resumo.total_despesas)}`}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid of Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 print:grid-cols-2 print:gap-4">
        {/* Entradas & Previsão */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4 print:shadow-none print:border-slate-300 print-avoid-break">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
              <span>Receitas e Mensalidades</span>
            </div>
            <span className="text-xs font-bold text-emerald-700">
              {displayCurrency(resumo.total_recebido)}
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-600">Total Faturado no Mês (Previsto):</span>
              <span className="font-bold text-slate-900">{displayCurrency(resumo.total_previsto)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50 text-emerald-700">
              <span className="font-semibold">Mensalidades Recebidas e Confirmadas:</span>
              <span className="font-extrabold">{displayCurrency(resumo.total_recebido)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50 text-amber-700">
              <span>Mensalidades a Vencer (Pendente):</span>
              <span className="font-semibold">{displayCurrency(resumo.total_pendente)}</span>
            </div>
            <div className="flex justify-between py-1 text-rose-700">
              <span className="font-semibold">Inadimplência / Atrasadas:</span>
              <span className="font-extrabold">{displayCurrency(resumo.total_atrasado)}</span>
            </div>
          </div>

          {/* Taxa de Inadimplência Bar */}
          <div className="pt-2">
            <div className="flex justify-between text-[11px] font-semibold mb-1">
              <span className="text-slate-500">Taxa de Inadimplência do Mês</span>
              <span className="text-rose-600">{displayPercent(resumo.taxa_inadimplencia_percentual)}</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-rose-500 h-2 rounded-full transition-all"
                style={{ width: ocultarValores ? '0%' : `${Math.min(resumo.taxa_inadimplencia_percentual, 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Despesas por Categoria */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4 print:shadow-none print:border-slate-300">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ArrowDownRight className="w-4 h-4 text-rose-600" />
              <span>Despesas por Categoria</span>
            </div>
            <span className="text-xs font-bold text-rose-700">
              {displayCurrency(resumo.total_despesas)}
            </span>
          </div>

          {Object.keys(despesasPorCategoria).length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs">
              Nenhuma despesa cadastrada neste mês.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-3">
                {Object.entries(despesasPorCategoria).map(([cat, val]) => {
                  const percent = resumo.total_despesas > 0 ? Math.round((val / resumo.total_despesas) * 100) : 0;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700">{cat}</span>
                        <span className="font-bold text-slate-900">{displayCurrency(val)} ({displayPercent(percent)})</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div 
                          className="bg-rose-500 h-1.5 rounded-full"
                          style={{ width: ocultarValores ? '0%' : `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Discriminação resumida dos lançamentos do mês */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Lançamentos do Mês ({despesas.length})
                </span>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 print:max-h-none print:overflow-visible print:pr-0">
                  {despesas.map((d) => (
                    <div key={d.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-50 last:border-0">
                      <div className="min-w-0 pr-2">
                        <p className="font-semibold text-slate-800 truncate">{d.descricao}</p>
                        <p className="text-[10px] text-slate-400">{formatDate(d.data_despesa)} • {d.categoria}</p>
                      </div>
                      <span className="font-bold text-rose-700 shrink-0">{ocultarValores ? displayCurrency(d.valor) : `-${displayCurrency(d.valor)}`}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
