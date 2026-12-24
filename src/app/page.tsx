'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Sidebar, TabType } from '@/components/Sidebar';
import { DashboardView } from '@/components/DashboardView';
import { AthleteList } from '@/components/athletes/AthleteList';
import { TreinosView } from '@/components/treinos/TreinosView';
import { MensalidadesView } from '@/components/finance/MensalidadesView';
import { DespesasView } from '@/components/finance/DespesasView';
import { FechamentoMensalView } from '@/components/finance/FechamentoMensalView';
import { WhatsAppView } from '@/components/whatsapp/WhatsAppView';
import { PixConfigModal } from '@/components/whatsapp/PixConfigModal';
import { ReguaConfirmModal } from '@/components/whatsapp/ReguaConfirmModal';
import { BaixaModal } from '@/components/finance/BaixaModal';
import { AthleteCardModal } from '@/components/athletes/AthleteCardModal';
import { LoginView } from '@/components/auth/LoginView';
import { AlterarCredenciaisModal } from '@/components/auth/AlterarCredenciaisModal';
import { AtletaPortalView } from '@/components/athlete-portal/AtletaPortalView';
import { useAuth } from '@/context/AuthContext';
import { DataService, DEFAULT_PIX_CONFIG } from '@/lib/storage';
import { Atleta, Plano, Mensalidade, Despesa, DisparoWhatsApp, ResumoFinanceiroMes, PixConfig, ItemVarredura, TreinoEvento, EstadoCaixaReserva, TipoMovimentoCaixinha, AcaoMensalidadesExclusao } from '@/types';
import { buildWhatsAppMessage, calcularItensVarreduraRegua, compareNamesAlphabetically } from '@/lib/utils';

export default function Home() {
  const { sessao, isAuthenticated, isLoading, usuario, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [isAlterarCredenciaisOpen, setIsAlterarCredenciaisOpen] = useState<boolean>(false);
  
  const getMesAnoAtualLocal = () => {
    const now = new Date();
    return { mes: now.getMonth() + 1, ano: now.getFullYear() };
  };
  const { mes: mesAtualInit, ano: anoAtualInit } = getMesAnoAtualLocal();
  const isCicloCobrancaAtualValido = anoAtualInit > 2026 || (anoAtualInit === 2026 && mesAtualInit >= 12);

  // Mês e Ano de cobranças/vencimentos (Início oficial em Dezembro/2026)
  const [mesSelecionado, setMesSelecionado] = useState<number>(isCicloCobrancaAtualValido ? mesAtualInit : 12);
  const [anoSelecionado, setAnoSelecionado] = useState<number>(isCicloCobrancaAtualValido ? anoAtualInit : 2026);
  // Mês e Ano reais do Caixa (Painel Geral e Fechamento Mensal DRE) iniciam no mês atual do calendário
  const [mesCaixa, setMesCaixa] = useState<number>(mesAtualInit);
  const [anoCaixa, setAnoCaixa] = useState<number>(anoAtualInit);
  // Mês e Ano independentes para a tela de Despesas & Gastos (iniciam no mês atual do calendário)
  const [mesDespesas, setMesDespesas] = useState<number>(mesAtualInit);
  const [anoDespesas, setAnoDespesas] = useState<number>(anoAtualInit);

  // Estados dos Dados
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [atletas, setAtletas] = useState<Atleta[]>([]);
  const [treinos, setTreinos] = useState<TreinoEvento[]>([]);
  const [mensalidades, setMensalidades] = useState<Mensalidade[]>([]);
  const [todasMensalidades, setTodasMensalidades] = useState<Mensalidade[]>([]);
  const [despesas, setDespesas] = useState<Despesa[]>([]);
  const [despesasViewList, setDespesasViewList] = useState<Despesa[]>([]);
  const [disparos, setDisparos] = useState<DisparoWhatsApp[]>([]);
  const [whatsAppStatus, setWhatsAppStatus] = useState({
    conectado: true,
    numero: '11 95304-7051',
    ultimaChecagem: new Date().toISOString(),
  });
  const [resumo, setResumo] = useState<ResumoFinanceiroMes>({
    mes: mesAtualInit,
    ano: anoAtualInit,
    total_previsto: 0,
    total_recebido: 0,
    total_pendente: 0,
    total_atrasado: 0,
    total_despesas: 0,
    total_uso_pessoal: 0,
    total_despesas_assessoria: 0,
    resultado_operacional: 0,
    saldo_liquido: 0,
    taxa_inadimplencia_percentual: 0,
  });
  const [estadoCaixaReserva, setEstadoCaixaReserva] = useState<EstadoCaixaReserva>({
    fechamentos: [],
    movimentos_caixinha: [],
    updated_at: '2026-01-01T00:00:00.000Z',
  });

  // Configuração da Chave Pix & Cobrança
  const [pixConfig, setPixConfig] = useState<PixConfig>(DEFAULT_PIX_CONFIG);
  const [isPixModalOpen, setIsPixModalOpen] = useState<boolean>(false);

  // Modal de Confirmação da Varredura Inteligente da Régua (Decision D17)
  const [itensVarredura, setItensVarredura] = useState<ItemVarredura[]>([]);
  const [isReguaModalOpen, setIsReguaModalOpen] = useState<boolean>(false);

  // Modal de Baixa Rápida a partir do Dashboard
  const [mensalidadeRapida, setMensalidadeRapida] = useState<Mensalidade | null>(null);

  // Modal de Credencial pós-cadastro (Validação do Administrador)
  const [atletaParaCardPosCadastro, setAtletaParaCardPosCadastro] = useState<Atleta | null>(null);

  // Estado de Sincronização em Nuvem (Supabase)
  const nuvemConectada = DataService.isSupabaseConnected();
  const [publicandoNuvem, setPublicandoNuvem] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<{ tipo: 'ok' | 'erro'; texto: string; detalhes?: string[] } | null>(null);
  const ultimaSyncTimestampRef = useRef<number>(0);

  // Recarrega todos os dados do DataService com ordenação alfabética estrita
  const loadData = (
    mesOverride?: number,
    anoOverride?: number,
    mesDespOverride?: number,
    anoDespOverride?: number,
    mesCaixaOverride?: number,
    anoCaixaOverride?: number
  ) => {
    const mesAlvo = mesOverride ?? mesSelecionado;
    const anoAlvo = anoOverride ?? anoSelecionado;
    const mesDespAlvo = mesDespOverride ?? mesDespesas;
    const anoDespAlvo = anoDespOverride ?? anoDespesas;
    const mesCaixaAlvo = mesCaixaOverride ?? mesCaixa;
    const anoCaixaAlvo = anoCaixaOverride ?? anoCaixa;

    const pl = DataService.getPlanos();
    const atl = DataService.getAtletas().sort((a, b) => compareNamesAlphabetically(a.nome, b.nome));
    const tr = DataService.getTreinos();
    const mens = DataService.getMensalidades(mesAlvo, anoAlvo).sort((a, b) => compareNamesAlphabetically(a.atleta_nome, b.atleta_nome));
    const mensTodas = DataService.getMensalidades();
    const desp = DataService.getDespesas(mesCaixaAlvo, anoCaixaAlvo);
    const despView = DataService.getDespesas(mesDespAlvo, anoDespAlvo);
    const disp = DataService.getDisparos();
    const wa = DataService.getWhatsAppStatus();
    const res = DataService.getResumoMes(mesCaixaAlvo, anoCaixaAlvo);
    const pix = DataService.getPixConfig();
    const caixaReserva = DataService.getEstadoCaixaReserva();

    setPlanos(pl);
    setAtletas(atl);
    setTreinos(tr);
    setMensalidades(mens);
    setTodasMensalidades(mensTodas);
    setDespesas(desp);
    setDespesasViewList(despView);
    setDisparos(disp);
    setWhatsAppStatus(wa);
    setResumo(res);
    setPixConfig(pix);
    setEstadoCaixaReserva(caixaReserva);
  };

  const sincronizarAgora = async (forcar?: boolean) => {
    const agora = Date.now();
    if (!forcar && agora - ultimaSyncTimestampRef.current < 4000) return;
    ultimaSyncTimestampRef.current = agora;
    const alterou = await DataService.sincronizarComSupabase();
    if (alterou) {
      loadData();
    }
  };

  const handlePublicarNuvem = async () => {
    setPublicandoNuvem(true);
    setSyncFeedback(null);
    try {
      const resultado = await DataService.publicarBaseLocalParaSupabase();
      setSyncFeedback({
        tipo: resultado.sucesso ? 'ok' : 'erro',
        texto: resultado.mensagem,
        detalhes: resultado.erros,
      });
      if (resultado.sucesso) {
        loadData();
      }
    } finally {
      setPublicandoNuvem(false);
    }
  };

  // Sincroniza do Supabase ao abrir e quando o usuário retorna ao navegador (PC ou Celular)
  useEffect(() => {
    void DataService.inicializarAnexosLocais().then((alterou) => {
      if (alterou) {
        loadData();
      }
    });
    sincronizarAgora(true);

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        sincronizarAgora(false);
      }
    };

    const handleWindowFocus = () => {
      sincronizarAgora(false);
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleWindowFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-sincroniza ao concluir login (garante que o celular carregue dados da nuvem ao autenticar)
  useEffect(() => {
    if (isAuthenticated) {
      sincronizarAgora(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  useEffect(() => {
    loadData(mesSelecionado, anoSelecionado, mesDespesas, anoDespesas, mesCaixa, anoCaixa);

    const handleStorageChange = () => {
      loadData(mesSelecionado, anoSelecionado, mesDespesas, anoDespesas, mesCaixa, anoCaixa);
    };

    window.addEventListener('zeze_storage_updated', handleStorageChange);
    return () => {
      window.removeEventListener('zeze_storage_updated', handleStorageChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesSelecionado, anoSelecionado, mesDespesas, anoDespesas, mesCaixa, anoCaixa]);

  // Handlers Atletas
  const handleSaveAtleta = (atletaData: Omit<Atleta, 'id'> & { id?: string }) => {
    const isNew = !atletaData.id;
    const promise = DataService.saveAtletaAsync(atletaData);
    const listaAtual = DataService.getAtletas();
    const recemSalvo =
      (atletaData.id
        ? listaAtual.find((a) => a.id === atletaData.id)
        : listaAtual.find((a) => a.nome === atletaData.nome.trim() && a.whatsapp === atletaData.whatsapp.replace(/\D/g, ''))) ||
      null;
    loadData();
    if (isNew && recemSalvo) {
      setAtletaParaCardPosCadastro(recemSalvo);
    }
    void promise.then((res) => {
      loadData();
      if (!res.synced && res.erro) {
        setSyncFeedback({
          tipo: 'erro',
          texto: res.erro,
        });
      }
    });
  };

  const handleDeleteAtleta = (
    id: string,
    opcoes?: { acaoMensalidadesAbertas?: AcaoMensalidadesExclusao }
  ) => {
    DataService.deleteAtleta(id, opcoes);
    loadData();
  };

  const handleToggleStatusAtleta = (id: string) => {
    DataService.toggleStatusAtleta(id);
    loadData();
  };

  const handleImportAtletas = (novosAtletas: any[]) => {
    const qtd = DataService.importarAtletasEmLote(novosAtletas);
    alert(`Sucesso! ${qtd} atleta(s) foram importados para a Assessoria Zezé Moreira.`);
    loadData();
  };

  // Handlers Mensalidades
  const handleGerarMensalidades = (mes: number, ano: number) => {
    DataService.gerarMensalidadesDoMes(mes, ano);
    loadData();
    alert(`Mensalidades de ${mes}/${ano} sincronizadas com sucesso para os atletas ativos!`);
  };

  const handleDarBaixa = (params: {
    id: string;
    dataPagamento: string;
    formaPagamento: string;
    comprovanteUrl?: string;
    comprovanteNome?: string;
    observacoes?: string;
    enviarWhatsApp: boolean;
  }) => {
    const mensalidadeAlvo =
      mensalidades.find(m => m.id === params.id) ||
      DataService.getMensalidades().find(m => m.id === params.id);

    const atletaRelacionado = mensalidadeAlvo
      ? atletas.find(a => a.id === mensalidadeAlvo.atleta_id)
      : undefined;

    const nomeAtleta = mensalidadeAlvo?.atleta_nome || atletaRelacionado?.nome || 'Atleta';
    const whatsappAtleta = mensalidadeAlvo?.atleta_whatsapp || atletaRelacionado?.whatsapp || '';
    const cleanPhone = whatsappAtleta.replace(/\D/g, '');

    const reciboMensagem = mensalidadeAlvo
      ? buildWhatsAppMessage('recibo', {
          nomeAtleta,
          valor: mensalidadeAlvo.valor,
          dataVencimento: mensalidadeAlvo.data_vencimento,
          mesReferencia: mensalidadeAlvo.mes_referencia,
          anoReferencia: mensalidadeAlvo.ano_referencia,
          dataPagamento: params.dataPagamento,
          formaPagamento: params.formaPagamento,
          temComprovante: Boolean(params.comprovanteUrl || params.comprovanteNome),
          observacoes: params.observacoes,
        })
      : undefined;

    const deveAbrirWhatsApp = Boolean(params.enviarWhatsApp && cleanPhone.length >= 10 && reciboMensagem);

    DataService.darBaixaMensalidade({
      ...params,
      enviarWhatsApp: deveAbrirWhatsApp,
      reciboMensagem,
    });

    if (deveAbrirWhatsApp && reciboMensagem) {
      window.open(`https://wa.me/55${cleanPhone}?text=${encodeURIComponent(reciboMensagem)}`, '_blank');
    }

    loadData();
  };

  const handleCancelarBaixa = (id: string) => {
    DataService.cancelarBaixa(id);
    loadData();
  };

  // Handlers Despesas
  const handleSaveDespesa = async (
    despesaData: Omit<Despesa, 'id'> & { id?: string }
  ): Promise<{ synced: boolean; erro?: string }> => {
    const resultado = await DataService.saveDespesaAsync(despesaData);
    if (despesaData.data_despesa) {
      const partes = despesaData.data_despesa.split('-');
      if (partes.length === 3) {
        const ano = parseInt(partes[0], 10);
        const mes = parseInt(partes[1], 10);
        if (!isNaN(mes) && !isNaN(ano) && (mes !== mesDespesas || ano !== anoDespesas)) {
          setMesDespesas(mes);
          setAnoDespesas(ano);
          loadData(mesSelecionado, anoSelecionado, mes, ano, mesCaixa, anoCaixa);
          return { synced: resultado.synced, erro: resultado.erro };
        }
      }
    }
    loadData();
    return { synced: resultado.synced, erro: resultado.erro };
  };

  const handleDeleteDespesa = (id: string) => {
    DataService.deleteDespesa(id);
    loadData();
  };

  // Handlers WhatsApp & Chave Pix
  const handleToggleWhatsApp = () => {
    DataService.setWhatsAppStatus(!whatsAppStatus.conectado);
    loadData();
  };

  const handleSavePixConfig = (newConfig: PixConfig) => {
    DataService.setPixConfig(newConfig);
    setPixConfig(newConfig);
    loadData();
  };

  const handleDispararWhatsApp = (m: Mensalidade, tipo: any) => {
    DataService.registrarDisparo({
      mensalidade_id: m.id,
      atleta_id: m.atleta_id,
      atleta_nome: m.atleta_nome || 'Atleta',
      numero_destino: m.atleta_whatsapp || '11999999999',
      tipo_lembrete: tipo,
      mensagem: buildWhatsAppMessage(tipo, {
        nomeAtleta: m.atleta_nome || 'Atleta',
        valor: m.valor,
        dataVencimento: m.data_vencimento,
        pixConfig: pixConfig,
      }),
      status_envio: 'sucesso',
    });
    loadData();
  };

  // Aciona a Varredura Inteligente com Janela de 3 Dias (abre modal de confirmação)
  const handleAbrirVarreduraRegua = () => {
    setIsReguaModalOpen(true);
  };

  // Executa os disparos somente após confirmação do Administrador (Decision D17)
  const handleConfirmarDisparoRegua = (itensParaEnviar: ItemVarredura[]) => {
    let count = 0;
    itensParaEnviar.forEach(item => {
      handleDispararWhatsApp(item.mensalidade, item.tipoDisparo);
      count++;
    });

    setIsReguaModalOpen(false);
    alert(`Varredura da régua concluída com sucesso! ${count} notificação(ões) enviada(s) aos atletas.`);
    loadData();
  };

  // Seleciona aba garantindo ciclo mínimo oficial >= Dezembro/2026 em Mensalidades
  const handleSelectTab = (tab: TabType) => {
    if (tab === 'mensalidades' && (anoSelecionado < 2026 || (anoSelecionado === 2026 && mesSelecionado < 12))) {
      setMesSelecionado(12);
      setAnoSelecionado(2026);
    }
    setActiveTab(tab);
  };

  const totalAtrasadas = mensalidades.filter(m => m.status === 'atrasado').length;

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 text-white font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-400 tracking-wider uppercase">Carregando Sistema...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginView />;
  }

  // Isolamento estrito por papel: Atleta Ativo vê exclusivamente o Portal do Atleta Mobile-First
  if (sessao?.usuario?.papel === 'atleta') {
    const atletaLogado = DataService.validarAtletaAtivoSessao(sessao);
    if (!atletaLogado) {
      return <LoginView />;
    }
    return (
      <AtletaPortalView
        atleta={atletaLogado}
        treinos={treinos}
        mensalidades={todasMensalidades}
        pixConfig={pixConfig}
        onReloadData={() => loadData()}
        onRefreshFromCloud={() => sincronizarAgora(true)}
      />
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 font-sans print:block print:h-auto print:overflow-visible print:bg-white transition-colors">
      {/* Sidebar Lateral */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={handleSelectTab}
        totalAtletas={atletas.length}
        totalTreinos={treinos.length}
        totalAtrasadas={totalAtrasadas}
        whatsAppConectado={whatsAppStatus.conectado}
        pixConfig={pixConfig}
        onOpenPixConfig={() => setIsPixModalOpen(true)}
        onOpenAlterarCredenciais={() => setIsAlterarCredenciaisOpen(true)}
        onLogout={logout}
        usuarioNome={usuario?.nome}
        usuarioEmail={usuario?.email}
        nuvemConectada={nuvemConectada}
        publicandoNuvem={publicandoNuvem}
        onPublicarNuvem={handlePublicarNuvem}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 h-screen overflow-y-auto p-5 md:p-7 print:block print:h-auto print:max-h-none print:overflow-visible print:max-w-none print:p-0">
        {syncFeedback && (
          <div
            className={`mb-5 px-4 py-3 rounded-xl border text-xs flex items-start justify-between gap-3 print:hidden ${
              syncFeedback.tipo === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-700/60 text-emerald-900 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-700/60 text-amber-900 dark:text-amber-200'
            }`}
          >
            <div className="space-y-1">
              <p className="font-semibold">{syncFeedback.texto}</p>
              {syncFeedback.detalhes && syncFeedback.detalhes.length > 0 && (
                <ul className="list-disc pl-4 opacity-90 space-y-0.5">
                  {syncFeedback.detalhes.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSyncFeedback(null)}
              className="font-bold opacity-70 hover:opacity-100 px-1.5 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}
        {activeTab === 'dashboard' && (
          <DashboardView
            atletas={atletas}
            mensalidades={mensalidades}
            despesas={despesas}
            resumo={resumo}
            pixConfig={pixConfig}
            setActiveTab={handleSelectTab}
            onDarBaixaRapida={(m) => setMensalidadeRapida(m)}
          />
        )}

        {activeTab === 'atletas' && (
          <AthleteList
            atletas={atletas}
            planos={planos}
            mensalidades={todasMensalidades}
            onSaveAtleta={handleSaveAtleta}
            onDeleteAtleta={handleDeleteAtleta}
            onToggleStatusAtleta={handleToggleStatusAtleta}
            onImportAtletas={handleImportAtletas}
          />
        )}

        {activeTab === 'treinos' && (
          <TreinosView atletas={atletas} />
        )}

        {activeTab === 'mensalidades' && (
          <MensalidadesView
            mensalidades={mensalidades}
            atletas={atletas}
            mesSelecionado={mesSelecionado}
            anoSelecionado={anoSelecionado}
            pixConfig={pixConfig}
            onChangeMes={(mes, ano) => {
              setMesSelecionado(mes);
              setAnoSelecionado(ano);
            }}
            onGerarMensalidades={handleGerarMensalidades}
            onDarBaixa={handleDarBaixa}
            onCancelarBaixa={handleCancelarBaixa}
            onDispararWhatsApp={handleDispararWhatsApp}
          />
        )}

        {activeTab === 'despesas' && (
          <DespesasView
            despesas={despesasViewList}
            mesSelecionado={mesDespesas}
            anoSelecionado={anoDespesas}
            onChangeMes={(mes, ano) => {
              setMesDespesas(mes);
              setAnoDespesas(ano);
            }}
            onSaveDespesa={handleSaveDespesa}
            onDeleteDespesa={handleDeleteDespesa}
          />
        )}

        {activeTab === 'fechamento' && (
          <FechamentoMensalView
            resumo={resumo}
            mensalidades={mensalidades}
            despesas={despesas}
            mesSelecionado={mesCaixa}
            anoSelecionado={anoCaixa}
            estadoCaixaReserva={estadoCaixaReserva}
            onGetPastasAno={(ano, incluirMesesVazios) =>
              DataService.getPastasFechamentoAno(ano, incluirMesesVazios)
            }
            onChangeMes={(mes, ano) => {
              setMesCaixa(mes);
              setAnoCaixa(ano);
            }}
            onFecharMes={(params) => {
              const atualizado = DataService.fecharMesComCaixinha(params);
              setEstadoCaixaReserva(atualizado);
              loadData();
            }}
            onReabrirMes={(mes, ano) => {
              const atualizado = DataService.reabrirMesFechamento(mes, ano);
              setEstadoCaixaReserva(atualizado);
              loadData();
            }}
            onRegistrarMovimentoCaixinha={(params: {
              tipo: Exclude<TipoMovimentoCaixinha, 'sobra_mes'>;
              valor: number;
              descricao: string;
              data: string;
            }) => {
              const atualizado = DataService.registrarMovimentoCaixinha(params);
              setEstadoCaixaReserva(atualizado);
            }}
            onExcluirMovimentoCaixinha={(id) => {
              const atualizado = DataService.excluirMovimentoCaixinha(id);
              setEstadoCaixaReserva(atualizado);
            }}
          />
        )}

        {activeTab === 'whatsapp' && (
          <WhatsAppView
            conectado={whatsAppStatus.conectado}
            numero={whatsAppStatus.numero}
            disparos={disparos}
            mensalidades={mensalidades}
            atletas={atletas}
            pixConfig={pixConfig}
            onOpenPixConfigModal={() => setIsPixModalOpen(true)}
            onToggleConexao={handleToggleWhatsApp}
            onExecutarReguaAgora={handleAbrirVarreduraRegua}
          />
        )}

        {/* Modal de Confirmação da Varredura Inteligente da Régua (Decision D17) */}
        <ReguaConfirmModal
          isOpen={isReguaModalOpen}
          onClose={() => setIsReguaModalOpen(false)}
          mensalidadesDoMes={mensalidades}
          onConfirmarDisparo={handleConfirmarDisparoRegua}
        />

        {/* Modal de Configuração da Chave Pix & Cobrança */}
        <PixConfigModal
          isOpen={isPixModalOpen}
          onClose={() => setIsPixModalOpen(false)}
          currentConfig={pixConfig}
          onSave={handleSavePixConfig}
        />

        {/* Modal de Baixa Rápida aberto a partir do Dashboard */}
        <BaixaModal
          key={mensalidadeRapida?.id || 'baixa-rapida-fechado'}
          isOpen={Boolean(mensalidadeRapida)}
          onClose={() => setMensalidadeRapida(null)}
          mensalidade={mensalidadeRapida}
          onConfirmBaixa={handleDarBaixa}
        />

        {/* Modal de Validação do Card/Credencial Pós-Cadastro */}
        <AthleteCardModal
          isOpen={Boolean(atletaParaCardPosCadastro)}
          onClose={() => setAtletaParaCardPosCadastro(null)}
          atleta={atletaParaCardPosCadastro}
        />

        {/* Modal de Alteração de Credenciais do Administrador */}
        <AlterarCredenciaisModal
          isOpen={isAlterarCredenciaisOpen}
          onClose={() => setIsAlterarCredenciaisOpen(false)}
        />
      </main>
    </div>
  );
}
