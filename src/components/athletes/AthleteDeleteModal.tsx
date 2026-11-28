'use client';

import React, { useState, useEffect } from 'react';
import { Atleta } from '@/types';
import { AlertTriangle, Trash2, X, ShieldAlert, Lock, ArrowRight } from 'lucide-react';

interface AthleteDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  atleta: Atleta | null;
  onConfirmDelete: (id: string) => void;
}

export function AthleteDeleteModal({
  isOpen,
  onClose,
  atleta,
  onConfirmDelete,
}: AthleteDeleteModalProps) {
  const [palavra, setPalavra] = useState('');
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPalavra('');
      setIsCapsLockOn(false);
    }
  }, [isOpen]);

  if (!isOpen || !atleta) return null;

  const matriculaFormatada = `#ZM-${String(atleta.matricula || 1).padStart(3, '0')}`;

  const checkCapsLock = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.getModifierState) {
      setIsCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const hasUppercase = /[A-Z]/.test(palavra);
  const showCapsLockWarning = isCapsLockOn || hasUppercase;
  const isConfirmed = palavra === 'excluir' && !showCapsLockWarning;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfirmed) return;
    onConfirmDelete(atleta.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-rose-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-rose-200" />
            <h2 className="font-bold text-base">Exclusão Definitiva de Atleta</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-rose-200 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Card com Dados do Atleta */}
          <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-2xl space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 text-sm">{atleta.nome}</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-900 text-cyan-300">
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
              Ao confirmar, o cadastro será excluído do sistema e a matrícula <strong className="text-slate-900">{matriculaFormatada}</strong> será <strong>aposentada permanentemente</strong>, não podendo ser reaproveitada por nenhum outro atleta.
            </p>
          </div>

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
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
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
