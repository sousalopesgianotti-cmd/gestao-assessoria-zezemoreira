'use client';

import React, { useMemo, useState } from 'react';
import { Atleta, SexoAtleta } from '@/types';
import { X, Printer, FileText, Filter, Download, RotateCcw } from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  formatPhone,
  compareNamesAlphabetically,
  FAIXAS_ETARIAS_OFICIAIS,
  calcularFaixaEtaria,
  formatarSexoAtleta,
} from '@/lib/utils';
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
  const anoAtual = new Date().getFullYear();
  const [anoReferencia, setAnoReferencia] = useState<number>(anoAtual);
  const [filter, setFilter] = useState<ReportFilter>('todos');
  const [sexoFilter, setSexoFilter] = useState<'todos' | SexoAtleta>('todos');
  const [faixaFilter, setFaixaFilter] = useState<string>('todas');
  const [idadeMin, setIdadeMin] = useState<string>('');
  const [idadeMax, setIdadeMax] = useState<string>('');

  const { filteredList, contagemSexo, contagemPorFaixa } = useMemo(() => {
    const minVal = idadeMin.trim() !== '' ? Number(idadeMin) : null;
    const maxVal = idadeMax.trim() !== '' ? Number(idadeMax) : null;

    const filtrados = atletas
      .filter((atleta) => {
        if (filter === 'ativos' && atleta.status !== 'ativo') return false;
        if (filter === 'inativos' && atleta.status === 'ativo') return false;
        if (filter === 'atrasados') {
          const fin = DataService.getHistoricoFinanceiroAtleta(atleta.id);
          if (fin.totalAtrasado <= 0) return false;
        }

        const sexo = atleta.sexo || 'a_confirmar';
        if (sexoFilter !== 'todos' && sexo !== sexoFilter) return false;

        const faixaInfo = calcularFaixaEtaria(atleta.data_nascimento, anoReferencia);
        if (faixaFilter !== 'todas' && faixaInfo.categoriaId !== faixaFilter) return false;

        if (minVal !== null && !isNaN(minVal)) {
          if (faixaInfo.idadeNoAno === null || faixaInfo.idadeNoAno < minVal) return false;
        }
        if (maxVal !== null && !isNaN(maxVal)) {
          if (faixaInfo.idadeNoAno === null || faixaInfo.idadeNoAno > maxVal) return false;
        }

        return true;
      })
      .sort((a, b) => compareNamesAlphabetically(a.nome, b.nome));

    const porSexo = { masculino: 0, feminino: 0, a_confirmar: 0 };
    const mapaFaixa = new Map<
      string,
      { label: string; masculino: number; feminino: number; a_confirmar: number; total: number }
    >();

    FAIXAS_ETARIAS_OFICIAIS.forEach((f) => {
      mapaFaixa.set(f.codigo, {
        label: `${f.codigo} - ${f.label}`,
        masculino: 0,
        feminino: 0,
        a_confirmar: 0,
        total: 0,
      });
    });
    mapaFaixa.set('abaixo_15', {
      label: 'Abaixo de 15 anos',
      masculino: 0,
      feminino: 0,
      a_confirmar: 0,
      total: 0,
    });
    mapaFaixa.set('sem_data', {
      label: 'Aguardando data de nascimento',
      masculino: 0,
      feminino: 0,
      a_confirmar: 0,
      total: 0,
    });

    filtrados.forEach((a) => {
      const s = a.sexo || 'a_confirmar';
      porSexo[s] += 1;

      const fx = calcularFaixaEtaria(a.data_nascimento, anoReferencia);
      const bucket = mapaFaixa.get(fx.categoriaId);
      if (bucket) {
        bucket[s] += 1;
        bucket.total += 1;
      }
    });

    const resumoFaixas = Array.from(mapaFaixa.entries()).map(([id, dados]) => ({
      id,
      ...dados,
    }));

    return {
      filteredList: filtrados,
      contagemSexo: porSexo,
      contagemPorFaixa: resumoFaixas,
    };
  }, [atletas, filter, sexoFilter, faixaFilter, idadeMin, idadeMax, anoReferencia]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleResetFiltros = () => {
    setAnoReferencia(anoAtual);
    setFilter('todos');
    setSexoFilter('todos');
    setFaixaFilter('todas');
    setIdadeMin('');
    setIdadeMax('');
  };

  const handleExportCsv = () => {
    const headers = [
      'Matricula',
      'Nome',
      'Sexo',
      'Data_Nascimento',
      `Idade_${anoReferencia}`,
      `Faixa_Etaria_${anoReferencia}`,
      'WhatsApp',
      'Plano',
      'Valor_Mensalidade',
      'Status',
      'Situacao_Financeira',
    ];

    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const linhas = filteredList.map((atleta) => {
      const fx = calcularFaixaEtaria(atleta.data_nascimento, anoReferencia);
      const fin = DataService.getHistoricoFinanceiroAtleta(atleta.id);
      return [
        `#ZM-${String(atleta.matricula || 1).padStart(3, '0')}`,
        atleta.nome,
        formatarSexoAtleta(atleta.sexo),
        atleta.data_nascimento ? formatDate(atleta.data_nascimento) : 'Não informada',
        fx.idadeNoAno !== null ? `${fx.idadeNoAno} anos` : '—',
        fx.textoCompleto,
        formatPhone(atleta.whatsapp),
        atleta.plano_nome || 'Assessoria',
        atleta.valor_mensalidade.toFixed(2).replace('.', ','),
        atleta.status,
        fin.totalAtrasado > 0 ? `Débito R$ ${fin.totalAtrasado.toFixed(2).replace('.', ',')}` : 'Em dia',
      ]
        .map(escapeCsv)
        .join(';');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(';'), ...linhas].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-atletas-${anoReferencia}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const dataEmissao = new Date().toLocaleString('pt-BR');

  const titulosFiltros: Record<ReportFilter, string> = {
    todos: 'Relação Geral de Atletas Cadastrados',
    ativos: 'Relação de Atletas em Treinamento Ativo',
    inativos: 'Relação de Atletas Inativos / Afastados',
    atrasados: 'Relatório de Atletas com Mensalidades em Atraso (Inadimplência)',
  };

  const faixasComAtletas = contagemPorFaixa.filter((f) => f.total > 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto print:block print:h-auto print:p-0 print:m-0 print:bg-white print:static print:inset-auto print:overflow-visible">
      <div className="bg-white rounded-3xl shadow-2xl max-w-6xl w-full border border-slate-100 overflow-hidden my-4 md:my-6 animate-in fade-in zoom-in-95 duration-200 print:block print:animate-none print:overflow-visible print:shadow-none print:border-none print:rounded-none print:m-0 print:p-0 print:max-w-none">
        {/* Top Control Bar */}
        <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 print:hidden">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="font-bold text-sm">Extração de Relatório de Atletas (PDF / Excel CSV)</h2>
              <p className="text-[11px] text-slate-300">
                Filtre por Sexo, Idade e Faixa Etária (cálculo pelo ano de aniversário)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Exportar Excel (CSV)
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Imprimir / Salvar em PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar relatório"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Barra de Filtros Combináveis */}
        <div className="p-4 bg-slate-100 border-b border-slate-200 space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Filter className="w-4 h-4 text-cyan-600" />
              <span>Filtros do Relatório:</span>
            </div>

            <div className="flex items-center bg-white p-1 rounded-xl shadow-xs border border-slate-200 text-xs flex-wrap">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'ativos', label: 'Ativos' },
                  { id: 'inativos', label: 'Inativos' },
                  { id: 'atrasados', label: 'Em Atraso' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    filter === item.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleResetFiltros}
              className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Limpar Filtros
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Ano da Temporada
              </label>
              <select
                value={anoReferencia}
                onChange={(e) => setAnoReferencia(Number(e.target.value))}
                aria-label="Ano de referência da faixa etária"
                className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-semibold text-slate-800 outline-none"
              >
                {[anoAtual, anoAtual + 1, anoAtual + 2].map((ano) => (
                  <option key={ano} value={ano}>
                    Temporada {ano}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Sexo</label>
              <select
                value={sexoFilter}
                onChange={(e) => setSexoFilter(e.target.value as 'todos' | SexoAtleta)}
                aria-label="Filtrar relatório por sexo"
                className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-semibold text-slate-800 outline-none"
              >
                <option value="todos">Todos os Sexos</option>
                <option value="masculino">Masculino</option>
                <option value="feminino">Feminino</option>
                <option value="a_confirmar">A confirmar</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Faixa Etária ({anoReferencia})
              </label>
              <select
                value={faixaFilter}
                onChange={(e) => setFaixaFilter(e.target.value)}
                aria-label="Filtrar relatório por faixa etária"
                className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-semibold text-slate-800 outline-none"
              >
                <option value="todas">Todas as Faixas</option>
                {FAIXAS_ETARIAS_OFICIAIS.map((fx) => (
                  <option key={fx.codigo} value={fx.codigo}>
                    {fx.codigo} - {fx.label}
                  </option>
                ))}
                <option value="abaixo_15">Abaixo de 15 anos</option>
                <option value="sem_data">Aguardando data nasc.</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Idade Mínima ({anoReferencia})
              </label>
              <input
                type="number"
                min={0}
                max={120}
                value={idadeMin}
                onChange={(e) => setIdadeMin(e.target.value)}
                placeholder="Ex: 20"
                className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-semibold text-slate-800 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Idade Máxima ({anoReferencia})
              </label>
              <input
                type="number"
                min={0}
                max={120}
                value={idadeMax}
                onChange={(e) => setIdadeMax(e.target.value)}
                placeholder="Ex: 49"
                className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-semibold text-slate-800 outline-none"
              />
            </div>
          </div>
        </div>

        {/* DOCUMENTO OFICIAL PARA IMPRESSÃO / PDF */}
        <div
          id="relatorio-atletas-impressao"
          className="p-6 sm:p-8 space-y-5 bg-white text-slate-900 print:p-0 print:space-y-3"
        >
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
                  Treinamento em Águas Abertas • Natação • Categorias {anoReferencia}
                </p>
                <p className="text-[11px] text-slate-500 print:text-[10px]">
                  Coordenação Técnica: André Gianotti • Contato: (11) 95304-7051
                </p>
              </div>
            </div>

            <div className="text-right text-[11px] text-slate-500 space-y-0.5 print:text-[10px]">
              <p>
                <strong>Emissão:</strong> {dataEmissao}
              </p>
              <p>
                <strong>Temporada:</strong> {anoReferencia} • <strong>Filtro:</strong> {filter.toUpperCase()}
              </p>
              <span className="inline-block px-2 py-0.5 rounded bg-slate-100 font-mono text-[10px] font-bold text-slate-800">
                DOC-REF #{anoReferencia}
              </span>
            </div>
          </div>

          {/* Título + Resumo Numérico por Sexo */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 print:p-2.5 print-avoid-break">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="text-sm font-bold text-slate-900 print:text-xs">{titulosFiltros[filter]}</h2>
                <p className="text-[11px] text-slate-500 print:text-[10px]">
                  Total selecionado: <strong>{filteredList.length}</strong> atleta(s)
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full uppercase print:text-[10px] print:px-2.5 print:py-0.5">
                Extração Demográfica & Cadastral
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Total no Filtro</span>
                <span className="text-lg font-black text-slate-900">{filteredList.length}</span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-sky-200">
                <span className="text-[10px] font-bold uppercase text-sky-600 block">Masculino</span>
                <span className="text-lg font-black text-sky-800">{contagemSexo.masculino}</span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-pink-200">
                <span className="text-[10px] font-bold uppercase text-pink-600 block">Feminino</span>
                <span className="text-lg font-black text-pink-800">{contagemSexo.feminino}</span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-amber-200">
                <span className="text-[10px] font-bold uppercase text-amber-600 block">A Confirmar</span>
                <span className="text-lg font-black text-amber-800">{contagemSexo.a_confirmar}</span>
              </div>
            </div>
          </div>

          {/* Quadro Quantitativo por Faixa Etária */}
          {faixasComAtletas.length > 0 && (
            <div className="border border-slate-200 rounded-xl p-3.5 bg-white space-y-2 print:p-2.5 print-avoid-break">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Distribuição Numérica por Faixa Etária (Temporada {anoReferencia})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px]">
                {faixasComAtletas.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80"
                  >
                    <span className="font-semibold text-slate-800 truncate">{item.label}</span>
                    <div className="flex items-center gap-1.5 shrink-0 font-mono">
                      <span className="text-sky-700 font-bold" title="Masculino">
                        M:{item.masculino}
                      </span>
                      <span className="text-pink-700 font-bold" title="Feminino">
                        F:{item.feminino}
                      </span>
                      {item.a_confirmar > 0 && (
                        <span className="text-amber-700 font-bold" title="A confirmar">
                          ?:{item.a_confirmar}
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white font-bold text-[10px]">
                        {item.total}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tabela Nominal de Atletas */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl print:overflow-visible print:rounded-lg print:border-slate-300">
            <table className="w-full text-left border-collapse text-xs print:text-[9px]">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[10px] font-bold text-slate-600 uppercase tracking-wider print:text-[8px] print:tracking-normal print:border-slate-300">
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 whitespace-nowrap">Matrícula</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5">Nome do Atleta</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 whitespace-nowrap">Sexo</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 whitespace-nowrap">
                    Nasc. / Idade ({anoReferencia})
                  </th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 whitespace-nowrap">
                    Faixa Etária ({anoReferencia})
                  </th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 whitespace-nowrap">WhatsApp</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-3 print:py-1.5 print:px-1.5 text-right whitespace-nowrap">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px] print:text-[9px] print:divide-slate-200">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-slate-400">
                      Nenhum atleta localizado para os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((atleta) => {
                    const fin = DataService.getHistoricoFinanceiroAtleta(atleta.id);
                    const fx = calcularFaixaEtaria(atleta.data_nascimento, anoReferencia);
                    return (
                      <tr key={atleta.id} className="hover:bg-slate-50/60">
                        <td className="py-2 px-3 print:py-1 print:px-1.5 font-mono font-bold text-slate-950 whitespace-nowrap">
                          #ZM-{String(atleta.matricula || 1).padStart(3, '0')}
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 font-semibold text-slate-900 leading-tight">
                          {atleta.nome}
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 whitespace-nowrap font-semibold">
                          <span
                            className={
                              atleta.sexo === 'masculino'
                                ? 'text-sky-700'
                                : atleta.sexo === 'feminino'
                                ? 'text-pink-700'
                                : 'text-amber-700'
                            }
                          >
                            {formatarSexoAtleta(atleta.sexo)}
                          </span>
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 font-mono text-slate-600 whitespace-nowrap">
                          {atleta.data_nascimento
                            ? `${formatDate(atleta.data_nascimento)} (${fx.idadeNoAno ?? '-'}a)`
                            : 'Não informada'}
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 font-semibold text-emerald-800 whitespace-nowrap">
                          {fx.categoriaId !== 'sem_data' ? fx.textoCompleto : '—'}
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 font-mono text-slate-600 whitespace-nowrap">
                          {formatPhone(atleta.whatsapp)}
                        </td>
                        <td className="py-2 px-3 print:py-1 print:px-1.5 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 print:px-1.5 print:text-[8px] rounded text-[10px] font-bold uppercase ${
                              atleta.status === 'ativo'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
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
            <p>Assessoria Esportiva Zezé Moreira • Sistema de Gestão Interna de Atletas</p>
            <p className="font-semibold text-slate-700">
              Assinatura do Gestor Responsável: _______________________________
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
