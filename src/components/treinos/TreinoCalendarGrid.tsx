'use client';

import React from 'react';
import { TreinoEvento, CategoriaTreino } from '@/types';
import { Users, Clock, CheckCircle2, XCircle } from 'lucide-react';

interface TreinoCalendarGridProps {
  ano: number;
  mes: number; // 1-12
  treinos: TreinoEvento[];
  onSelectTreino: (treino: TreinoEvento) => void;
  getStatusAtleta?: (treino: TreinoEvento) => 'confirmado' | 'nao_vou' | null;
}

const DIAS_DA_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const CATEGORIA_BADGE: Record<CategoriaTreino, { label: string; class: string }> = {
  travessia: { label: 'Travessia', class: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  especial: { label: 'Especial', class: 'bg-purple-100 text-purple-800 border-purple-300' },
  prova: { label: 'Prova', class: 'bg-cyan-100 text-cyan-800 border-cyan-300' },
  piscina: { label: 'Piscina', class: 'bg-blue-100 text-blue-800 border-blue-300' },
};

export function TreinoCalendarGrid({
  ano,
  mes,
  treinos,
  onSelectTreino,
  getStatusAtleta,
}: TreinoCalendarGridProps) {
  // Cálculo dos dias do mês e do primeiro dia da semana
  const primeiroDiaSemana = new Date(ano, mes - 1, 1).getDay();
  const totalDiasMes = new Date(ano, mes, 0).getDate();
  const totalDiasMesAnterior = new Date(ano, mes - 1, 0).getDate();

  // Mapeia treinos por dia (formato "YYYY-MM-DD")
  const treinosPorData = React.useMemo(() => {
    const map = new Map<string, TreinoEvento[]>();
    for (const t of treinos) {
      const arr = map.get(t.data) || [];
      arr.push(t);
      map.set(t.data, arr);
    }
    return map;
  }, [treinos]);

  // Células do calendário (total 35 ou 42)
  const celulas = [];

  // Dias do mês anterior para preenchimento da primeira linha
  for (let i = primeiroDiaSemana - 1; i >= 0; i--) {
    const diaNum = totalDiasMesAnterior - i;
    celulas.push({
      dia: diaNum,
      isMesAtual: false,
      dataStr: '',
      treinos: [] as TreinoEvento[],
    });
  }

  // Dias do mês corrente
  for (let d = 1; d <= totalDiasMes; d++) {
    const dataStr = `${ano}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    celulas.push({
      dia: d,
      isMesAtual: true,
      dataStr,
      treinos: treinosPorData.get(dataStr) || [],
    });
  }

  // Dias do próximo mês para fechar a última linha
  const totalRestante = 35 - celulas.length >= 0 ? 35 - celulas.length : 42 - celulas.length;
  for (let d = 1; d <= totalRestante; d++) {
    celulas.push({
      dia: d,
      isMesAtual: false,
      dataStr: '',
      treinos: [] as TreinoEvento[],
    });
  }

  const hoje = new Date();
  const isMesEAnoHoje = hoje.getFullYear() === ano && hoje.getMonth() + 1 === mes;
  const diaHoje = hoje.getDate();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-x-auto">
      <div className="min-w-[780px]">
        {/* Cabeçalho dos dias da semana */}
        <div className="grid grid-cols-7 bg-slate-900 text-white text-center py-3 text-xs font-bold uppercase tracking-wider">
          {DIAS_DA_SEMANA.map((dia, idx) => (
            <div key={idx} className={idx === 0 || idx === 6 ? 'text-emerald-400' : 'text-slate-300'}>
              <span className="hidden sm:inline">{dia}</span>
              <span className="sm:hidden">{dia.slice(0, 3)}</span>
            </div>
          ))}
        </div>

        {/* Grade de Dias */}
        <div className="grid grid-cols-7 border-collapse divide-x divide-y divide-slate-100">
          {celulas.map((c, index) => {
            const isToday = isMesEAnoHoje && c.isMesAtual && c.dia === diaHoje;
            const temTreino = c.treinos.length > 0;

            return (
              <div
                key={index}
                className={`min-h-[110px] sm:min-h-[135px] min-w-0 p-2 sm:p-2.5 transition-colors flex flex-col justify-between ${
                  !c.isMesAtual
                    ? 'bg-slate-50/60 text-slate-300'
                    : temTreino
                    ? 'bg-emerald-50/40 hover:bg-emerald-50/70'
                    : 'bg-white hover:bg-slate-50/60'
                }`}
              >
                {/* Topo da Célula: Número do Dia */}
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs sm:text-sm font-bold font-mono inline-flex items-center justify-center w-6 h-6 rounded-full ${
                      isToday
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : !c.isMesAtual
                        ? 'text-slate-300'
                        : temTreino
                        ? 'text-emerald-950 font-black'
                        : 'text-slate-700'
                    }`}
                  >
                    {c.dia}
                  </span>

                  {temTreino && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  )}
                </div>

                {/* Eventos / Treinos do Dia */}
                <div className="space-y-1 mt-1 flex-1">
                  {c.treinos.map((t) => {
                    const badge = CATEGORIA_BADGE[t.categoria] || CATEGORIA_BADGE.travessia;
                    const statusAtleta = getStatusAtleta?.(t) ?? null;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectTreino(t)}
                        className="w-full text-left p-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200/90 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all group cursor-pointer block overflow-hidden"
                      >
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <span className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded border ${badge.class}`}>
                            {badge.label}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5 text-slate-400" />
                            {t.horario_inicio.split(' ')[0]}
                          </span>
                        </div>
                        <p className="text-[11px] font-bold text-slate-900 truncate mt-0.5 group-hover:text-emerald-700 transition-colors">
                          {t.titulo}
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 mt-0.5 gap-1">
                          <span className="truncate max-w-[90px]">{t.local_nome.split('•')[0]}</span>
                          {statusAtleta === 'confirmado' ? (
                            <span className="font-bold text-emerald-700 flex items-center gap-0.5 shrink-0">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              OK
                            </span>
                          ) : statusAtleta === 'nao_vou' ? (
                            <span className="font-bold text-rose-600 flex items-center gap-0.5 shrink-0">
                              <XCircle className="w-2.5 h-2.5" />
                              Não
                            </span>
                          ) : (
                            <span className="font-semibold text-emerald-800 flex items-center gap-0.5 shrink-0">
                              <Users className="w-2.5 h-2.5" />
                              {t.participantes.length}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
