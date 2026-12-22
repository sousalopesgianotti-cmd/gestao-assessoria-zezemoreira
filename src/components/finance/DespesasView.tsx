'use client';

import React, { useState, useRef } from 'react';
import { Despesa, CategoriaDespesa } from '@/types';
import { TrendingDown, Plus, Trash2, Edit3, Calendar, Tag, DollarSign, X, Upload, FileText, Eye, Download, CheckCircle2, AlignLeft, User } from 'lucide-react';
import { compactarComprovanteMobile, formatDate, isCategoriaUsoPessoal } from '@/lib/utils';
import { isIdbMarker, isImagemComprovanteUrl, resolverUrlComprovanteAsync } from '@/lib/comprovantesCache';
import { ordenarDespesasCronologicamente } from '@/lib/storage';
import { usePrivacy } from '@/context/PrivacyContext';
import { PrivacyToggleButton } from '@/components/PrivacyToggleButton';
import { ConfirmExclusaoDespesaModal } from './ConfirmExclusaoDespesaModal';
import { ConfirmAlteracaoValorModal } from './ConfirmAlteracaoValorModal';

interface DespesasViewProps {
  despesas: Despesa[];
  mesSelecionado: number;
  anoSelecionado: number;
  onChangeMes: (mes: number, ano: number) => void;
  onSaveDespesa: (
    despesa: Omit<Despesa, 'id'> & { id?: string }
  ) => Promise<{ synced: boolean; erro?: string } | void> | void;
  onDeleteDespesa: (id: string) => void;
}

const CATEGORIAS: CategoriaDespesa[] = [
  'Equipamentos',
  'Uniformes',
  'Eventos / Competições',
  'Staff / Treinadores',
  'Taxas / Federação',
  'Marketing',
  'Operacional',
  'Uso Pessoal',
  'Outros',
];

export function DespesasView({
  despesas,
  mesSelecionado,
  anoSelecionado,
  onChangeMes,
  onSaveDespesa,
  onDeleteDespesa,
}: DespesasViewProps) {
  const { displayCurrency } = usePrivacy();
  const getDefaultDateForMonth = (mes: number, ano: number) => {
    const hoje = new Date();
    if (hoje.getFullYear() === ano && hoje.getMonth() + 1 === mes) {
      const y = hoje.getFullYear();
      const m = String(hoje.getMonth() + 1).padStart(2, '0');
      const d = String(hoje.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    return `${ano}-${String(mes).padStart(2, '0')}-01`;
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [despesaEmEdicao, setDespesaEmEdicao] = useState<Despesa | null>(null);
  const [edicaoPendenteConfirmacao, setEdicaoPendenteConfirmacao] = useState<{
    payload: Omit<Despesa, 'id'> & { id?: string };
    valorAnterior: number;
  } | null>(null);
  const [descricao, setDescricao] = useState('');
  const [detalhes, setDetalhes] = useState('');
  const [categoria, setCategoria] = useState<CategoriaDespesa>('Operacional');
  const [valor, setValor] = useState<number>(0);
  const [dataDespesa, setDataDespesa] = useState(() => getDefaultDateForMonth(mesSelecionado, anoSelecionado));
  const [comprovanteNome, setComprovanteNome] = useState('');
  const [comprovanteUrl, setComprovanteUrl] = useState('');
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [despesaParaComprovante, setDespesaParaComprovante] = useState<Despesa | null>(null);
  const [despesaParaDetalhes, setDespesaParaDetalhes] = useState<Despesa | null>(null);
  const [despesaParaExcluir, setDespesaParaExcluir] = useState<Despesa | null>(null);
  const [ordemData, setOrdemData] = useState<'desc' | 'asc'>('desc');
  const [filtroCategoria, setFiltroCategoria] = useState<'todas' | 'assessoria' | 'uso_pessoal' | CategoriaDespesa>('todas');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const mesesNomes = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const totalDespesas = despesas.reduce((acc, d) => acc + d.valor, 0);
  const totalUsoPessoal = despesas
    .filter((d) => isCategoriaUsoPessoal(d.categoria))
    .reduce((acc, d) => acc + d.valor, 0);
  const totalAssessoria = Math.max(0, totalDespesas - totalUsoPessoal);
  const qtdUsoPessoal = despesas.filter((d) => isCategoriaUsoPessoal(d.categoria)).length;
  const qtdAssessoria = despesas.length - qtdUsoPessoal;

  const despesasOrdenadas = React.useMemo(() => {
    const ordenadas = ordenarDespesasCronologicamente(despesas, ordemData);
    if (filtroCategoria === 'todas') return ordenadas;
    if (filtroCategoria === 'uso_pessoal') {
      return ordenadas.filter((d) => isCategoriaUsoPessoal(d.categoria));
    }
    if (filtroCategoria === 'assessoria') {
      return ordenadas.filter((d) => !isCategoriaUsoPessoal(d.categoria));
    }
    return ordenadas.filter((d) => d.categoria === filtroCategoria);
  }, [despesas, ordemData, filtroCategoria]);

  const handlePrevMes = () => {
    if (mesSelecionado === 1) {
      onChangeMes(12, anoSelecionado - 1);
    } else {
      onChangeMes(mesSelecionado - 1, anoSelecionado);
    }
  };

  const handleNextMes = () => {
    if (mesSelecionado === 12) {
      onChangeMes(1, anoSelecionado + 1);
    } else {
      onChangeMes(mesSelecionado + 1, anoSelecionado);
    }
  };

  const openNewModal = () => {
    setDespesaEmEdicao(null);
    setEdicaoPendenteConfirmacao(null);
    setDescricao('');
    setDetalhes('');
    setValor(0);
    setCategoria('Operacional');
    setDataDespesa(getDefaultDateForMonth(mesSelecionado, anoSelecionado));
    setComprovanteNome('');
    setComprovanteUrl('');
    setIsReadingFile(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsModalOpen(true);
  };

  const openEditModal = (d: Despesa) => {
    setDespesaEmEdicao(d);
    setEdicaoPendenteConfirmacao(null);
    setDescricao(d.descricao);
    setDetalhes(d.detalhes || '');
    setCategoria(d.categoria);
    setValor(d.valor);
    setDataDespesa(d.data_despesa);
    const rawCompUrl = d.comprovante_url || '';
    setComprovanteUrl(rawCompUrl);
    if (isIdbMarker(rawCompUrl)) {
      void resolverUrlComprovanteAsync(rawCompUrl).then((resolved) => {
        if (resolved) setComprovanteUrl(resolved);
      });
    }
    setComprovanteNome(d.comprovante_nome || (d.comprovante_url ? 'Comprovante anexado' : ''));
    setIsReadingFile(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsReadingFile(true);
    try {
      const { url, nome } = await compactarComprovanteMobile(file);
      setComprovanteUrl(url);
      setComprovanteNome(nome);
    } catch (err: any) {
      alert(err?.message || 'Não foi possível processar o arquivo selecionado.');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } finally {
      setIsReadingFile(false);
    }
  };

  const handleRemoverComprovante = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setComprovanteNome('');
    setComprovanteUrl('');
    setIsReadingFile(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const resetForm = () => {
    setDespesaEmEdicao(null);
    setEdicaoPendenteConfirmacao(null);
    setDescricao('');
    setDetalhes('');
    setValor(0);
    setCategoria('Operacional');
    setDataDespesa(getDefaultDateForMonth(mesSelecionado, anoSelecionado));
    setComprovanteNome('');
    setComprovanteUrl('');
    setIsReadingFile(false);
    setIsSubmitting(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsModalOpen(false);
  };

  const executarSalvamento = async (payload: Omit<Despesa, 'id'> & { id?: string }) => {
    setIsSubmitting(true);

    try {
      const resultado = await onSaveDespesa(payload);

      const partes = payload.data_despesa.split('-');
      const mesNome = partes.length === 3 ? mesesNomes[parseInt(partes[1], 10) - 1] : mesesNomes[mesSelecionado - 1];
      const anoLabel = partes.length === 3 ? partes[0] : String(anoSelecionado);

      const acaoTexto = payload.id ? 'atualizada' : 'salva';
      if (resultado && !resultado.synced) {
        setFeedbackMsg(
          `Despesa "${payload.descricao}" gravada localmente em ${mesNome} / ${anoLabel}. ${resultado.erro || 'Sincronização em nuvem pendente.'}`
        );
      } else if (resultado?.erro) {
        setFeedbackMsg(`Despesa "${payload.descricao}" ${acaoTexto} em ${mesNome} / ${anoLabel}: ${resultado.erro}`);
      } else {
        setFeedbackMsg(`Despesa "${payload.descricao}" ${acaoTexto} e sincronizada em ${mesNome} / ${anoLabel} com sucesso!`);
      }
      setTimeout(() => setFeedbackMsg(null), 5000);

      resetForm();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isReadingFile) return;

    if (!descricao.trim() || valor <= 0) {
      alert('Descrição e valor válido são obrigatórios.');
      return;
    }

    const descLimpa = descricao.trim();
    const dataFinal = dataDespesa || getDefaultDateForMonth(mesSelecionado, anoSelecionado);
    const valorNovo = Number(valor);

    const payload: Omit<Despesa, 'id'> & { id?: string } = {
      ...(despesaEmEdicao ? { id: despesaEmEdicao.id, created_at: despesaEmEdicao.created_at } : {}),
      descricao: descLimpa,
      detalhes: detalhes.trim() || undefined,
      categoria,
      valor: valorNovo,
      data_despesa: dataFinal,
      comprovante_url: comprovanteUrl || undefined,
      comprovante_nome: comprovanteNome || undefined,
    };

    // Regra de negócio: apenas solicita confirmação caso o valor financeiro seja alterado
    if (despesaEmEdicao) {
      const valorAntigoCentavos = Math.round(Number(despesaEmEdicao.valor) * 100);
      const valorNovoCentavos = Math.round(valorNovo * 100);
      if (valorAntigoCentavos !== valorNovoCentavos) {
        setEdicaoPendenteConfirmacao({
          payload,
          valorAnterior: Number(despesaEmEdicao.valor),
        });
        return;
      }
    }

    void executarSalvamento(payload);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-rose-100 text-rose-800 rounded-xl">
            <TrendingDown className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">Despesas & Gastos da Assessoria</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                {mesesNomes[mesSelecionado - 1]} / {anoSelecionado}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Gastos operacionais, materiais e eventos em {mesesNomes[mesSelecionado - 1]} / {anoSelecionado}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <PrivacyToggleButton />

          {/* Navegação de Mês */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-700">
            <button
              onClick={handlePrevMes}
              className="px-2.5 py-1 hover:bg-white rounded-lg transition-colors"
            >
              ← Anterior
            </button>
            <span className="px-2">{mesesNomes[mesSelecionado - 1]}</span>
            <button
              onClick={handleNextMes}
              className="px-2.5 py-1 hover:bg-white rounded-lg transition-colors"
            >
              Próximo →
            </button>
          </div>

          <div className="px-4 py-2 bg-rose-50 border border-rose-200 rounded-xl">
            <span className="text-[11px] font-semibold text-rose-700 block">Total de Despesas</span>
            <span className="text-lg font-bold text-rose-700">{displayCurrency(totalDespesas)}</span>
          </div>

          <button
            onClick={openNewModal}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-sm flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nova Despesa
          </button>
        </div>
      </div>

      {/* Banner de Confirmação de Persistência */}
      {feedbackMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl flex items-center justify-between text-xs shadow-xs">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
          <button
            onClick={() => setFeedbackMsg(null)}
            className="text-emerald-700 hover:text-emerald-950 p-1"
            aria-label="Fechar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Resumo & Filtro Rápido por Escopo (Assessoria vs Uso Pessoal) */}
      <div className="bg-white rounded-2xl px-4 py-3 border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setFiltroCategoria('todas')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filtroCategoria === 'todas'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Todas ({despesas.length})
          </button>
          <button
            type="button"
            onClick={() => setFiltroCategoria('assessoria')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filtroCategoria === 'assessoria'
                ? 'bg-rose-700 text-white shadow-xs'
                : 'bg-rose-50 text-rose-800 border border-rose-200/80 hover:bg-rose-100'
            }`}
          >
            Assessoria ({qtdAssessoria}) • {displayCurrency(totalAssessoria)}
          </button>
          <button
            type="button"
            onClick={() => setFiltroCategoria('uso_pessoal')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              filtroCategoria === 'uso_pessoal'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>
              Uso Pessoal ({qtdUsoPessoal}) • {displayCurrency(totalUsoPessoal)}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="filtro-categoria-despesa" className="text-slate-500 font-semibold shrink-0">
            Categoria:
          </label>
          <select
            id="filtro-categoria-despesa"
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="todas">Todas as categorias</option>
            <option value="assessoria">Somente Assessoria (Operacional)</option>
            <option value="uso_pessoal">Somente Uso Pessoal</option>
            {CATEGORIAS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table of Expenses */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Gasto / Descrição</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-2.5 px-4">
                  <div className="flex items-center gap-1.5">
                    <span>Data</span>
                    <select
                      value={ordemData}
                      onChange={(e) => setOrdemData(e.target.value as 'desc' | 'asc')}
                      aria-label="Ordenar extrato por data"
                      className="text-[10px] font-semibold normal-case tracking-normal text-slate-700 bg-white border border-slate-200 rounded-md px-1.5 py-0.5 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    >
                      <option value="desc">Maior → Menor</option>
                      <option value="asc">Menor → Maior</option>
                    </select>
                  </div>
                </th>
                <th className="py-3 px-4">Valor</th>
                <th className="py-3 px-4">Comprovante</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {despesasOrdenadas.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400">
                    {despesas.length > 0 ? (
                      <div className="space-y-2">
                        <p>Nenhuma despesa encontrada no filtro selecionado.</p>
                        <button
                          type="button"
                          onClick={() => setFiltroCategoria('todas')}
                          className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
                        >
                          Mostrar todas as despesas
                        </button>
                      </div>
                    ) : (
                      <>Nenhuma despesa registrada para {mesesNomes[mesSelecionado - 1]} de {anoSelecionado}.</>
                    )}
                  </td>
                </tr>
              ) : (
                despesasOrdenadas.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => setDespesaParaDetalhes(d)}
                        title="Clique para visualizar a descrição do lançamento"
                        className="text-left group flex items-center gap-2 flex-wrap cursor-pointer"
                      >
                        <span className="font-semibold text-slate-900 group-hover:text-emerald-700 group-hover:underline transition-colors">
                          {d.descricao}
                        </span>
                        {d.detalhes ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200/80 group-hover:bg-sky-100 transition-colors">
                            <AlignLeft className="w-3 h-3" />
                            Ver Descrição
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                            <AlignLeft className="w-3 h-3" />
                            Detalhes
                          </span>
                        )}
                      </button>
                    </td>
                    <td className="py-3.5 px-4">
                      {isCategoriaUsoPessoal(d.categoria) ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300/80">
                          <User className="w-3 h-3 text-amber-700" />
                          {d.categoria}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700">
                          <Tag className="w-3 h-3 text-slate-400" />
                          {d.categoria}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{formatDate(d.data_despesa)}</td>
                    <td className="py-3.5 px-4 font-bold text-rose-700 text-sm">
                      {displayCurrency(d.valor)}
                    </td>
                    <td className="py-3.5 px-4">
                      {d.comprovante_url ? (
                        <button
                          onClick={async () => {
                            if (isIdbMarker(d.comprovante_url)) {
                              const resolved = await resolverUrlComprovanteAsync(d.comprovante_url);
                              setDespesaParaComprovante({ ...d, comprovante_url: resolved || d.comprovante_url });
                            } else {
                              setDespesaParaComprovante(d);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors shadow-xs"
                          title="Visualizar Comprovante Anexo"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Ver Anexo
                        </button>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditModal(d)}
                          className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          title="Editar Gasto"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDespesaParaExcluir(d)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Excluir Gasto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nova / Editar Despesa */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h2 className="font-bold text-sm">
                {despesaEmEdicao ? 'Editar Despesa' : 'Registrar Nova Despesa'}
              </h2>
              <button onClick={resetForm} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Título / Nome do Gasto *
                </label>
                <input
                  type="text"
                  required
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex: Gasolina Zezé / Aquisição de boias"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Categoria
                  </label>
                  <select
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white outline-none"
                  >
                    {CATEGORIAS.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Valor (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={valor || ''}
                    onChange={(e) => setValor(Number(e.target.value))}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Data do Gasto
                </label>
                <input
                  type="date"
                  value={dataDespesa}
                  onChange={(e) => setDataDespesa(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Descrição / Detalhes do Lançamento (Opcional)
                </label>
                <textarea
                  rows={3}
                  value={detalhes}
                  onChange={(e) => setDetalhes(e.target.value)}
                  placeholder="Descreva informações adicionais deste gasto (trajeto, motivo, nota fiscal, referência...)"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
                />
              </div>

              {/* Upload de Comprovante */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Comprovante da Despesa (Opcional)
                </label>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*,application/pdf"
                  id="file-upload-despesa"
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
                        <p className="text-[11px] text-emerald-700">Arquivo anexado</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label
                        htmlFor="file-upload-despesa"
                        className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer shadow-xs transition-colors"
                      >
                        Trocar
                      </label>
                      <button
                        type="button"
                        onClick={handleRemoverComprovante}
                        title="Remover comprovante"
                        className="px-2.5 py-1 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 flex items-center gap-1 shadow-xs transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                        Remover
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="file-upload-despesa"
                    className="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-xl p-4 text-center cursor-pointer transition-colors bg-slate-50/50 block group"
                  >
                    <div className="space-y-1">
                      <Upload className="w-5 h-5 text-slate-400 group-hover:text-emerald-600 mx-auto transition-colors" />
                      <p className="text-xs font-medium text-slate-700 group-hover:text-emerald-800">
                        Clique para anexar o comprovante da despesa
                      </p>
                      <p className="text-[10px] text-slate-400">JPG, PNG ou PDF até 5MB</p>
                    </div>
                  </label>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={resetForm}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isReadingFile}
                  className={`px-5 py-2 text-xs font-semibold rounded-lg shadow-sm transition-all flex items-center gap-1.5 ${
                    isSubmitting || isReadingFile
                      ? 'bg-slate-400 text-white cursor-not-allowed opacity-60'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Salvando na nuvem...
                    </>
                  ) : isReadingFile ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Compactando Anexo...
                    </>
                  ) : (
                    despesaEmEdicao ? 'Salvar Alterações' : 'Salvar Despesa'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Visualização da Descrição / Detalhes do Lançamento */}
      {despesaParaDetalhes && (
        <div
          onClick={() => setDespesaParaDetalhes(null)}
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-100 overflow-hidden"
          >
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <AlignLeft className="w-5 h-5 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <h2 className="font-bold text-sm truncate">Descrição do Lançamento</h2>
                  <p className="text-xs text-slate-300 truncate">{despesaParaDetalhes.descricao}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDespesaParaDetalhes(null)}
                aria-label="Fechar visualização da descrição"
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Data</span>
                  <strong className="text-slate-800">{formatDate(despesaParaDetalhes.data_despesa)}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Categoria</span>
                  <strong className={isCategoriaUsoPessoal(despesaParaDetalhes.categoria) ? 'text-amber-800' : 'text-slate-800'}>
                    {despesaParaDetalhes.categoria}
                  </strong>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Valor</span>
                  <strong className="text-rose-700 text-sm">{displayCurrency(despesaParaDetalhes.valor)}</strong>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  Descrição / Detalhamento
                </span>
                {despesaParaDetalhes.detalhes?.trim() ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 leading-relaxed whitespace-pre-line max-h-60 overflow-y-auto">
                    {despesaParaDetalhes.detalhes}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-400 text-center">
                    Nenhuma descrição detalhada cadastrada neste lançamento.
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                {despesaParaDetalhes.comprovante_url && (
                  <button
                    type="button"
                    onClick={() => {
                      const alvo = despesaParaDetalhes;
                      setDespesaParaDetalhes(null);
                      setDespesaParaComprovante(alvo);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Ver Anexo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const alvo = despesaParaDetalhes;
                    setDespesaParaDetalhes(null);
                    openEditModal(alvo);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {despesaParaDetalhes.detalhes?.trim() ? 'Editar Lançamento' : 'Adicionar Descrição'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setDespesaParaDetalhes(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg shadow-xs cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Visualização de Comprovante da Despesa */}
      {despesaParaComprovante && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-slate-100 overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-emerald-400" />
                <div>
                  <h2 className="font-bold text-sm">Comprovante de Despesa</h2>
                  <p className="text-xs text-slate-300">
                    {despesaParaComprovante.descricao} — {displayCurrency(despesaParaComprovante.valor)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDespesaParaComprovante(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs flex justify-between">
                <div>
                  <span className="text-slate-500">Data do Gasto: </span>
                  <strong className="text-slate-800">{formatDate(despesaParaComprovante.data_despesa)}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Categoria: </span>
                  <strong className="text-slate-800">{despesaParaComprovante.categoria}</strong>
                </div>
              </div>

              <div className="min-h-[250px] max-h-[450px] bg-slate-100 rounded-xl overflow-hidden flex items-center justify-center border border-slate-200">
                {despesaParaComprovante.comprovante_url &&
                isIdbMarker(despesaParaComprovante.comprovante_url) ? (
                  <div className="text-center p-8 text-slate-500 text-xs">
                    Carregando comprovante do armazenamento local...
                  </div>
                ) : despesaParaComprovante.comprovante_url &&
                isImagemComprovanteUrl(despesaParaComprovante.comprovante_url) ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={despesaParaComprovante.comprovante_url}
                    alt="Comprovante de despesa"
                    className="max-h-[400px] w-auto object-contain"
                  />
                ) : despesaParaComprovante.comprovante_url ? (
                  <div className="text-center p-8 space-y-3">
                    <FileText className="w-16 h-16 text-emerald-600 mx-auto" />
                    <p className="text-xs font-semibold text-slate-700">
                      {despesaParaComprovante.comprovante_nome || 'Arquivo do comprovante (PDF)'}
                    </p>
                    <a
                      href={despesaParaComprovante.comprovante_url}
                      target={despesaParaComprovante.comprovante_url.startsWith('http') ? '_blank' : undefined}
                      rel={despesaParaComprovante.comprovante_url.startsWith('http') ? 'noopener noreferrer' : undefined}
                      download={despesaParaComprovante.comprovante_nome || 'comprovante-despesa.pdf'}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm"
                    >
                      <Download className="w-4 h-4" />
                      Baixar Comprovante
                    </a>
                  </div>
                ) : (
                  <div className="text-center p-8 text-slate-400 text-xs">
                    Nenhum comprovante anexado para esta despesa.
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setDespesaParaComprovante(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg shadow-sm"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Seguro de Confirmação de Exclusão */}
      <ConfirmExclusaoDespesaModal
        isOpen={Boolean(despesaParaExcluir)}
        despesa={despesaParaExcluir}
        onClose={() => setDespesaParaExcluir(null)}
        onConfirm={() => {
          if (despesaParaExcluir) {
            onDeleteDespesa(despesaParaExcluir.id);
          }
        }}
      />

      {/* Modal de Confirmação Exclusiva para Alteração de Valor */}
      <ConfirmAlteracaoValorModal
        isOpen={Boolean(edicaoPendenteConfirmacao)}
        descricao={edicaoPendenteConfirmacao?.payload.descricao || ''}
        valorAnterior={edicaoPendenteConfirmacao?.valorAnterior || 0}
        valorNovo={edicaoPendenteConfirmacao?.payload.valor || 0}
        onClose={() => setEdicaoPendenteConfirmacao(null)}
        onConfirm={() => {
          if (edicaoPendenteConfirmacao) {
            const { payload } = edicaoPendenteConfirmacao;
            setEdicaoPendenteConfirmacao(null);
            void executarSalvamento(payload);
          }
        }}
      />
    </div>
  );
}
