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
  logout: () => void;
  alterarCredenciais: (senhaAtual: string, novoEmail: string, novaSenha?: string) => { success: boolean; message: string; usuario?: Usuario };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [sessao, setSessao] = useState<SessaoUsuario | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Carrega sessão ao inicializar
  useEffect(() => {
    const carregarSessao = () => {
      const sessaoAtiva = DataService.getSessao();
      setSessao(sessaoAtiva);
      setIsLoading(false);
    };

    carregarSessao();

    const handleStorageUpdate = () => {
      const sessaoAtiva = DataService.getSessao();
      setSessao(sessaoAtiva);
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

  return (
    <AuthContext.Provider
      value={{
        sessao,
        usuario: sessao?.usuario || null,
        isAuthenticated: Boolean(sessao),
        isLoading,
        login,
        logout,
        alterarCredenciais,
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
