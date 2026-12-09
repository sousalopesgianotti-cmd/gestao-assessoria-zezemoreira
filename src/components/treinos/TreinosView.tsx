'use client';

import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  Plus, 
  Grid, 
  LayoutGrid, 
  Sparkles, 
  Waves, 
  Filter, 
  Users, 
  MapPin, 
  Clock, 
  Share2, 
  CheckCircle2, 
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { TreinoEvento, Atleta, CategoriaTreino } from '@/types';
import { DataService } from '@/lib/storage';
import { buildWhatsAppTreinoMessage } from '@/lib/utils';
import { TreinoCard } from './TreinoCard';
import { TreinoCalendarGrid } from './TreinoCalendarGrid';
import { TreinoYearGrid } from './TreinoYearGrid';
import { TreinoFormModal } from './TreinoFormModal';
import { TreinoPresencaModal } from './TreinoPresencaModal';

interface TreinosViewProps {
  atletas: Atleta[];
}

export function TreinosView({ atletas }: TreinosViewProps) {
  const [anoSelecionado, setAnoSelecionado] = useState<number>(2026);
  const [mesSelecionado, setMesSelecionado] = useState<number>(12); // Padrão: Dezembro de 2026
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('todas');
  const [modoVisao, setModoVisao] = useState<'cards' | 'mensal' | 'anual'>('cards');

  const [treinos, setTreinos] = useState<TreinoEvento[]>([]);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [treinoParaEditar, setTreinoParaEditar] = useState<TreinoEvento | null>(null);

  const [isPresencaModalOpen, setIsPresencaModalOpen] = useState(false);
  const [treinoParaPresenca, setTreinoParaPresenca] = useState<TreinoEvento | null>(null);

  const [treinoParaExcluir, setTreinoParaExcluir] = useState<TreinoEvento | null>(null);
  const [notificacaoWhatsApp, setNotificacaoWhatsApp] = useState<string | null>(null);

  // Carrega os treinos do storage
  const carregarTreinos = () => {
    const lista = DataService.getTreinos();
    setTreinos(lista);
  };

  useEffect(() => {
    carregarTreinos();

    const handleUpdate = () => carregarTreinos();
    window.addEventListener('zeze_storage_updated', handleUpdate);
    return () => window.removeEventListener('zeze_storage_updated', handleUpdate);
  }, []);

  // Treinos filtrados por categoria (para as grades mensal e anual)
  const treinosPorCategoria = treinos.filter(
    (t) => categoriaFiltro === 'todas' || t.categoria === categoriaFiltro
  );

  // Treinos filtrados pelo ano, mês e categoria
  const treinosFiltrados = treinosPorCategoria.filter((t) => {
    const [ano, mes] = t.data.split('-').map(Number);
    if (ano !== anoSelecionado) return false;
    if (mesSelecionado !== 0 && mes !== mesSelecionado) return false;
    return true;
  });

  const obterMesPadraoAno = (ano: number): number => {
    const primeiro = treinosPorCategoria
      .filter((t) => Number(t.data.split('-')[0]) === ano)
      .sort((a, b) => a.data.localeCompare(b.data))[0];
    return primeiro ? Number(primeiro.data.split('-')[1]) : 12;
  };

  // Estatísticas gerais
  const totalTreinosAno = treinos.filter(t => Number(t.data.split('-')[0]) === anoSelecionado).length;
  const totalPresencasConfirmadas = treinosFiltrados.reduce((acc, t) => acc + t.participantes.length, 0);

  // Handlers de Salvar / Excluir
  const handleSaveTreino = (treinoSalvo: TreinoEvento) => {
    DataService.saveTreino(treinoSalvo);
    carregarTreinos();
    if (treinoParaPresenca && treinoParaPresenca.id === treinoSalvo.id) {
      setTreinoParaPresenca(treinoSalvo);
    }
  };

  const handleConfirmarExclusao = () => {
    if (treinoParaExcluir) {
      DataService.deleteTreino(treinoParaExcluir.id);
      setTreinoParaExcluir(null);
      carregarTreinos();
    }
  };

  // Handlers de Presença
  const handleTogglePresenca = (treinoId: string, atleta: Atleta) => {
    const atualizado = DataService.togglePresencaAtleta(treinoId, atleta);
    if (atualizado) {
      carregarTreinos();
      setTreinoParaPresenca(atualizado);
    }
  };

  const handleToggleEntradaPaga = (treinoId: string, participanteNome: string) => {
    const atualizado = DataService.toggleEntradaPaga(treinoId, participanteNome);
    if (atualizado) {
      carregarTreinos();
      setTreinoParaPresenca(atualizado);
    }
  };

  const handleAddConvidado = (treinoId: string, nome: string, whatsapp?: string) => {
    const atualizado = DataService.addConvidadoTreino(treinoId, nome, whatsapp);
    if (atualizado) {
      carregarTreinos();
      setTreinoParaPresenca(atualizado);
    }
  };

  const handleRemoverParticipante = (treinoId: string, participanteNome: string) => {
    const atualizado = DataService.removerParticipanteTreino(treinoId, participanteNome);
    if (atualizado) {
      carregarTreinos();
      setTreinoParaPresenca(atualizado);
    }
  };

  // Handler de Compartilhamento WhatsApp
  const handleShareWhatsApp = (treino: TreinoEvento) => {
    const texto = buildWhatsAppTreinoMessage(treino);
    const encoded = encodeURIComponent(texto);

    // Tenta copiar para o clipboard para facilitar o envio no computador
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(texto).catch(() => {});
    }

    setNotificacaoWhatsApp(`Mensagem oficial de "${treino.titulo}" copiada! Abrindo WhatsApp...`);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');

    setTimeout(() => {
      setNotificacaoWhatsApp(null);
    }, 6000);
  };

  const MESES = [
    { num: 0, label: 'Ano Inteiro' },
    { num: 1, label: 'Janeiro' },
    { num: 2, label: 'Fevereiro' },
    { num: 3, label: 'Março' },
    { num: 4, label: 'Abril' },
    { num: 5, label: 'Maio' },
    { num: 6, label: 'Junho' },
    { num: 7, label: 'Julho' },
    { num: 8, label: 'Agosto' },
    { num: 9, label: 'Setembro' },
    { num: 10, label: 'Outubro' },
    { num: 11, label: 'Novembro' },
    { num: 12, label: 'Dezembro' },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Header Principal com Métricas */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 rounded-2xl shrink-0">
              <Waves className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Calendário de Treinos & Provas
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Treinos externos em águas abertas, especiais e maratonas aquáticas • Assessoria Zezé Moreira
              </p>
            </div>
          </div>
        </div>

        {/* Botão Novo Treino */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setTreinoParaEditar(null);
              setIsFormModalOpen(true);
            }}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Treino / Evento</span>
          </button>
        </div>
      </div>

      {/* Alerta de Feedback do WhatsApp */}
      {notificacaoWhatsApp && (
        <div className="bg-emerald-950/90 border border-emerald-500/40 text-emerald-200 px-4 py-3 rounded-2xl text-xs flex items-center justify-between shadow-lg animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{notificacaoWhatsApp}</span>
          </div>
          <button onClick={() => setNotificacaoWhatsApp(null)} className="text-emerald-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. Barra de Filtros, Navegação de Anos, Meses e Alternador de Visão */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm space-y-4">
        
        {/* Linha 1: Seletor de Ano, Categorias e Alternador de Modo */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          
          {/* Seletor de Ano */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ano:</span>
            <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs">
              {[2026, 2027, 2028].map((ano) => (
                <button
                  key={ano}
                  type="button"
                  onClick={() => setAnoSelecionado(ano)}
                  className={`px-4 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                    anoSelecionado === ano
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {ano}
                </button>
              ))}
            </div>
          </div>

          {/* Filtros de Categoria */}
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            {[
              { id: 'todas', label: 'Todas as Categorias' },
              { id: 'travessia', label: 'Travessias' },
              { id: 'especial', label: 'Treinos Especiais' },
              { id: 'prova', label: 'Provas Oficiais' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoriaFiltro(cat.id)}
                className={`px-3 py-1.5 rounded-xl font-semibold border transition-all cursor-pointer ${
                  categoriaFiltro === cat.id
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Alternador de Visão (Cards vs Grade Mensal vs Grade Anual) */}
          <div className="flex items-center flex-wrap bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs shrink-0 self-end lg:self-center gap-0.5">
            <button
              type="button"
              onClick={() => setModoVisao('cards')}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                modoVisao === 'cards'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards / Kanban</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModoVisao('mensal');
                if (mesSelecionado === 0) {
                  setMesSelecionado(obterMesPadraoAno(anoSelecionado));
                }
              }}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                modoVisao === 'mensal'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Grade Mensal</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModoVisao('anual');
                setMesSelecionado(0);
              }}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                modoVisao === 'anual'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Grade Anual</span>
            </button>
          </div>
        </div>

        {/* Linha 2: Barra de Meses */}
        <div className="pt-2 border-t border-slate-100 flex items-center gap-1 overflow-x-auto pb-1 text-xs">
          {MESES.map((m) => {
            const isSelected = mesSelecionado === m.num;
            return (
              <button
                key={m.num}
                type="button"
                onClick={() => {
                  setMesSelecionado(m.num);
                  if (m.num === 0 && modoVisao === 'mensal') {
                    setModoVisao('anual');
                  } else if (m.num !== 0 && modoVisao === 'anual') {
                    setModoVisao('mensal');
                  }
                }}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-100 text-emerald-900 shadow-2xs border border-emerald-300'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Área de Renderização (Cards, Grade Mensal ou Grade Anual) */}
      {modoVisao === 'cards' ? (
        treinosFiltrados.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/90 shadow-sm space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <Waves className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Nenhum treino agendado para o filtro selecionado
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Não encontramos treinos cadastrados em {mesSelecionado === 0 ? anoSelecionado : `${MESES.find(m => m.num === mesSelecionado)?.label} de ${anoSelecionado}`}. Clique no botão abaixo para adicionar.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setTreinoParaEditar(null);
                  setIsFormModalOpen(true);
                }}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                + Cadastrar Treino em {anoSelecionado}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {treinosFiltrados.map((treino) => (
              <TreinoCard
                key={treino.id}
                treino={treino}
                onEdit={(t) => {
                  setTreinoParaEditar(t);
                  setIsFormModalOpen(true);
                }}
                onDelete={(t) => setTreinoParaExcluir(t)}
                onOpenPresenca={(t) => {
                  setTreinoParaPresenca(t);
                  setIsPresencaModalOpen(true);
                }}
                onShareWhatsApp={handleShareWhatsApp}
              />
            ))}
          </div>
        )
      ) : modoVisao === 'mensal' ? (
        <TreinoCalendarGrid
          ano={anoSelecionado}
          mes={mesSelecionado === 0 ? obterMesPadraoAno(anoSelecionado) : mesSelecionado}
          treinos={treinosPorCategoria}
          onSelectTreino={(t) => {
            setTreinoParaPresenca(t);
            setIsPresencaModalOpen(true);
          }}
        />
      ) : (
        <TreinoYearGrid
          ano={anoSelecionado}
          treinos={treinosPorCategoria}
          onSelectMes={(mes) => {
            setMesSelecionado(mes);
            setModoVisao('mensal');
          }}
          onSelectTreino={(t) => {
            setTreinoParaPresenca(t);
            setIsPresencaModalOpen(true);
          }}
        />
      )}

      {/* 4. Modais Integrados */}

      {/* Modal de Cadastro / Edição */}
      <TreinoFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setTreinoParaEditar(null);
        }}
        onSave={handleSaveTreino}
        treinoToEdit={treinoParaEditar}
      />

      {/* Modal de Presenças e Chamada */}
      <TreinoPresencaModal
        isOpen={isPresencaModalOpen}
        onClose={() => {
          setIsPresencaModalOpen(false);
          setTreinoParaPresenca(null);
        }}
        treino={treinoParaPresenca}
        atletas={atletas}
        onTogglePresenca={handleTogglePresenca}
        onToggleEntradaPaga={handleToggleEntradaPaga}
        onAddConvidado={handleAddConvidado}
        onRemoverParticipante={handleRemoverParticipante}
        onShareWhatsApp={handleShareWhatsApp}
      />

      {/* Modal de Confirmação de Exclusão */}
      {treinoParaExcluir && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div>
              <h4 className="text-base font-bold text-slate-900">
                Excluir Treino / Evento?
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Tem certeza que deseja remover <strong>"{treinoParaExcluir.titulo}"</strong> ({treinoParaExcluir.data.split('-').reverse().join('/')})? Essa ação não pode ser desfeita.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTreinoParaExcluir(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarExclusao}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-colors"
              >
                Sim, Excluir Treino
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
