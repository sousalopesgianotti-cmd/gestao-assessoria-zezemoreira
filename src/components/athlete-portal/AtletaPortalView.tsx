'use client';

import React, { useState, useMemo, useRef } from 'react';
import Image from 'next/image';
import {
  Calendar,
  CreditCard,
  CheckCircle2,
  XCircle,
  MapPin,
  Clock,
  Upload,
  FileText,
  Copy,
  Check,
  LogOut,
  KeyRound,
  Sun,
  Moon,
  Waves,
  Sparkles,
  Users,
  AlertTriangle,
  ExternalLink,
  ShieldCheck,
  X,
  ChevronLeft,
  ChevronRight,
  Lock,
  RefreshCw,
  Save,
  LayoutGrid,
  Grid,
} from 'lucide-react';
import { Atleta, Mensalidade, PixConfig, TreinoEvento, CategoriaTreino } from '@/types';
import { DataService, correspondePessoaTreino } from '@/lib/storage';
import { compactarComprovanteMobile, formatCurrency, formatDate } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { ComprovanteModal } from '@/components/finance/ComprovanteModal';
import { TreinoCalendarGrid } from '@/components/treinos/TreinoCalendarGrid';
import { TreinoYearGrid } from '@/components/treinos/TreinoYearGrid';

interface AtletaPortalViewProps {
  atleta: Atleta;
  treinos: TreinoEvento[];
  mensalidades: Mensalidade[];
  pixConfig: PixConfig;
  onReloadData: () => void;
  onRefreshFromCloud?: () => Promise<void>;
}

const CATEGORIA_BADGES: Record<CategoriaTreino, { label: string; className: string }> = {
  travessia: { label: 'Travessia', className: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  especial: { label: 'Especial', className: 'bg-purple-500/20 text-purple-300 border-purple-500/40' },
  prova: { label: 'Prova Oficial', className: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' },
  piscina: { label: 'Piscina', className: 'bg-blue-500/20 text-blue-300 border-blue-500/40' },
};

const MESES_NOMES = [
  'Todos os Meses',
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export function AtletaPortalView({
  atleta,
  treinos,
  mensalidades,
  pixConfig,
  onReloadData,
  onRefreshFromCloud,
}: AtletaPortalViewProps) {
  const { logout, alterarSenhaAtleta } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [aba, setAba] = useState<'treinos' | 'mensalidades'>('treinos');
  const [anoFiltro, setAnoFiltro] = useState<number>(2026);
  const [mesFiltro, setMesFiltro] = useState<number>(12);
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('todas');
  const [modoVisaoTreinos, setModoVisaoTreinos] = useState<'cards' | 'mensal' | 'anual'>('cards');
  const [treinoModalId, setTreinoModalId] = useState<string | null>(null);

  const [copiouPix, setCopiouPix] = useState(false);
  const [atualizandoNuvem, setAtualizandoNuvem] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [feedbackUpload, setFeedbackUpload] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  const [mensalidadeParaComprovante, setMensalidadeParaComprovante] = useState<Mensalidade | null>(null);

  // Rascunho de participação e confirmação segura de troca nos treinos
  const [rascunhosResposta, setRascunhosResposta] = useState<Record<string, 'confirmado' | 'nao_vou'>>({});
  const [trocaPendente, setTrocaPendente] = useState<{
    treino: TreinoEvento;
    de: 'confirmado' | 'nao_vou';
    para: 'confirmado' | 'nao_vou';
  } | null>(null);
  const [feedbackTreino, setFeedbackTreino] = useState<{ treinoId: string; texto: string } | null>(null);

  // Modal de troca de senha do atleta
  const [isSenhaModalOpen, setIsSenhaModalOpen] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [senhaMsg, setSenhaMsg] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const targetMensalidadeRef = useRef<string | null>(null);

  const primeiroNome = atleta.nome.trim().split(' ')[0];
  const matriculaStr = `#ZM-${String(atleta.matricula || 1).padStart(3, '0')}`;

  // Apenas mensalidades deste atleta ordenadas (pendentes/atrasadas primeiro, depois por ano/mês desc)
  const minhasMensalidades = useMemo(() => {
    return mensalidades
      .filter((m) => m.atleta_id === atleta.id)
      .sort((a, b) => {
        const aPendente = a.status !== 'pago' ? 0 : 1;
        const bPendente = b.status !== 'pago' ? 0 : 1;
        if (aPendente !== bPendente) return aPendente - bPendente;
        if (b.ano_referencia !== a.ano_referencia) return b.ano_referencia - a.ano_referencia;
        return b.mes_referencia - a.mes_referencia;
      });
  }, [mensalidades, atleta.id]);

  const qtdEmAberto = useMemo(
    () => minhasMensalidades.filter((m) => m.status !== 'pago' && m.valor > 0).length,
    [minhasMensalidades]
  );

  const anosDisponiveis = useMemo(() => {
    const anos = new Set<number>([2026, 2027, 2028]);
    treinos.forEach((t) => {
      const ano = Number(t.data.split('-')[0]);
      if (!isNaN(ano) && ano >= 2026) anos.add(ano);
    });
    return Array.from(anos).sort((a, b) => a - b);
  }, [treinos]);

  const handleSelecionarAno = (novoAno: number) => {
    setAnoFiltro(novoAno);
    if (novoAno !== anoFiltro) {
      if (modoVisaoTreinos === 'mensal') {
        setMesFiltro(obterMesPadraoAtleta(novoAno));
      } else {
        setMesFiltro(0);
      }
    }
  };

  const handleMesAnterior = () => {
    if (modoVisaoTreinos === 'anual') {
      setModoVisaoTreinos('mensal');
    }
    if (mesFiltro === 0) {
      setMesFiltro(12);
      return;
    }
    if (mesFiltro === 1) {
      const idxAtual = anosDisponiveis.indexOf(anoFiltro);
      if (idxAtual > 0) {
        setAnoFiltro(anosDisponiveis[idxAtual - 1]);
        setMesFiltro(12);
      } else {
        setMesFiltro(0);
      }
      return;
    }
    setMesFiltro(mesFiltro - 1);
  };

  const handleProximoMes = () => {
    if (modoVisaoTreinos === 'anual') {
      setModoVisaoTreinos('mensal');
    }
    if (mesFiltro === 0) {
      setMesFiltro(1);
      return;
    }
    if (mesFiltro === 12) {
      const idxAtual = anosDisponiveis.indexOf(anoFiltro);
      if (idxAtual >= 0 && idxAtual < anosDisponiveis.length - 1) {
        setAnoFiltro(anosDisponiveis[idxAtual + 1]);
        setMesFiltro(1);
      } else {
        setMesFiltro(0);
      }
      return;
    }
    setMesFiltro(mesFiltro + 1);
  };

  // Treinos filtrados por categoria (compartilhado entre Cards, Grade Mensal e Grade Anual)
  const treinosAtivosCategoria = useMemo(() => {
    return treinos
      .filter((t) => {
        if (t.status === 'cancelado') return false;
        if (categoriaFiltro !== 'todas' && t.categoria !== categoriaFiltro) return false;
        return true;
      })
      .sort((a, b) => {
        const cmp = a.data.localeCompare(b.data);
        return cmp !== 0 ? cmp : a.horario_inicio.localeCompare(b.horario_inicio);
      });
  }, [treinos, categoriaFiltro]);

  const obterMesPadraoAtleta = (ano: number): number => {
    const primeiro = treinosAtivosCategoria.find((t) => Number(t.data.split('-')[0]) === ano);
    return primeiro ? Number(primeiro.data.split('-')[1]) : 12;
  };

  // Treinos filtrados e ordenados para o modo Cards
  const treinosFiltrados = useMemo(() => {
    return treinosAtivosCategoria.filter((t) => {
      const [ano, mes] = t.data.split('-').map(Number);
      if (ano !== anoFiltro) return false;
      if (mesFiltro !== 0 && mes !== mesFiltro) return false;
      return true;
    });
  }, [treinosAtivosCategoria, anoFiltro, mesFiltro]);

  const treinoModal = useMemo(
    () => (treinoModalId ? treinos.find((t) => t.id === treinoModalId) || null : null),
    [treinos, treinoModalId]
  );

  const getMinhaResposta = (treino: TreinoEvento): 'confirmado' | 'nao_vou' | null => {
    const matchPessoa = (p: { atleta_id?: string; nome: string; whatsapp?: string }) =>
      correspondePessoaTreino(p, atleta);

    if (treino.participantes.some(matchPessoa)) return 'confirmado';
    if ((treino.ausencias || []).some(matchPessoa)) return 'nao_vou';
    return null;
  };

  const handleSelecionarOpcaoTreino = (treino: TreinoEvento, alvo: 'confirmado' | 'nao_vou') => {
    const salva = getMinhaResposta(treino);
    const rascunhoAtual = rascunhosResposta[treino.id] ?? null;

    if (salva === null) {
      setRascunhosResposta((prev) => {
        const proximo = { ...prev };
        if (rascunhoAtual === alvo) {
          delete proximo[treino.id];
        } else {
          proximo[treino.id] = alvo;
        }
        return proximo;
      });
      return;
    }

    // Já existe resposta salva: clicar no botão ativo salvo não apaga por acidente
    if (alvo === salva) {
      if (rascunhoAtual && rascunhoAtual !== salva) {
        setRascunhosResposta((prev) => {
          const proximo = { ...prev };
          delete proximo[treino.id];
          return proximo;
        });
      }
      return;
    }

    // Troca de escolha já salva exige confirmação prévia
    if (rascunhoAtual === alvo) {
      return;
    }
    setTrocaPendente({ treino, de: salva, para: alvo });
  };

  const handleConfirmarTrocaModal = () => {
    if (!trocaPendente) return;
    const { treino, para } = trocaPendente;
    setRascunhosResposta((prev) => ({
      ...prev,
      [treino.id]: para,
    }));
    setTrocaPendente(null);
  };

  const handleDescartarRascunho = (treinoId: string) => {
    setRascunhosResposta((prev) => {
      const proximo = { ...prev };
      delete proximo[treinoId];
      return proximo;
    });
  };

  const handleSalvarEscolhaTreino = (treino: TreinoEvento) => {
    const salva = getMinhaResposta(treino);
    const escolha = rascunhosResposta[treino.id];
    if (!escolha) return;

    DataService.definirPresencaAtleta(treino.id, atleta, escolha);
    handleDescartarRascunho(treino.id);
    onReloadData();

    const msg =
      salva !== null
        ? 'Nova escolha salva com sucesso!'
        : escolha === 'confirmado'
        ? 'Presença salva com sucesso!'
        : 'Ausência salva com sucesso!';
    setFeedbackTreino({ treinoId: treino.id, texto: msg });
    setTimeout(() => {
      setFeedbackTreino((atual) => (atual?.treinoId === treino.id ? null : atual));
    }, 3200);
  };

  const handleCopiarPix = async () => {
    try {
      await navigator.clipboard.writeText(pixConfig.chave);
      setCopiouPix(true);
      setTimeout(() => setCopiouPix(false), 2200);
    } catch {
      setFeedbackUpload({ tipo: 'erro', texto: `Chave Pix: ${pixConfig.chave}` });
    }
  };

  const iniciarUploadComprovante = (mensalidadeId: string) => {
    targetMensalidadeRef.current = mensalidadeId;
    setFeedbackUpload(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const mId = targetMensalidadeRef.current;
    if (!file || !mId) return;

    setUploadingId(mId);
    setFeedbackUpload(null);

    try {
      const { url, nome } = await compactarComprovanteMobile(file);
      const res = DataService.enviarComprovanteAtleta({
        mensalidadeId: mId,
        atletaId: atleta.id,
        comprovanteUrl: url,
        comprovanteNome: nome,
      });

      if (res.success) {
        setFeedbackUpload({ tipo: 'ok', texto: res.message });
        onReloadData();
      } else {
        setFeedbackUpload({ tipo: 'erro', texto: res.message });
      }
    } catch (err: any) {
      setFeedbackUpload({
        tipo: 'erro',
        texto: err?.message || 'Erro ao processar arquivo. Tente outra imagem ou PDF.',
      });
    } finally {
      setUploadingId(null);
    }
  };

  const handleAlterarSenhaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSenhaMsg(null);
    if (novaSenha.trim() !== confirmarSenha.trim()) {
      setSenhaMsg({ tipo: 'erro', texto: 'A confirmação da nova senha não confere.' });
      return;
    }
    const res = alterarSenhaAtleta(senhaAtual, novaSenha);
    if (res.success) {
      setSenhaMsg({ tipo: 'ok', texto: res.message });
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmarSenha('');
    } else {
      setSenhaMsg({ tipo: 'erro', texto: res.message });
    }
  };

  const renderTreinoAtletaCard = (treino: TreinoEvento, onCloseModal?: () => void) => {
    const minhaResposta = getMinhaResposta(treino);
    const rascunho = rascunhosResposta[treino.id] ?? null;
    const opcaoAtiva = rascunho ?? minhaResposta;
    const temAlteracaoPendente = Boolean(rascunho && rascunho !== minhaResposta);
    const cat = CATEGORIA_BADGES[treino.categoria] || CATEGORIA_BADGES.travessia;
    const [anoStr, mesStr, diaStr] = treino.data.split('-');
    const dataFormatada = `${diaStr}/${mesStr}/${anoStr}`;
    const totalConfirmados = treino.participantes.length;

    return (
      <article
        key={treino.id}
        className={`bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col ${
          onCloseModal ? 'w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl' : ''
        }`}
      >
        {/* Banner compacto */}
        <div className="relative h-40 w-full bg-slate-950 overflow-hidden shrink-0">
          {treino.banner_url ? (
            <Image
              src={treino.banner_url}
              alt={treino.titulo}
              fill
              unoptimized
              className="object-cover object-center"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-900 via-emerald-950 to-cyan-950 flex items-center justify-center">
              <Waves className="w-12 h-12 text-emerald-500/40" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />

          <div className="absolute top-3 left-3 right-12 flex items-center gap-1.5 flex-wrap">
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border backdrop-blur-md ${cat.className}`}>
              {cat.label}
            </span>
            {minhaResposta === 'confirmado' && (
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow">
                Presença Confirmada ✔
              </span>
            )}
            {minhaResposta === 'nao_vou' && (
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-600 text-white shadow">
                Você marcou: Não Vou
              </span>
            )}
          </div>

          {onCloseModal && (
            <button
              type="button"
              onClick={onCloseModal}
              aria-label="Fechar detalhes do treino"
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-950/70 hover:bg-slate-900 text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <div className="absolute bottom-3 left-3 right-3 text-white">
            <h3 className="font-bold text-base leading-snug">{treino.titulo}</h3>
            {treino.subtitulo && (
              <p className="text-[11px] text-slate-300 line-clamp-1">{treino.subtitulo}</p>
            )}
          </div>
        </div>

        {/* Corpo do Card */}
        <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2 text-slate-700 font-semibold">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                {dataFormatada}
              </span>
              <span className="flex items-center gap-1.5 font-mono">
                <Clock className="w-4 h-4 text-cyan-600 shrink-0" />
                {treino.horario_inicio}
                {treino.horario_termino ? ` - ${treino.horario_termino}` : ''}
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <p className="font-bold text-slate-900 flex items-start gap-1.5">
                <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{treino.local_nome}</span>
              </p>
              <p className="text-[11px] text-slate-500 pl-5.5">{treino.endereco}</p>
              {treino.link_maps && (
                <a
                  href={treino.link_maps}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline pt-0.5"
                >
                  <ExternalLink className="w-3 h-3" />
                  Abrir localização no mapa
                </a>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] pt-1">
              <span className="flex items-center gap-1.5 text-slate-600 font-semibold">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                {totalConfirmados} confirmado(s)
                {treino.vagas_limite ? ` / ${treino.vagas_limite} vagas` : ''}
              </span>
              {treino.valor_entrada > 0 && (
                <span className="font-bold text-emerald-700">
                  {formatCurrency(treino.valor_entrada)}
                </span>
              )}
            </div>

            {treino.descricao_valor?.trim() && (
              <p className="text-[11px] text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-700/60 rounded-xl p-2.5 leading-relaxed">
                <strong className="text-emerald-800 dark:text-emerald-300">Preço do Local:</strong>{' '}
                {treino.descricao_valor.trim()}
              </p>
            )}

            {treino.observacoes && (
              <p className="text-[11px] text-slate-600 bg-amber-50 border border-amber-200 rounded-xl p-2.5 leading-relaxed">
                <strong className="text-amber-800">Orientações:</strong> {treino.observacoes}
              </p>
            )}
          </div>

          {/* Botões Touch >= 44px para Android e iPhone */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSelecionarOpcaoTreino(treino, 'confirmado')}
                className={`min-h-[46px] px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                  opcaoAtiva === 'confirmado'
                    ? minhaResposta === 'confirmado' && !temAlteracaoPendente
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                      : 'bg-emerald-600/90 text-white border-emerald-400 ring-2 ring-emerald-400/50 shadow-md'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {minhaResposta === 'confirmado' && !temAlteracaoPendente
                    ? 'Confirmado ✔'
                    : opcaoAtiva === 'confirmado'
                    ? 'Vou Participar •'
                    : 'Vou Participar'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelecionarOpcaoTreino(treino, 'nao_vou')}
                className={`min-h-[46px] px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                  opcaoAtiva === 'nao_vou'
                    ? minhaResposta === 'nao_vou' && !temAlteracaoPendente
                      ? 'bg-rose-600 text-white border-rose-600 shadow-md'
                      : 'bg-rose-600/90 text-white border-rose-400 ring-2 ring-rose-400/50 shadow-md'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200'
                }`}
              >
                <XCircle className="w-4 h-4 shrink-0" />
                <span>
                  {minhaResposta === 'nao_vou' && !temAlteracaoPendente
                    ? 'Não Vou ✔'
                    : opcaoAtiva === 'nao_vou'
                    ? 'Não Vou •'
                    : 'Não Vou'}
                </span>
              </button>
            </div>

            {temAlteracaoPendente && (
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2 animate-in fade-in duration-150">
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 text-center">
                  {minhaResposta
                    ? 'Nova opção pré-selecionada. Toque abaixo para gravar a troca.'
                    : 'Opção pré-selecionada. Toque em salvar para confirmar.'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDescartarRascunho(treino.id)}
                    className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSalvarEscolhaTreino(treino)}
                    className="flex-1 min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Save className="w-4 h-4 shrink-0" />
                    <span>{minhaResposta ? 'Salvar Nova Escolha' : 'Salvar Escolha'}</span>
                  </button>
                </div>
              </div>
            )}

            {feedbackTreino?.treinoId === treino.id && !temAlteracaoPendente && (
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 rounded-xl px-3 py-2 text-center">
                ✅ {feedbackTreino.texto}
              </p>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-24 sm:pb-10 transition-colors">
      {/* Input oculto para câmera / galeria / PDF em Android e iPhone */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Cabeçalho Responsivo Fixo */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md text-white border-b border-slate-800 shadow-lg">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden bg-slate-950 border border-slate-700 shrink-0">
              <Image
                src="/images/touca_zeze_moreira.jpg"
                alt="Team Zezé Moreira"
                fill
                className="object-cover object-center scale-110"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="font-bold text-sm sm:text-base truncate">
                  Olá, {primeiroNome}!
                </h1>
                <span className="px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-800 text-cyan-300 border border-slate-700 shrink-0">
                  {matriculaStr}
                </span>
              </div>
              <p className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1 truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block shrink-0" />
                <span className="truncate">Atleta Ativo • Portal</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {onRefreshFromCloud && (
              <button
                type="button"
                disabled={atualizandoNuvem}
                onClick={async () => {
                  setAtualizandoNuvem(true);
                  try {
                    await onRefreshFromCloud();
                  } finally {
                    setAtualizandoNuvem(false);
                  }
                }}
                aria-label="Sincronizar dados da nuvem"
                title="Atualizar treinos e mensalidades"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 text-emerald-400 ${atualizandoNuvem ? 'animate-spin' : ''}`} />
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
              title={isDark ? 'Modo Claro' : 'Modo Escuro'}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-cyan-300" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setSenhaMsg(null);
                setIsSenhaModalOpen(true);
              }}
              aria-label="Alterar minha senha"
              title="Alterar minha senha"
              className="w-9 h-9 sm:w-auto sm:h-10 sm:px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Senha</span>
            </button>

            <button
              type="button"
              onClick={logout}
              aria-label="Sair"
              title="Encerrar sessão"
              className="w-9 h-9 sm:w-auto sm:h-10 sm:px-3 rounded-xl bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-rose-200 flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        {/* Navegação Desktop (oculta no celular, onde fica na barra inferior) */}
        <div className="hidden sm:flex max-w-4xl mx-auto px-4 pb-3 gap-2">
          <button
            type="button"
            onClick={() => setAba('treinos')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              aba === 'treinos'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Calendário de Treinos
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/20">
              {treinosFiltrados.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAba('mensalidades')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              aba === 'mensalidades'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            Minhas Mensalidades
            {qtdEmAberto > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-950 font-black">
                {qtdEmAberto}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Conteúdo Principal Mobile-First */}
      <main
        className={`mx-auto px-4 py-5 space-y-5 transition-all ${
          aba === 'treinos' && modoVisaoTreinos !== 'cards' ? 'max-w-7xl' : 'max-w-4xl'
        }`}
      >
        {aba === 'treinos' ? (
          <section className="space-y-4">
            {/* Cabeçalho & Filtros de Treinos */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Waves className="w-5 h-5 text-emerald-600" />
                    Agenda de Treinos & Provas
                  </h2>
                  <p className="text-xs text-slate-500">
                    Confirme sua participação ou informe caso não possa comparecer.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Seletor Direto de Ano (2026 / 2027 / 2028) */}
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
                    {anosDisponiveis.map((ano) => (
                      <button
                        key={ano}
                        type="button"
                        onClick={() => handleSelecionarAno(ano)}
                        className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer min-h-[36px] ${
                          anoFiltro === ano
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {ano}
                      </button>
                    ))}
                  </div>

                  {/* Navegação Contínua de Mês + Ano Inteiro */}
                  <div className="flex items-center justify-between gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-700 flex-1 sm:flex-none">
                    <button
                      type="button"
                      onClick={handleMesAnterior}
                      className="p-2 hover:bg-white rounded-lg transition-colors cursor-pointer"
                      aria-label="Mês anterior"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMesFiltro(0);
                        if (modoVisaoTreinos === 'mensal') {
                          setModoVisaoTreinos('anual');
                        }
                      }}
                      title="Clique para visualizar o ano inteiro"
                      className="px-2 min-w-[115px] text-center hover:text-emerald-700 cursor-pointer"
                    >
                      {MESES_NOMES[mesFiltro]} {anoFiltro}
                    </button>
                    <button
                      type="button"
                      onClick={handleProximoMes}
                      className="p-2 hover:bg-white rounded-lg transition-colors cursor-pointer"
                      aria-label="Próximo mês"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {mesFiltro !== 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMesFiltro(0);
                        if (modoVisaoTreinos === 'mensal') {
                          setModoVisaoTreinos('anual');
                        }
                      }}
                      className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition-colors cursor-pointer min-h-[38px]"
                    >
                      Ano Inteiro
                    </button>
                  )}
                </div>
              </div>

              {/* Pílulas de Categoria + Alternador de Visão (Cards | Grade Mensal | Grade Anual) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {[
                    { id: 'todas', label: 'Todos' },
                    { id: 'travessia', label: 'Travessia' },
                    { id: 'piscina', label: 'Piscina' },
                    { id: 'especial', label: 'Especial' },
                    { id: 'prova', label: 'Prova' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoriaFiltro(cat.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer min-h-[38px] ${
                        categoriaFiltro === cat.id
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold shrink-0 self-start sm:self-auto gap-0.5 overflow-x-auto max-w-full">
                  <button
                    type="button"
                    onClick={() => setModoVisaoTreinos('cards')}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer min-h-[36px] ${
                      modoVisaoTreinos === 'cards'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                    <span>Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModoVisaoTreinos('mensal');
                      if (mesFiltro === 0) {
                        setMesFiltro(obterMesPadraoAtleta(anoFiltro));
                      }
                    }}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer min-h-[36px] ${
                      modoVisaoTreinos === 'mensal'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>Grade Mensal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModoVisaoTreinos('anual');
                      setMesFiltro(0);
                    }}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer min-h-[36px] ${
                      modoVisaoTreinos === 'anual'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Grid className="w-3.5 h-3.5 shrink-0" />
                    <span>Grade Anual</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Conteúdo dos Treinos (Cards, Grade Mensal ou Grade Anual) */}
            {modoVisaoTreinos === 'cards' ? (
              treinosFiltrados.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 border border-slate-200/80 text-center space-y-2">
                  <Calendar className="w-10 h-10 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">Nenhum treino agendado neste período</p>
                  <p className="text-xs text-slate-500">
                    Alterne o mês acima ou toque em &quot;Todos os Meses&quot; para ver a agenda completa.
                  </p>
                  {mesFiltro !== 0 && (
                    <button
                      type="button"
                      onClick={() => setMesFiltro(0)}
                      className="mt-2 px-4 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl cursor-pointer"
                    >
                      Ver Todos os Treinos de {anoFiltro}
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {treinosFiltrados.map((treino) => renderTreinoAtletaCard(treino))}
                </div>
              )
            ) : modoVisaoTreinos === 'mensal' ? (
              <TreinoCalendarGrid
                ano={anoFiltro}
                mes={mesFiltro === 0 ? obterMesPadraoAtleta(anoFiltro) : mesFiltro}
                treinos={treinosAtivosCategoria}
                getStatusAtleta={getMinhaResposta}
                onSelectTreino={(t) => setTreinoModalId(t.id)}
              />
            ) : (
              <TreinoYearGrid
                ano={anoFiltro}
                treinos={treinosAtivosCategoria}
                getStatusAtleta={getMinhaResposta}
                onSelectMes={(mes) => {
                  setMesFiltro(mes);
                  setModoVisaoTreinos('mensal');
                }}
                onSelectTreino={(t) => setTreinoModalId(t.id)}
              />
            )}
          </section>
        ) : (
          <section className="space-y-4">
            {/* Cartão Chave Pix para Pagamento Rápido no Celular */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl p-4 sm:p-5 border border-slate-700/70 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  Pagamento via Pix • {pixConfig.titular}
                </span>
                <p className="text-sm font-mono font-bold text-white truncate">
                  {pixConfig.tipo}: {pixConfig.chave}
                </p>
                <p className="text-[11px] text-slate-300">
                  Pague pelo app do seu banco e anexe o comprovante logo abaixo.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopiarPix}
                className="min-h-[44px] px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors shadow"
              >
                {copiouPix ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiouPix ? 'Chave Pix Copiada!' : 'Copiar Chave Pix'}</span>
              </button>
            </div>

            {feedbackUpload && (
              <div
                className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                  feedbackUpload.tipo === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {feedbackUpload.tipo === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span className="font-semibold flex-1">{feedbackUpload.texto}</span>
                <button
                  type="button"
                  onClick={() => setFeedbackUpload(null)}
                  className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Lista de Mensalidades do Atleta */}
            {minhasMensalidades.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 border border-slate-200/80 text-center space-y-2">
                <CreditCard className="w-10 h-10 text-slate-400 mx-auto" />
                <p className="text-sm font-bold text-slate-800">Nenhuma mensalidade lançada no momento</p>
                <p className="text-xs text-slate-500">
                  Suas cobranças mensais aparecerão aqui assim que o ciclo for gerado pela assessoria.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {minhasMensalidades.map((m) => {
                  const isPago = m.status === 'pago';
                  const isAtrasado = m.status === 'atrasado';
                  const isIsento = m.valor <= 0;
                  const temComprovante = Boolean(m.comprovante_url);
                  const isEmAnalise = !isPago && temComprovante;
                  const isEnviando = uploadingId === m.id;

                  return (
                    <div
                      key={m.id}
                      className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-sm space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900">
                              Competência {String(m.mes_referencia).padStart(2, '0')}/{m.ano_referencia}
                            </span>

                            {isPago ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                                <CheckCircle2 className="w-3 h-3" />
                                Pago
                              </span>
                            ) : isEmAnalise ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-cyan-100 text-cyan-800">
                                <Sparkles className="w-3 h-3" />
                                Comprovante em Análise
                              </span>
                            ) : isAtrasado ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-100 text-rose-800">
                                <AlertTriangle className="w-3 h-3" />
                                Em Atraso
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                                <Clock className="w-3 h-3" />
                                Pendente
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-500 mt-1">
                            Vencimento: <strong>{formatDate(m.data_vencimento)}</strong>
                            {isPago && m.data_pagamento && (
                              <> • Pago em <strong>{formatDate(m.data_pagamento)}</strong></>
                            )}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          {isIsento ? (
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold">
                              Isento
                            </span>
                          ) : (
                            <span className="text-base sm:text-lg font-black text-slate-900">
                              {formatCurrency(m.valor)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Área de Comprovante / Ação */}
                      <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        {temComprovante ? (
                          <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
                            <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span className="truncate font-medium">
                              {m.comprovante_nome || 'Comprovante anexado'}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500">
                            {isPago
                              ? 'Pagamento confirmado pela coordenação.'
                              : isIsento
                              ? 'Mensalidade isenta (sem necessidade de comprovante).'
                              : 'Envie foto da tela do banco ou arquivo PDF após pagar.'}
                          </span>
                        )}

                        <div className="flex items-center gap-2 flex-wrap">
                          {temComprovante && (
                            <button
                              type="button"
                              onClick={() => setMensalidadeParaComprovante(m)}
                              className="min-h-[42px] flex-1 sm:flex-none px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5 text-emerald-600" />
                              Ver Anexo
                            </button>
                          )}

                          {!isPago && !isIsento && (
                            <button
                              type="button"
                              disabled={isEnviando}
                              onClick={() => iniciarUploadComprovante(m.id)}
                              className="min-h-[44px] flex-1 sm:flex-none px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
                            >
                              {isEnviando ? (
                                <>
                                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                  <span>Enviando...</span>
                                </>
                              ) : (
                                <>
                                  <Upload className="w-4 h-4" />
                                  <span>{temComprovante ? 'Trocar Comprovante' : 'Enviar Comprovante'}</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Barra Inferior Fixa Exclusiva Mobile (estilo App Android & iPhone) */}
      <nav
        aria-label="Navegação do Atleta"
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
      >
        <div className="grid grid-cols-2 h-16">
          <button
            type="button"
            onClick={() => setAba('treinos')}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-bold transition-colors cursor-pointer ${
              aba === 'treinos' ? 'text-emerald-600' : 'text-slate-500'
            }`}
          >
            <Calendar className="w-5 h-5" />
            <span>Treinos ({treinosFiltrados.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setAba('mensalidades')}
            className={`relative flex flex-col items-center justify-center gap-1 text-xs font-bold transition-colors cursor-pointer ${
              aba === 'mensalidades' ? 'text-emerald-600' : 'text-slate-500'
            }`}
          >
            <div className="relative">
              <CreditCard className="w-5 h-5" />
              {qtdEmAberto > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex items-center justify-center">
                  {qtdEmAberto}
                </span>
              )}
            </div>
            <span>Mensalidades</span>
          </button>
        </div>
      </nav>

      {/* Visualizador de Comprovante do Atleta */}
      <ComprovanteModal
        isOpen={Boolean(mensalidadeParaComprovante)}
        onClose={() => setMensalidadeParaComprovante(null)}
        mensalidade={mensalidadeParaComprovante}
      />

      {/* Modal para Alterar Senha Pessoal do Atleta */}
      {isSenhaModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-bold">Alterar Minha Senha</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSenhaModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAlterarSenhaSubmit} className="p-5 space-y-3.5">
              <p className="text-xs text-slate-500 leading-relaxed">
                No primeiro acesso, sua senha atual são os <strong>6 primeiros dígitos do seu CPF</strong>. Defina uma senha pessoal com no mínimo 6 caracteres.
              </p>

              {senhaMsg && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold border ${
                    senhaMsg.tipo === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {senhaMsg.texto}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Senha Atual
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={senhaAtual}
                    onChange={(e) => setSenhaAtual(e.target.value)}
                    placeholder="Senha atual ou 6 dígitos do CPF"
                    className="w-full pl-9 pr-3 py-2.5 text-base sm:text-xs border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nova Senha (mín. 6 caracteres)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder="Digite sua nova senha"
                  className="w-full px-3 py-2.5 text-base sm:text-xs border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirmar Nova Senha
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="Repita a nova senha"
                  className="w-full px-3 py-2.5 text-base sm:text-xs border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSenhaModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer"
                >
                  Salvar Senha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Detalhes & Confirmação de Treino (quando aberto via Grade Mensal / Anual) */}
      {treinoModal && (
        <div
          onClick={() => setTreinoModalId(null)}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg flex justify-center"
          >
            {renderTreinoAtletaCard(treinoModal, () => setTreinoModalId(null))}
          </div>
        </div>
      )}

      {/* Modal de Confirmação Segura ao Trocar Escolha já Salva */}
      {trocaPendente && (
        <div className="fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-sm w-full border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <h3 className="font-bold text-sm truncate">Confirmar troca de escolha</h3>
              </div>
              <button
                type="button"
                onClick={() => setTrocaPendente(null)}
                aria-label="Fechar confirmação"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {trocaPendente.treino.titulo}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Você já havia salvo uma resposta para este treino. Deseja realmente alterar sua escolha?
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Escolha atual:</span>
                  <span
                    className={`font-bold ${
                      trocaPendente.de === 'confirmado'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {trocaPendente.de === 'confirmado' ? 'Vou Participar' : 'Não Vou'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Nova escolha:</span>
                  <span
                    className={`font-bold ${
                      trocaPendente.para === 'confirmado'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {trocaPendente.para === 'confirmado' ? 'Vou Participar' : 'Não Vou'}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-700/60 rounded-xl px-3 py-2 leading-relaxed">
                Após confirmar a troca abaixo, toque em <strong>&quot;Salvar Nova Escolha&quot;</strong> no card do treino para gravar definitivamente.
              </p>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setTrocaPendente(null)}
                  className="min-h-[44px] px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
                >
                  Manter Atual
                </button>
                <button
                  type="button"
                  onClick={handleConfirmarTrocaModal}
                  className="min-h-[44px] px-3 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer shadow-sm"
                >
                  Confirmar Troca
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
