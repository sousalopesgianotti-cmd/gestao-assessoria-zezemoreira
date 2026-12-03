'use client';

import React, { useState } from 'react';
import { Atleta } from '@/types';
import { X, Printer, FileText, Filter, CheckCircle2, AlertTriangle, Users } from 'lucide-react';
import { formatCurrency, formatDate, formatPhone, formatCPF, compareNamesAlphabetically } from '@/lib/utils';
import { DataService } from '@/lib/storage';

interface AthleteReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  atletas: Atleta[];
}

export type ReportFilter = 'todos' | 'ativos' | 'inativos' | 'atrasados';

export function AthleteReportModal({
  isOpen,
  onClose,
  atletas,
}: AthleteReportModalProps) {
  const [filter, setFilter] = useState<ReportFilter>('todos');

  if (!isOpen) return null;

  // Filtragem e ordenação alfabética dos atletas com base no filtro selecionado
  const filteredList = atletas
    .filter((atleta) => {
      if (filter === 'ativos') return atleta.status === 'ativo';
      if (filter === 'inativos') return atleta.status !== 'ativo';
      if (filter === 'atrasados') {
        const fin = DataService.getHistoricoFinanceiroAtleta(atleta.id);
        return fin.totalAtrasado > 0;
      }
      return true;
    })
    .sort((a, b) => compareNamesAlphabetically(a.nome, b.nome));

  const handlePrint = () => {
    window.print();
  };

  const dataEmissao = new Date().toLocaleString('pt-BR');

  const titulosFiltros: Record<ReportFilter, string> = {
    todos: 'Relação Geral de Atletas Cadastrados',
    ativos: 'Relação de Atletas em Treinamento Ativo',
    inativos: 'Relação de Atletas Inativos / Afastados',
    atrasados: 'Relatório de Atletas com Mensalidades em Atraso (Inadimplência)',
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto print:block print:h-auto print:p-0 print:m-0 print:bg-white print:static print:inset-auto print:overflow-visible">
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full border border-slate-100 overflow-hidden my-4 md:my-6 animate-in fade-in zoom-in-95 duration-200 print:block print:animate-none print:overflow-visible print:shadow-none print:border-none print:rounded-none print:m-0 print:p-0 print:max-w-none">
        {/* Top Control Bar (Não sai na impressão) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 print:hidden">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="font-bold text-sm">Exportação de Relatório de Atletas (PDF)</h2>
              <p className="text-[11px] text-slate-300">Selecione o filtro e visualize o documento oficial</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Imprimir / Salvar em PDF
            </button>
            <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Barra de Filtros (Não sai na impressão) */}
        <div className="p-4 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Filter className="w-4 h-4 text-cyan-600" />
            <span>Filtrar Relatório:</span>
          </div>

          <div className="flex items-center bg-white p-1 rounded-xl shadow-sm border border-slate-200 text-xs">
            {(
              [
                { id: 'todos', label: 'Todos os Atletas' },
                { id: 'ativos', label: 'Somente Ativos' },
                { id: 'inativos', label: 'Somente Inativos' },
                { id: 'atrasados', label: 'Somente em Atraso' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => setFilter(item.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  filter === item.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <span className="text-xs font-medium text-slate-500">
            {filteredList.length} atleta(s) selecionado(s)
          </span>
        </div>

        {/* DOCUMENTO OFICIAL PARA IMPRESSÃO / PDF */}
        <div id="relatorio-atletas-impressao" className="p-8 space-y-6 bg-white text-slate-900 print:p-0 print:space-y-3">
          {/* Cabeçalho Oficial */}
          <div className="border-b-2 border-slate-900 pb-4 print:pb-2.5 flex items-start justify-between print-avoid-break">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-slate-950 flex items-center justify-center font-black text-cyan-400 text-lg border border-slate-800 print:w-10 print:h-10 print:text-base">
                ZM
              </div>
              <div>
                <h1 className="text-lg font-black tracking-wide text-slate-950 leading-tight print:text-base">
                  ASSESSORIA ESPORTIVA ZEZÉ MOREIRA
                </h1>
                <p className="text-xs text-slate-600 font-semibold uppercase tracking-wider print:text-[10px]">
                  Treinamento em Águas Abertas • Natação • Performance Esportiva
                </p>
                <p className="text-[11px] text-slate-500 print:text-[10px]">
                  Coordenação Técnica: André Gianotti • Contato: (11) 95304-7051
                </p>
              </div>
            </div>

            <div className="text-right text-[11px] text-slate-500 space-y-0.5 print:text-[10px]">
              <p><strong>Emissão:</strong> {dataEmissao}</p>
              <p><strong>Filtro:</strong> {filter.toUpperCase()}</p>
              <span className="inline-block px-2 py-0.5 rounded bg-slate-100 font-mono text-[10px] font-bold text-slate-800">
                DOC-REF #{Date.now().toString().slice(-6)}
              </span>
            </div>
          </div>

          {/* Título do Relatório */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between print:py-2 print:px-3 print-avoid-break">
            <div>
              <h2 className="text-sm font-bold text-slate-900 print:text-xs">{titulosFiltros[filter]}</h2>
              <p className="text-[11px] text-slate-500 print:text-[10px]">Total de registros listados: {filteredList.length} atletas</p>
            </div>
            <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full uppercase print:text-[10px] print:px-2.5 print:py-0.5">
              Relatório Oficial
            </span>
          </div>

          {/* Tabela de Atletas */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl print:overflow-visible print:rounded-lg print:border-slate-300">
            <table className="w-full text-left border-collapse text-xs print:text-[9.5px]">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[10px] font-bold text-slate-600 uppercase tracking-wider print:text-[8.5px] print:tracking-normal print:border-slate-300">
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 whitespace-nowrap">Matrícula</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5">Nome do Atleta</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 whitespace-nowrap">WhatsApp</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 whitespace-nowrap">CPF</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5">Modalidade</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 whitespace-nowrap">Venc.</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 whitespace-nowrap">Valor</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 text-right whitespace-nowrap">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px] print:text-[9.5px] print:divide-slate-200">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-slate-400">
                      Nenhum atleta localizado para este filtro.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((atleta) => {
                    const fin = DataService.getHistoricoFinanceiroAtleta(atleta.id);
                    return (
                      <tr key={atleta.id} className="hover:bg-slate-50/60">
                        <td className="py-2 px-3 print:py-1 print:px-1.5 font-mono font-bold text-slate-950 whitespace-nowrap print:text-[9px]">
                          #ZM-{String(atleta.matricula || 1).padStart(3, '0')}
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 font-semibold text-slate-900 leading-tight">
                          {atleta.nome}
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 font-mono text-slate-600 whitespace-nowrap print:text-[8.5px]">
                          {formatPhone(atleta.whatsapp)}
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 font-mono text-slate-500 whitespace-nowrap print:text-[8.5px]">
                          {atleta.cpf ? formatCPF(atleta.cpf) : '—'}
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 text-slate-600 max-w-[140px] print:max-w-[95px] truncate">
                          {atleta.plano_nome || 'Assessoria'}
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 text-slate-700 whitespace-nowrap">
                          Dia {atleta.dia_vencimento}
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                          {formatCurrency(atleta.valor_mensalidade)}
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 whitespace-nowrap">
                          <span className={`px-2 py-0.5 print:px-1.5 print:text-[8px] rounded text-[10px] font-bold uppercase ${
                            atleta.status === 'ativo' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {atleta.status}
                          </span>
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 text-right whitespace-nowrap">
                          {fin.totalAtrasado > 0 ? (
                            <span className="font-bold text-rose-700">
                              Débito: {formatCurrency(fin.totalAtrasado)}
                            </span>
                          ) : (
                            <span className="font-semibold text-emerald-700">Em dia</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Rodapé do Relatório */}
          <div className="pt-4 border-t border-slate-200 flex flex-col md:flex-row print:flex print:flex-row items-center justify-between text-xs text-slate-500 gap-2 print:text-[10px] print:pt-3 print-avoid-break">
            <p>
              Assessoria Esportiva Zezé Moreira • Sistema de Gestão Interna de Atletas
            </p>
            <p className="font-semibold text-slate-700">
              Assinatura do Gestor Responsável: _______________________________
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
