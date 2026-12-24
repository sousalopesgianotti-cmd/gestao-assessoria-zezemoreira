'use client';

import React, { useState, useMemo } from 'react';
import { Atleta, Plano, Mensalidade, AcaoMensalidadesExclusao, SexoAtleta } from '@/types';
import { 
  Users, 
  UserPlus, 
  Search, 
  Phone, 
  Calendar, 
  Edit3, 
  Trash2, 
  FileSpreadsheet, 
  ExternalLink,
  DollarSign,
  Clock
} from 'lucide-react';
import { 
  formatPhone, 
  formatDateTime, 
  compareNamesAlphabetically,
  buildVencimentoDiasOptions,
  FAIXAS_ETARIAS_OFICIAIS,
  calcularFaixaEtaria,
  classificarInicioCobrancaAtleta,
  formatarSexoAtleta
} from '@/lib/utils';
import { usePrivacy } from '@/context/PrivacyContext';
import { PrivacyToggleButton } from '@/components/PrivacyToggleButton';
import { AthleteModal } from './AthleteModal';
import { AthleteImportModal } from './AthleteImportModal';
import { AthleteCardModal } from './AthleteCardModal';
import { AthleteFichaModal } from './AthleteFichaModal';
import { AthleteDeleteModal } from './AthleteDeleteModal';
import { AthleteReportModal } from './AthleteReportModal';
import { Award, Power, Printer, FileText, AlertCircle, X } from 'lucide-react';
import { DataService } from '@/lib/storage';

interface AthleteListProps {
  atletas: Atleta[];
  planos: Plano[];
  mensalidades?: Mensalidade[];
  onSaveAtleta: (atleta: Omit<Atleta, 'id'> & { id?: string }) => void;
  onDeleteAtleta: (
    id: string,
    opcoes?: { acaoMensalidadesAbertas?: AcaoMensalidadesExclusao }
  ) => void;
  onToggleStatusAtleta?: (id: string) => void;
  onImportAtletas: (atletas: any[]) => void;
}

export function AthleteList({
  atletas,
  planos,
  mensalidades: mensalidadesProp,
  onSaveAtleta,
  onDeleteAtleta,
  onToggleStatusAtleta,
  onImportAtletas,
}: AthleteListProps) {
  const { ocultarValores, displayCurrency } = usePrivacy();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'ativo' | 'futuros' | 'inativo'>('todos');
  const [diaFilter, setDiaFilter] = useState<string>('todos');
  const [sexoFilter, setSexoFilter] = useState<'todos' | SexoAtleta>('todos');
  const [faixaFilter, setFaixaFilter] = useState<string>('todas');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedAthlete, setSelectedAthlete] = useState<Atleta | null>(null);
  const [selectedAthleteForCard, setSelectedAthleteForCard] = useState<Atleta | null>(null);
  const [selectedAthleteForFicha, setSelectedAthleteForFicha] = useState<Atleta | null>(null);
  const [atletaParaConfirmarFicha, setAtletaParaConfirmarFicha] = useState<Atleta | null>(null);
  const [athleteToDelete, setAthleteToDelete] = useState<Atleta | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Mapa de débitos atrasados O(1) para performance instantânea (sem efeito colateral de sync)
  const atrasadosPorAtleta = useMemo(() => {
    const listaMensalidades = mensalidadesProp ?? DataService.getMensalidades();
    const map = new Map<string, number>();
    listaMensalidades.forEach(m => {
      if (m.status === 'atrasado') {
        map.set(m.atleta_id, (map.get(m.atleta_id) || 0) + m.valor);
      }
    });
    return map;
  }, [mensalidadesProp]);

  // Dias de vencimento disponíveis dinamicamente (padrões + reais da base)
  const diasDisponiveis = useMemo(() => {
    return buildVencimentoDiasOptions(atletas.map(a => a.dia_vencimento));
  }, [atletas]);

  // Filtragem e Ordenação Alfabética Estrita (A-Z)
  const filteredAtletas = useMemo(() => {
    const termLower = searchTerm.toLowerCase();
    const termDigits = searchTerm.replace(/\D/g, '');
    const isNumericQuery = termDigits.length > 0 && !/[a-zA-Z@]/.test(searchTerm);

    return atletas
      .filter((atleta) => {
        const matriculaStr = `#ZM-${String(atleta.matricula || 1).padStart(3, '0')}`;
        const cpfDigits = atleta.cpf ? atleta.cpf.replace(/\D/g, '') : '';
        const whatsappDigits = atleta.whatsapp.replace(/\D/g, '');

        const matchesSearch =
          atleta.nome.toLowerCase().includes(termLower) ||
          atleta.whatsapp.includes(searchTerm) ||
          matriculaStr.toLowerCase().includes(termLower) ||
          (atleta.cpf && atleta.cpf.includes(searchTerm)) ||
          (isNumericQuery && (cpfDigits.includes(termDigits) || whatsappDigits.includes(termDigits))) ||
          (atleta.email && atleta.email.toLowerCase().includes(termLower));

        const situacaoInicio = classificarInicioCobrancaAtleta(atleta).situacao;
      const matchesStatus =
        statusFilter === 'todos' ||
        (statusFilter === 'futuros'
          ? situacaoInicio === 'futuro' || situacaoInicio === 'inicia_neste_mes'
          : atleta.status === statusFilter);
        const matchesDia = diaFilter === 'todos' || String(atleta.dia_vencimento) === diaFilter;
        const sexoAtleta = atleta.sexo || 'a_confirmar';
        const matchesSexo = sexoFilter === 'todos' || sexoAtleta === sexoFilter;
        const faixaInfo = calcularFaixaEtaria(atleta.data_nascimento);
        const matchesFaixa = faixaFilter === 'todas' || faixaInfo.categoriaId === faixaFilter;

        return matchesSearch && matchesStatus && matchesDia && matchesSexo && matchesFaixa;
      })
      .sort((a, b) => compareNamesAlphabetically(a.nome, b.nome));
  }, [atletas, searchTerm, statusFilter, diaFilter, sexoFilter, faixaFilter]);

  const totalAtivos = atletas.filter(a => a.status === 'ativo').length;
  const totalInativos = atletas.filter(a => a.status !== 'ativo').length;
  const totalFuturos = atletas.filter(
    a => a.status === 'ativo' && classificarInicioCobrancaAtleta(a).situacao === 'futuro'
  ).length;

  const handleEdit = (atleta: Atleta) => {
    setSelectedAthlete(atleta);
    setIsModalOpen(true);
  };

  const handleNew = () => {
    setSelectedAthlete(null);
    setIsModalOpen(true);
  };

  const handleDelete = (atleta: Atleta) => {
    setAthleteToDelete(atleta);
  };

  return (
    <>
      {/* Conteúdo da Listagem (Oculto estritamente na Impressão para isolar a Ficha ou Relatório) */}
      <div className="space-y-5 print:hidden">
        {/* Top Header Card */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Gestão de Atletas</h1>
              <p className="text-xs text-slate-500">
                {atletas.length} atletas cadastrados ({totalAtivos} ativos, {totalInativos} inativos
                {totalFuturos > 0 ? ` • ${totalFuturos} futuro(s)` : ''})
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <PrivacyToggleButton />

          <button
            onClick={() => setIsReportModalOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-2"
          >
            <Printer className="w-4 h-4 text-cyan-600" />
            Exportar PDF
          </button>

          <button
            onClick={() => setIsImportModalOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Carga Inicial (Lote)
          </button>

          <button
            onClick={handleNew}
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition-colors flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            Novo Atleta
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome, WhatsApp ou CPF..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>

        {/* Status & Day Filters */}
        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs">
            {(['todos', 'ativo', 'futuros', 'inativo'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg font-medium capitalize transition-all ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'futuros'
                  ? `Futuros${totalFuturos > 0 ? ` (${totalFuturos})` : ''}`
                  : st}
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
            {diasDisponiveis.map(dia => (
              <option key={dia} value={String(dia)}>Vencimento Dia {dia}</option>
            ))}
          </select>

          <select
            value={sexoFilter}
            onChange={(e) => setSexoFilter(e.target.value as 'todos' | SexoAtleta)}
            aria-label="Filtrar por sexo"
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl bg-white outline-none font-medium text-slate-700"
          >
            <option value="todos">Todos os Sexos</option>
            <option value="masculino">Masculino</option>
            <option value="feminino">Feminino</option>
            <option value="a_confirmar">A confirmar</option>
          </select>

          <select
            value={faixaFilter}
            onChange={(e) => setFaixaFilter(e.target.value)}
            aria-label="Filtrar por faixa etária"
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl bg-white outline-none font-medium text-slate-700"
          >
            <option value="todas">Todas as Faixas Etárias</option>
            {FAIXAS_ETARIAS_OFICIAIS.map((fx) => (
              <option key={fx.codigo} value={fx.codigo}>
                {fx.codigo} - {fx.label}
              </option>
            ))}
            <option value="abaixo_15">Abaixo de 15 anos</option>
            <option value="sem_data">Aguardando data nasc.</option>
          </select>
        </div>
      </div>

      {/* Athletes Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4 whitespace-nowrap">Atleta</th>
                <th className="py-3 px-4 whitespace-nowrap">WhatsApp / Contato</th>
                <th className="py-3 px-4 whitespace-nowrap">Vencimento Mensal</th>
                <th className="py-3 px-4 whitespace-nowrap">Plano & Valor</th>
                <th className="py-3 px-4 whitespace-nowrap">Pagamento</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {filteredAtletas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    Nenhum atleta encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                filteredAtletas.map((atleta) => {
                  const cleanPhone = atleta.whatsapp.replace(/\D/g, '');
                  const waLink = `https://wa.me/55${cleanPhone}`;

                  return (
                    <tr key={atleta.id} className={`transition-colors ${atleta.status !== 'ativo' ? 'bg-slate-50/50 opacity-80' : 'hover:bg-slate-50/80'}`}>
                      {/* Atleta Info com Matrícula Fixa, Sexo e Faixa Etária */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono bg-slate-900 text-cyan-300 border border-slate-700 shrink-0 whitespace-nowrap">
                              #ZM-{String(atleta.matricula || 1).padStart(3, '0')}
                            </span>
                            <span className="font-semibold text-slate-900 whitespace-nowrap">{atleta.nome}</span>
                          </div>
                          <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.2 rounded text-[10px] font-semibold ${
                                atleta.sexo === 'masculino'
                                  ? 'bg-sky-50 text-sky-700 border border-sky-200/80'
                                  : atleta.sexo === 'feminino'
                                  ? 'bg-pink-50 text-pink-700 border border-pink-200/80'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {formatarSexoAtleta(atleta.sexo)}
                            </span>
                            {(() => {
                              const fx = calcularFaixaEtaria(atleta.data_nascimento);
                              return fx.categoriaId !== 'sem_data' ? (
                                <span className="px-2 py-0.2 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                                  {fx.textoCompleto}
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-400">Sem data nasc.</span>
                              );
                            })()}
                            {(() => {
                              const inicioInfo = classificarInicioCobrancaAtleta(atleta);
                              if (inicioInfo.situacao === 'futuro') {
                                return (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200/80">
                                    <Clock className="w-2.5 h-2.5 text-indigo-600" />
                                    Cobrança em {inicioInfo.rotuloCurto}
                                  </span>
                                );
                              }
                              if (inicioInfo.situacao === 'inicia_neste_mes') {
                                return (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200/80">
                                    <Clock className="w-2.5 h-2.5 text-teal-600" />
                                    Inicia cobrança ({inicioInfo.rotuloCurto})
                                  </span>
                                );
                              }
                              return null;
                            })()}
                          </div>
                        </div>
                      </td>

                      {/* WhatsApp */}
                      <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-emerald-700 hover:text-emerald-800 font-semibold hover:underline whitespace-nowrap"
                        >
                          <Phone className="w-3.5 h-3.5 shrink-0" />
                          <span className="whitespace-nowrap">{formatPhone(atleta.whatsapp)}</span>
                          <ExternalLink className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                        </a>
                      </td>

                      {/* Vencimento */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 font-semibold text-slate-800 text-[11px] whitespace-nowrap">
                          <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          Todo dia {atleta.dia_vencimento}
                        </span>
                      </td>

                      {/* Plano & Valor */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-emerald-700 text-sm whitespace-nowrap">
                          {displayCurrency(atleta.valor_mensalidade)}
                        </div>
                        <div className="text-[10px] text-slate-500 whitespace-nowrap">
                          {ocultarValores
                            ? (atleta.plano_nome || 'Assessoria').replace(/R\$\s*[\d.,]+/gi, 'R$ •••')
                            : atleta.plano_nome || 'Assessoria'}
                        </div>
                      </td>

                      {/* Forma Pagamento */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md whitespace-nowrap">
                          {atleta.forma_pagamento_preferencial || 'Pix'}
                        </span>
                      </td>

                      {/* Status & Histórico de Débito */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          <button
                            onClick={() => onToggleStatusAtleta && onToggleStatusAtleta(atleta.id)}
                            title={atleta.status === 'ativo' ? 'Clique para Desativar este Atleta' : 'Clique para Reativar este Atleta'}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all hover:scale-105 cursor-pointer ${
                              atleta.status === 'ativo'
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${atleta.status === 'ativo' ? 'bg-emerald-600' : 'bg-slate-500'}`} />
                            {atleta.status === 'ativo' ? 'Ativo' : 'Desativado'}
                          </button>

                          {/* Exibição do Saldo Devedor se houver */}
                          {(atrasadosPorAtleta.get(atleta.id) || 0) > 0 && (
                            <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                              Atraso: {displayCurrency(atrasadosPorAtleta.get(atleta.id) || 0)}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Ações */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              if (atleta.ficha_gerada_em) {
                                setAtletaParaConfirmarFicha(atleta);
                              } else {
                                setSelectedAthleteForFicha(atleta);
                              }
                            }}
                            title={
                              atleta.ficha_gerada_em
                                ? `Ficha já emitida em ${formatDateTime(atleta.ficha_gerada_em)} (Clique para abrir 2ª via)`
                                : "Visualizar Ficha Cadastral Oficial e Imprimir PDF"
                            }
                            className={`px-2 py-1 border rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs ${
                              atleta.ficha_gerada_em
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            <FileText className={`w-3.5 h-3.5 ${atleta.ficha_gerada_em ? 'text-amber-600' : 'text-emerald-600'}`} />
                            <span>Ficha</span>
                            {atleta.ficha_gerada_em && (
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" title="Ficha já emitida" />
                            )}
                          </button>
                          <button
                            onClick={() => setSelectedAthleteForCard(atleta)}
                            title="Ver Credencial Oficial / Social Card (Instagram 4:5)"
                            className="px-2 py-1 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                          >
                            <Award className="w-3.5 h-3.5 text-cyan-600" />
                            Card
                          </button>
                          <button
                            onClick={() => handleEdit(atleta)}
                            title="Editar Atleta"
                            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(atleta)}
                            title="Excluir Definitivamente"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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
      </div>

      {/* Modais */}
      <AthleteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={onSaveAtleta}
        athleteToEdit={selectedAthlete}
        planos={planos}
        atletas={atletas}
      />

      <AthleteImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={onImportAtletas}
        planos={planos}
      />

      <AthleteCardModal
        isOpen={Boolean(selectedAthleteForCard)}
        onClose={() => setSelectedAthleteForCard(null)}
        atleta={selectedAthleteForCard}
      />

      <AthleteFichaModal
        isOpen={Boolean(selectedAthleteForFicha)}
        onClose={() => setSelectedAthleteForFicha(null)}
        atleta={selectedAthleteForFicha}
        pixConfig={DataService.getPixConfig()}
        onRegistrarEmissao={(id) => {
          const updated = DataService.registrarEmissaoFicha(id);
          if (updated && selectedAthleteForFicha && selectedAthleteForFicha.id === id) {
            setSelectedAthleteForFicha(updated);
          }
        }}
      />

      {/* Modal de Confirmação para Ficha Já Emitida (2ª Via) */}
      {atletaParaConfirmarFicha && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div 
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm leading-none">Ficha Cadastral Já Emitida</h3>
                  <span className="text-[10px] text-slate-400 font-mono">Confirmação de 2ª Via</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAtletaParaConfirmarFicha(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-slate-900 text-sm truncate">
                    {atletaParaConfirmarFicha.nome}
                  </h4>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    Matrícula #ZM-{String(atletaParaConfirmarFicha.matricula || 1).padStart(3, '0')} • {atletaParaConfirmarFicha.plano_nome || 'Assessoria'}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/80 text-xs text-amber-950 space-y-1">
                <span className="text-[10px] uppercase font-bold text-amber-800 tracking-wider block">
                  Data e hora da emissão anterior:
                </span>
                <div className="font-mono font-bold text-slate-900 text-sm">
                  {formatDateTime(atletaParaConfirmarFicha.ficha_gerada_em)}
                </div>
                <p className="text-[11px] text-amber-900 pt-1 leading-snug">
                  Este atleta já possui uma via oficial da ficha gerada no sistema. Deseja abrir o documento e emitir uma <strong>2ª via atualizada</strong>?
                </p>
              </div>

              {/* Botões */}
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAtletaParaConfirmarFicha(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const at = atletaParaConfirmarFicha;
                    setAtletaParaConfirmarFicha(null);
                    setSelectedAthleteForFicha(at);
                  }}
                  className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Sim, Abrir 2ª Via</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <AthleteDeleteModal
        isOpen={Boolean(athleteToDelete)}
        onClose={() => setAthleteToDelete(null)}
        atleta={athleteToDelete}
        onConfirmDelete={onDeleteAtleta}
      />

      <AthleteReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        atletas={atletas}
      />
    </>
  );
}
