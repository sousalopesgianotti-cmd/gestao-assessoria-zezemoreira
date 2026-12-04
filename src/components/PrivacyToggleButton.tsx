'use client';

import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { usePrivacy } from '@/context/PrivacyContext';

interface PrivacyToggleButtonProps {
  variant?: 'dark' | 'light';
  className?: string;
}

/**
 * Botão reutilizável para alternar exibição/ocultação de valores financeiros
 * conectado ao PrivacyContext global. Oculto automaticamente na impressão.
 */
export function PrivacyToggleButton({
  variant = 'light',
  className = '',
}: PrivacyToggleButtonProps) {
  const { ocultarValores, toggleOcultarValores } = usePrivacy();

  const variantClasses =
    variant === 'dark'
      ? 'text-white bg-white/10 hover:bg-white/20 border-white/15 backdrop-blur-sm'
      : ocultarValores
        ? 'text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200 dark:text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700'
        : 'text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-200 dark:text-amber-200 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 dark:border-amber-700/60';

  const iconClasses =
    variant === 'dark'
      ? ocultarValores
        ? 'text-emerald-300'
        : 'text-amber-300'
      : ocultarValores
        ? 'text-emerald-600'
        : 'text-amber-600';

  return (
    <button
      type="button"
      onClick={toggleOcultarValores}
      title={
        ocultarValores
          ? 'Mostrar valores financeiros nesta sessão'
          : 'Ocultar todos os valores financeiros'
      }
      className={`px-3.5 py-2 text-xs font-semibold border rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer print:hidden ${variantClasses} ${className}`}
    >
      {ocultarValores ? (
        <Eye className={`w-4 h-4 ${iconClasses}`} />
      ) : (
        <EyeOff className={`w-4 h-4 ${iconClasses}`} />
      )}
      <span>{ocultarValores ? 'Mostrar Valores' : 'Ocultar Valores'}</span>
    </button>
  );
}
