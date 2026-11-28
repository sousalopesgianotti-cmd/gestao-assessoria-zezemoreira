'use client';

import React, { useState } from 'react';
import { Plano } from '@/types';
import { X, Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';

interface AthleteImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (atletas: Array<{
    nome: string;
    whatsapp: string;
    cpf?: string;
    email?: string;
    dia_vencimento?: number;
    valor_mensalidade?: number;
    plano_id?: string;
    plano_nome?: string;
    observacoes?: string;
  }>) => void;
  planos: Plano[];
}

export function AthleteImportModal({
  isOpen,
  onClose,
  onImport,
  planos,
}: AthleteImportModalProps) {
  const [inputText, setInputText] = useState('');
  const [selectedPlanoId, setSelectedPlanoId] = useState(planos[0]?.id || '');
  const [parsedList, setParsedList] = useState<Array<{
    nome: string;
    whatsapp: string;
    dia_vencimento: number;
    valor_mensalidade: number;
    cpf: string;
    email: string;
  }>>([]);

  if (!isOpen) return null;

  const handleParse = (text: string) => {
    setInputText(text);
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const plano = planos.find(p => p.id === selectedPlanoId) || planos[0];
    const valorPadrao = plano ? plano.valor_base : 140;

    const parsed = lines.map((line) => {
      // Divide por ponto e vírgula, vírgula, tabulação ou hífen
      const parts = line.split(/[;\t,]/).map(p => p.trim());
      
      const nome = parts[0] || '';
      let whatsapp = '';
      let diaVencimento = 10;
      let valor = valorPadrao;
      let cpf = '';
      let email = '';

      // Tenta identificar as outras colunas
      parts.slice(1).forEach(part => {
        const cleanDigits = part.replace(/\D/g, '');
        if (part.includes('@')) {
          email = part;
        } else if (cleanDigits.length === 11 && !whatsapp) {
          whatsapp = cleanDigits;
        } else if (cleanDigits.length === 10 && !whatsapp) {
          whatsapp = cleanDigits;
        } else if (cleanDigits.length === 11 && whatsapp && !cpf) {
          cpf = part;
        } else if (!isNaN(Number(part)) && Number(part) >= 1 && Number(part) <= 31 && diaVencimento === 10) {
          diaVencimento = Number(part);
        } else if (!isNaN(Number(part)) && Number(part) > 31) {
          valor = Number(part);
        }
      });

      return {
        nome,
        whatsapp,
        dia_vencimento: diaVencimento,
        valor_mensalidade: valor,
        cpf,
        email,
      };
    }).filter(item => item.nome.length > 2);

    setParsedList(parsed);
  };

  const handleApplyImport = () => {
    if (parsedList.length === 0) {
      alert('Nenhum atleta válido identificado para importar.');
      return;
    }

    const plano = planos.find(p => p.id === selectedPlanoId) || planos[0];

    const toImport = parsedList.map(item => ({
      ...item,
      plano_id: plano?.id,
      plano_nome: plano?.nome,
      observacoes: 'Importado via lote inicial',
    }));

    onImport(toImport);
    onClose();
  };

  const loadExample = () => {
    const example = `Carlos Eduardo Silva, 11988887777, 10, 140
Mariana Costa, 11977776666, 15, 180
Lucas Ribeiro Mendes, 11966665555, 5, 140
Fernanda Lima Barbosa, 11955554444, 20, 240
Rafael Alves Santos, 11944443333, 10, 140`;
    handleParse(example);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="font-bold text-base">Carga Inicial de Atletas em Lote</h2>
              <p className="text-xs text-slate-300">Cole a lista com os 30 atletas para poupar tempo</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>
              Formato aceito por linha: <strong className="text-slate-800">Nome, WhatsApp, DiaVencimento, Valor</strong>
            </span>
            <button
              type="button"
              onClick={loadExample}
              className="text-emerald-700 hover:underline font-semibold flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Preencher exemplo
            </button>
          </div>

          <textarea
            rows={6}
            value={inputText}
            onChange={(e) => handleParse(e.target.value)}
            placeholder="Cole aqui a lista dos atletas (um por linha)...&#10;Exemplo: João Silva, 11999998888, 10, 140"
            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
          />

          {/* Plano padrão para a importação */}
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-700">Plano Padrão para este Lote:</label>
            <select
              value={selectedPlanoId}
              onChange={(e) => {
                setSelectedPlanoId(e.target.value);
                handleParse(inputText);
              }}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white outline-none"
            >
              {planos.map(p => (
                <option key={p.id} value={p.id}>{p.nome} (R$ {p.valor_base})</option>
              ))}
            </select>
          </div>

          {/* Preview da Lista */}
          {parsedList.length > 0 && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 flex items-center justify-between">
                <span>Atletas Identificados ({parsedList.length})</span>
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Pronto para importar
                </span>
              </div>
              <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 text-xs">
                {parsedList.map((item, idx) => (
                  <div key={idx} className="px-3 py-2 flex items-center justify-between hover:bg-slate-50">
                    <div>
                      <span className="font-semibold text-slate-800">{item.nome}</span>
                      <span className="text-slate-400 text-[11px] ml-2 font-mono">
                        {item.whatsapp || '(Sem WhatsApp)'}
                      </span>
                    </div>
                    <div className="text-right text-[11px] text-slate-600">
                      Venc. dia {item.dia_vencimento} • <span className="font-semibold text-emerald-700">R$ {item.valor_mensalidade}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={parsedList.length === 0}
              onClick={handleApplyImport}
              className="px-5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg flex items-center gap-2 shadow-sm"
            >
              <Upload className="w-4 h-4" />
              Importar {parsedList.length} Atleta(s)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
