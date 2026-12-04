'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Mensalidade } from '@/types';
import { X, CheckCircle2, Upload, FileText, Calendar, CreditCard, MessageSquare, Trash2 } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface BaixaModalProps {
  isOpen: boolean;
  onClose: () => void;
  mensalidade: Mensalidade | null;
  onConfirmBaixa: (params: {
    id: string;
    dataPagamento: string;
    formaPagamento: string;
    comprovanteUrl?: string;
    comprovanteNome?: string;
    observacoes?: string;
    enviarWhatsApp: boolean;
  }) => void;
}

export function BaixaModal({
  isOpen,
  onClose,
  mensalidade,
  onConfirmBaixa,
}: BaixaModalProps) {
  const getHojeLocal = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const [dataPagamento, setDataPagamento] = useState(getHojeLocal);
  const [formaPagamento, setFormaPagamento] = useState('Pix');
  const [observacoes, setObservacoes] = useState('');
  const [comprovanteNome, setComprovanteNome] = useState('');
  const [comprovanteUrl, setComprovanteUrl] = useState('');
  const [enviarWhatsApp, setEnviarWhatsApp] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sincroniza e isola o estado do comprovante e dados estritamente para o atleta atual
  useEffect(() => {
    if (isOpen && mensalidade) {
      setDataPagamento(
        mensalidade.data_pagamento
          ? new Date(mensalidade.data_pagamento).toISOString().split('T')[0]
          : getHojeLocal()
      );
      setFormaPagamento(mensalidade.forma_pagamento || 'Pix');
      setObservacoes(mensalidade.observacoes || '');
      setComprovanteNome(mensalidade.comprovante_nome || '');
      setComprovanteUrl(mensalidade.comprovante_url || '');
      setEnviarWhatsApp(true);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } else if (!isOpen) {
      setComprovanteNome('');
      setComprovanteUrl('');
      setObservacoes('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [isOpen, mensalidade?.id]);

  if (!isOpen || !mensalidade) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setComprovanteNome(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setComprovanteUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoverComprovante = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setComprovanteNome('');
    setComprovanteUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    setComprovanteNome('');
    setComprovanteUrl('');
    setObservacoes('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmBaixa({
      id: mensalidade.id,
      dataPagamento: new Date(dataPagamento).toISOString(),
      formaPagamento,
      comprovanteUrl: comprovanteUrl || undefined,
      comprovanteNome: comprovanteNome || undefined,
      observacoes: observacoes.trim() || undefined,
      enviarWhatsApp,
    });
    handleClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-emerald-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-200" />
            <div>
              <h2 className="font-bold text-base">Dar Baixa na Mensalidade</h2>
              <p className="text-xs text-emerald-100">Registrar pagamento e anexar comprovante</p>
            </div>
          </div>
          <button onClick={handleClose} className="p-1 rounded-lg text-emerald-200 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Card Info Atleta */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">Atleta</p>
              <p className="font-bold text-slate-900 text-sm">{mensalidade.atleta_nome}</p>
              <p className="text-[11px] text-slate-500">
                Referência: Mês {mensalidade.mes_referencia}/{mensalidade.ano_referencia}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Valor</p>
              <p className="font-extrabold text-emerald-700 text-base">
                {formatCurrency(mensalidade.valor)}
              </p>
            </div>
          </div>

          {/* Data e Forma de Pagamento */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                Data do Pagamento *
              </label>
              <input
                type="date"
                required
                value={dataPagamento}
                onChange={(e) => setDataPagamento(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                Forma de Pagamento
              </label>
              <select
                value={formaPagamento}
                onChange={(e) => setFormaPagamento(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white outline-none"
              >
                <option value="Pix">Pix (Chave da Assessoria)</option>
                <option value="Transferência">Transferência Bancária</option>
                <option value="Cartão">Cartão de Crédito/Débito</option>
                <option value="Dinheiro">Dinheiro em Espécie</option>
              </select>
            </div>
          </div>

          {/* Upload do Comprovante */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-emerald-600" />
                Comprovante de Pagamento (Imagem ou PDF)
              </span>
              <span className="text-[10px] text-slate-400 font-normal">Exclusivo para {mensalidade.atleta_nome}</span>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              id="file-upload"
              className="hidden"
              onChange={handleFileUpload}
            />

            {comprovanteNome ? (
              <div className="flex items-center justify-between gap-3 p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="truncate text-left">
                    <p className="text-xs font-bold text-emerald-950 truncate">{comprovanteNome}</p>
                    <p className="text-[11px] text-emerald-700">Arquivo anexado para este atleta</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <label
                    htmlFor="file-upload"
                    className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer shadow-xs transition-colors"
                  >
                    Trocar
                  </label>
                  <button
                    type="button"
                    onClick={handleRemoverComprovante}
                    title="Remover comprovante deste atleta"
                    className="px-2.5 py-1 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 flex items-center gap-1 shadow-xs transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remover
                  </button>
                </div>
              </div>
            ) : (
              <label
                htmlFor="file-upload"
                className="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-xl p-4 text-center cursor-pointer transition-colors bg-slate-50/50 block group"
              >
                <div className="space-y-1">
                  <Upload className="w-6 h-6 text-slate-400 group-hover:text-emerald-600 mx-auto transition-colors" />
                  <p className="text-xs font-medium text-slate-700 group-hover:text-emerald-800">
                    Clique para selecionar o comprovante deste atleta
                  </p>
                  <p className="text-[10px] text-slate-400">JPG, PNG ou PDF até 5MB</p>
                </div>
              </label>
            )}
          </div>

          {/* Enviar WhatsApp de confirmação */}
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 flex items-start gap-2.5">
            <input
              type="checkbox"
              id="send-wa"
              checked={enviarWhatsApp}
              onChange={(e) => setEnviarWhatsApp(e.target.checked)}
              className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
            />
            <label htmlFor="send-wa" className="text-xs text-slate-700 cursor-pointer">
              <span className="font-semibold text-emerald-950 flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
                Disparar confirmação de pagamento no WhatsApp
              </span>
              <span className="text-[11px] text-slate-500 block">
                Abre o WhatsApp do atleta com o recibo personalizado preenchido para envio ({mensalidade.atleta_nome}).
              </span>
            </label>
          </div>

          {/* Observações */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Observações (Opcional)
            </label>
            <input
              type="text"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Ex: Pagou adiantado, com desconto de 10%..."
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-2 shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4" />
              Confirmar Pagamento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
