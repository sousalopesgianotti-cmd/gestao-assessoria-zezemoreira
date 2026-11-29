export type StatusAtleta = 'ativo' | 'inativo' | 'trancado';

export type StatusMensalidade = 'pendente' | 'pago' | 'atrasado';

export type CategoriaDespesa = 
  | 'Equipamentos' 
  | 'Uniformes' 
  | 'Eventos / Competições' 
  | 'Staff / Treinadores' 
  | 'Taxas / Federação' 
  | 'Marketing' 
  | 'Operacional' 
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
  observacoes?: string;
  rg?: string;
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
  forma_pagamento?: string;
  observacoes?: string;
  created_at?: string;
}

export interface Despesa {
  id: string;
  descricao: string;
  categoria: CategoriaDespesa;
  valor: number;
  data_despesa: string; // YYYY-MM-DD
  comprovante_url?: string;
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

