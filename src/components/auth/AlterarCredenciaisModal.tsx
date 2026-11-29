'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  KeyRound,
  Save
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface AlterarCredenciaisModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AlterarCredenciaisModal({ isOpen, onClose }: AlterarCredenciaisModalProps) {
  const { usuario, alterarCredenciais } = useAuth();

  const [senhaAtual, setSenhaAtual] = useState('');
  const [novoEmail, setNovoEmail] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState('');

  // Estados de visualização de senha
  const [mostrarSenhaAtual, setMostrarSenhaAtual] = useState(false);
  const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);

  // Detecção de Caps Lock
  const [capsLockAtivado, setCapsLockAtivado] = useState(false);

  // Feedback de erro / sucesso
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [isSalvando, setIsSalvando] = useState(false);

  // Inicializa o e-mail atual quando abrir
  useEffect(() => {
    if (isOpen && usuario) {
      setNovoEmail(usuario.email || '');
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmarNovaSenha('');
      setErro(null);
      setSucesso(null);
      setIsSalvando(false);
      setCapsLockAtivado(false);
    }
  }, [isOpen, usuario]);

  const handleVerificarCapsLock = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.getModifierState) {
      setCapsLockAtivado(e.getModifierState('CapsLock'));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setSucesso(null);

    if (!senhaAtual.trim()) {
      setErro('A Senha Atual é obrigatória para validar sua identidade.');
      return;
    }

    if (!novoEmail.trim() || !novoEmail.includes('@')) {
      setErro('Informe um endereço de e-mail válido.');
      return;
    }

    if (novaSenha && novaSenha.trim() !== '') {
      if (novaSenha.trim().length < 6) {
        setErro('A nova senha deve possuir no mínimo 6 caracteres.');
        return;
      }
      if (novaSenha.trim() !== confirmarNovaSenha.trim()) {
        setErro('A confirmação da nova senha não coincide.');
        return;
      }
    }

    setIsSalvando(true);

    setTimeout(() => {
      const res = alterarCredenciais(senhaAtual, novoEmail, novaSenha || undefined);
      setIsSalvando(false);

      if (res.success) {
        setSucesso(res.message);
        setSenhaAtual('');
        setNovaSenha('');
        setConfirmarNovaSenha('');
        // Fecha após 1.5s para o usuário visualizar o sucesso
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        setErro(res.message);
      }
    }, 400);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn font-sans">
      <div 
        className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho do Modal */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white leading-tight">
                Alterar Credenciais de Acesso
              </h3>
              <p className="text-xs text-slate-300">
                Administrador • {usuario?.nome || 'Zezé Moreira'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-700/50 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback de Sucesso */}
        {sucesso && (
          <div className="m-6 mb-0 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-900 text-xs font-semibold animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold">{sucesso}</p>
              <p className="text-[11px] text-emerald-700 mt-0.5">As novas credenciais já estão ativas para os próximos logins.</p>
            </div>
          </div>
        )}

        {/* Feedback de Erro */}
        {erro && (
          <div className="m-6 mb-0 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-rose-800 text-xs font-medium animate-shake">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              {erro}
            </div>
          </div>
        )}

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4" autoComplete="off">
          
          {/* E-mail / Usuário */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              E-mail de Login
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                value={novoEmail}
                onChange={(e) => setNovoEmail(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">
              Validação de Segurança
            </div>

            {/* Senha Atual */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Senha Atual <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={mostrarSenhaAtual ? 'text' : 'password'}
                  value={senhaAtual}
                  onChange={(e) => setSenhaAtual(e.target.value)}
                  onKeyDown={handleVerificarCapsLock}
                  onKeyUp={handleVerificarCapsLock}
                  required
                  placeholder="Informe sua senha atual"
                  className="w-full pl-10 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenhaAtual(!mostrarSenhaAtual)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {mostrarSenhaAtual ? <EyeOff className="w-4 h-4 text-emerald-600" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-3">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Nova Senha (Opcional)
            </div>

            {/* Nova Senha */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nova Senha (mínimo 6 dígitos)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={mostrarNovaSenha ? 'text' : 'password'}
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  onKeyDown={handleVerificarCapsLock}
                  onKeyUp={handleVerificarCapsLock}
                  placeholder="Deixe em branco para manter a atual"
                  className="w-full pl-10 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setMostrarNovaSenha(!mostrarNovaSenha)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {mostrarNovaSenha ? <EyeOff className="w-4 h-4 text-emerald-600" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirmação Nova Senha */}
            {novaSenha.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Confirmar Nova Senha
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={mostrarConfirmarSenha ? 'text' : 'password'}
                    value={confirmarNovaSenha}
                    onChange={(e) => setConfirmarNovaSenha(e.target.value)}
                    onKeyDown={handleVerificarCapsLock}
                    onKeyUp={handleVerificarCapsLock}
                    placeholder="Repita a nova senha"
                    className="w-full pl-10 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarConfirmarSenha(!mostrarConfirmarSenha)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {mostrarConfirmarSenha ? <EyeOff className="w-4 h-4 text-emerald-600" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {/* Alerta de Caps Lock */}
            {capsLockAtivado && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-lg text-[11px] font-bold text-amber-800 animate-fadeIn">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Atenção: Caps Lock está ativado.</span>
              </div>
            )}
          </div>

          {/* Botões de Ação */}
          <div className="pt-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSalvando}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-all"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSalvando}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/30 hover:shadow-emerald-600/40 transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              {isSalvando ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Salvar Alterações</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
