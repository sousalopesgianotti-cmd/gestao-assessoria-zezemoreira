'use client';

import React, { useState, useEffect } from 'react';
import { PixConfig, TipoChavePix } from '@/types';
import { X, QrCode, Smartphone, Building2, Mail, UserCheck, Check, AlertCircle } from 'lucide-react';

interface PixConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentConfig: PixConfig;
  onSave: (newConfig: PixConfig) => void;
}

export function PixConfigModal({
  isOpen,
  onClose,
  currentConfig,
  onSave,
}: PixConfigModalProps) {
  const [tipo, setTipo] = useState<TipoChavePix>(currentConfig.tipo || 'Celular');
  const [chave, setChave] = useState(currentConfig.chave || '');
  const [titular, setTitular] = useState(currentConfig.titular || '');
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTipo(currentConfig.tipo || 'Celular');
      setChave(currentConfig.chave || '');
      setTitular(currentConfig.titular || '');
      setErro(null);
      setSucesso(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  // Funções de formatação e máscaras
  const formatarChave = (valor: string, tipoEscolhido: TipoChavePix): string => {
    if (tipoEscolhido === 'Celular') {
      const nums = valor.replace(/\D/g, '').slice(0, 11);
      if (nums.length <= 10) {
        return nums.replace(/(\d{2})(\d{4})(\d{0,4})/, (m, p1, p2, p3) => {
          return p3 ? `(${p1}) ${p2}-${p3}` : p2 ? `(${p1}) ${p2}` : nums.length ? `(${p1}` : '';
        });
      }
      return nums.replace(/(\d{2})(\d{5})(\d{0,4})/, (m, p1, p2, p3) => {
        return p3 ? `(${p1}) ${p2}-${p3}` : p2 ? `(${p1}) ${p2}` : nums.length ? `(${p1}` : '';
      });
    }

    if (tipoEscolhido === 'CNPJ') {
      const nums = valor.replace(/\D/g, '').slice(0, 14);
      return nums.replace(
        /(\d{2})(\d{0,3})(\d{0,3})(\d{0,4})(\d{0,2})/,
        (m, p1, p2, p3, p4, p5) => {
          let res = p1;
          if (p2) res += `.${p2}`;
          if (p3) res += `.${p3}`;
          if (p4) res += `/${p4}`;
          if (p5) res += `-${p5}`;
          return res;
        }
      );
    }

    return valor.trim();
  };

  const handleTipoChange = (novoTipo: TipoChavePix) => {
    setTipo(novoTipo);
    setErro(null);
  };

  const handleChaveChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (tipo === 'Celular' || tipo === 'CNPJ') {
      setChave(formatarChave(raw, tipo));
    } else {
      setChave(raw);
    }
    if (erro) setErro(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const chaveLimpa = chave.trim();
    const titularLimpo = titular.trim();

    if (!chaveLimpa) {
      setErro('Por favor, informe a Chave Pix.');
      return;
    }

    if (tipo === 'Celular') {
      const digitos = chaveLimpa.replace(/\D/g, '');
      if (digitos.length < 10 || digitos.length > 11) {
        setErro('O número de celular deve conter DDD + 8 ou 9 dígitos.');
        return;
      }
    } else if (tipo === 'CNPJ') {
      const digitos = chaveLimpa.replace(/\D/g, '');
      if (digitos.length !== 14) {
        setErro('O CNPJ deve conter exatamente 14 dígitos numéricos.');
        return;
      }
    } else if (tipo === 'E-mail') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(chaveLimpa)) {
        setErro('Por favor, informe um endereço de e-mail válido.');
        return;
      }
    }

    if (!titularLimpo) {
      setErro('Por favor, informe o Nome do Titular / Beneficiário da conta.');
      return;
    }

    onSave({
      tipo,
      chave: chaveLimpa,
      titular: titularLimpo,
    });

    setSucesso(true);
    setTimeout(() => {
      onClose();
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header Nobre */}
        <div className="px-6 py-5 bg-gradient-to-r from-emerald-800 to-teal-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight">Configurar Chave Pix & Cobrança</h3>
              <p className="text-xs text-emerald-200/80">
                Altere os dados de recebimento das mensagens de WhatsApp
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {erro && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{erro}</span>
            </div>
          )}

          {/* Seletor de Tipo de Chave */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Tipo da Chave Pix
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleTipoChange('Celular')}
                className={`flex flex-col items-center justify-center py-3 px-2 rounded-xl border text-xs font-medium transition-all ${
                  tipo === 'Celular'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm ring-1 ring-emerald-500'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Smartphone className={`w-4 h-4 mb-1 ${tipo === 'Celular' ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span>Celular</span>
              </button>

              <button
                type="button"
                onClick={() => handleTipoChange('CNPJ')}
                className={`flex flex-col items-center justify-center py-3 px-2 rounded-xl border text-xs font-medium transition-all ${
                  tipo === 'CNPJ'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm ring-1 ring-emerald-500'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Building2 className={`w-4 h-4 mb-1 ${tipo === 'CNPJ' ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span>CNPJ</span>
              </button>

              <button
                type="button"
                onClick={() => handleTipoChange('E-mail')}
                className={`flex flex-col items-center justify-center py-3 px-2 rounded-xl border text-xs font-medium transition-all ${
                  tipo === 'E-mail'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm ring-1 ring-emerald-500'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Mail className={`w-4 h-4 mb-1 ${tipo === 'E-mail' ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span>E-mail</span>
              </button>
            </div>
          </div>

          {/* Campo Chave Pix */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Chave Pix ({tipo})
            </label>
            <div className="relative">
              <input
                type={tipo === 'E-mail' ? 'email' : 'text'}
                value={chave}
                onChange={handleChaveChange}
                placeholder={
                  tipo === 'Celular'
                    ? '(11) 95304-7051'
                    : tipo === 'CNPJ'
                    ? '00.000.000/0001-00'
                    : 'contato@zezemoreira.com.br'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                required
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {tipo === 'Celular' && 'Informe o DDD e o número celular.'}
              {tipo === 'CNPJ' && 'Informe os 14 dígitos do CNPJ da assessoria.'}
              {tipo === 'E-mail' && 'Informe o e-mail cadastrado como chave Pix no banco.'}
            </p>
          </div>

          {/* Campo Titular / Beneficiário */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Nome do Titular / Beneficiário
            </label>
            <div className="relative">
              <input
                type="text"
                value={titular}
                onChange={(e) => {
                  setTitular(e.target.value);
                  if (erro) setErro(null);
                }}
                placeholder="Ex: Assessoria Esportiva Zezé Moreira ou André Gianotti"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                required
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Nome que aparece para o atleta no aplicativo do banco antes de confirmar a transferência.
            </p>
          </div>

          {/* Pré-visualização em Tempo Real (WhatsApp Preview) */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              Prévia de como aparecerá na mensagem:
            </span>
            <div className="bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 font-sans shadow-xs">
              <p className="font-semibold text-emerald-900">
                🔑 *Chave Pix ({tipo}):* <span className="font-mono text-emerald-700">{chave || '(sua chave aqui)'}</span>
              </p>
              <p className="font-semibold text-slate-800">
                👤 *Beneficiário:* <span className="text-slate-600 font-normal">{titular || '(nome do titular)'}</span>
              </p>
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={sucesso}
              className={`px-5 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center gap-2 shadow-sm transition-all ${
                sucesso
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-700 hover:bg-emerald-800 hover:shadow-md'
              }`}
            >
              {sucesso ? (
                <>
                  <Check className="w-4 h-4 animate-in zoom-in" />
                  <span>Salvo com Sucesso!</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Salvar Chave Pix</span>
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
