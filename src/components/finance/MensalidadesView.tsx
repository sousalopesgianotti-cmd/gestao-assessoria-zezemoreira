'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Mensalidade, Atleta } from '@/types';
import { 
  CreditCard, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  FileText, 
  MessageSquare, 
  RefreshCw,
  Search,
  Send,
  Eye,
  RotateCcw,
  CheckSquare,
  Square
} from 'lucide-react';
import { 
  formatDate, 
  formatPhone, 
  buildWhatsAppMessage, 
  compareNamesAlphabetically,
  extractDiaVencimento,
  buildVencimentoDiasOptions,
  resolverTipoCobranca
} from '@/lib/utils';
import { usePrivacy } from '@/context/PrivacyContext';
import { BaixaModal } from './BaixaModal';
import { ComprovanteModal } from './ComprovanteModal';
import { CobrancaLoteModal } from './CobrancaLoteModal';
import { PixConfig } from '@/types';
import { PrivacyToggleButton } from '@/components/PrivacyToggleButton';

interface MensalidadesViewProps {
  mensalidades: Mensalidade[];
  atletas: Atleta[];
  mesSelecionado: number;
  anoSelecionado: number;
  pixConfig?: PixConfig;
  onChangeMes: (mes: number, ano: number) => void;
  onGerarMensalidades: (mes: number, ano: number) => void;
  onDarBaixa: (params: any) => void;
  onCancelarBaixa: (id: string) => void;
  onDispararWhatsApp: (mensalidade: Mensalidade, tipo: any) => void;
}

export function MensalidadesView({
  mensalidades,
  atletas,
  mesSelecionado,
  anoSelecionado,
  pixConfig,
  onChangeMes,
  onGerarMensalidades,
  onDarBaixa,
  onCancelarBaixa,
  onDispararWhatsApp,
}: MensalidadesViewProps) {
  const { displayCurrency } = usePrivacy();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pago' | 'pendente' | 'atrasado'>('todos');
  const [diaFilter, setDiaFilter] = useState<string>('todos');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isLoteModalOpen, setIsLoteModalOpen] = useState(false);
  
  const [mensalidadeParaBaixa, setMensalidadeParaBaixa] = useState<Mensalidade | null>(null);
  const [mensalidadeParaComprovante, setMensalidadeParaComprovante] = useState<Mensalidade | null>(null);

  useEffect(() => {
    setSelectedIds(new Set());
  }, [mesSelecionado, anoSelecionado]);

  const mesesNomes = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  // Totais do mês
  const totalPrevisto = mensalidades.reduce((acc, m) => acc + m.valor, 0);
  const totalRecebido = mensalidades.filter(m => m.status === 'pago').reduce((acc, m) => acc + m.valor, 0);
  const totalPendente = mensalidades.filter(m => m.status === 'pendente').reduce((acc, m) => acc + m.valor, 0);
  const totalAtrasado = mensalidades.filter(m => m.status === 'atrasado').reduce((acc, m) => acc + m.valor, 0);

  // Mapa de atletas cadastrados para sinalizar cobranças preservadas de ex-atletas
  const atletasCadastradosIds = useMemo(() => {
    return new Set(atletas.map((a) => a.id));
  }, [atletas]);

  // Dias de vencimento disponíveis dinamicamente (padrões + reais da lista)
  const diasDisponiveis = useMemo(() => {
    return buildVencimentoDiasOptions(mensalidades.map(m => extractDiaVencimento(m.data_vencimento)));
  }, [mensalidades]);

  // Filtragem e Ordenação Alfabética Estrita (A-Z)
  const filteredMensalidades = useMemo(() => {
    return mensalidades
      .filter((m) => {
        const matchesSearch = 
          (m.atleta_nome && m.atleta_nome.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (m.atleta_whatsapp && m.atleta_whatsapp.includes(searchTerm));
        const matchesStatus = statusFilter === 'todos' || m.status === statusFilter;
        const diaVenc = extractDiaVencimento(m.data_vencimento);
        const matchesDia = diaFilter === 'todos' || (diaVenc !== null && String(diaVenc) === diaFilter);
        return matchesSearch && matchesStatus && matchesDia;
      })
      .sort((a, b) => compareNamesAlphabetically(a.atleta_nome, b.atleta_nome));
  }, [mensalidades, searchTerm, statusFilter, diaFilter]);

  const elegiveisVisiveis = useMemo(() => {
    return filteredMensalidades.filter(
      (m) =>
        m.status !== 'pago' &&
        m.valor > 0 &&
        Boolean(m.atleta_whatsapp && m.atleta_whatsapp.trim() !== '')
    );
  }, [filteredMensalidades]);

  const todosElegiveisSelecionados =
    elegiveisVisiveis.length > 0 && elegiveisVisiveis.every((m) => selectedIds.has(m.id));

  const mensalidadesSelecionadasList = useMemo(() => {
    return mensalidades
      .filter((m) => selectedIds.has(m.id) && m.status !== 'pago' && m.valor > 0)
      .sort((a, b) => compareNamesAlphabetically(a.atleta_nome, b.atleta_nome));
  }, [mensalidades, selectedIds]);

  const valorTotalSelecionado = mensalidadesSelecionadasList.reduce((acc, m) => acc + m.valor, 0);

  const toggleSelecao = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelecionarTodos = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (todosElegiveisSelecionados) {
        elegiveisVisiveis.forEach((m) => next.delete(m.id));
      } else {
        elegiveisVisiveis.forEach((m) => next.add(m.id));
      }
      return next;
    });
  };

  const isInicioOficial = anoSelecionado === 2026 && mesSelecionado === 12;

  const handlePrevMes = () => {
    if (isInicioOficial || anoSelecionado < 2026 || (anoSelecionado === 2026 && mesSelecionado <= 12)) {
      return;
    }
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

  const dispararMensagemDireta = (m: Mensalidade) => {
    const tipo = resolverTipoCobranca(m);
    const msg = buildWhatsAppMessage(tipo, {
      nomeAtleta: m.atleta_nome || 'Atleta',
      valor: m.valor,
      dataVencimento: m.data_vencimento,
      pixConfig: pixConfig,
    });

    const cleanPhone = (m.atleta_whatsapp || '').replace(/\D/g, '');
    const encoded = encodeURIComponent(msg);
    window.open(`https://wa.me/55${cleanPhone}?text=${encoded}`, '_blank');
    onDispararWhatsApp(m, tipo);
  };

  return (
    <div className="space-y-5">
      {/* Month Header & Controls */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">Mensalidades & Cobranças</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                {mesesNomes[mesSelecionado - 1]} / {anoSelecionado}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Controle de status, baixa com comprovante e régua de WhatsApp
            </p>
          </div>
        </div>

        {/* Mes Navigation & Sync */}
        <div className="flex items-center gap-2 flex-wrap">
          <PrivacyToggleButton />

          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-700">
            <button
              onClick={handlePrevMes}
              disabled={isInicioOficial}
              title={isInicioOficial ? 'Início oficial das cobranças em Dezembro/2026' : 'Mês anterior'}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                isInicioOficial
                  ? 'text-slate-400 cursor-not-allowed opacity-50'
                  : 'hover:bg-white'
              }`}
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

          <button
            onClick={() => onGerarMensalidades(mesSelecionado, anoSelecionado)}
            className="px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sincronizar Atletas do Mês
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Previsto</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{displayCurrency(totalPrevisto)}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">{mensalidades.length} atletas faturados</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 shadow-sm bg-gradient-to-br from-white to-emerald-50/40 dark:bg-slate-900 dark:from-slate-900 dark:to-emerald-950/30">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">Total Recebido</p>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-emerald-700 mt-1">{displayCurrency(totalRecebido)}</p>
          <p className="text-[10px] text-emerald-600 mt-0.5">
            {mensalidades.filter(m => m.status === 'pago').length} pagamentos confirmados
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">A Vencer (Pendente)</p>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-xl font-bold text-amber-700 mt-1">{displayCurrency(totalPendente)}</p>
          <p className="text-[10px] text-amber-600 mt-0.5">
            {mensalidades.filter(m => m.status === 'pendente').length} mensalidades a vencer
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-rose-200 dark:border-rose-800/60 shadow-sm bg-gradient-to-br from-white to-rose-50/40 dark:bg-slate-900 dark:from-slate-900 dark:to-rose-950/30">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider">Em Atraso</p>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-xl font-bold text-rose-700 mt-1">{displayCurrency(totalAtrasado)}</p>
          <p className="text-[10px] text-rose-600 mt-0.5">
            {mensalidades.filter(m => m.status === 'atrasado').length} atletas inadimplentes
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome do atleta..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>

        {/* Status & Vencimento Filters */}
        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs">
            {(['todos', 'pago', 'pendente', 'atrasado'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg font-medium capitalize transition-all ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            value={diaFilter}
            onChange={(e) => setDiaFilter(e.target.value)}
            aria-label="Filtrar por dia de vencimento"
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl bg-white outline-none font-medium text-slate-700"
          >
            <option value="todos">Todos os Vencimentos</option>
            {diasDisponiveis.map((dia) => (
              <option key={dia} value={String(dia)}>
                Vencimento Dia {dia}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Barra Contextual de Seleção Múltipla para Envio em Lote */}
      {mensalidadesSelecionadasList.length > 0 && (
        <div className="bg-emerald-900 text-white rounded-2xl px-5 py-3.5 shadow-md border border-emerald-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-700/70 rounded-xl">
              <CheckSquare className="w-4 h-4 text-emerald-200" />
            </div>
            <div>
              <p className="text-xs font-bold">
                {mensalidadesSelecionadasList.length} atleta(s) selecionado(s) para cobrança
              </p>
              <p className="text-[11px] text-emerald-200">
                Total selecionado: <strong>{displayCurrency(valorTotalSelecionado)}</strong> • Mensagens personalizadas individualmente
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:text-white hover:bg-emerald-800 rounded-xl transition-colors"
            >
              Limpar Seleção
            </button>
            <button
              type="button"
              onClick={() => setIsLoteModalOpen(true)}
              className="px-4 py-2 text-xs font-bold text-slate-900 bg-white hover:bg-emerald-50 rounded-xl shadow-sm flex items-center gap-1.5 transition-colors"
            >
              <Send className="w-3.5 h-3.5 text-emerald-700" />
              Enviar Cobranças ({mensalidadesSelecionadasList.length})
            </button>
          </div>
        </div>
      )}

      {/* Table of Monthly Records */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 pl-4 pr-2 w-10">
                  <button
                    type="button"
                    onClick={toggleSelecionarTodos}
                    disabled={elegiveisVisiveis.length === 0}
                    title={
                      todosElegiveisSelecionados
                        ? 'Desmarcar todos visíveis'
                        : 'Selecionar todos pendentes/atrasados visíveis'
                    }
                    className="p-1 text-slate-500 hover:text-emerald-700 disabled:opacity-40 transition-colors"
                    aria-label="Selecionar todos atletas elegíveis"
                  >
                    {todosElegiveisSelecionados ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-4">Atleta</th>
                <th className="py-3 px-4">Vencimento</th>
                <th className="py-3 px-4">Valor</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Comprovante</th>
                <th className="py-3 px-4 text-right">Ações de Cobrança / Baixa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {filteredMensalidades.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    Nenhuma mensalidade encontrada para o mês selecionado.
                  </td>
                </tr>
              ) : (
                filteredMensalidades.map((m) => {
                  const isIsento = m.valor <= 0;
                  const isExAtleta = !atletasCadastradosIds.has(m.atleta_id);
                  const isElegivel =
                    m.status !== 'pago' &&
                    !isIsento &&
                    Boolean(m.atleta_whatsapp && m.atleta_whatsapp.trim() !== '');
                  const isSelected = selectedIds.has(m.id);

                  return (
                    <tr
                      key={m.id}
                      className={`transition-colors ${
                        isSelected ? 'bg-emerald-50/60 hover:bg-emerald-50' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {/* Checkbox Seleção */}
                      <td className="py-3.5 pl-4 pr-2 w-10">
                        {isElegivel ? (
                          <button
                            type="button"
                            onClick={() => toggleSelecao(m.id)}
                            title={isSelected ? 'Desmarcar atleta' : 'Selecionar atleta para cobrança em lote'}
                            className="p-1 text-slate-400 hover:text-emerald-700 transition-colors"
                            aria-label={`Selecionar ${m.atleta_nome}`}
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        ) : isIsento ? (
                          <span className="inline-block px-1.5 text-slate-300 text-xs" title="Atleta isento (R$ 0,00)">
                            —
                          </span>
                        ) : (
                          <span className="inline-block p-1 text-slate-200" title="Mensalidade já paga ou sem WhatsApp">
                            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                          </span>
                        )}
                      </td>
                      {/* Atleta Info */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <span className="font-semibold text-slate-900 whitespace-nowrap">{m.atleta_nome}</span>
                          {isExAtleta && (
                            <span
                              title="Atleta excluído do cadastro — mensalidade mantida para controle financeiro/cobrança"
                              className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-slate-200 text-slate-700 border border-slate-300"
                            >
                              Ex-atleta
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                          {formatPhone(m.atleta_whatsapp || '')}
                        </div>
                      </td>

                      {/* Vencimento */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-800 whitespace-nowrap">
                          {formatDate(m.data_vencimento)}
                        </div>
                        {m.data_pagamento && (
                          <div className="text-[10px] text-emerald-600 whitespace-nowrap">
                            Pago em {formatDate(m.data_pagamento)}
                          </div>
                        )}
                      </td>

                      {/* Valor */}
                      <td className="py-3.5 px-4 font-bold text-sm text-slate-900 whitespace-nowrap">
                        {displayCurrency(m.valor)}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            m.status === 'pago'
                              ? 'bg-emerald-100 text-emerald-800'
                              : m.status === 'atrasado'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {m.status === 'pago' && <CheckCircle2 className="w-3 h-3" />}
                          {m.status === 'atrasado' && <AlertTriangle className="w-3 h-3" />}
                          {m.status === 'pendente' && <Clock className="w-3 h-3" />}
                          {m.status}
                        </span>
                      </td>

                      {/* Comprovante */}
                      <td className="py-3.5 px-4">
                        {m.comprovante_url ? (
                          <div className="flex flex-col items-start gap-1">
                            <button
                              onClick={() => setMensalidadeParaComprovante(m)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold text-[11px] border transition-colors ${
                                m.status !== 'pago'
                                  ? 'text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border-cyan-300'
                                  : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                              }`}
                            >
                              <FileText className="w-3.5 h-3.5" />
                              {m.status !== 'pago' ? 'Conferir Anexo' : 'Ver Anexo'}
                            </button>
                            {m.status !== 'pago' && (
                              <span className="text-[10px] font-bold text-cyan-700">
                                Enviado pelo atleta
                              </span>
                            )}
                          </div>
                        ) : m.status === 'pago' ? (
                          <span className="text-[10px] text-slate-400">Sem anexo</span>
                        ) : (
                          <span className="text-[10px] text-slate-400">—</span>
                        )}
                      </td>

                      {/* Ações */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {m.status !== 'pago' ? (
                            <>
                              {!isIsento ? (
                                <button
                                  onClick={() => dispararMensagemDireta(m)}
                                  title="Enviar mensagem de cobrança via WhatsApp"
                                  className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg flex items-center gap-1 border border-emerald-200 transition-colors"
                                >
                                  <Send className="w-3 h-3" />
                                  Cobrar
                                </button>
                              ) : (
                                <span
                                  title="Mensalidade isenta (R$ 0,00) — sem cobrança necessária"
                                  className="px-2.5 py-1 text-[11px] font-semibold text-slate-500 bg-slate-100 rounded-lg"
                                >
                                  Isento
                                </span>
                              )}

                              <button
                                onClick={() => setMensalidadeParaBaixa(m)}
                                className="px-3 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm flex items-center gap-1 transition-colors"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Dar Baixa
                              </button>
                            </>
                          ) : (
                            <div className="flex items-center gap-1">
                              {m.comprovante_url && (
                                <button
                                  onClick={() => setMensalidadeParaComprovante(m)}
                                  title="Ver Comprovante"
                                  className="p-1 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  if (confirm(`Deseja cancelar a baixa de ${m.atleta_nome}?`)) {
                                    onCancelarBaixa(m.id);
                                  }
                                }}
                                title="Desfazer Baixa"
                                className="text-[11px] text-slate-400 hover:text-rose-600 hover:underline flex items-center gap-0.5 px-1.5 py-1"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Desfazer
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modais */}
      <BaixaModal
        key={mensalidadeParaBaixa?.id || 'baixa-modal-fechado'}
        isOpen={Boolean(mensalidadeParaBaixa)}
        onClose={() => setMensalidadeParaBaixa(null)}
        mensalidade={mensalidadeParaBaixa}
        onConfirmBaixa={onDarBaixa}
      />

      <ComprovanteModal
        isOpen={Boolean(mensalidadeParaComprovante)}
        onClose={() => setMensalidadeParaComprovante(null)}
        mensalidade={mensalidadeParaComprovante}
      />

      <CobrancaLoteModal
        isOpen={isLoteModalOpen}
        onClose={() => setIsLoteModalOpen(false)}
        mensalidadesSelecionadas={mensalidadesSelecionadasList}
        pixConfig={pixConfig}
        onDisparoExecutado={(m, tipo) => onDispararWhatsApp(m, tipo)}
      />
    </div>
  );
}
