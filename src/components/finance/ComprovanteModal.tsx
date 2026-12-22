'use client';

import React, { useEffect, useState } from 'react';
import { X, Download, FileText } from 'lucide-react';
import { Mensalidade } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { isIdbMarker, isImagemComprovanteUrl, resolverUrlComprovanteAsync } from '@/lib/comprovantesCache';

interface ComprovanteModalProps {
  isOpen: boolean;
  onClose: () => void;
  mensalidade: Mensalidade | null;
}

export function ComprovanteModal({
  isOpen,
  onClose,
  mensalidade,
}: ComprovanteModalProps) {
  const [urlResolvida, setUrlResolvida] = useState<string | undefined>(mensalidade?.comprovante_url);

  useEffect(() => {
    let ativo = true;
    const rawUrl = mensalidade?.comprovante_url;
    setUrlResolvida(rawUrl);
    if (isIdbMarker(rawUrl)) {
      void resolverUrlComprovanteAsync(rawUrl).then((resolved) => {
        if (ativo && resolved) {
          setUrlResolvida(resolved);
        }
      });
    }
    return () => {
      ativo = false;
    };
  }, [mensalidade?.id, mensalidade?.comprovante_url]);

  if (!isOpen || !mensalidade) return null;

  const url = urlResolvida;
  const carregandoCache = isIdbMarker(url);
  const isImage = !carregandoCache && isImagemComprovanteUrl(url);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="font-bold text-sm">Comprovante de Pagamento</h2>
              <p className="text-xs text-slate-300">
                {mensalidade.atleta_nome} — {formatCurrency(mensalidade.valor)} ({mensalidade.mes_referencia}/{mensalidade.ano_referencia})
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs flex justify-between">
            <div>
              <span className="text-slate-500">Data do Pagamento: </span>
              <strong className="text-slate-800">{formatDate(mensalidade.data_pagamento)}</strong>
            </div>
            <div>
              <span className="text-slate-500">Forma: </span>
              <strong className="text-emerald-700">{mensalidade.forma_pagamento || 'Pix'}</strong>
            </div>
          </div>

          <div className="min-h-[250px] max-h-[450px] bg-slate-100 rounded-xl overflow-hidden flex items-center justify-center border border-slate-200">
            {carregandoCache ? (
              <div className="text-center p-8 text-slate-500 text-xs">
                Carregando comprovante do armazenamento local...
              </div>
            ) : url && isImage ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={url}
                alt="Comprovante de pagamento"
                className="max-h-[400px] w-auto object-contain"
              />
            ) : url ? (
              <div className="text-center p-8 space-y-3">
                <FileText className="w-16 h-16 text-emerald-600 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  {mensalidade.comprovante_nome || 'Arquivo do comprovante (PDF)'}
                </p>
                <a
                  href={url}
                  target={url.startsWith('http') ? '_blank' : undefined}
                  rel={url.startsWith('http') ? 'noopener noreferrer' : undefined}
                  download={mensalidade.comprovante_nome || 'comprovante.pdf'}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  Baixar Comprovante
                </a>
              </div>
            ) : (
              <div className="text-center p-8 text-slate-400 text-xs">
                Nenhum arquivo de imagem anexado a esta baixa.
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
