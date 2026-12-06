'use client';

import React from 'react';
import Image from 'next/image';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  ExternalLink, 
  Users, 
  Share2, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  Clock3, 
  Sparkles,
  Ticket,
  Waves
} from 'lucide-react';
import { TreinoEvento, CategoriaTreino } from '@/types';
import { usePrivacy } from '@/context/PrivacyContext';

interface TreinoCardProps {
  treino: TreinoEvento;
  onEdit: (treino: TreinoEvento) => void;
  onDelete: (treino: TreinoEvento) => void;
  onOpenPresenca: (treino: TreinoEvento) => void;
  onShareWhatsApp: (treino: TreinoEvento) => void;
}

const CATEGORIA_CONFIG: Record<CategoriaTreino, { label: string; badgeClass: string; icon: React.ReactNode }> = {
  travessia: {
    label: 'Treino de Travessia',
    badgeClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    icon: <Waves className="w-3.5 h-3.5" />
  },
  especial: {
    label: 'Treino Especial',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    icon: <Sparkles className="w-3.5 h-3.5" />
  },
  prova: {
    label: 'Prova Oficial',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    icon: <Calendar className="w-3.5 h-3.5" />
  },
  piscina: {
    label: 'Treino em Piscina',
    badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    icon: <Waves className="w-3.5 h-3.5" />
  }
};

const DIAS_SEMANA = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

export function TreinoCard({
  treino,
  onEdit,
  onDelete,
  onOpenPresenca,
  onShareWhatsApp,
}: TreinoCardProps) {
  const { displayCurrency } = usePrivacy();
  const [ano, mes, dia] = treino.data.split('-').map(Number);
  const dataObj = new Date(ano, mes - 1, dia);
  const diaSemana = DIAS_SEMANA[dataObj.getDay()];
  const mesExtenso = MESES[mes - 1];

  const totalConfirmados = treino.participantes.length;
  const entradasPagas = treino.participantes.filter(p => p.entrada_paga).length;
  const catConfig = CATEGORIA_CONFIG[treino.categoria] || CATEGORIA_CONFIG.travessia;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col group hover:-translate-y-1">
      {/* 1. Banner / Flyer do Treino com Badges */}
      <div className="relative h-56 sm:h-64 w-full bg-slate-950 overflow-hidden">
        {treino.banner_url ? (
          <Image
            src={treino.banner_url}
            alt={treino.titulo}
            fill
            unoptimized
            className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-500 bg-gradient-to-br from-slate-900 to-slate-950">
            <Waves className="w-12 h-12 text-emerald-500/40 mb-2 animate-pulse" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Assessoria Esportiva Zezé Moreira
            </span>
          </div>
        )}

        {/* Gradiente de Legibilidade */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

        {/* Badge da Categoria (Top Right) */}
        <div className="absolute top-3.5 right-3.5 z-10">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border backdrop-blur-md shadow-lg ${catConfig.badgeClass}`}>
            {catConfig.icon}
            {catConfig.label}
          </span>
        </div>

        {/* Pill com Data em Destaque (Top Left) */}
        <div className="absolute top-3.5 left-3.5 z-10 bg-slate-950/85 backdrop-blur-md border border-white/20 text-white rounded-2xl px-3 py-1.5 shadow-lg flex items-center gap-2">
          <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
            {diaSemana}
          </span>
          <span className="w-1 h-1 rounded-full bg-slate-400" />
          <span className="text-sm font-black font-mono">
            {String(dia).padStart(2, '0')} {mesExtenso} {ano}
          </span>
        </div>

        {/* Título sobreposto ao rodapé da imagem */}
        <div className="absolute bottom-3 left-4 right-4 z-10 text-white">
          <h3 className="text-lg font-black tracking-tight leading-snug drop-shadow-md">
            {treino.titulo}
          </h3>
          {treino.subtitulo && (
            <p className="text-xs text-emerald-300 font-medium drop-shadow-sm truncate mt-0.5">
              {treino.subtitulo}
            </p>
          )}
        </div>
      </div>

      {/* 2. Corpo do Card */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-3 text-xs">
          {/* Horário & Parceria */}
          <div className="flex items-center justify-between text-slate-600">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{treino.horario_inicio}</span>
              {treino.horario_termino && (
                <span className="text-slate-400">até {treino.horario_termino}</span>
              )}
            </div>

            {treino.parceria && (
              <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-lg border border-purple-200 truncate max-w-[170px]" title={treino.parceria}>
                🤝 {treino.parceria}
              </span>
            )}
          </div>

          {/* Local & Endereço */}
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/80 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-1.5">
                <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-900 leading-tight">
                    {treino.local_nome}
                  </h4>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                    {treino.endereco}
                  </p>
                </div>
              </div>

              {treino.link_maps && (
                <a
                  href={treino.link_maps}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-600 border border-slate-200 shadow-xs hover:border-emerald-300 transition-colors shrink-0 cursor-pointer"
                  title="Abrir rota no Google Maps"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* Preço do Local & Descrição */}
          {(treino.valor_entrada > 0 || Boolean(treino.descricao_valor?.trim())) && (
            <div className="bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-200/70 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 shrink-0">
                  <Ticket className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="font-bold text-emerald-950">Preço do Local:</span>
                </div>
                {treino.valor_entrada > 0 && (
                  <span className="font-black text-emerald-900 font-mono text-sm">
                    {displayCurrency(treino.valor_entrada)}
                  </span>
                )}
              </div>
              {treino.descricao_valor?.trim() && (
                <p className="text-[11px] text-emerald-900/90 leading-snug pl-5">
                  {treino.descricao_valor.trim()}
                </p>
              )}
            </div>
          )}

          {/* Lista de Atletas Confirmados (Preview) */}
          <div className="pt-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-slate-500" />
                Presença Confirmada ({totalConfirmados}{treino.vagas_limite ? ` / ${treino.vagas_limite}` : ''})
              </span>
              {totalConfirmados > 0 && treino.valor_entrada > 0 && (
                <span className="text-[10px] text-slate-500 font-medium">
                  {entradasPagas} pagas de {totalConfirmados}
                </span>
              )}
            </div>

            {totalConfirmados === 0 ? (
              <p className="text-[11px] text-slate-400 italic">
                Nenhum atleta confirmado ainda. Clique em "Presenças" para convocar.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5 items-center">
                {treino.participantes.slice(0, 5).map((p, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold transition-colors"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {p.nome.split(' ')[0]} {p.nome.split(' ')[1] || ''}
                    {p.is_convidado && <span className="text-[9px] text-slate-500 font-normal">(conv.)</span>}
                  </span>
                ))}
                {totalConfirmados > 5 && (
                  <span className="px-2 py-0.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 rounded-lg border border-emerald-200">
                    +{totalConfirmados - 5} atletas
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 3. Rodapé com Botões de Ação */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          {/* Botão de Presenças */}
          <button
            type="button"
            onClick={() => onOpenPresenca(treino)}
            className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Presenças ({totalConfirmados})</span>
          </button>

          {/* Botão Divulgar WhatsApp */}
          <button
            type="button"
            onClick={() => onShareWhatsApp(treino)}
            className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl border border-emerald-200/80 transition-colors cursor-pointer"
            title="Compartilhar Treino no WhatsApp com lista de confirmados"
          >
            <Share2 className="w-4 h-4 text-emerald-700" />
          </button>

          {/* Botão Editar */}
          <button
            type="button"
            onClick={() => onEdit(treino)}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
            title="Editar dados do treino"
          >
            <Edit3 className="w-4 h-4" />
          </button>

          {/* Botão Excluir */}
          <button
            type="button"
            onClick={() => onDelete(treino)}
            className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
            title="Excluir treino"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
