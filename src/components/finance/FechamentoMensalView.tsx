'use client';

import React, { useMemo, useState } from 'react';
import {
  ResumoFinanceiroMes,
  Mensalidade,
  Despesa,
  EstadoCaixaReserva,
  TipoMovimentoCaixinha,
  PastaFechamentoMes,
} from '@/types';
import {
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  Printer,
  TrendingUp,
  TrendingDown,
  ArrowLeft,
  FolderOpen,
  FolderCheck,
  PiggyBank,
  ChevronRight,
  Lock,
  Unlock,
  AlertTriangle,
  Calendar,
  User,
} from 'lucide-react';
import { formatDate, isCategoriaUsoPessoal } from '@/lib/utils';
import { usePrivacy } from '@/context/PrivacyContext';
import { PrivacyToggleButton } from '@/components/PrivacyToggleButton';
import { CaixinhaReservaPanel } from './CaixinhaReservaPanel';
import { FecharMesModal } from './FecharMesModal';

interface FechamentoMensalViewProps {
  resumo: ResumoFinanceiroMes;
  mensalidades: Mensalidade[];
  despesas: Despesa[];
  mesSelecionado: number;
  anoSelecionado: number;
  estadoCaixaReserva: EstadoCaixaReserva;
  onGetPastasAno: (ano: number, incluirMesesVazios: boolean) => PastaFechamentoMes[];
  onChangeMes: (mes: number, ano: number) => void;
  onFecharMes: (params: {
    mes: number;
    ano: number;
    valorCaixinha: number;
    valorRetirada: number;
    observacao?: string;
  }) => void;
  onReabrirMes: (mes: number, ano: number) => void;
  onRegistrarMovimentoCaixinha: (params: {
    tipo: Exclude<TipoMovimentoCaixinha, 'sobra_mes'>;
    valor: number;
    descricao: string;
    data: string;
  }) => void;
  onExcluirMovimentoCaixinha: (id: string) => void;
}

const MESES_NOMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export function FechamentoMensalView({
  resumo,
  despesas,
  mesSelecionado,
  anoSelecionado,
  estadoCaixaReserva,
  onGetPastasAno,
  onChangeMes,
  onFecharMes,
  onReabrirMes,
  onRegistrarMovimentoCaixinha,
  onExcluirMovimentoCaixinha,
}: FechamentoMensalViewProps) {
  const { ocultarValores, displayCurrency, displayPercent } = usePrivacy();

  const [subvisao, setSubvisao] = useState<'pastas' | 'detalhe' | 'caixinha'>('pastas');
  const [anoPastas, setAnoPastas] = useState<number>(anoSelecionado || 2026);
  const [mostrarMesesVazios, setMostrarMesesVazios] = useState<boolean>(false);
  const [isFecharModalOpen, setIsFecharModalOpen] = useState<boolean>(false);
  const [confirmandoReabertura, setConfirmandoReabertura] = useState<boolean>(false);

  const anosDisponiveis = useMemo(() => {
    const anos = new Set<number>([2026, 2027, 2028]);
    estadoCaixaReserva.fechamentos.forEach((f) => anos.add(f.ano));
    anos.add(anoSelecionado);
    return Array.from(anos).sort((a, b) => a - b);
  }, [estadoCaixaReserva.fechamentos, anoSelecionado]);

  const pastasAno = useMemo(
    () => onGetPastasAno(anoPastas, mostrarMesesVazios),
    [onGetPastasAno, anoPastas, mostrarMesesVazios]
  );

  const { saldoCaixinha, qtdSobrasGuardadas, qtdResgatesCaixinha } = useMemo(() => {
    let saldo = 0;
    let sobras = 0;
    let resgates = 0;
    for (const mov of estadoCaixaReserva.movimentos_caixinha) {
      if (mov.tipo === 'resgate') {
        saldo -= mov.valor;
        resgates += 1;
      } else {
        saldo += mov.valor;
        if (mov.tipo === 'sobra_mes') sobras += 1;
      }
    }
    return {
      saldoCaixinha: saldo,
      qtdSobrasGuardadas: sobras,
      qtdResgatesCaixinha: resgates,
    };
  }, [estadoCaixaReserva.movimentos_caixinha]);

  const competenciaAtualId = `${anoSelecionado}-${String(mesSelecionado).padStart(2, '0')}`;
  const fechamentoAtual =
    estadoCaixaReserva.fechamentos.find((f) => f.id === competenciaAtualId) || null;
  const divergenciaPosFechamento = fechamentoAtual
    ? Math.round(resumo.saldo_liquido * 100) !== Math.round(fechamentoAtual.saldo_liquido * 100)
    : false;

  const handleAbrirPastaMes = (pasta: PastaFechamentoMes) => {
    onChangeMes(pasta.mes, pasta.ano);
    setConfirmandoReabertura(false);
    setSubvisao('detalhe');
  };

  const handlePrevMes = () => {
    setConfirmandoReabertura(false);
    if (mesSelecionado === 1) {
      onChangeMes(12, anoSelecionado - 1);
    } else {
      onChangeMes(mesSelecionado - 1, anoSelecionado);
    }
  };

  const handleNextMes = () => {
    setConfirmandoReabertura(false);
    if (mesSelecionado === 12) {
      onChangeMes(1, anoSelecionado + 1);
    } else {
      onChangeMes(mesSelecionado + 1, anoSelecionado);
    }
  };

  // Subvisão: Painel da Caixinha (Reserva Acumulada)
  if (subvisao === 'caixinha') {
    return (
      <CaixinhaReservaPanel
        estado={estadoCaixaReserva}
        onVoltar={() => setSubvisao('pastas')}
        onRegistrarMovimento={onRegistrarMovimentoCaixinha}
        onExcluirMovimento={onExcluirMovimentoCaixinha}
      />
    );
  }

  // Subvisão: Tela Inicial com Pastas Clicáveis + Caixinha no Topo
  if (subvisao === 'pastas') {
    const totalLiquidoAno = pastasAno.reduce((acc, p) => acc + p.resumo.saldo_liquido, 0);
    const totalFechadosAno = pastasAno.filter((p) => p.fechamento !== null).length;

    return (
      <div className="space-y-5">
        {/* Cabeçalho das Pastas */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl">
              <PieChart className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold text-slate-900">Fechamento Mensal</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                  {anoPastas} • {totalFechadosAno}/{pastasAno.length} fechado(s)
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Selecione a pasta de um mês para ver o fechamento completo ou acesse a Caixinha de sobras.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <PrivacyToggleButton />

            {/* Seletor de Ano */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
              {anosDisponiveis.map((ano) => (
                <button
                  key={ano}
                  type="button"
                  onClick={() => setAnoPastas(ano)}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    anoPastas === ano
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {ano}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMostrarMesesVazios((prev) => !prev)}
              className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                mostrarMesesVazios
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {mostrarMesesVazios ? 'Apenas com movimento' : 'Mostrar 12 meses'}
            </button>
          </div>
        </div>

        {/* Lista de Pastas Clicáveis (estilo card horizontal com borda lateral colorida) */}
        <div className="space-y-3">
          {/* Card Destaque: Caixinha / Reserva da Assessoria */}
          <button
            type="button"
            onClick={() => setSubvisao('caixinha')}
            className="w-full text-left bg-white rounded-2xl border border-slate-200/90 border-l-4 border-l-orange-500 shadow-xs hover:shadow-md hover:border-orange-300 transition-all px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <PiggyBank className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-bold text-sm sm:text-base text-slate-900">
                    Caixinha • Reserva da Assessoria
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800">
                    Caixa Isolada
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate">
                  {qtdSobrasGuardadas} sobra(s) de fechamento • {qtdResgatesCaixinha} resgate(s) • não afeta receitas do mês seguinte
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-14 sm:pl-0">
              <div className="text-left sm:text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Saldo na Caixinha
                </span>
                <span className="text-base sm:text-lg font-extrabold text-orange-700">
                  {displayCurrency(saldoCaixinha)}
                </span>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-orange-600 group-hover:translate-x-0.5 transition-all" />
            </div>
          </button>

          {/* Pastas Mensais do Ano Selecionado */}
          {pastasAno.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200/80 space-y-2">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">
                Nenhum movimento registrado em {anoPastas}
              </p>
              <p className="text-xs text-slate-500">
                Clique em &quot;Mostrar 12 meses&quot; acima se quiser abrir uma pasta específica deste ano.
              </p>
            </div>
          ) : (
            pastasAno.map((pasta) => {
              const isFechado = pasta.fechamento !== null;
              const isPositivo = pasta.resumo.saldo_liquido >= 0;
              const borderAccent = !isPositivo
                ? 'border-l-rose-500'
                : isFechado
                ? 'border-l-emerald-500'
                : 'border-l-sky-600';
              const iconBox = !isPositivo
                ? 'bg-rose-50 text-rose-600'
                : isFechado
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-sky-50 text-sky-600';

              return (
                <button
                  key={pasta.id}
                  type="button"
                  onClick={() => handleAbrirPastaMes(pasta)}
                  className={`w-full text-left bg-white rounded-2xl border border-slate-200/90 border-l-4 ${borderAccent} shadow-xs hover:shadow-md hover:border-slate-300 transition-all px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${iconBox}`}
                    >
                      {isFechado ? (
                        <FolderCheck className="w-5 h-5" />
                      ) : (
                        <FolderOpen className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-sm sm:text-base text-slate-900">
                          {MESES_NOMES[pasta.mes - 1]} / {pasta.ano}
                        </h3>

                        {isFechado ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Fechado ✔
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800">
                            Em Aberto
                          </span>
                        )}

                        {pasta.divergencia_pos_fechamento && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            Alterado após fechar
                          </span>
                        )}

                        {pasta.resumo.total_uso_pessoal > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 inline-flex items-center gap-1">
                            <User className="w-3 h-3 text-amber-700" />
                            Uso Pessoal: {displayCurrency(pasta.resumo.total_uso_pessoal)}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-500 truncate">
                        Entradas: {displayCurrency(pasta.resumo.total_recebido)} • Saídas:{' '}
                        {displayCurrency(pasta.resumo.total_despesas)} ({pasta.qtd_despesas}{' '}
                        {pasta.qtd_despesas === 1 ? 'despesa' : 'despesas'})
                        {pasta.fechamento && pasta.fechamento.valor_caixinha > 0
                          ? ` • Caixinha: ${displayCurrency(pasta.fechamento.valor_caixinha)}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-14 sm:pl-0">
                    <div className="text-left sm:text-right">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Resultado Líquido
                      </span>
                      <span
                        className={`text-base sm:text-lg font-extrabold ${
                          isPositivo ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {displayCurrency(pasta.resumo.saldo_liquido)}
                      </span>
                      {pasta.resumo.total_uso_pessoal > 0 && (
                        <span className="text-[10px] font-semibold text-slate-500 block">
                          Operacional: {displayCurrency(pasta.resumo.resultado_operacional)}
                        </span>
                      )}
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              );
            })
          )}

          {/* Rodapé Resumo do Ano Listado */}
          {pastasAno.length > 0 && (
            <div className="bg-slate-50 rounded-2xl px-5 py-3.5 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-600">
                Consolidado líquido das {pastasAno.length} pasta(s) exibida(s) em {anoPastas}:
              </span>
              <span
                className={`font-extrabold text-sm ${
                  totalLiquidoAno >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {displayCurrency(totalLiquidoAno)}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Subvisão: Dentro da Pasta Mensal ('detalhe')
  const despesasPorCategoria = despesas.reduce((acc, d) => {
    const chave = isCategoriaUsoPessoal(d.categoria) ? 'Uso Pessoal' : d.categoria;
    acc[chave] = (acc[chave] || 0) + d.valor;
    return acc;
  }, {} as Record<string, number>);

  const despesasUsoPessoal = despesas.filter((d) => isCategoriaUsoPessoal(d.categoria));
  const totalUsoPessoal = resumo.total_uso_pessoal;
  const totalDespesasAssessoria = resumo.total_despesas_assessoria;
  const resultadoOperacional = resumo.resultado_operacional;
  const percentUsoSobreDespesa =
    resumo.total_despesas > 0 ? Math.round((totalUsoPessoal / resumo.total_despesas) * 100) : 0;
  const percentUsoSobreReceita =
    resumo.total_recebido > 0 ? Math.round((totalUsoPessoal / resumo.total_recebido) * 100) : 0;

  const categoriasParaExibicao = Object.entries(despesasPorCategoria).sort(([catA], [catB]) => {
    if (catA === 'Uso Pessoal') return 1;
    if (catB === 'Uso Pessoal') return -1;
    return catA.localeCompare(catB, 'pt-BR');
  });
  if (!despesasPorCategoria['Uso Pessoal']) {
    categoriasParaExibicao.push(['Uso Pessoal', 0]);
  }

  const isLucro = resumo.saldo_liquido >= 0;

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Top Card */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 print:flex-row print:items-center print:shadow-none print:border-slate-300 print-avoid-break">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setConfirmandoReabertura(false);
              setSubvisao('pastas');
            }}
            className="px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer print:hidden shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Pastas</span>
          </button>

          <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl shrink-0">
            <PieChart className="w-5 h-5" />
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                Fechamento • {MESES_NOMES[mesSelecionado - 1]} / {anoSelecionado}
              </h1>
              {fechamentoAtual ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                  Mês Fechado ✔
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-100 text-sky-800">
                  Em Aberto
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Demonstrativo Financeiro (DRE • Caixa Real) da Assessoria Zezé Moreira —{' '}
              {MESES_NOMES[mesSelecionado - 1]} / {anoSelecionado}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap print:hidden">
          <PrivacyToggleButton />

          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-700">
            <button
              type="button"
              onClick={handlePrevMes}
              className="px-2.5 py-1 hover:bg-white rounded-lg transition-colors cursor-pointer"
            >
              ← Anterior
            </button>
            <span className="px-2">{MESES_NOMES[mesSelecionado - 1]}</span>
            <button
              type="button"
              onClick={handleNextMes}
              className="px-2.5 py-1 hover:bg-white rounded-lg transition-colors cursor-pointer"
            >
              Próximo →
            </button>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            Imprimir / Exportar Extrato
          </button>

          {!fechamentoAtual ? (
            <button
              type="button"
              onClick={() => setIsFecharModalOpen(true)}
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Fechar Mês & Destinar Sobra</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmandoReabertura((prev) => !prev)}
              className="px-4 py-2 text-xs font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Reabrir Mês</span>
            </button>
          )}
        </div>
      </div>

      {/* Painel de Status do Fechamento / Destinação para a Caixinha */}
      {fechamentoAtual && (
        <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs print-avoid-break">
          <div className="flex items-start gap-2.5">
            <PiggyBank className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-emerald-950">
                Competência fechada em {formatDate(fechamentoAtual.fechado_em)}
                {fechamentoAtual.observacao ? ` — "${fechamentoAtual.observacao}"` : ''}
              </p>
              <p className="text-emerald-800">
                Enviado para a Caixinha: <strong>{displayCurrency(fechamentoAtual.valor_caixinha)}</strong>
                {fechamentoAtual.valor_retirada > 0 && (
                  <> • Retirada / Pró-labore: <strong>{displayCurrency(fechamentoAtual.valor_retirada)}</strong></>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSubvisao('caixinha')}
            className="px-3 py-1.5 rounded-xl bg-white border border-emerald-300 text-emerald-800 font-bold hover:bg-emerald-100 transition-colors cursor-pointer shrink-0 print:hidden"
          >
            Ver Caixinha ({displayCurrency(saldoCaixinha)})
          </button>
        </div>
      )}

      {/* Confirmação segura para Reabrir Mês */}
      {confirmandoReabertura && fechamentoAtual && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs print:hidden">
          <div className="flex items-center gap-2 text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Reabrir <strong>{MESES_NOMES[mesSelecionado - 1]} / {anoSelecionado}</strong> removerá o aporte de{' '}
              <strong>{displayCurrency(fechamentoAtual.valor_caixinha)}</strong> lançado na Caixinha por este fechamento. Confirmar?
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmandoReabertura(false)}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onReabrirMes(mesSelecionado, anoSelecionado);
                setConfirmandoReabertura(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
            >
              Confirmar Reabertura
            </button>
          </div>
        </div>
      )}

      {divergenciaPosFechamento && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs text-amber-900 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Houve lançamentos neste mês após o fechamento (resultado atual:{' '}
              <strong>{displayCurrency(resumo.saldo_liquido)}</strong> vs fechado:{' '}
              <strong>{displayCurrency(fechamentoAtual?.saldo_liquido || 0)}</strong>). Reabra e feche novamente se quiser atualizar a Caixinha.
            </span>
          </div>
        </div>
      )}

      {/* Main KPI Highlight: Saldo Líquido */}
      <div
        className={`p-6 rounded-3xl border shadow-md print:shadow-none print-avoid-break ${
          isLucro
            ? 'bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 border-emerald-800 text-white'
            : 'bg-gradient-to-r from-rose-950 to-slate-900 border-rose-800 text-white'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="text-xs font-semibold tracking-wider uppercase text-emerald-300">
              Resultado Líquido do Mês (Caixa Real)
            </span>
            <div className="flex items-center gap-3 mt-1">
              <h2 className="text-3xl font-extrabold tracking-tight">
                {displayCurrency(resumo.saldo_liquido)}
              </h2>
              {!ocultarValores && (
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                    isLucro ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {isLucro ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                  {isLucro ? 'Saldo Positivo' : 'Déficit no Mês'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 mt-2">
              Caixa Real: Receitas Pagas ({displayCurrency(resumo.total_recebido)}) − Despesas Totais ({displayCurrency(resumo.total_despesas)})
            </p>
            <p className="text-xs text-emerald-200/90 mt-1 font-medium">
              Resultado Operacional da Assessoria (sem Uso Pessoal):{' '}
              <strong className="text-white">{displayCurrency(resultadoOperacional)}</strong>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left md:text-right">
            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
              <span className="text-[10px] text-slate-300 block uppercase font-medium">Receitas Entradas</span>
              <span className="text-base font-bold text-emerald-300">
                {ocultarValores ? displayCurrency(resumo.total_recebido) : `+${displayCurrency(resumo.total_recebido)}`}
              </span>
            </div>
            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
              <span className="text-[10px] text-slate-300 block uppercase font-medium">Despesas Assessoria</span>
              <span className="text-base font-bold text-rose-300">
                {ocultarValores ? displayCurrency(totalDespesasAssessoria) : `-${displayCurrency(totalDespesasAssessoria)}`}
              </span>
            </div>
            <div className="p-3 bg-amber-500/15 border border-amber-400/30 rounded-xl backdrop-blur-sm">
              <span className="text-[10px] text-amber-200 uppercase font-semibold inline-flex items-center md:justify-end gap-1 w-full">
                <User className="w-3 h-3 text-amber-300 shrink-0" />
                Uso Pessoal
              </span>
              <span className="text-base font-bold text-amber-300 block">
                {ocultarValores ? displayCurrency(totalUsoPessoal) : `-${displayCurrency(totalUsoPessoal)}`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Indicador Dedicado: Uso Pessoal vs Resultado Operacional */}
      <div className="bg-amber-50/80 border border-amber-200/90 rounded-2xl p-4 sm:p-5 shadow-xs print:shadow-none print-avoid-break">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-100 text-amber-800 shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-amber-950">Indicador • Uso Pessoal no Mês</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200/80 text-amber-900">
                  {despesasUsoPessoal.length} {despesasUsoPessoal.length === 1 ? 'lançamento' : 'lançamentos'}
                </span>
              </div>
              <p className="text-xs text-amber-900/80 mt-0.5">
                Retiradas pessoais abatidas do saldo final em caixa, sem distorcer o resultado operacional da assessoria.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs shrink-0">
            <div className="bg-white rounded-xl px-3 py-2 border border-amber-200/80">
              <span className="text-[10px] font-bold uppercase text-amber-700 block">Total Uso Pessoal</span>
              <span className="text-sm font-extrabold text-amber-950">{displayCurrency(totalUsoPessoal)}</span>
            </div>
            <div className="bg-white rounded-xl px-3 py-2 border border-amber-200/80">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">% das Saídas</span>
              <span className="text-sm font-extrabold text-slate-900">{displayPercent(percentUsoSobreDespesa)}</span>
            </div>
            <div className="bg-white rounded-xl px-3 py-2 border border-amber-200/80">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">% das Receitas</span>
              <span className="text-sm font-extrabold text-slate-900">{displayPercent(percentUsoSobreReceita)}</span>
            </div>
            <div className="bg-white rounded-xl px-3 py-2 border border-emerald-200">
              <span className="text-[10px] font-bold uppercase text-emerald-700 block">Operacional (s/ Pessoal)</span>
              <span
                className={`text-sm font-extrabold ${
                  resultadoOperacional >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {displayCurrency(resultadoOperacional)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid of Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 print:grid-cols-2 print:gap-4">
        {/* Entradas & Previsão */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4 print:shadow-none print:border-slate-300 print-avoid-break">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
              <span>Receitas e Mensalidades</span>
            </div>
            <span className="text-xs font-bold text-emerald-700">
              {displayCurrency(resumo.total_recebido)}
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-600">Total Faturado no Mês (Previsto):</span>
              <span className="font-bold text-slate-900">{displayCurrency(resumo.total_previsto)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50 text-emerald-700">
              <span className="font-semibold">Mensalidades Recebidas e Confirmadas:</span>
              <span className="font-extrabold">{displayCurrency(resumo.total_recebido)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50 text-amber-700">
              <span>Mensalidades a Vencer (Pendente):</span>
              <span className="font-semibold">{displayCurrency(resumo.total_pendente)}</span>
            </div>
            <div className="flex justify-between py-1 text-rose-700">
              <span className="font-semibold">Inadimplência / Atrasadas:</span>
              <span className="font-extrabold">{displayCurrency(resumo.total_atrasado)}</span>
            </div>
          </div>

          {/* Taxa de Inadimplência Bar */}
          <div className="pt-2">
            <div className="flex justify-between text-[11px] font-semibold mb-1">
              <span className="text-slate-500">Taxa de Inadimplência do Mês</span>
              <span className="text-rose-600">{displayPercent(resumo.taxa_inadimplencia_percentual)}</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-rose-500 h-2 rounded-full transition-all"
                style={{ width: ocultarValores ? '0%' : `${Math.min(resumo.taxa_inadimplencia_percentual, 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Despesas por Categoria */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4 print:shadow-none print:border-slate-300">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ArrowDownRight className="w-4 h-4 text-rose-600" />
              <span>Despesas por Categoria</span>
            </div>
            <span className="text-xs font-bold text-rose-700">
              {displayCurrency(resumo.total_despesas)}
            </span>
          </div>

          <div className="space-y-4">
            <div className="space-y-3">
              {categoriasParaExibicao.map(([cat, val]) => {
                const isUsoPessoal = isCategoriaUsoPessoal(cat);
                const percent = resumo.total_despesas > 0 ? Math.round((val / resumo.total_despesas) * 100) : 0;
                return (
                  <div
                    key={cat}
                    className={`space-y-1 ${
                      isUsoPessoal ? 'p-2.5 rounded-xl bg-amber-50/90 border border-amber-200/80' : ''
                    }`}
                  >
                    <div className="flex justify-between text-xs gap-2">
                      <span
                        className={`font-semibold inline-flex items-center gap-1.5 ${
                          isUsoPessoal ? 'text-amber-950 font-bold' : 'text-slate-700'
                        }`}
                      >
                        {isUsoPessoal && <User className="w-3.5 h-3.5 text-amber-700 shrink-0" />}
                        <span>{cat}</span>
                      </span>
                      <span className={`font-bold ${isUsoPessoal ? 'text-amber-900' : 'text-slate-900'}`}>
                        {displayCurrency(val)} ({displayPercent(percent)})
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-1.5 rounded-full transition-all ${
                          isUsoPessoal ? 'bg-amber-500' : 'bg-rose-500'
                        }`}
                        style={{ width: ocultarValores ? '0%' : `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {despesas.length === 0 ? (
              <div className="text-center py-4 text-slate-400 text-xs border-t border-slate-100">
                Nenhuma despesa cadastrada neste mês.
              </div>
            ) : (
              /* Discriminação resumida dos lançamentos do mês */
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Lançamentos do Mês ({despesas.length})
                </span>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 print:max-h-none print:overflow-visible print:pr-0">
                  {despesas.map((d) => {
                    const isPessoalItem = isCategoriaUsoPessoal(d.categoria);
                    return (
                      <div
                        key={d.id}
                        className="flex items-center justify-between text-xs py-1 border-b border-slate-50 last:border-0"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-semibold text-slate-800 truncate">{d.descricao}</p>
                          <p className="text-[10px] text-slate-400 flex items-center gap-1.5">
                            <span>{formatDate(d.data_despesa)}</span>
                            <span>•</span>
                            <span className={isPessoalItem ? 'font-bold text-amber-700' : ''}>
                              {d.categoria}
                            </span>
                          </p>
                        </div>
                        <span
                          className={`font-bold shrink-0 ${
                            isPessoalItem ? 'text-amber-700' : 'text-rose-700'
                          }`}
                        >
                          {ocultarValores ? displayCurrency(d.valor) : `-${displayCurrency(d.valor)}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Fechamento & Destinação para a Caixinha */}
      <FecharMesModal
        isOpen={isFecharModalOpen}
        resumo={resumo}
        mesNome={MESES_NOMES[mesSelecionado - 1]}
        onClose={() => setIsFecharModalOpen(false)}
        onConfirm={({ valorCaixinha, valorRetirada, observacao }) => {
          onFecharMes({
            mes: mesSelecionado,
            ano: anoSelecionado,
            valorCaixinha,
            valorRetirada,
            observacao,
          });
        }}
      />
    </div>
  );
}
