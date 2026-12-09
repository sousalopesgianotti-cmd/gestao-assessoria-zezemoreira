'use client';

import React, { useMemo, useState } from 'react';
import { TreinoEvento, CategoriaTreino } from '@/types';
import { Calendar as CalendarIcon, ChevronRight, Users, CheckCircle2, XCircle, X } from 'lucide-react';

interface TreinoYearGridProps {
  ano: number;
  treinos: TreinoEvento[];
  onSelectTreino: (treino: TreinoEvento) => void;
  onSelectMes: (mes: number) => void;
  getStatusAtleta?: (treino: TreinoEvento) => 'confirmado' | 'nao_vou' | null;
}

const MESES_NOMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const DIAS_SEMANA_CURTOS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

const CATEGORIA_ESTILO: Record<
  CategoriaTreino,
  { label: string; dayBg: string; dot: string; badge: string }
> = {
  travessia: {
    label: 'Travessia',
    dayBg: 'bg-emerald-600 text-white hover:bg-emerald-700',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  especial: {
    label: 'Especial',
    dayBg: 'bg-purple-600 text-white hover:bg-purple-700',
    dot: 'bg-purple-500',
    badge: 'bg-purple-100 text-purple-800 border-purple-300',
  },
  prova: {
    label: 'Prova',
    dayBg: 'bg-cyan-600 text-white hover:bg-cyan-700',
    dot: 'bg-cyan-500',
    badge: 'bg-cyan-100 text-cyan-800 border-cyan-300',
  },
  piscina: {
    label: 'Piscina',
    dayBg: 'bg-blue-600 text-white hover:bg-blue-700',
    dot: 'bg-blue-500',
    badge: 'bg-blue-100 text-blue-800 border-blue-300',
  },
};

/**
 * Grade anual interativa exibindo os 12 mini-calendários do ano selecionado.
 */
export function TreinoYearGrid({
  ano,
  treinos,
  onSelectTreino,
  onSelectMes,
  getStatusAtleta,
}: TreinoYearGridProps) {
  const [diaMultiplo, setDiaMultiplo] = useState<{
    dataStr: string;
    treinos: TreinoEvento[];
  } | null>(null);

  const { treinosPorData, treinosPorMes, totalAno } = useMemo(() => {
    const porData = new Map<string, TreinoEvento[]>();
    const porMes = new Map<number, TreinoEvento[]>();
    for (let m = 1; m <= 12; m++) porMes.set(m, []);

    const doAno = treinos
      .filter((t) => Number(t.data.split('-')[0]) === ano)
      .sort((a, b) => {
        const cmp = a.data.localeCompare(b.data);
        return cmp !== 0 ? cmp : a.horario_inicio.localeCompare(b.horario_inicio);
      });

    for (const t of doAno) {
      const listaDia = porData.get(t.data) || [];
      listaDia.push(t);
      porData.set(t.data, listaDia);

      const mesNum = Number(t.data.split('-')[1]);
      if (mesNum >= 1 && mesNum <= 12) {
        porMes.get(mesNum)!.push(t);
      }
    }

    return { treinosPorData: porData, treinosPorMes: porMes, totalAno: doAno.length };
  }, [treinos, ano]);

  const hoje = new Date();
  const hojeAno = hoje.getFullYear();
  const hojeMes = hoje.getMonth() + 1;
  const hojeDia = hoje.getDate();

  const handleDiaClick = (dataStr: string, eventosDia: TreinoEvento[]) => {
    if (eventosDia.length === 1) {
      onSelectTreino(eventosDia[0]);
    } else if (eventosDia.length > 1) {
      setDiaMultiplo({ dataStr, treinos: eventosDia });
    }
  };

  return (
    <div className="space-y-4">
      {/* Cabeçalho e Legenda da Grade Anual */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-emerald-600 shrink-0" />
              Calendário Anual {ano}
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              {totalAno} {totalAno === 1 ? 'evento no ano' : 'eventos no ano'}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Clique no nome do mês para abrir a Grade Mensal ou clique em um dia destacado para abrir o treino.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-600">
          {(Object.entries(CATEGORIA_ESTILO) as [CategoriaTreino, (typeof CATEGORIA_ESTILO)[CategoriaTreino]][]).map(
            ([catKey, style]) => (
              <span
                key={catKey}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/80"
              >
                <span className={`w-2.5 h-2.5 rounded-full ${style.dot}`} />
                {style.label}
              </span>
            )
          )}
        </div>
      </div>

      {/* Grade dos 12 Meses */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {MESES_NOMES.map((nomeMes, idx) => {
          const mesNum = idx + 1;
          const eventosMes = treinosPorMes.get(mesNum) || [];
          const primeiroDiaSemana = new Date(ano, mesNum - 1, 1).getDay();
          const totalDiasMes = new Date(ano, mesNum, 0).getDate();
          const isMesCorrente = hojeAno === ano && hojeMes === mesNum;

          const slots: Array<{ dia: number | null }> = [];
          for (let i = 0; i < primeiroDiaSemana; i++) slots.push({ dia: null });
          for (let d = 1; d <= totalDiasMes; d++) slots.push({ dia: d });

          return (
            <div
              key={mesNum}
              className={`bg-white rounded-3xl border shadow-sm flex flex-col overflow-hidden transition-shadow hover:shadow-md ${
                isMesCorrente
                  ? 'border-emerald-400 ring-1 ring-emerald-200'
                  : eventosMes.length > 0
                  ? 'border-slate-200'
                  : 'border-slate-200/75'
              }`}
            >
              {/* Título do Mês -> Abre Grade Mensal */}
              <button
                type="button"
                onClick={() => onSelectMes(mesNum)}
                title={`Abrir Grade Mensal de ${nomeMes} ${ano}`}
                className="w-full px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-bold text-sm truncate">{nomeMes}</span>
                  {isMesCorrente && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-bold uppercase tracking-wider">
                      Atual
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      eventosMes.length > 0
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {eventosMes.length}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                </div>
              </button>

              {/* Mini-calendário Dom–Sáb */}
              <div className="p-3.5 space-y-2">
                <div className="grid grid-cols-7 gap-1 text-center">
                  {DIAS_SEMANA_CURTOS.map((d, dIdx) => (
                    <span
                      key={dIdx}
                      className={`text-[10px] font-bold uppercase ${
                        dIdx === 0 || dIdx === 6 ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      {d}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {slots.map((slot, sIdx) => {
                    if (slot.dia === null) {
                      return <div key={`empty-${sIdx}`} className="h-7" />;
                    }

                    const dia = slot.dia;
                    const dataStr = `${ano}-${String(mesNum).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
                    const eventosDia = treinosPorData.get(dataStr) || [];
                    const isToday = isMesCorrente && dia === hojeDia;

                    if (eventosDia.length === 0) {
                      return (
                        <div
                          key={dataStr}
                          className={`h-7 flex items-center justify-center rounded-lg text-[11px] font-medium ${
                            isToday
                              ? 'bg-emerald-50 text-emerald-700 font-bold ring-1 ring-emerald-400'
                              : 'text-slate-600'
                          }`}
                        >
                          {dia}
                        </div>
                      );
                    }

                    const principal = eventosDia[0];
                    const catStyle = CATEGORIA_ESTILO[principal.categoria] || CATEGORIA_ESTILO.travessia;
                    const statusAtleta = getStatusAtleta
                      ? eventosDia.some((e) => getStatusAtleta(e) === 'confirmado')
                        ? 'confirmado'
                        : eventosDia.every((e) => getStatusAtleta(e) === 'nao_vou')
                        ? 'nao_vou'
                        : null
                      : null;

                    return (
                      <button
                        key={dataStr}
                        type="button"
                        onClick={() => handleDiaClick(dataStr, eventosDia)}
                        title={eventosDia.map((e) => `${e.titulo} (${e.horario_inicio.split(' ')[0]})`).join(' • ')}
                        className={`relative h-7 w-full rounded-lg text-[11px] font-bold flex items-center justify-center shadow-xs transition-transform hover:scale-105 cursor-pointer ${
                          catStyle.dayBg
                        } ${isToday ? 'ring-2 ring-amber-400' : ''}`}
                      >
                        {dia}
                        {eventosDia.length > 1 && (
                          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-slate-900 text-white text-[8px] font-black flex items-center justify-center border border-white">
                            {eventosDia.length}
                          </span>
                        )}
                        {statusAtleta === 'confirmado' && eventosDia.length === 1 && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-300 border border-white" />
                        )}
                        {statusAtleta === 'nao_vou' && eventosDia.length === 1 && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-400 border border-white" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lista Resumida dos Eventos do Mês */}
              <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 flex-1 flex flex-col justify-between gap-2 bg-slate-50/40">
                {eventosMes.length === 0 ? (
                  <p className="text-[11px] text-slate-400 text-center py-1.5">
                    Sem eventos neste mês
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {eventosMes.slice(0, 3).map((ev) => {
                      const [, mStr, dStr] = ev.data.split('-');
                      const estilo = CATEGORIA_ESTILO[ev.categoria] || CATEGORIA_ESTILO.travessia;
                      const stAtleta = getStatusAtleta?.(ev) ?? null;

                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => onSelectTreino(ev)}
                          className="w-full text-left px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 transition-colors flex items-center justify-between gap-2 cursor-pointer group"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${estilo.dot}`} />
                            <span className="text-[10px] font-mono font-bold text-slate-500 shrink-0">
                              {dStr}/{mStr}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-800 truncate group-hover:text-emerald-800">
                              {ev.titulo}
                            </span>
                          </div>

                          {stAtleta === 'confirmado' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : stAtleta === 'nao_vou' ? (
                            <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          ) : (
                            <span className="text-[10px] font-semibold text-emerald-700 flex items-center gap-0.5 shrink-0">
                              <Users className="w-2.5 h-2.5" />
                              {ev.participantes.length}
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {eventosMes.length > 3 && (
                      <button
                        type="button"
                        onClick={() => onSelectMes(mesNum)}
                        className="w-full text-center text-[11px] font-bold text-emerald-700 hover:text-emerald-800 py-1 cursor-pointer"
                      >
                        +{eventosMes.length - 3} evento(s) • Ver Grade Mensal →
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Seletor quando um mesmo dia tem múltiplos treinos */}
      {diaMultiplo && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-emerald-400" />
                <h4 className="font-bold text-sm">
                  Treinos em {diaMultiplo.dataStr.split('-').reverse().join('/')}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setDiaMultiplo(null)}
                aria-label="Fechar seleção do dia"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2.5">
              {diaMultiplo.treinos.map((ev) => {
                const estilo = CATEGORIA_ESTILO[ev.categoria] || CATEGORIA_ESTILO.travessia;
                const stAtleta = getStatusAtleta?.(ev) ?? null;

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setDiaMultiplo(null);
                      onSelectTreino(ev);
                    }}
                    className="w-full text-left p-3 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${estilo.badge}`}>
                          {estilo.label}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">{ev.horario_inicio}</span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 truncate">{ev.titulo}</p>
                      <p className="text-[11px] text-slate-500 truncate">{ev.local_nome}</p>
                    </div>

                    <div className="shrink-0">
                      {stAtleta === 'confirmado' ? (
                        <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          Confirmado ✔
                        </span>
                      ) : stAtleta === 'nao_vou' ? (
                        <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-rose-100 text-rose-800">
                          Não Vou
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-emerald-700">Abrir →</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
