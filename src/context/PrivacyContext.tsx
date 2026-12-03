'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from './AuthContext';

interface PrivacyContextType {
  ocultarValores: boolean;
  toggleOcultarValores: () => void;
  setOcultarValores: (ocultar: boolean) => void;
  displayCurrency: (value: number) => string;
  displayPercent: (value: number) => string;
}

const PrivacyContext = createContext<PrivacyContextType | undefined>(undefined);

export const MASKED_CURRENCY = 'R$ •••••';
export const MASKED_PERCENT = '••%';

export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  // Fail-closed visual: inicia sempre oculto ao abrir, recarregar ou trocar sessão
  const [ocultarValores, setOcultarValores] = useState<boolean>(true);

  useEffect(() => {
    setOcultarValores(true);
  }, [isAuthenticated]);

  const toggleOcultarValores = () => {
    setOcultarValores((prev) => !prev);
  };

  const displayCurrency = (value: number): string => {
    if (ocultarValores) return MASKED_CURRENCY;
    return formatCurrency(value);
  };

  const displayPercent = (value: number): string => {
    if (ocultarValores) return MASKED_PERCENT;
    return `${value}%`;
  };

  return (
    <PrivacyContext.Provider
      value={{
        ocultarValores,
        toggleOcultarValores,
        setOcultarValores,
        displayCurrency,
        displayPercent,
      }}
    >
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacy(): PrivacyContextType {
  const ctx = useContext(PrivacyContext);
  if (!ctx) {
    throw new Error('usePrivacy deve ser usado dentro de PrivacyProvider');
  }
  return ctx;
}
