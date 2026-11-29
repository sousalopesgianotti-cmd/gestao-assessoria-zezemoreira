'use client';

import React, { useState } from 'react';
import { Atleta, Plano } from '@/types';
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
  DollarSign
} from 'lucide-react';
import { formatCurrency, formatPhone, formatCPF } from '@/lib/utils';
import { AthleteModal } from './AthleteModal';
import { AthleteImportModal } from './AthleteImportModal';
import { AthleteCardModal } from './AthleteCardModal';
import { AthleteFichaModal } from './AthleteFichaModal';
import { AthleteDeleteModal } from './AthleteDeleteModal';
import { AthleteReportModal } from './AthleteReportModal';
import { Award, Power, Printer, FileText } from 'lucide-react';
import { DataService } from '@/lib/storage';

interface AthleteListProps {
  atletas: Atleta[];
  planos: Plano[];
  onSaveAtleta: (atleta: Omit<Atleta, 'id'> & { id?: string }) => void;
  onDeleteAtleta: (id: string) => void;
  onToggleStatusAtleta?: (id: string) => void;
  onImportAtletas: (atletas: any[]) => void;
}

export function AthleteList({
  atletas,
  planos,
  onSaveAtleta,
  onDeleteAtleta,
  onToggleStatusAtleta,
  onImportAtletas,
}: AthleteListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'ativo' | 'inativo'>('todos');
  const [diaFilter, setDiaFilter] = useState<string>('todos');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedAthlete, setSelectedAthlete] = useState<Atleta | null>(null);
  const [selectedAthleteForCard, setSelectedAthleteForCard] = useState<Atleta | null>(null);
  const [selectedAthleteForFicha, setSelectedAthleteForFicha] = useState<Atleta | null>(null);
  const [athleteToDelete, setAthleteToDelete] = useState<Atleta | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Filtragem
  const filteredAtletas = atletas.filter((atleta) => {
    const matriculaStr = `#ZM-${String(atleta.matricula || 1).padStart(3, '0')}`;
    const matchesSearch = 
      atleta.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      atleta.whatsapp.includes(searchTerm) ||
      matriculaStr.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (atleta.cpf && atleta.cpf.includes(searchTerm)) ||
      (atleta.email && atleta.email.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === 'todos' || atleta.status === statusFilter;
    const matchesDia = diaFilter === 'todos' || String(atleta.dia_vencimento) === diaFilter;

    return matchesSearch && matchesStatus && matchesDia;
  });

  const totalAtivos = atletas.filter(a => a.status === 'ativo').length;
  const totalInativos = atletas.filter(a => a.status !== 'ativo').length;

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
    <div className="space-y-5">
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
                {atletas.length} atletas cadastrados ({totalAtivos} ativos, {totalInativos} inativos)
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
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
            {(['todos', 'ativo', 'inativo'] as const).map((st) => (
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
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl bg-white outline-none font-medium text-slate-700"
          >
            <option value="todos">Todos os Vencimentos</option>
            {[5, 10, 15, 20, 25, 28, 30].map(dia => (
              <option key={dia} value={String(dia)}>Vencimento Dia {dia}</option>
            ))}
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
                      {/* Atleta Info com Matrícula Fixa */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono bg-slate-900 text-cyan-300 border border-slate-700 shrink-0">
                            #ZM-{String(atleta.matricula || 1).padStart(3, '0')}
                          </span>
                          <span className="font-semibold text-slate-900">{atleta.nome}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                          {atleta.cpf && <span>CPF: {formatCPF(atleta.cpf)}</span>}
                          {atleta.email && <span>• {atleta.email}</span>}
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
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-emerald-700 text-sm">
                          {formatCurrency(atleta.valor_mensalidade)}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[150px]">
                          {atleta.plano_nome || 'Assessoria'}
                        </div>
                      </td>

                      {/* Forma Pagamento */}
                      <td className="py-3.5 px-4">
                        <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                          {atleta.forma_pagamento_preferencial || 'Pix'}
                        </span>
                      </td>

                      {/* Status & Histórico de Débito */}
                      <td className="py-3.5 px-4">
                        {(() => {
                          const fin = DataService.getHistoricoFinanceiroAtleta(atleta.id);
                          return (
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
                              {fin.totalAtrasado > 0 && (
                                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                                  Atraso: {formatCurrency(fin.totalAtrasado)}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Ações */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedAthleteForFicha(atleta)}
                            title="Visualizar Ficha Cadastral Oficial e Imprimir PDF"
                            className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                          >
                            <FileText className="w-3.5 h-3.5 text-emerald-600" />
                            Ficha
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
      />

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
    </div>
  );
}
