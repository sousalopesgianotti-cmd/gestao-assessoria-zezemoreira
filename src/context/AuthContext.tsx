'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { SessaoUsuario, Usuario } from '@/types';
import { DataService } from '@/lib/storage';

interface AuthContextType {
  sessao: SessaoUsuario | null;
  usuario: Omit<Usuario, 'senha'> | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, senha: string, lembrar?: boolean) => { success: boolean; message: string };
  loginAtleta: (identificador: string, senha: string, lembrar?: boolean) => { success: boolean; message: string };
  logout: () => void;
  alterarCredenciais: (senhaAtual: string, novoEmail: string, novaSenha?: string) => { success: boolean; message: string; usuario?: Usuario };
  alterarSenhaAtleta: (senhaAtual: string, novaSenha: string) => { success: boolean; message: string };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [sessao, setSessao] = useState<SessaoUsuario | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Carrega sessão ao inicializar e bloqueia sessão de atleta caso não esteja mais ativo
  useEffect(() => {
    const carregarSessao = () => {
      const sessaoAtiva = DataService.getSessao();
      if (sessaoAtiva?.usuario?.papel === 'atleta' && !DataService.validarAtletaAtivoSessao(sessaoAtiva)) {
        DataService.clearSessao();
        setSessao(null);
      } else {
        setSessao(sessaoAtiva);
      }
      setIsLoading(false);
    };

    carregarSessao();

    const handleStorageUpdate = () => {
      const sessaoAtiva = DataService.getSessao();
      if (sessaoAtiva?.usuario?.papel === 'atleta' && !DataService.validarAtletaAtivoSessao(sessaoAtiva)) {
        DataService.clearSessao();
        setSessao(null);
      } else {
        setSessao(sessaoAtiva);
      }
    };

    window.addEventListener('zeze_storage_updated', handleStorageUpdate);
    return () => {
      window.removeEventListener('zeze_storage_updated', handleStorageUpdate);
    };
  }, []);

  const login = (email: string, senha: string, lembrar: boolean = false) => {
    const res = DataService.autenticar(email, senha, lembrar);
    if (res.success && res.sessao) {
      setSessao(res.sessao);
    }
    return { success: res.success, message: res.message };
  };

  const loginAtleta = (identificador: string, senha: string, lembrar: boolean = false) => {
    const res = DataService.autenticarAtleta(identificador, senha, lembrar);
    if (res.success && res.sessao) {
      setSessao(res.sessao);
    }
    return { success: res.success, message: res.message };
  };

  const logout = () => {
    DataService.clearSessao();
    setSessao(null);
  };

  const alterarCredenciais = (senhaAtual: string, novoEmail: string, novaSenha?: string) => {
    const res = DataService.alterarCredenciaisAdmin(senhaAtual, novoEmail, novaSenha);
    if (res.success) {
      const sessaoAtualizada = DataService.getSessao();
      setSessao(sessaoAtualizada);
    }
    return res;
  };

  const alterarSenhaAtleta = (senhaAtual: string, novaSenha: string) => {
    if (!sessao || sessao.usuario.papel !== 'atleta') {
      return { success: false, message: 'Sessão de atleta não identificada.' };
    }
    const atletaAtivo = DataService.validarAtletaAtivoSessao(sessao);
    if (!atletaAtivo) {
      logout();
      return { success: false, message: 'Cadastro inativo no momento.' };
    }
    return DataService.alterarSenhaAtleta(atletaAtivo.id, senhaAtual, novaSenha);
  };

  return (
    <AuthContext.Provider
      value={{
        sessao,
        usuario: sessao?.usuario || null,
        isAuthenticated: Boolean(sessao),
        isLoading,
        login,
        loginAtleta,
        logout,
        alterarCredenciais,
        alterarSenhaAtleta,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return context;
}
