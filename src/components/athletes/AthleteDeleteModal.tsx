'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Atleta, AcaoMensalidadesExclusao } from '@/types';
import {
  AlertTriangle,
  Trash2,
  X,
  ShieldAlert,
  Lock,
  CheckCircle2,
  Clock,
  Ban,
  Receipt,
} from 'lucide-react';
import { DataService } from '@/lib/storage';
import { formatCurrency, formatDate } from '@/lib/utils';

interface AthleteDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  atleta: Atleta | null;
  onConfirmDelete: (
    id: string,
    opcoes?: { acaoMensalidadesAbertas?: AcaoMensalidadesExclusao }
  ) => void;
}

const MESES_CURTOS = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

export function AthleteDeleteModal({
  isOpen,
  onClose,
  atleta,
  onConfirmDelete,
}: AthleteDeleteModalProps) {
  const [palavra, setPalavra] = useState('');
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);
  const [acaoMensalidades, setAcaoMensalidades] = useState<AcaoMensalidadesExclusao | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPalavra('');
      setIsCapsLockOn(false);
      setAcaoMensalidades(null);
    }
  }, [isOpen, atleta?.id]);

  const resumoExclusao = useMemo(() => {
    if (!isOpen || !atleta) return null;
    return DataService.getResumoExclusaoAtleta(atleta.id);
  }, [isOpen, atleta]);

  if (!isOpen || !atleta) return null;

  const matriculaFormatada = `#ZM-${String(atleta.matricula || 1).padStart(3, '0')}`;
  const exigeDecisaoFinanceira = Boolean(resumoExclusao?.exigeDecisaoFinanceira);

  const checkCapsLock = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.getModifierState) {
      setIsCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const hasUppercase = /[A-Z]/.test(palavra);
  const showCapsLockWarning = isCapsLockOn || hasUppercase;
  const decisaoFinanceiraOk = !exigeDecisaoFinanceira || acaoMensalidades !== null;
  const isConfirmed = palavra === 'excluir' && !showCapsLockWarning && decisaoFinanceiraOk;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfirmed) return;
    onConfirmDelete(
      atleta.id,
      acaoMensalidades ? { acaoMensalidadesAbertas: acaoMensalidades } : undefined
    );
    onClose();
  };

  const mesVigenteLabel = resumoExclusao
    ? `${MESES_CURTOS[resumoExclusao.mesVigente - 1]}/${resumoExclusao.anoVigente}`
    : '';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-rose-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-rose-200" />
            <h2 className="font-bold text-base">Exclusão Definitiva de Atleta</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-rose-200 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {/* Card com Dados do Atleta */}
          <div className="p-3.5 bg-rose-50/50 border border-rose-200 rounded-2xl space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-900 text-sm">{atleta.nome}</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-900 text-cyan-300 shrink-0">
                {matriculaFormatada}
              </span>
            </div>
            <p className="text-[11px] text-slate-600">
              Modalidade: {atleta.plano_nome || 'Assessoria'} • Vencimento dia {atleta.dia_vencimento}
            </p>
          </div>

          {/* Aviso de Aposentadoria da Matrícula */}
          <div className="text-xs text-slate-600 space-y-1.5 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
            <p className="font-bold text-rose-700 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              Atenção: Esta ação é permanente e irreversível!
            </p>
            <p className="text-[11px] text-slate-600">
              Ao confirmar, o cadastro será excluído imediatamente do sistema e a matrícula <strong className="text-slate-900">{matriculaFormatada}</strong> será <strong>aposentada permanentemente</strong>, não podendo ser reaproveitada por nenhum outro atleta.
            </p>
          </div>

          {/* Aviso de Mensalidade Paga Preservada no Saldo */}
          {resumoExclusao && resumoExclusao.totalPagoGeral > 0 && (
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5 leading-relaxed">
                {resumoExclusao.mensalidadesPagasMesVigente.length > 0 ? (
                  <>
                    <p className="font-bold text-emerald-800">
                      Mensalidade paga no mês vigente ({mesVigenteLabel}): {formatCurrency(resumoExclusao.totalPagoMesVigente)}
                    </p>
                    <p className="text-[11px] text-emerald-800/90">
                      O valor já recebido <strong>permanece integralmente no saldo</strong>, no Painel Geral e no Fechamento Mensal (DRE) após a exclusão.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-bold text-emerald-800">
                      Histórico pago preservado ({formatCurrency(resumoExclusao.totalPagoGeral)})
                    </p>
                    <p className="text-[11px] text-emerald-800/90">
                      Todos os pagamentos já quitados anteriormente permanecem preservados no saldo e no Fechamento Mensal.
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Decisão Financeira Obrigatória para Mensalidade(s) em Aberto > R$ 0 */}
          {resumoExclusao && exigeDecisaoFinanceira && (
            <div className="p-3.5 bg-amber-50/70 border border-amber-300 rounded-2xl space-y-3">
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-amber-950">
                    Mensalidade em aberto detectada ({formatCurrency(resumoExclusao.totalAbertoCobravel)})
                  </p>
                  <p className="text-[11px] text-amber-900/90 leading-snug mt-0.5">
                    Escolha o que fazer com a(s) cobrança(s) pendente(s) após a exclusão deste atleta:
                  </p>
                </div>
              </div>

              {/* Lista resumida das parcelas em aberto */}
              <div className="space-y-1.5 max-h-28 overflow-y-auto">
                {resumoExclusao.mensalidadesAbertasCobraveis.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white rounded-lg border border-amber-200 text-[11px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-slate-800">
                        {MESES_CURTOS[m.mes_referencia - 1]}/{m.ano_referencia}
                      </span>
                      <span className="text-slate-500">
                        Venc. {formatDate(m.data_vencimento)}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                          m.status === 'atrasado'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {m.status === 'atrasado' ? 'Em atraso' : 'A vencer'}
                      </span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono shrink-0">
                      {formatCurrency(m.valor)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Opções Obrigatórias */}
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setAcaoMensalidades('cancelar_abertas')}
                  className={`text-left p-3 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-2.5 ${
                    acaoMensalidades === 'cancelar_abertas'
                      ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-500/20'
                      : 'bg-white border-slate-200 hover:border-amber-400'
                  }`}
                >
                  <div
                    className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      acaoMensalidades === 'cancelar_abertas'
                        ? 'border-rose-600 bg-rose-600'
                        : 'border-slate-300'
                    }`}
                  >
                    {acaoMensalidades === 'cancelar_abertas' && (
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Ban className="w-3.5 h-3.5 text-rose-600" />
                      Cancelar cobrança(s) em aberto
                    </p>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      Exclui o atleta e cancela a(s) mensalidade(s) acima, removendo das cobranças e da régua de WhatsApp.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAcaoMensalidades('manter_cobranca')}
                  className={`text-left p-3 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-2.5 ${
                    acaoMensalidades === 'manter_cobranca'
                      ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20'
                      : 'bg-white border-slate-200 hover:border-amber-400'
                  }`}
                >
                  <div
                    className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      acaoMensalidades === 'manter_cobranca'
                        ? 'border-emerald-600 bg-emerald-600'
                        : 'border-slate-300'
                    }`}
                  >
                    {acaoMensalidades === 'manter_cobranca' && (
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                      Continuar cobrando após a exclusão
                    </p>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      Exclui o atleta da base, mas mantém a(s) mensalidade(s) ativa(s) em Mensalidades e WhatsApp (como Ex-atleta) até a quitação.
                    </p>
                  </div>
                </button>
              </div>

              {acaoMensalidades === null && (
                <p className="text-[11px] font-semibold text-amber-800">
                  * Selecione uma das opções acima para habilitar a exclusão.
                </p>
              )}
            </div>
          )}

          {/* Campo de Palavra-Chave */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800">
              Para confirmar, digite exatamente <span className="text-rose-600 font-mono underline">excluir</span> em minúsculo:
            </label>
            <input
              type="text"
              autoFocus
              value={palavra}
              onChange={(e) => setPalavra(e.target.value)}
              onKeyDown={checkCapsLock}
              onKeyUp={checkCapsLock}
              placeholder="Digite excluir"
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 outline-none"
            />
          </div>

          {/* Alerta de Caps Lock Ativado ou Maiúsculas (Trava de Segurança) */}
          {showCapsLockWarning && (
            <div className="p-3 bg-amber-500 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-2 border-2 border-amber-600 animate-in fade-in duration-150">
              <Lock className="w-4 h-4 shrink-0 text-slate-950" />
              <span>
                {hasUppercase
                  ? "Atenção: Letras maiúsculas detectadas! A palavra deve ser digitada estritamente em minúsculo ('excluir'). Verifique se o Caps Lock está ativado."
                  : "Trava Ativa: A tecla Caps Lock está ativada no teclado. Desative-a para validar a exclusão."}
              </span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!isConfirmed}
              className="px-5 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:hover:bg-rose-600 text-white rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4" />
              Confirmar Exclusão Definitiva
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
