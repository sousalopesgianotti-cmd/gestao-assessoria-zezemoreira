'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { 
  X, 
  Calendar, 
  Clock, 
  MapPin, 
  DollarSign, 
  Image as ImageIcon, 
  Upload, 
  Sparkles, 
  Check, 
  AlertCircle,
  ExternalLink,
  Waves
} from 'lucide-react';
import { TreinoEvento, CategoriaTreino } from '@/types';

interface TreinoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (treino: TreinoEvento) => void;
  treinoToEdit?: TreinoEvento | null;
}

export function TreinoFormModal({
  isOpen,
  onClose,
  onSave,
  treinoToEdit,
}: TreinoFormModalProps) {
  const [titulo, setTitulo] = useState('');
  const [subtitulo, setSubtitulo] = useState('');
  const [categoria, setCategoria] = useState<CategoriaTreino>('travessia');
  const [data, setData] = useState('');
  const [horarioInicio, setHorarioInicio] = useState('08:00');
  const [horarioTermino, setHorarioTermino] = useState('');
  const [localNome, setLocalNome] = useState('');
  const [endereco, setEndereco] = useState('');
  const [linkMaps, setLinkMaps] = useState('');
  const [valorEntrada, setValorEntrada] = useState<string>('');
  const [descricaoValor, setDescricaoValor] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [parceria, setParceria] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [vagasLimite, setVagasLimite] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (!isOpen) return;
    if (treinoToEdit) {
      setTitulo(treinoToEdit.titulo);
      setSubtitulo(treinoToEdit.subtitulo || '');
      setCategoria(treinoToEdit.categoria);
      setData(treinoToEdit.data);
      setHorarioInicio(treinoToEdit.horario_inicio);
      setHorarioTermino(treinoToEdit.horario_termino || '');
      setLocalNome(treinoToEdit.local_nome);
      setEndereco(treinoToEdit.endereco);
      setLinkMaps(treinoToEdit.link_maps || '');
      setValorEntrada(treinoToEdit.valor_entrada > 0 ? String(treinoToEdit.valor_entrada) : '');
      setDescricaoValor(treinoToEdit.descricao_valor || '');
      setBannerUrl(treinoToEdit.banner_url || '');
      setParceria(treinoToEdit.parceria || '');
      setObservacoes(treinoToEdit.observacoes || '');
      setVagasLimite(treinoToEdit.vagas_limite);
    } else {
      // Valores padrão para novo treino
      setTitulo('');
      setSubtitulo('');
      setCategoria('travessia');
      setData(new Date().toISOString().split('T')[0]);
      setHorarioInicio('08:00 (todos na água)');
      setHorarioTermino('');
      setLocalNome('');
      setEndereco('');
      setLinkMaps('');
      setValorEntrada('');
      setDescricaoValor('');
      setBannerUrl('/images/treinos/treino_travessia_riacho_grande.jpg');
      setParceria('');
      setObservacoes('Trazer boia de segurança individual, roupa de borracha (se necessário) e hidratação.');
      setVagasLimite(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treinoToEdit?.id, isOpen]);

  if (!isOpen) return null;

  // Handler para upload de imagem
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBannerUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || !data.trim() || !localNome.trim()) {
      alert('Por favor, preencha os campos obrigatórios: Título, Data e Local.');
      return;
    }

    const agora = new Date().toISOString();
    const novoTreino: TreinoEvento = {
      id: treinoToEdit?.id || `treino-${Date.now()}`,
      titulo: titulo.trim(),
      subtitulo: subtitulo.trim() || undefined,
      categoria,
      data,
      horario_inicio: horarioInicio.trim(),
      horario_termino: horarioTermino.trim() || undefined,
      local_nome: localNome.trim(),
      endereco: endereco.trim() || localNome.trim(),
      link_maps: linkMaps.trim() || undefined,
      valor_entrada: Math.max(0, Number(valorEntrada) || 0),
      descricao_valor: descricaoValor.trim() || undefined,
      banner_url: bannerUrl || undefined,
      parceria: parceria.trim() || undefined,
      observacoes: observacoes.trim() || undefined,
      vagas_limite: vagasLimite ? Number(vagasLimite) : undefined,
      participantes: treinoToEdit?.participantes || [],
      ausencias: treinoToEdit?.ausencias,
      status: treinoToEdit?.status || 'agendado',
      criado_em: treinoToEdit?.criado_em || agora,
      atualizado_em: agora,
    };

    onSave(novoTreino);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-3xl max-w-2xl w-full my-auto shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white leading-tight">
                {treinoToEdit ? 'Editar Treino / Evento' : 'Novo Treino no Calendário'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Preencha os dados e anexe a foto oficial de divulgação
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário com Scroll */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs">
          
          {/* 1. Identificação & Categoria */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              1. Identificação do Evento
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-8">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Título do Treino *
                </label>
                <input
                  type="text"
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex: Treino de Travessia, Treino Especial - Ilha das Palmas"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none font-semibold text-slate-900"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Categoria *
                </label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value as CategoriaTreino)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none font-semibold text-slate-900 cursor-pointer"
                >
                  <option value="travessia">Treino de Travessia</option>
                  <option value="especial">Treino Especial</option>
                  <option value="prova">Prova / Competição</option>
                  <option value="piscina">Treino em Piscina</option>
                </select>
              </div>

              <div className="sm:col-span-12">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Subtítulo / Chamada (Opcional)
                </label>
                <input
                  type="text"
                  value={subtitulo}
                  onChange={(e) => setSubtitulo(e.target.value)}
                  placeholder="Ex: Privilégio Exclusivo — Apenas para Atletas da Assessoria"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* 2. Data, Horário & Local */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              2. Data, Horário e Localização
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Data do Treino *
                </label>
                <input
                  type="date"
                  required
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none font-semibold text-slate-900"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Horário de Início *
                </label>
                <input
                  type="text"
                  required
                  value={horarioInicio}
                  onChange={(e) => setHorarioInicio(e.target.value)}
                  placeholder="Ex: 08:30 (todos na água)"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none font-semibold text-slate-900"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Horário de Término
                </label>
                <input
                  type="text"
                  value={horarioTermino}
                  onChange={(e) => setHorarioTermino(e.target.value)}
                  placeholder="Ex: 11:30"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none text-slate-900"
                />
              </div>

              <div className="sm:col-span-6">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Nome do Local / Espaço *
                </label>
                <input
                  type="text"
                  required
                  value={localNome}
                  onChange={(e) => setLocalNome(e.target.value)}
                  placeholder="Ex: Espaço WTRI • Riacho Grande - SBC"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none font-semibold text-slate-900"
                />
              </div>

              <div className="sm:col-span-6">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Endereço Completo / Cidade
                </label>
                <input
                  type="text"
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Ex: Riacho Grande, São Bernardo do Campo - SP"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none text-slate-900"
                />
              </div>

              <div className="sm:col-span-12">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Link do Google Maps (Opcional para rota)
                </label>
                <input
                  type="url"
                  value={linkMaps}
                  onChange={(e) => setLinkMaps(e.target.value)}
                  placeholder="https://maps.google.com/?q=..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none font-mono text-[11px] text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* 3. Valores, Parceria & Vagas */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              3. Condições Financeiras e Parcerias
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Preço do Local (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={valorEntrada}
                  onChange={(e) => setValorEntrada(e.target.value)}
                  placeholder="0,00"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none font-mono font-bold text-slate-900"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Deixe 0 ou em branco se não houver valor</span>
              </div>

              <div className="sm:col-span-5">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Descrição da Taxa
                </label>
                <input
                  type="text"
                  value={descricaoValor}
                  onChange={(e) => setDescricaoValor(e.target.value)}
                  placeholder="Ex: Informações sobre acesso ou valor do local"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none text-slate-900"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Limite de Vagas
                </label>
                <input
                  type="number"
                  min="1"
                  value={vagasLimite || ''}
                  onChange={(e) => setVagasLimite(e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="Ilimitado"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none font-mono text-slate-900"
                />
              </div>

              <div className="sm:col-span-12">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Assessoria Parceira / Apoio (Opcional)
                </label>
                <input
                  type="text"
                  value={parceria}
                  onChange={(e) => setParceria(e.target.value)}
                  placeholder="Ex: Márcio Latuf Assessoria"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* 4. Banner / Foto Oficial */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              4. Foto / Banner de Divulgação
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-8 space-y-2">
                <label className="block text-[11px] font-bold text-slate-600 uppercase">
                  Fazer Upload de Nova Foto / Flyer
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl border border-slate-300 font-bold cursor-pointer transition-colors text-xs">
                    <Upload className="w-4 h-4 text-emerald-600" />
                    <span>Selecionar Imagem do Computador</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <p className="text-[10px] text-slate-400">
                  Formatos recomendados: JPG ou PNG (flyer esportivo).
                </p>

                {/* Banners Padrão para Seleção Rápida */}
                <div className="pt-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1.5">
                    Ou selecione um banner já existente:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setBannerUrl('/images/treinos/treino_travessia_riacho_grande.jpg')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                        bannerUrl === '/images/treinos/treino_travessia_riacho_grande.jpg'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      Treino Riacho Grande
                    </button>
                    <button
                      type="button"
                      onClick={() => setBannerUrl('/images/treinos/treino_especial_ilha_das_palmas.jpg')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                        bannerUrl === '/images/treinos/treino_especial_ilha_das_palmas.jpg'
                          ? 'bg-purple-600 text-white border-purple-600'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      Treino Ilha das Palmas
                    </button>
                  </div>
                </div>
              </div>

              {/* Preview da Imagem */}
              <div className="sm:col-span-4 flex justify-center">
                <div className="relative w-32 h-44 rounded-2xl overflow-hidden bg-slate-900 border-2 border-slate-200 shadow-md">
                  {bannerUrl ? (
                    <Image
                      src={bannerUrl}
                      alt="Preview"
                      fill
                      unoptimized
                      className="object-cover object-center"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-2 text-slate-500">
                      <ImageIcon className="w-8 h-8 text-slate-400 mb-1" />
                      <span className="text-[10px] text-center">Sem foto selecionada</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 5. Observações & Instruções */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              5. Observações & Recomendações aos Atletas
            </h4>

            <div>
              <textarea
                rows={3}
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Ex: Levar boia de segurança, roupa de borracha (se necessário), touca oficial da assessoria e hidratação."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-emerald-500 outline-none text-slate-900"
              />
            </div>
          </div>

          {/* Botões do Rodapé */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{treinoToEdit ? 'Salvar Alterações' : 'Cadastrar Treino'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
