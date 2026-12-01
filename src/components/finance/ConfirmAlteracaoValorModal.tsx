'use client';

import React from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, X } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface ConfirmAlteracaoValorModalProps {
  isOpen: boolean;
  descricao: string;
  valorAnterior: number;
  valorNovo: number;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmAlteracaoValorModal({
  isOpen,
  descricao,
  valorAnterior,
  valorNovo,
  onClose,
  onConfirm,
}: ConfirmAlteracaoValorModalProps) {
  if (!isOpen) return null;

  const diferenca = valorNovo - valorAnterior;
  const isAumento = diferenca > 0;

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-100 overflow-hidden">
        {/* Header de Alerta Âmbar */}
        <div className="px-6 py-4 bg-amber-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-amber-700 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-amber-100" />
            </div>
            <div>
              <h2 className="font-bold text-sm">Confirmar Alteração de Valor</h2>
              <p className="text-[11px] text-amber-100">Revisão de segurança financeira</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-amber-100 hover:text-white hover:bg-amber-700 transition-colors"
            aria-label="Voltar e revisar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo com Comparativo */}
        <div className="p-6 space-y-4">
          <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 space-y-3">
            <div>
              <span className="text-[11px] font-semibold text-amber-800 block uppercase tracking-wider">
                Despesa em Edição
              </span>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{descricao}</p>
            </div>

            <div className="pt-3 border-t border-amber-200/70 flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-semibold text-slate-500 uppercase block">Valor Anterior</span>
                <span className="text-base font-bold text-slate-500 line-through">
                  {formatCurrency(valorAnterior)}
                </span>
              </div>

              <ArrowRight className="w-5 h-5 text-amber-600 shrink-0" />

              <div className="text-right">
                <span className="text-[10px] font-semibold text-amber-800 uppercase block">Novo Valor</span>
                <span className="text-xl font-black text-rose-700">
                  {formatCurrency(valorNovo)}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-amber-200/70 flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">Diferença no lançamento:</span>
              <span className={`font-bold ${isAumento ? 'text-rose-700' : 'text-emerald-700'}`}>
                {isAumento ? '+' : '-'} {formatCurrency(Math.abs(diferenca))}
              </span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Você alterou o valor financeiro desta despesa. Ao confirmar, o total de despesas e o{' '}
              <strong className="text-slate-900">Resultado Líquido</strong> serão recalculados no Painel Geral e no Fechamento Mensal.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors shadow-xs"
            >
              Voltar e Revisar
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-colors shadow-sm flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Confirmar Alteração de Valor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
