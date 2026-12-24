export type StatusAtleta = 'ativo' | 'inativo' | 'trancado';

export type SexoAtleta = 'masculino' | 'feminino' | 'a_confirmar';

export interface FaixaEtariaInfo {
  codigo: string;
  label: string;
  minIdade: number;
  maxIdade: number | null;
}

export type StatusMensalidade = 'pendente' | 'pago' | 'atrasado';

export type CategoriaDespesa = 
  | 'Equipamentos' 
  | 'Uniformes' 
  | 'Eventos / Competições' 
  | 'Staff / Treinadores' 
  | 'Taxas / Federação' 
  | 'Marketing' 
  | 'Operacional' 
  | 'Uso Pessoal'
  | 'Outros';

export interface Plano {
  id: string;
  nome: string;
  descricao?: string;
  valor_base: number;
  created_at?: string;
}

export interface Atleta {
  id: string;
  matricula?: number; // Número sequencial único e imutável (ex: 1 -> #ZM-001)
  nome: string;
  cpf: string;
  email: string;
  whatsapp: string;
  data_ingresso: string; // YYYY-MM-DD
  dia_vencimento: number; // 1-31
  plano_id: string;
  plano_nome?: string;
  valor_mensalidade: number;
  forma_pagamento_preferencial: 'Pix' | 'Cartão' | 'Transferência' | 'Dinheiro';
  status: StatusAtleta;
  inicio_cobranca_competencia?: string; // "YYYY-MM" — mês futuro (máx. +2 meses) para início da geração de mensalidades
  observacoes?: string;
  sexo?: SexoAtleta;
  data_nascimento?: string;
  cidade?: string;
  endereco?: string;
  contato_emergencia_nome?: string;
  contato_emergencia_telefone?: string;
  tipo_sanguineo?: string;
  observacoes_medicas?: string;
  ficha_gerada_em?: string;
  created_at?: string;
}

export interface Mensalidade {
  id: string;
  atleta_id: string;
  atleta_nome?: string;
  atleta_whatsapp?: string;
  mes_referencia: number; // 1-12
  ano_referencia: number;
  valor: number;
  data_vencimento: string; // YYYY-MM-DD
  status: StatusMensalidade;
  data_pagamento?: string;
  comprovante_url?: string;
  comprovante_nome?: string;
  comprovante_enviado_por_atleta?: boolean;
  comprovante_enviado_em?: string;
  forma_pagamento?: string;
  observacoes?: string;
  created_at?: string;
}

export interface Despesa {
  id: string;
  descricao: string;
  detalhes?: string;
  categoria: CategoriaDespesa;
  valor: number;
  data_despesa: string; // YYYY-MM-DD
  comprovante_url?: string;
  comprovante_nome?: string;
  created_at?: string;
}

export interface DisparoWhatsApp {
  id: string;
  mensalidade_id: string;
  atleta_id: string;
  atleta_nome: string;
  numero_destino: string;
  tipo_lembrete: 'prevencao_3d' | 'dia_vencimento' | 'atraso_2d' | 'manual' | 'recibo';
  mensagem: string;
  status_envio: 'sucesso' | 'falha' | 'fila';
  enviado_em: string;
  erro?: string;
}

export interface ResumoFinanceiroMes {
  mes: number;
  ano: number;
  total_previsto: number;
  total_recebido: number;
  total_pendente: number;
  total_atrasado: number;
  total_despesas: number;
  total_uso_pessoal: number;
  total_despesas_assessoria: number;
  resultado_operacional: number;
  saldo_liquido: number;
  taxa_inadimplencia_percentual: number;
}

export type TipoChavePix = 'Celular' | 'CNPJ' | 'E-mail';

export interface PixConfig {
  tipo: TipoChavePix;
  chave: string;
  titular: string;
}

export interface ItemVarredura {
  mensalidade: Mensalidade;
  tipoDisparo: 'prevencao_3d' | 'dia_vencimento' | 'atraso_2d';
  categoriaPrazo: 'atrasado' | 'hoje' | 'a_vencer';
  diasDiferenca: number;
  descricaoPrazo: string;
  selecionado: boolean;
}

export type PapelUsuario = 'admin' | 'atleta';

export interface Usuario {
  id: string;
  email: string;
  senha: string;
  nome: string;
  papel: PapelUsuario;
  atleta_id?: string;
  matricula_atleta?: number;
  avatar_url?: string;
  criado_em?: string;
  atualizado_em?: string;
}

export interface SessaoUsuario {
  usuario: Omit<Usuario, 'senha'>;
  token: string;
  lembrar: boolean;
  autenticadoEm: string;
}

// ==========================================
// Módulo de Calendário de Treinos & Provas
// ==========================================
export type CategoriaTreino = 'travessia' | 'especial' | 'prova' | 'piscina';

export interface ParticipanteTreino {
  atleta_id?: string;
  nome: string;
  whatsapp?: string;
  is_convidado: boolean;
  entrada_paga: boolean;
  data_confirmacao: string;
}

export interface AusenciaTreino {
  atleta_id?: string;
  nome: string;
  whatsapp?: string;
  data_resposta: string;
}

export interface TreinoEvento {
  id: string;
  titulo: string;
  subtitulo?: string;
  categoria: CategoriaTreino;
  data: string; // YYYY-MM-DD
  horario_inicio: string; // HH:mm
  horario_termino?: string; // HH:mm
  local_nome: string;
  endereco: string;
  link_maps?: string;
  valor_entrada: number;
  descricao_valor?: string;
  banner_url?: string;
  parceria?: string;
  observacoes?: string;
  vagas_limite?: number;
  participantes: ParticipanteTreino[];
  ausencias?: AusenciaTreino[];
  status: 'agendado' | 'em_andamento' | 'concluido' | 'cancelado';
  criado_em: string;
  atualizado_em: string;
}

// ==========================================
// Módulo de Fechamento em Pastas & Caixinha
// ==========================================
export interface FechamentoMesRegistro {
  id: string; // "YYYY-MM"
  mes: number;
  ano: number;
  status: 'fechado';
  receitas_pagas: number;
  despesas_totais: number;
  saldo_liquido: number;
  valor_caixinha: number;
  valor_retirada: number;
  observacao?: string;
  fechado_em: string;
}

export type TipoMovimentoCaixinha = 'sobra_mes' | 'aporte_manual' | 'resgate';

export interface MovimentoCaixinha {
  id: string;
  tipo: TipoMovimentoCaixinha;
  valor: number;
  descricao: string;
  data: string; // YYYY-MM-DD
  competencia_id?: string; // "YYYY-MM" quando originado de fechamento mensal
  criado_em: string;
}

export interface EstadoCaixaReserva {
  fechamentos: FechamentoMesRegistro[];
  movimentos_caixinha: MovimentoCaixinha[];
  updated_at: string;
}

export interface PastaFechamentoMes {
  id: string; // "YYYY-MM"
  mes: number;
  ano: number;
  resumo: ResumoFinanceiroMes;
  qtd_despesas: number;
  fechamento: FechamentoMesRegistro | null;
  divergencia_pos_fechamento: boolean;
}

// ==========================================
// Exclusão Definitiva de Atletas (Tombstone D53)
// ==========================================
export type AcaoMensalidadesExclusao = 'cancelar_abertas' | 'manter_cobranca';

export interface AtletaExcluidoRegistro {
  id: string;
  matricula?: number;
  cpf?: string;
  nome: string;
  whatsapp?: string;
  data_ingresso?: string;
  dia_vencimento?: number;
  plano_id?: string;
  plano_nome?: string;
  valor_mensalidade?: number;
  excluido_em: string;
  acao_mensalidades_abertas?: AcaoMensalidadesExclusao;
  mensalidades_canceladas_ids?: string[];
}

export interface EstadoAtletasExcluidos {
  registros: AtletaExcluidoRegistro[];
  updated_at: string;
}

export interface ResumoExclusaoAtleta {
  mesVigente: number;
  anoVigente: number;
  mensalidadesPagas: Mensalidade[];
  mensalidadesPagasMesVigente: Mensalidade[];
  totalPagoMesVigente: number;
  totalPagoGeral: number;
  mensalidadesAbertasCobraveis: Mensalidade[];
  mensalidadesAVencerMesVigente: Mensalidade[];
  mensalidadesAtrasadas: Mensalidade[];
  totalAbertoCobravel: number;
  mensalidadesAutoCanceladas: Mensalidade[];
  exigeDecisaoFinanceira: boolean;
}



