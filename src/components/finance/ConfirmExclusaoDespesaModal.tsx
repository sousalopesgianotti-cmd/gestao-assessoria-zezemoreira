'use client';

import React from 'react';
import { Despesa } from '@/types';
import { AlertTriangle, Trash2, X, Tag, Calendar, DollarSign, FileText } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

interface ConfirmExclusaoDespesaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  despesa: Despesa | null;
}

export function ConfirmExclusaoDespesaModal({
  isOpen,
  onClose,
  onConfirm,
  despesa,
}: ConfirmExclusaoDespesaModalProps) {
  if (!isOpen || !despesa) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-100 overflow-hidden transform transition-all">
        {/* Header de Alerta */}
        <div className="px-6 py-4 bg-rose-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-rose-800 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-rose-200" />
            </div>
            <div>
              <h2 className="font-bold text-sm">Confirmar Exclusão de Gasto</h2>
              <p className="text-[11px] text-rose-100">Esta ação é permanente e irreversível</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-rose-200 hover:text-white hover:bg-rose-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo do Modal com Detalhes */}
        <div className="p-6 space-y-4">
          <div className="bg-rose-50/70 border border-rose-200/80 rounded-xl p-4 space-y-3">
            <div>
              <span className="text-[11px] font-semibold text-rose-800 block uppercase tracking-wider">
                Descrição da Despesa
              </span>
              <p className="text-base font-bold text-slate-900 mt-0.5">{despesa.descricao}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-rose-200/60 text-xs">
              <div>
                <span className="text-[10px] font-medium text-slate-500 block">Categoria</span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-800 mt-0.5">
                  <Tag className="w-3 h-3 text-slate-400" />
                  {despesa.categoria}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-medium text-slate-500 block">Data do Gasto</span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-800 mt-0.5">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  {formatDate(despesa.data_despesa)}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-rose-200/60 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-medium text-slate-500 block">Valor a Excluir</span>
                <span className="text-xl font-black text-rose-700">
                  {formatCurrency(despesa.valor)}
                </span>
              </div>

              {despesa.comprovante_url && (
                <div className="text-right">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-emerald-100 text-emerald-800 rounded-lg">
                    <FileText className="w-3.5 h-3.5" />
                    Comprovante anexo
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Aviso Explicativo */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Ao confirmar, esta despesa será excluída definitivamente. O total de despesas e o{' '}
              <strong className="text-slate-900">Resultado Líquido</strong> do mês serão recalculados de imediato.
            </p>
          </div>

          {/* Ações */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors shadow-xs"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors shadow-sm flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              Sim, Excluir Definitivamente
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
