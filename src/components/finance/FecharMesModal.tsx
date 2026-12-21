'use client';

import React, { useEffect, useState } from 'react';
import { ResumoFinanceiroMes } from '@/types';
import { Lock, PiggyBank, X, AlertCircle } from 'lucide-react';
import { usePrivacy } from '@/context/PrivacyContext';

interface FecharMesModalProps {
  isOpen: boolean;
  resumo: ResumoFinanceiroMes;
  mesNome: string;
  onClose: () => void;
  onConfirm: (params: {
    valorCaixinha: number;
    valorRetirada: number;
    observacao?: string;
  }) => void;
}

/**
 * Modal de encerramento de pasta mensal com destinação da sobra para a Caixinha.
 */
export function FecharMesModal({
  isOpen,
  resumo,
  mesNome,
  onClose,
  onConfirm,
}: FecharMesModalProps) {
  const { displayCurrency } = usePrivacy();
  const temSobraPositiva = resumo.saldo_liquido > 0;
  const sobraMaxima = Math.max(0, Number(resumo.saldo_liquido.toFixed(2)));

  const [valorCaixinhaStr, setValorCaixinhaStr] = useState(String(sobraMaxima));
  const [observacao, setObservacao] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setValorCaixinhaStr(temSobraPositiva ? sobraMaxima.toFixed(2) : '0.00');
      setObservacao('');
      setErro(null);
    }
  }, [isOpen, sobraMaxima, temSobraPositiva]);

  if (!isOpen) return null;

  const valorCaixinhaNum = temSobraPositiva
    ? Math.max(0, Math.min(sobraMaxima, Number(valorCaixinhaStr.replace(',', '.')) || 0))
    : 0;
  const valorRetiradaNum = temSobraPositiva
    ? Math.max(0, Number((sobraMaxima - valorCaixinhaNum).toFixed(2)))
    : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (temSobraPositiva) {
      const parsed = Number(valorCaixinhaStr.replace(',', '.'));
      if (isNaN(parsed) || parsed < 0 || parsed > sobraMaxima + 0.001) {
        setErro(`Informe um valor entre R$ 0,00 e ${displayCurrency(sobraMaxima)}.`);
        return;
      }
    }

    onConfirm({
      valorCaixinha: Number(valorCaixinhaNum.toFixed(2)),
      valorRetirada: Number(valorRetiradaNum.toFixed(2)),
      observacao: observacao.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="font-bold text-sm truncate">
              Fechar Mês • {mesNome} / {resumo.ano}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Resumo da Competência */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Receitas Recebidas:</span>
              <span className="font-bold text-emerald-700">{displayCurrency(resumo.total_recebido)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Despesas da Assessoria:</span>
              <span className="font-bold text-rose-700">{displayCurrency(resumo.total_despesas_assessoria)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-amber-700 font-semibold">Uso Pessoal:</span>
              <span className="font-bold text-amber-700">{displayCurrency(resumo.total_uso_pessoal)}</span>
            </div>
            {resumo.total_uso_pessoal > 0 && (
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Resultado Operacional (sem Uso Pessoal):</span>
                <span className="font-bold text-slate-700">{displayCurrency(resumo.resultado_operacional)}</span>
              </div>
            )}
            <div className="flex items-center justify-between pt-1.5 border-t border-slate-200">
              <span className="font-bold text-slate-800">Resultado Líquido (Caixa Real):</span>
              <span
                className={`text-sm font-extrabold ${
                  temSobraPositiva ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {displayCurrency(resumo.saldo_liquido)}
              </span>
            </div>
          </div>

          {temSobraPositiva ? (
            <div className="space-y-3">
              <div className="flex items-start gap-2 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <PiggyBank className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Envie a sobra para a <strong>Caixinha</strong> para preservar sua reserva sem alterar as entradas do próximo mês.
                </p>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setValorCaixinhaStr(sobraMaxima.toFixed(2))}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 cursor-pointer"
                >
                  100% Caixinha
                </button>
                <button
                  type="button"
                  onClick={() => setValorCaixinhaStr((sobraMaxima / 2).toFixed(2))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  50% Caixinha / 50% Retirada
                </button>
                <button
                  type="button"
                  onClick={() => setValorCaixinhaStr('0.00')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  Sem reserva (R$ 0)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Enviar para Caixinha (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max={sobraMaxima}
                    value={valorCaixinhaStr}
                    onChange={(e) => setValorCaixinhaStr(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Retirada / Pró-labore
                  </label>
                  <div className="px-3 py-2 text-xs font-bold bg-slate-100 border border-slate-200 rounded-xl text-slate-700">
                    {displayCurrency(valorRetiradaNum)}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3 leading-relaxed">
              Este mês encerrou sem sobra positiva ({displayCurrency(resumo.saldo_liquido)}). Nenhum valor será enviado para a Caixinha.
            </p>
          )}

          {erro && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{erro}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Observação do Fechamento (opcional)
            </label>
            <input
              type="text"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="Ex: Conferido extrato Pix e comprovantes"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="py-2.5 px-3 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer shadow-sm"
            >
              Confirmar Fechamento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
