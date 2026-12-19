'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Mensalidade, ItemVarredura } from '@/types';
import { 
  X, 
  Send, 
  Clock, 
  AlertTriangle, 
  Calendar, 
  CheckSquare, 
  Square,
  ShieldCheck,
  Smartphone,
  Filter,
  Users
} from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  formatPhone,
  calcularItensVarreduraRegua,
  getDiferencaDiasVencimento,
  resolverTipoCobranca
} from '@/lib/utils';
import { DataService } from '@/lib/storage';

interface ReguaConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  mensalidadesDoMes: Mensalidade[];
  onConfirmarDisparo: (itensSelecionados: ItemVarredura[]) => void;
}

export function ReguaConfirmModal({
  isOpen,
  onClose,
  mensalidadesDoMes,
  onConfirmarDisparo,
}: ReguaConfirmModalProps) {
  // Modo de filtro: Janela Inteligente (3 dias + atrasados) ou Todos os Pendentes do Mês
  const [modoFiltro, setModoFiltro] = useState<'janela_3d' | 'todos_pendentes'>('janela_3d');
  const [itens, setItens] = useState<ItemVarredura[]>([]);
  const [isEnviando, setIsEnviando] = useState(false);

  // Calcula itens da Janela 3D
  const itensJanela3d = useMemo(() => {
    return calcularItensVarreduraRegua(mensalidadesDoMes);
  }, [mensalidadesDoMes]);

  // Calcula todos os pendentes do mês
  const itensTodosPendentes = useMemo(() => {
    return mensalidadesDoMes
      .filter(m => m.status !== 'pago' && m.valor > 0 && m.atleta_whatsapp && m.atleta_whatsapp.trim() !== '')
      .map(m => {
        const diffDias = getDiferencaDiasVencimento(m.data_vencimento) ?? 0;
        const tipoDisparo = resolverTipoCobranca(m);
        let categoriaPrazo: 'atrasado' | 'hoje' | 'a_vencer' = 'a_vencer';
        let descricaoPrazo = `Vence em ${diffDias} dias`;

        if (diffDias < 0) {
          categoriaPrazo = 'atrasado';
          descricaoPrazo = diffDias === -1 ? 'Venceu ontem' : `Atrasado há ${Math.abs(diffDias)} dias`;
        } else if (diffDias === 0) {
          categoriaPrazo = 'hoje';
          descricaoPrazo = 'Vence Hoje';
        } else if (diffDias === 1) {
          descricaoPrazo = 'Vence amanhã';
        }

        return {
          mensalidade: m,
          tipoDisparo,
          categoriaPrazo,
          diasDiferenca: diffDias,
          descricaoPrazo,
          selecionado: true,
        } as ItemVarredura;
      })
      .sort((a, b) => a.diasDiferenca - b.diasDiferenca);
  }, [mensalidadesDoMes]);

  // Ao abrir o modal ou mudar o modo de filtro, recarrega a lista
  useEffect(() => {
    if (isOpen) {
      const base = modoFiltro === 'janela_3d' ? itensJanela3d : itensTodosPendentes;
      setItens(base.map(i => ({ ...i, selecionado: true })));
      setIsEnviando(false);
    }
  }, [isOpen, modoFiltro, itensJanela3d, itensTodosPendentes]);

  if (!isOpen) return null;

  const itensSelecionados = itens.filter(i => i.selecionado);
  const totalSelecionados = itensSelecionados.length;
  const valorTotalSelecionado = itensSelecionados.reduce((acc, i) => acc + i.mensalidade.valor, 0);

  const qtdAtrasados = itens.filter(i => i.categoriaPrazo === 'atrasado').length;
  const qtdHoje = itens.filter(i => i.categoriaPrazo === 'hoje').length;
  const qtdAVencer = itens.filter(i => i.categoriaPrazo === 'a_vencer').length;

  const toggleItem = (idMensalidade: string) => {
    setItens(prev =>
      prev.map(item =>
        item.mensalidade.id === idMensalidade
          ? { ...item, selecionado: !item.selecionado }
          : item
      )
    );
  };

  const handleMarcarTodos = (marcar: boolean) => {
    setItens(prev => prev.map(item => ({ ...item, selecionado: marcar })));
  };

  const handleConfirmar = () => {
    if (totalSelecionados === 0) return;
    setIsEnviando(true);
    onConfirmarDisparo(itensSelecionados);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        {/* Header Nobre */}
        <div className="px-6 py-5 bg-gradient-to-r from-emerald-800 to-teal-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
              <Send className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight">Confirmação da Varredura da Régua</h3>
              <p className="text-xs text-emerald-200/80">
                {modoFiltro === 'janela_3d' 
                  ? 'Modo: Janela Inteligente de 3 Dias Corridos + Atrasados'
                  : 'Modo: Visão Completa de Todos os Pendentes do Mês'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isEnviando}
            className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Seletor de Modo de Varredura */}
        <div className="px-6 py-3 bg-slate-100/90 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            Filtro da Varredura:
          </span>

          <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 text-xs shadow-xs">
            <button
              type="button"
              onClick={() => setModoFiltro('janela_3d')}
              className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                modoFiltro === 'janela_3d'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Janela 3 Dias ({itensJanela3d.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setModoFiltro('todos_pendentes')}
              className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                modoFiltro === 'todos_pendentes'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Todos Pendentes ({itensTodosPendentes.length})</span>
            </button>
          </div>
        </div>

        {/* Indicadores de Resumo */}
        <div className="p-4 bg-slate-50 border-b border-slate-100 grid grid-cols-3 gap-3 text-center shrink-0">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex items-center justify-center gap-1">
              <Clock className="w-3 h-3 text-emerald-600" />
              A Vencer
            </span>
            <p className="text-sm font-bold text-emerald-700 mt-0.5">{qtdAVencer + qtdHoje} atletas</p>
          </div>

          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex items-center justify-center gap-1">
              <AlertTriangle className="w-3 h-3 text-rose-500" />
              Em Atraso
            </span>
            <p className="text-sm font-bold text-rose-600 mt-0.5">{qtdAtrasados} atletas</p>
          </div>

          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
              Total Selecionado
            </span>
            <p className="text-sm font-bold text-slate-900 mt-0.5">
              {totalSelecionados} • {formatCurrency(valorTotalSelecionado)}
            </p>
          </div>
        </div>

        {/* Barra de Ações de Seleção */}
        {itens.length > 0 && (
          <div className="px-6 py-2.5 bg-white border-b border-slate-100 flex items-center justify-between text-xs text-slate-500 shrink-0">
            <span>
              Desmarque quem não deseja notificar nesta execução:
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleMarcarTodos(true)}
                className="text-emerald-700 hover:text-emerald-800 font-semibold text-[11px] hover:underline"
              >
                Marcar Todos
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => handleMarcarTodos(false)}
                className="text-slate-500 hover:text-slate-700 font-semibold text-[11px] hover:underline"
              >
                Desmarcar Todos
              </button>
            </div>
          </div>
        )}

        {/* Lista de Atletas Elegíveis */}
        <div className="p-6 overflow-y-auto space-y-2 flex-1">
          {itens.length === 0 ? (
            <div className="text-center py-10 px-4 bg-emerald-50/50 rounded-2xl border border-emerald-100/80">
              <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto mb-2.5" />
              <h4 className="font-bold text-emerald-950 text-sm">Tudo 100% em dia na Janela de 3 Dias!</h4>
              <p className="text-xs text-emerald-800/80 max-w-sm mx-auto mt-1">
                Nenhum atleta vence nos próximos 3 dias corridos ou está em atraso. Os atletas de datas posteriores permanecem preservados para não serem notificados prematuramente.
              </p>
              <button
                type="button"
                onClick={() => setModoFiltro('todos_pendentes')}
                className="mt-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Ver Todos os Pendentes do Mês ({itensTodosPendentes.length})</span>
              </button>
            </div>
          ) : (
            itens.map((item) => {
              const m = item.mensalidade;
              const isAtrasado = item.categoriaPrazo === 'atrasado';
              const isHoje = item.categoriaPrazo === 'hoje';

              return (
                <div
                  key={m.id}
                  onClick={() => toggleItem(m.id)}
                  className={`p-3.5 rounded-xl border transition-all flex items-center justify-between cursor-pointer select-none ${
                    item.selecionado
                      ? isAtrasado
                        ? 'bg-rose-50/40 border-rose-200 hover:bg-rose-50/70'
                        : isHoje
                        ? 'bg-amber-50/40 border-amber-200 hover:bg-amber-50/70'
                        : 'bg-emerald-50/40 border-emerald-200 hover:bg-emerald-50/70'
                      : 'bg-slate-50 border-slate-200 text-slate-400 opacity-60 hover:opacity-80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      className="text-slate-600 shrink-0 cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleItem(m.id);
                      }}
                    >
                      {item.selecionado ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <p className={`text-xs font-bold truncate flex items-center gap-1.5 ${item.selecionado ? 'text-slate-900' : 'text-slate-500'}`}>
                        <span className="truncate">{m.atleta_nome || 'Atleta'}</span>
                        {DataService.isAtletaExcluidoId(m.atleta_id) && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-slate-200 text-slate-700 border border-slate-300 shrink-0">
                            Ex-atleta
                          </span>
                        )}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                        <span className="flex items-center gap-1 font-mono">
                          <Smartphone className="w-3 h-3 text-slate-400" />
                          {formatPhone(m.atleta_whatsapp || '')}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          Vencimento: {formatDate(m.data_vencimento)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 text-right">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isAtrasado
                          ? 'bg-rose-100 text-rose-800'
                          : isHoje
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {item.descricaoPrazo}
                    </span>

                    <span className="text-xs font-bold text-slate-900 font-mono min-w-[70px]">
                      {formatCurrency(m.valor)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer com Ações */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isEnviando}
            className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleConfirmar}
            disabled={totalSelecionados === 0 || isEnviando}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow-md flex items-center gap-2 cursor-pointer"
          >
            {isEnviando ? (
              <>
                <span className="animate-spin text-sm">⏳</span>
                <span>Processando Disparos...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Confirmar e Disparar ({totalSelecionados})</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
