'use client';

import React, { useState } from 'react';
import { 
  X, 
  Users, 
  Search, 
  Check, 
  Plus, 
  Share2, 
  Ticket, 
  Calendar, 
  Clock, 
  MapPin, 
  Trash2, 
  DollarSign,
  AlertCircle
} from 'lucide-react';
import { TreinoEvento, Atleta, ParticipanteTreino } from '@/types';
import { formatCurrency, formatPhone } from '@/lib/utils';

interface TreinoPresencaModalProps {
  isOpen: boolean;
  onClose: () => void;
  treino: TreinoEvento | null;
  atletas: Atleta[];
  onTogglePresenca: (treinoId: string, atleta: Atleta) => void;
  onToggleEntradaPaga: (treinoId: string, participanteNome: string) => void;
  onAddConvidado: (treinoId: string, nome: string, whatsapp?: string) => void;
  onRemoverParticipante: (treinoId: string, participanteNome: string) => void;
  onShareWhatsApp: (treino: TreinoEvento) => void;
}

export function TreinoPresencaModal({
  isOpen,
  onClose,
  treino,
  atletas,
  onTogglePresenca,
  onToggleEntradaPaga,
  onAddConvidado,
  onRemoverParticipante,
  onShareWhatsApp,
}: TreinoPresencaModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [nomeConvidado, setNomeConvidado] = useState('');
  const [whatsappConvidado, setWhatsappConvidado] = useState('');
  const [abaAtiva, setAbaAtiva] = useState<'confirmados' | 'adicionar'>('confirmados');

  if (!isOpen || !treino) return null;

  const totalConfirmados = treino.participantes.length;
  const entradasPagas = treino.participantes.filter(p => p.entrada_paga).length;
  const entradasPendentes = totalConfirmados - entradasPagas;

  // Filtra atletas cadastrados com base no termo de busca
  const atletasFiltrados = atletas.filter(atleta => {
    const termo = searchTerm.toLowerCase();
    return (
      atleta.nome.toLowerCase().includes(termo) ||
      atleta.whatsapp.includes(termo) ||
      (atleta.cpf && atleta.cpf.includes(termo))
    );
  });

  // Map de presença rápida por ID ou nome
  const presencaMap = new Map<string, ParticipanteTreino>();
  treino.participantes.forEach(p => {
    if (p.atleta_id) presencaMap.set(p.atleta_id, p);
    presencaMap.set(p.nome.toLowerCase(), p);
  });

  const handleAddConvidadoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeConvidado.trim()) return;
    onAddConvidado(treino.id, nomeConvidado.trim(), whatsappConvidado.trim() || undefined);
    setNomeConvidado('');
    setWhatsappConvidado('');
    setAbaAtiva('confirmados');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-3xl max-w-3xl w-full my-auto shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="truncate">
              <h3 className="text-base font-bold text-white truncate">
                Lista de Presença & Chamada • {treino.titulo}
              </h3>
              <p className="text-xs text-slate-400 font-medium truncate mt-0.5">
                {treino.data.split('-').reverse().join('/')} às {treino.horario_inicio} • {treino.local_nome}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onShareWhatsApp(treino)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Compartilhar no WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Barra de Resumo e Métricas do Evento */}
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs shrink-0">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/90 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Confirmados</span>
            <span className="text-base font-black text-slate-900 font-mono mt-0.5 block">
              {totalConfirmados} {treino.vagas_limite ? `/ ${treino.vagas_limite}` : 'atletas'}
            </span>
          </div>

          <div className="bg-white p-2.5 rounded-xl border border-slate-200/90 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Taxa do Local</span>
            <span className="text-base font-black text-emerald-800 font-mono mt-0.5 block">
              {treino.valor_entrada === 0 ? 'Isento' : formatCurrency(treino.valor_entrada)}
            </span>
          </div>

          <div className="bg-white p-2.5 rounded-xl border border-emerald-200 shadow-2xs bg-emerald-50/40">
            <span className="text-[10px] uppercase font-bold text-emerald-700 block">Entradas Pagas</span>
            <span className="text-base font-black text-emerald-900 font-mono mt-0.5 block">
              {entradasPagas} atleta(s)
            </span>
          </div>

          <div className="bg-white p-2.5 rounded-xl border border-amber-200 shadow-2xs bg-amber-50/40">
            <span className="text-[10px] uppercase font-bold text-amber-700 block">Pendentes de Entrada</span>
            <span className="text-base font-black text-amber-900 font-mono mt-0.5 block">
              {entradasPendentes} atleta(s)
            </span>
          </div>
        </div>

        {/* Abas Internas */}
        <div className="px-6 pt-3 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAbaAtiva('confirmados')}
              className={`pb-3 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                abaAtiva === 'confirmados'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <span>Atletas Confirmados</span>
              <span className="px-2 py-0.2 rounded-full text-[10px] bg-slate-100 font-mono">
                {totalConfirmados}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAbaAtiva('adicionar')}
              className={`pb-3 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                abaAtiva === 'adicionar'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <span>+ Marcar da Base de Atletas</span>
              <span className="px-2 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-mono font-bold">
                {atletas.length}
              </span>
            </button>
          </div>

          <span className="text-[11px] text-slate-500 hidden sm:inline">
            Clique para confirmar presença ou alternar pagamento da entrada
          </span>
        </div>

        {/* Conteúdo com Scroll */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {abaAtiva === 'confirmados' ? (
            <div className="space-y-4">
              {/* Lista dos Confirmados */}
              {treino.participantes.length === 0 ? (
                <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                  <Users className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                  <h4 className="text-sm font-bold text-slate-800">Nenhum atleta confirmado ainda</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Vá na aba <strong>"+ Marcar da Base de Atletas"</strong> ou adicione convidados abaixo.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white">
                  {treino.participantes.map((p, idx) => (
                    <div key={idx} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 text-xs font-mono font-bold text-slate-400 text-right shrink-0">
                          {idx + 1}.
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                          {p.nome.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="truncate">
                          <h5 className="text-xs font-bold text-slate-900 truncate">
                            {p.nome}
                          </h5>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                            {p.whatsapp && <span>{formatPhone(p.whatsapp)}</span>}
                            {p.is_convidado && (
                              <span className="px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 font-semibold uppercase text-[9px]">
                                Convidado / Externo
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Controle de Entrada Paga e Remover */}
                      <div className="flex items-center gap-2 shrink-0">
                        {treino.valor_entrada > 0 && (
                          <button
                            type="button"
                            onClick={() => onToggleEntradaPaga(treino.id, p.nome)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                              p.entrada_paga
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-300'
                                : 'bg-amber-100 text-amber-800 hover:bg-amber-200 border border-amber-300'
                            }`}
                            title="Clique para alternar o status do pagamento da entrada"
                          >
                            <Ticket className="w-3.5 h-3.5" />
                            <span>{p.entrada_paga ? 'Entrada Paga ✅' : 'Entrada Pendente ⏳'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onRemoverParticipante(treino.id, p.nome)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Remover presença"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Lista de Atletas que marcaram "Não Vou" */}
              {(treino.ausencias || []).length > 0 && (
                <div className="p-3.5 bg-rose-50/70 rounded-2xl border border-rose-200/80 space-y-2">
                  <h4 className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    Não poderão participar ({(treino.ausencias || []).length})
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {(treino.ausencias || []).map((a, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-[11px] font-semibold text-rose-800"
                      >
                        {a.nome}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Box para Adicionar Convidado Avulso */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <h4 className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-emerald-600" />
                  Adicionar Convidado ou Atleta Parceiro Avulso
                </h4>
                <form onSubmit={handleAddConvidadoSubmit} className="flex flex-col sm:flex-row items-center gap-2">
                  <input
                    type="text"
                    value={nomeConvidado}
                    onChange={(e) => setNomeConvidado(e.target.value)}
                    placeholder="Nome completo do convidado..."
                    className="flex-1 w-full text-xs px-3.5 py-2 bg-white border border-slate-300 rounded-xl focus:border-emerald-500 outline-none"
                  />
                  <input
                    type="text"
                    value={whatsappConvidado}
                    onChange={(e) => setWhatsappConvidado(e.target.value)}
                    placeholder="WhatsApp (ex: 11 99999-9999)"
                    className="w-full sm:w-48 text-xs px-3.5 py-2 bg-white border border-slate-300 rounded-xl focus:border-emerald-500 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!nomeConvidado.trim()}
                    className="w-full sm:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold cursor-pointer shrink-0 transition-colors"
                  >
                    Confirmar Presença
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Barra de Busca de Atletas */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar atleta por nome, WhatsApp ou CPF..."
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-emerald-500 outline-none transition-all"
                />
              </div>

              {/* Lista dos 36 atletas com botão toggle */}
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white max-h-[380px] overflow-y-auto">
                {atletasFiltrados.map((atleta) => {
                  const jaConfirmado = presencaMap.has(atleta.id) || presencaMap.has(atleta.nome.toLowerCase());

                  return (
                    <div
                      key={atleta.id}
                      onClick={() => onTogglePresenca(treino.id, atleta)}
                      className={`p-3 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        jaConfirmado ? 'bg-emerald-50/50 hover:bg-emerald-100/50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${
                            jaConfirmado
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'border-2 border-slate-300 text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </div>

                        <div className="truncate">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {atleta.nome}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                            #ZM-{String(atleta.matricula || 1).padStart(3, '0')} • {formatPhone(atleta.whatsapp)}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-colors shrink-0 ${
                          jaConfirmado
                            ? 'bg-emerald-200 text-emerald-900'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {jaConfirmado ? 'Confirmado ✅' : 'Adicionar +'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="px-6 py-3.5 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>{totalConfirmados} atleta(s) na lista deste treino</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-colors cursor-pointer"
          >
            Concluir Chamada
          </button>
        </div>
      </div>
    </div>
  );
}
