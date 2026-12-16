'use client';

import React, { useMemo, useState } from 'react';
import { EstadoCaixaReserva, TipoMovimentoCaixinha } from '@/types';
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  PiggyBank,
  Plus,
  Trash2,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { usePrivacy } from '@/context/PrivacyContext';
import { PrivacyToggleButton } from '@/components/PrivacyToggleButton';

interface CaixinhaReservaPanelProps {
  estado: EstadoCaixaReserva;
  onVoltar: () => void;
  onRegistrarMovimento: (params: {
    tipo: Exclude<TipoMovimentoCaixinha, 'sobra_mes'>;
    valor: number;
    descricao: string;
    data: string;
  }) => void;
  onExcluirMovimento: (id: string) => void;
}

/**
 * Painel dedicado da Caixinha (Reserva Acumulada da Assessoria) com extrato e lançamentos manuais.
 */
export function CaixinhaReservaPanel({
  estado,
  onVoltar,
  onRegistrarMovimento,
  onExcluirMovimento,
}: CaixinhaReservaPanelProps) {
  const { ocultarValores, displayCurrency } = usePrivacy();
  const hojeStr = new Date().toISOString().slice(0, 10);

  const [tipo, setTipo] = useState<'resgate' | 'aporte_manual'>('resgate');
  const [valorStr, setValorStr] = useState('');
  const [descricao, setDescricao] = useState('');
  const [dataMov, setDataMov] = useState(hojeStr);
  const [erroForm, setErroForm] = useState<string | null>(null);

  const { saldoAtual, totalEntradas, totalResgates, movimentosOrdenados } = useMemo(() => {
    let entradas = 0;
    let resgates = 0;
    for (const m of estado.movimentos_caixinha) {
      if (m.tipo === 'resgate') resgates += m.valor;
      else entradas += m.valor;
    }
    const ordenados = [...estado.movimentos_caixinha].sort((a, b) =>
      b.data !== a.data ? b.data.localeCompare(a.data) : b.criado_em.localeCompare(a.criado_em)
    );
    return {
      saldoAtual: entradas - resgates,
      totalEntradas: entradas,
      totalResgates: resgates,
      movimentosOrdenados: ordenados,
    };
  }, [estado.movimentos_caixinha]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErroForm(null);

    const valorNum = Number(valorStr.replace(',', '.'));
    if (!valorNum || valorNum <= 0) {
      setErroForm('Informe um valor válido maior que zero.');
      return;
    }
    if (!descricao.trim()) {
      setErroForm('Informe uma descrição ou motivo para este lançamento.');
      return;
    }
    if (tipo === 'resgate' && valorNum > saldoAtual + 0.001) {
      setErroForm('O valor do resgate não pode ultrapassar o saldo disponível na Caixinha.');
      return;
    }

    onRegistrarMovimento({
      tipo,
      valor: Number(valorNum.toFixed(2)),
      descricao: descricao.trim(),
      data: dataMov || hojeStr,
    });

    setValorStr('');
    setDescricao('');
    setDataMov(hojeStr);
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onVoltar}
            className="px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Pastas</span>
          </button>

          <div className="p-2.5 bg-amber-100 text-amber-700 rounded-xl">
            <PiggyBank className="w-5 h-5" />
          </div>

          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Caixinha • Reserva da Assessoria
            </h1>
            <p className="text-xs text-slate-500">
              Sobras acumuladas dos meses fechados — separada do resultado operacional mensal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto">
          <PrivacyToggleButton />
        </div>
      </div>

      {/* KPI do Saldo da Caixinha */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-600 via-orange-700 to-slate-900 text-white border border-amber-500/40 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="text-xs font-semibold tracking-wider uppercase text-amber-200 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" />
              Saldo Atual Acumulado na Caixinha
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight mt-1">
              {displayCurrency(saldoAtual)}
            </h2>
            <p className="text-xs text-amber-100/90 mt-2">
              Valores guardados aqui não interferem nas entradas de mensalidades dos próximos meses.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-left md:text-right">
            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
              <span className="text-[10px] text-amber-100 block uppercase font-medium">
                Sobras & Aportes
              </span>
              <span className="text-base font-bold text-emerald-300">
                {ocultarValores ? displayCurrency(totalEntradas) : `+${displayCurrency(totalEntradas)}`}
              </span>
            </div>
            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
              <span className="text-[10px] text-amber-100 block uppercase font-medium">
                Resgates / Usos
              </span>
              <span className="text-base font-bold text-rose-200">
                {ocultarValores ? displayCurrency(totalResgates) : `-${displayCurrency(totalResgates)}`}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Formulário de Resgate / Aporte Manual */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4 self-start"
        >
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-amber-600" />
            Movimentar Caixinha
          </h3>

          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setTipo('resgate');
                setErroForm(null);
              }}
              className={`py-2 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                tipo === 'resgate'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownRight className="w-3.5 h-3.5" />
              Resgate / Uso
            </button>
            <button
              type="button"
              onClick={() => {
                setTipo('aporte_manual');
                setErroForm(null);
              }}
              className={`py-2 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                tipo === 'aporte_manual'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              Aporte Extra
            </button>
          </div>

          {erroForm && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{erroForm}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Valor (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={valorStr}
                onChange={(e) => setValorStr(e.target.value)}
                placeholder="0,00"
                className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Data</label>
              <input
                type="date"
                value={dataMov}
                onChange={(e) => setDataMov(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Descrição / Motivo *
            </label>
            <input
              type="text"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder={
                tipo === 'resgate'
                  ? 'Ex: Compra de boias / Retirada'
                  : 'Ex: Aporte reserva inicial'
              }
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <button
            type="submit"
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white shadow-sm transition-colors cursor-pointer ${
              tipo === 'resgate'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {tipo === 'resgate' ? 'Registrar Resgate da Caixinha' : 'Registrar Aporte na Caixinha'}
          </button>
        </form>

        {/* Extrato da Caixinha */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Extrato da Caixinha ({movimentosOrdenados.length})
            </h3>
            <span className="text-[11px] text-slate-400">
              Sobras mensais são estornadas ao reabrir o mês
            </span>
          </div>

          {movimentosOrdenados.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400 space-y-1">
              <PiggyBank className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="font-semibold text-slate-500">Nenhuma movimentação na Caixinha ainda</p>
              <p>Feche um mês com saldo positivo para enviar a sobra para cá ou faça um aporte manual.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto pr-1">
              {movimentosOrdenados.map((mov) => {
                const isResgate = mov.tipo === 'resgate';
                const badgeLabel =
                  mov.tipo === 'sobra_mes'
                    ? 'Sobra do Mês'
                    : mov.tipo === 'aporte_manual'
                    ? 'Aporte Extra'
                    : 'Resgate / Uso';

                return (
                  <div
                    key={mov.id}
                    className="py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isResgate
                              ? 'bg-rose-100 text-rose-800'
                              : mov.tipo === 'sobra_mes'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {badgeLabel}
                        </span>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(mov.data)}
                        </span>
                      </div>
                      <p className="font-semibold text-slate-800 truncate">{mov.descricao}</p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`font-extrabold ${
                          isResgate ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {ocultarValores
                          ? displayCurrency(mov.valor)
                          : `${isResgate ? '-' : '+'}${displayCurrency(mov.valor)}`}
                      </span>

                      {!mov.competencia_id && (
                        <button
                          type="button"
                          onClick={() => onExcluirMovimento(mov.id)}
                          title="Remover lançamento manual"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
