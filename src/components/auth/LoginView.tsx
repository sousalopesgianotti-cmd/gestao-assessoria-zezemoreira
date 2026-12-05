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
  ArrowRight,
  Users
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { DataService } from '@/lib/storage';

export function LoginView() {
  const { login, loginAtleta } = useAuth();
  const [perfilAcesso, setPerfilAcesso] = useState<'atleta' | 'admin'>('atleta');

  // Estados dos inputs (inicializam vazios ou carregam se memorizados com 'Lembrar de mim')
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [lembrar, setLembrar] = useState(false);

  // Carrega credenciais memorizadas apenas quando estiver na aba Administrador
  useEffect(() => {
    const lembradas = DataService.getCredenciaisLembradas();
    if (lembradas && lembradas.lembrar && perfilAcesso === 'admin') {
      setUsuario(lembradas.usuario || '');
      setSenha(lembradas.senha || '');
      setLembrar(true);
    }
  }, [perfilAcesso]);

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

  const handleTrocarPerfil = (novoPerfil: 'atleta' | 'admin') => {
    setPerfilAcesso(novoPerfil);
    setErro(null);
    if (novoPerfil === 'atleta') {
      setUsuario('');
      setSenha('');
      setLembrar(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!usuario.trim()) {
      setErro(
        perfilAcesso === 'atleta'
          ? 'Por favor, informe seu CPF ou e-mail cadastrado.'
          : 'Por favor, digite seu e-mail ou usuário de acesso.'
      );
      return;
    }

    if (!senha.trim()) {
      setErro('Por favor, informe sua senha.');
      return;
    }

    setIsSubmetendo(true);

    // Sincroniza dados com Supabase em novos dispositivos móveis antes de autenticar o atleta
    if (perfilAcesso === 'atleta') {
      try {
        await DataService.sincronizarComSupabase();
      } catch {
        // Fallback Local-First mantido caso offline
      }
    }

    setTimeout(() => {
      const res =
        perfilAcesso === 'atleta'
          ? loginAtleta(usuario, senha, lembrar)
          : login(usuario, senha, lembrar);
      if (!res.success) {
        setErro(res.message);
        setIsSubmetendo(false);
      }
    }, 250);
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
        {/* Brilho Atmosférico em Gradiente Náutico atrás do Card */}
        <div className="absolute -top-12 -left-12 w-64 h-64 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-64 h-64 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative bg-slate-900/85 backdrop-blur-2xl rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] border border-slate-700/70 p-6 sm:p-8 transition-all overflow-hidden">
          {/* Filete Superior Luminoso em Gradiente */}
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500" />
          
          {/* Topo: Logo Oficial da Touca Team Zezé Moreira */}
          <div className="flex flex-col items-center text-center">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden p-1 bg-gradient-to-tr from-amber-400 via-emerald-500 to-sky-400 shadow-xl mb-3">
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

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold tracking-wide uppercase mb-1 shadow-inner">
              <Waves className="w-3.5 h-3.5 text-emerald-400" />
              Águas Abertas & Natação
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-1">
              {perfilAcesso === 'atleta' ? 'Portal do Atleta' : 'Portal de Gestão'}
            </h1>
            <p className="text-xs text-slate-400 max-w-xs mt-0.5">
              Assessoria Esportiva Zezé Moreira • Desde 1990
            </p>
          </div>

          {/* Seletor de Perfil (Área do Atleta vs Administrador) */}
          <div className="mt-5 grid grid-cols-2 gap-1.5 p-1 bg-slate-950/80 border border-slate-800 rounded-2xl">
            <button
              type="button"
              onClick={() => handleTrocarPerfil('atleta')}
              className={`min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                perfilAcesso === 'atleta'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Área do Atleta</span>
            </button>

            <button
              type="button"
              onClick={() => handleTrocarPerfil('admin')}
              className={`min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                perfilAcesso === 'admin'
                  ? 'bg-slate-800 text-white border border-slate-700 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span>Administrador</span>
            </button>
          </div>

          {/* Alerta de Erro */}
          {erro && (
            <div className="mt-4 p-3.5 rounded-2xl bg-rose-950/80 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2.5 animate-shake">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed font-medium">
                {erro}
              </div>
            </div>
          )}

          {/* Formulário de Acesso */}
          <form onSubmit={handleSubmit} className="mt-5 space-y-4" autoComplete="off">
            
            {/* Campo Usuário / E-mail ou CPF */}
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                {perfilAcesso === 'atleta' ? 'CPF ou E-mail Cadastrado' : 'Usuário / E-mail'}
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
                  placeholder={perfilAcesso === 'atleta' ? '000.000.000-00 ou e-mail' : 'Usuário'}
                  className="w-full pl-10 pr-4 py-3 sm:py-2.5 bg-slate-950/70 border border-slate-700/80 rounded-xl text-base sm:text-sm font-medium text-white placeholder:text-slate-500 focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all shadow-inner"
                />
              </div>
            </div>

            {/* Campo Senha com Olho e Caps Lock */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Senha
                </label>
                <button
                  type="button"
                  onClick={() => setModalAjudaAberto(true)}
                  className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 hover:underline flex items-center gap-1"
                >
                  <HelpCircle className="w-3 h-3" />
                  {perfilAcesso === 'atleta' ? '1º acesso / Ajuda' : 'Esqueceu a senha?'}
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
                  placeholder={perfilAcesso === 'atleta' ? '6 primeiros dígitos do CPF (1ª vez)' : 'Digite sua senha'}
                  className="w-full pl-10 pr-11 py-3 sm:py-2.5 bg-slate-950/70 border border-slate-700/80 rounded-xl text-base sm:text-sm font-medium text-white placeholder:text-slate-500 focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all shadow-inner"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  title={mostrarSenha ? 'Ocultar senha' : 'Ver senha'}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {mostrarSenha ? (
                    <EyeOff className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Indicador em tempo real de Caps Lock Ativado */}
              {capsLockAtivado && (
                <div className="mt-1.5 flex items-center gap-1.5 px-2.5 py-1 bg-amber-950/70 border border-amber-500/40 rounded-lg text-[11px] font-bold text-amber-300 animate-fadeIn">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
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
                  className="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-950/80 text-emerald-600 focus:ring-emerald-500/40 cursor-pointer"
                />
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-slate-200">
                    Lembrar de mim neste dispositivo
                  </span>
                  <span className="text-[11px] text-slate-400 leading-tight mt-0.5">
                    Mantém você conectado com segurança sem solicitar senha a cada visita.
                  </span>
                </div>
              </label>
            </div>

            {/* Botão de Entrar */}
            <button
              type="submit"
              disabled={isSubmetendo}
              className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-950/60 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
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
          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1 font-medium text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Acesso Seguro SSL 256-bit
            </span>
            <span className="font-semibold text-slate-500">v3.5 • 2026</span>
          </div>

        </div>

        {/* Rodapé Externo */}
        <p className="text-center text-[11px] text-slate-400/90 mt-4 drop-shadow">
          Área restrita à Assessoria Esportiva Zezé Moreira.
        </p>
      </div>

      {/* Modal de Ajuda / Recuperação de Acesso */}
      {modalAjudaAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
          <div className="bg-slate-900 rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-700 text-slate-100">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-400 flex items-center justify-center mb-3">
              <ShieldCheck className="w-5 h-5" />
            </div>
            {perfilAcesso === 'atleta' ? (
              <>
                <h3 className="text-base font-bold text-white">
                  Primeiro Acesso do Atleta
                </h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  Apenas atletas com cadastro <strong>ATIVO</strong> podem acessar pelo celular ou computador:
                </p>
                <div className="mt-3 p-3 bg-slate-950/80 rounded-xl border border-slate-800 text-xs space-y-1.5">
                  <div><strong className="text-slate-400">Login:</strong> <span className="text-emerald-400">Seu CPF ou e-mail cadastrado</span></div>
                  <div><strong className="text-slate-400">1ª Senha:</strong> <span className="text-emerald-400">6 primeiros dígitos do seu CPF</span></div>
                </div>
                <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
                  Após entrar, você pode definir sua própria senha pessoal clicando no botão <strong>Senha</strong> no topo da tela.
                </p>
              </>
            ) : (
              <>
                <h3 className="text-base font-bold text-white">
                  Recuperação de Credenciais
                </h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  O acesso inicial de Administrador padrão foi provisionado como:
                </p>
                <div className="mt-3 p-3 bg-slate-950/80 rounded-xl border border-slate-800 text-xs font-mono space-y-1">
                  <div><strong className="text-slate-400">Usuário:</strong> <span className="text-emerald-400 select-all">andre_lopes2003@yahoo.com.br</span></div>
                  <div><strong className="text-slate-400">Senha Padrão:</strong> <span className="text-emerald-400 select-all">Diplomata9864!</span></div>
                </div>
                <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
                  Após entrar, você pode alterar seu e-mail e definir uma nova senha personalizada a qualquer momento através do menu de perfil na barra lateral.
                </p>
              </>
            )}
            <button
              type="button"
              onClick={() => setModalAjudaAberto(false)}
              className="mt-4 w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-md"
            >
              Entendido, Voltar ao Login
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
