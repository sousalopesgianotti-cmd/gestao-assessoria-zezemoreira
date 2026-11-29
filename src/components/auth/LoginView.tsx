'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  AlertTriangle, 
  CheckCircle2, 
  Waves, 
  ShieldCheck, 
  HelpCircle,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function LoginView() {
  const { login } = useAuth();

  // Estados dos inputs estritamente limpos inicialmente
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [lembrar, setLembrar] = useState(false);

  // Visibilidade da senha e detecção de Caps Lock
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [capsLockAtivado, setCapsLockAtivado] = useState(false);

  // Feedback de status e carregamento
  const [erro, setErro] = useState<string | null>(null);
  const [isSubmetendo, setIsSubmetendo] = useState(false);
  const [modalAjudaAberto, setModalAjudaAberto] = useState(false);

  // Monitora a tecla Caps Lock globalmente nos campos
  const handleVerificarCapsLock = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.getModifierState) {
      setCapsLockAtivado(e.getModifierState('CapsLock'));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!usuario.trim()) {
      setErro('Por favor, digite seu e-mail ou usuário de acesso.');
      return;
    }

    if (!senha.trim()) {
      setErro('Por favor, informe sua senha.');
      return;
    }

    setIsSubmetendo(true);

    // Pequeno delay visual para feedback tátil suave
    setTimeout(() => {
      const res = login(usuario, senha, lembrar);
      if (!res.success) {
        setErro(res.message);
        setIsSubmetendo(false);
      }
    }, 350);
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center overflow-hidden bg-slate-950 font-sans selection:bg-emerald-500 selection:text-white">
      {/* Imagem de Fundo Aquático com Overlay de Alto Contraste */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/fundo_maratona_aquatica.jpg"
          alt="Maratona Aquática Zezé Moreira"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center scale-105 transform motion-safe:animate-pulse-slow filter brightness-[0.4] contrast-125"
        />
        {/* Gradiente Radial Náutico Profundo */}
        <div className="absolute inset-0 bg-radial from-slate-900/60 via-slate-950/85 to-slate-950/98" />
        {/* Detalhes de Luz Oceânica */}
        <div className="absolute top-0 inset-x-0 h-48 bg-gradient-to-b from-emerald-500/10 to-transparent blur-2xl pointer-events-none" />
      </div>

      {/* Conteúdo Principal / Card de Login */}
      <div className="relative z-10 w-full max-w-md px-4 py-8 sm:px-6">
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)] border border-white/40 p-6 sm:p-8 transition-all">
          
          {/* Topo: Logo Oficial da Touca Team Zezé Moreira */}
          <div className="flex flex-col items-center text-center">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden p-1 bg-gradient-to-tr from-amber-400 via-emerald-500 to-sky-500 shadow-xl mb-3">
              <div className="relative w-full h-full rounded-full overflow-hidden bg-slate-950 border-2 border-slate-900">
                <Image
                  src="/images/touca_zeze_moreira.jpg"
                  alt="Team Zezé Moreira - Assessoria Esportiva"
                  fill
                  priority
                  className="object-cover object-center scale-110"
                />
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold tracking-wide uppercase mb-1">
              <Waves className="w-3.5 h-3.5 text-emerald-600" />
              Águas Abertas & Natação
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
              Portal de Gestão
            </h1>
            <p className="text-xs text-slate-500 max-w-xs mt-0.5">
              Assessoria Esportiva Zezé Moreira • Desde 1990
            </p>
          </div>

          {/* Alerta de Erro */}
          {erro && (
            <div className="mt-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-shake">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed font-medium">
                {erro}
              </div>
            </div>
          )}

          {/* Formulário de Acesso */}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" autoComplete="off">
            
            {/* Campo Usuário / E-mail */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Usuário / E-mail
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                  onKeyDown={handleVerificarCapsLock}
                  onKeyUp={handleVerificarCapsLock}
                  autoComplete="off"
                  placeholder="andre_lopes2003@yahoo.com.br"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Campo Senha com Olho e Caps Lock */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Senha
                </label>
                <button
                  type="button"
                  onClick={() => setModalAjudaAberto(true)}
                  className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1"
                >
                  <HelpCircle className="w-3 h-3" />
                  Esqueceu a senha?
                </button>
              </div>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={mostrarSenha ? 'text' : 'password'}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  onKeyDown={handleVerificarCapsLock}
                  onKeyUp={handleVerificarCapsLock}
                  autoComplete="new-password"
                  placeholder="Digite sua senha"
                  className="w-full pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  title={mostrarSenha ? 'Ocultar senha' : 'Ver senha'}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  {mostrarSenha ? (
                    <EyeOff className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Indicador em tempo real de Caps Lock Ativado */}
              {capsLockAtivado && (
                <div className="mt-1.5 flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-lg text-[11px] font-bold text-amber-800 animate-fadeIn">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Atenção: A tecla <strong>Caps Lock</strong> está ativada.</span>
                </div>
              )}
            </div>

            {/* Checkbox Memorizar Usuário e Senha */}
            <div className="pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={lembrar}
                  onChange={(e) => setLembrar(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-slate-800">
                    Lembrar de mim neste dispositivo
                  </span>
                  <span className="text-[11px] text-slate-500 leading-tight mt-0.5">
                    Mantém você conectado com segurança sem solicitar senha a cada visita.
                  </span>
                </div>
              </label>
            </div>

            {/* Botão de Entrar */}
            <button
              type="submit"
              disabled={isSubmetendo}
              className="w-full mt-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/30 hover:shadow-emerald-600/40 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isSubmetendo ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Validando Credenciais...</span>
                </>
              ) : (
                <>
                  <span>Entrar no Sistema</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Rodapé do Card */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Acesso Seguro SSL 256-bit
            </span>
            <span className="font-semibold text-slate-500">v3.5 • 2026</span>
          </div>

        </div>

        {/* Rodapé Externo */}
        <p className="text-center text-[11px] text-slate-400 mt-4 drop-shadow">
          Área restrita à Assessoria Esportiva Zezé Moreira.
        </p>
      </div>

      {/* Modal de Ajuda / Recuperação de Acesso */}
      {modalAjudaAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-slate-800">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Recuperação de Credenciais
            </h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              O acesso inicial de Administrador padrão foi provisionado como:
            </p>
            <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono space-y-1">
              <div><strong className="text-slate-600">Usuário:</strong> <span className="text-emerald-700 select-all">andre_lopes2003@yahoo.com.br</span></div>
              <div><strong className="text-slate-600">Senha Padrão:</strong> <span className="text-emerald-700 select-all">Diplomata9864!</span></div>
            </div>
            <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
              Após entrar, você pode alterar seu e-mail e definir uma nova senha personalizada a qualquer momento através do menu de perfil na barra lateral.
            </p>
            <button
              type="button"
              onClick={() => setModalAjudaAberto(false)}
              className="mt-4 w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all"
            >
              Entendido, Voltar ao Login
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
