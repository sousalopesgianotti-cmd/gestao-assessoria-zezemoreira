'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Mensalidade, PixConfig } from '@/types';
import {
  X,
  Send,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Smartphone,
  Calendar
} from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  formatPhone,
  buildWhatsAppMessage,
  resolverTipoCobranca,
  getDiferencaDiasVencimento
} from '@/lib/utils';

interface CobrancaLoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  mensalidadesSelecionadas: Mensalidade[];
  pixConfig?: PixConfig;
  onDisparoExecutado: (mensalidade: Mensalidade, tipo: 'prevencao_3d' | 'dia_vencimento' | 'atraso_2d') => void;
}

interface ItemFilaCobranca {
  mensalidade: Mensalidade;
  tipo: 'prevencao_3d' | 'dia_vencimento' | 'atraso_2d';
  mensagem: string;
  whatsUrl: string;
  labelPrazo: string;
}

export function CobrancaLoteModal({
  isOpen,
  onClose,
  mensalidadesSelecionadas,
  pixConfig,
  onDisparoExecutado,
}: CobrancaLoteModalProps) {
  const [enviadosIds, setEnviadosIds] = useState<Set<string>>(new Set());
  const [copiadoId, setCopiadoId] = useState<string | null>(null);
  const [expandidoId, setExpandidoId] = useState<string | null>(null);
  const [avisoPopup, setAvisoPopup] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setEnviadosIds(new Set());
      setCopiadoId(null);
      setExpandidoId(mensalidadesSelecionadas[0]?.id || null);
      setAvisoPopup(null);
    }
    // Reseta o estado da fila apenas ao abrir o modal, preservando enviados após atualizações de histórico
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const itensFila: ItemFilaCobranca[] = useMemo(() => {
    return mensalidadesSelecionadas.map((m) => {
      const tipo = resolverTipoCobranca(m);
      const mensagem = buildWhatsAppMessage(tipo, {
        nomeAtleta: m.atleta_nome || 'Atleta',
        valor: m.valor,
        dataVencimento: m.data_vencimento,
        pixConfig,
      });
      const cleanPhone = (m.atleta_whatsapp || '').replace(/\D/g, '');
      const whatsUrl = `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(mensagem)}`;

      const diffDias = getDiferencaDiasVencimento(m.data_vencimento);
      let labelPrazo = `Venc. ${formatDate(m.data_vencimento)}`;
      if (diffDias !== null) {
        if (diffDias < 0) labelPrazo = `Atrasado (${Math.abs(diffDias)}d)`;
        else if (diffDias === 0) labelPrazo = 'Vence Hoje';
        else if (diffDias === 1) labelPrazo = 'Vence Amanhã';
        else labelPrazo = `Vence em ${diffDias}d`;
      }

      return {
        mensalidade: m,
        tipo,
        mensagem,
        whatsUrl,
        labelPrazo,
      };
    });
  }, [mensalidadesSelecionadas, pixConfig]);

  if (!isOpen) return null;

  const totalItens = itensFila.length;
  const totalEnviados = itensFila.filter((i) => enviadosIds.has(i.mensalidade.id)).length;
  const restantes = itensFila.filter((i) => !enviadosIds.has(i.mensalidade.id));
  const progressoPercent = totalItens > 0 ? Math.round((totalEnviados / totalItens) * 100) : 0;

  const marcarComoEnviado = (item: ItemFilaCobranca) => {
    setEnviadosIds((prev) => {
      const next = new Set(prev);
      next.add(item.mensalidade.id);
      return next;
    });
    onDisparoExecutado(item.mensalidade, item.tipo);
  };

  const handleEnviarIndividual = (item: ItemFilaCobranca) => {
    setAvisoPopup(null);
    window.open(item.whatsUrl, '_blank');
    marcarComoEnviado(item);
  };

  const handleEnviarProximo = () => {
    const proximo = restantes[0];
    if (!proximo) return;
    setExpandidoId(proximo.mensalidade.id);
    handleEnviarIndividual(proximo);
  };

  const handleAbrirTodosSimultaneamente = () => {
    if (restantes.length === 0) return;
    setAvisoPopup(null);
    let abertos = 0;
    let bloqueados = 0;

    restantes.forEach((item) => {
      const win = window.open(item.whatsUrl, '_blank');
      if (win) {
        abertos++;
        marcarComoEnviado(item);
      } else {
        bloqueados++;
      }
    });

    if (bloqueados > 0) {
      setAvisoPopup(
        `O navegador bloqueou ${bloqueados} janela(s) pop-up simultânea(s) (apenas ${abertos} aberta(s)). Use o botão "Enviar Próximo no WhatsApp" abaixo para disparar um a um com 1 clique, ou libere pop-ups para este site.`
      );
    }
  };

  const handleCopiar = async (item: ItemFilaCobranca) => {
    try {
      await navigator.clipboard.writeText(item.mensagem);
      setCopiadoId(item.mensalidade.id);
      setTimeout(() => setCopiadoId(null), 2000);
    } catch {
      alert('Não foi possível copiar automaticamente. Expanda a mensagem para selecionar e copiar.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600/25 border border-emerald-500/40 rounded-xl">
              <MessageSquare className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="font-bold text-base">Fila Assistida de Cobrança em Lote</h2>
              <p className="text-xs text-slate-300">
                {totalItens} atleta(s) selecionado(s) — cada envio usa a mensagem específica do atleta
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Fechar fila de cobrança"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de Progresso */}
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200/80 space-y-2 shrink-0">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">
              Progresso da Fila: <strong className="text-emerald-700">{totalEnviados}</strong> de <strong>{totalItens}</strong> enviado(s)
            </span>
            <span className="font-bold text-slate-600">{progressoPercent}%</span>
          </div>
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${progressoPercent}%` }}
            />
          </div>

          {avisoPopup && (
            <div className="mt-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{avisoPopup}</span>
            </div>
          )}
        </div>

        {/* Lista de Atletas na Fila */}
        <div className="p-5 overflow-y-auto space-y-3 flex-1">
          {itensFila.map((item, idx) => {
            const m = item.mensalidade;
            const enviado = enviadosIds.has(m.id);
            const isExpanded = expandidoId === m.id;
            const isCopiado = copiadoId === m.id;

            return (
              <div
                key={m.id}
                className={`rounded-xl border transition-all overflow-hidden ${
                  enviado
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
                }`}
              >
                <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                        enviado ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {enviado ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-xs font-bold text-slate-900 truncate">{m.atleta_nome}</p>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                          {item.labelPrazo}
                        </span>
                        {enviado && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3" />
                            Enviado
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 text-[11px] text-slate-500 mt-1 flex-wrap">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Smartphone className="w-3 h-3 text-slate-400" />
                          {formatPhone(m.atleta_whatsapp || '')}
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {formatDate(m.data_vencimento)}
                        </span>
                        <span>•</span>
                        <strong className="text-slate-900">{formatCurrency(m.valor)}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Ações Individuais */}
                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setExpandidoId(isExpanded ? null : m.id)}
                      className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1"
                    >
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      {isExpanded ? 'Ocultar Texto' : 'Ver Mensagem'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopiar(item)}
                      className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1"
                      title="Copiar mensagem específica"
                    >
                      {isCopiado ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {isCopiado ? 'Copiado!' : 'Copiar'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEnviarIndividual(item)}
                      className={`px-3 py-1.5 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1 shadow-xs ${
                        enviado
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {enviado ? 'Reabrir WhatsApp' : 'Enviar WhatsApp'}
                    </button>
                  </div>
                </div>

                {/* Preview Expandido da Mensagem Específica */}
                {isExpanded && (
                  <div className="px-4 pb-3.5 pt-1">
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs text-slate-700 whitespace-pre-line font-sans leading-relaxed">
                      {item.mensagem}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer com Ações em Lote */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors"
          >
            {restantes.length === 0 ? 'Concluir e Fechar' : 'Fechar'}
          </button>

          <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap justify-end">
            <button
              type="button"
              onClick={handleAbrirTodosSimultaneamente}
              disabled={restantes.length === 0}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 rounded-xl transition-colors flex items-center gap-1.5"
              title="Tenta abrir todas as abas de WhatsApp de uma vez (requer pop-ups permitidos no navegador)"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Abrir Todos Simultaneamente ({restantes.length})
            </button>

            <button
              type="button"
              onClick={handleEnviarProximo}
              disabled={restantes.length === 0}
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              {restantes.length === 0
                ? 'Todos Enviados!'
                : `Enviar Próximo no WhatsApp (${restantes.length} restante${restantes.length > 1 ? 's' : ''}) →`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
