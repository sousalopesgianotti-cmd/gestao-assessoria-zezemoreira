import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value || 0);
}

export function formatDate(dateString: string | undefined): string {
  if (!dateString) return '-';
  try {
    const [year, month, day] = dateString.split('T')[0].split('-');
    if (year && month && day) {
      return `${day}/${month}/${year}`;
    }
    return dateString;
  } catch {
    return dateString;
  }
}

export function formatCPF(cpf: string): string {
  const clean = cpf.replace(/\D/g, '');
  if (clean.length !== 11) return cpf;
  return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

export function formatPhone(phone: string): string {
  const clean = phone.replace(/\D/g, '');
  if (clean.length === 11) {
    return clean.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  }
  if (clean.length === 10) {
    return clean.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  }
  return phone;
}

import { PixConfig } from '@/types';

export const CHAVE_PIX_ASSESSORIA = "11 95304-7051"; // Chave Pix padrão do administrador
export const NOME_ASSESSORIA = "Assessoria Zezé Moreira";

export const FRASES_MOTIVACIONAIS_AGUAS_ABERTAS: string[] = [
  "O mar não conhece limites, e a sua determinação também não. A cada braçada, uma nova vitória!",
  "Nas águas abertas encontramos nossa verdadeira força: mente focada, coração forte e braçadas firmes.",
  "O oceano não se doma, se conquista com respeito, disciplina e muita dedicação a cada treino.",
  "Cada onda superada é um lembrete de que você é muito mais forte do que imagina. Avante nos mares!",
  "Navegar em águas abertas é desbravar os próprios limites. Orgulho em fazer parte deste time!",
  "A correnteza pode ser forte, mas a paixão e a constância de quem treina vencem qualquer maré.",
  "Na imensidão das águas abertas, cada respiração é um pacto com a superação pessoal.",
  "Não existem atalhos no mar aberto: apenas ritmo, resiliência e a vontade inabalável de chegar lá.",
  "A tranquilidade do nadador não vem da calmaria das águas, mas da confiança na sua preparação.",
  "A água salgada cura o cansaço e renova o espírito. Seja bem-vindo à elite das águas abertas!"
];

export function sortearFraseAguasAbertas(fraseAtual?: string): string {
  const disponiveis = fraseAtual
    ? FRASES_MOTIVACIONAIS_AGUAS_ABERTAS.filter(f => f !== fraseAtual)
    : FRASES_MOTIVACIONAIS_AGUAS_ABERTAS;
  const index = Math.floor(Math.random() * disponiveis.length);
  return disponiveis[index] || FRASES_MOTIVACIONAIS_AGUAS_ABERTAS[0];
}

export function buildWhatsAppMessage(
  tipo: 'prevencao_3d' | 'dia_vencimento' | 'atraso_2d' | 'recibo',
  dados: {
    nomeAtleta: string;
    valor: number;
    dataVencimento: string;
    chavePix?: string;
    pixConfig?: PixConfig;
  }
): string {
  const pixTexto = dados.pixConfig
    ? `🔑 *Chave Pix (${dados.pixConfig.tipo}):* ${dados.pixConfig.chave}\n👤 *Beneficiário:* ${dados.pixConfig.titular}`
    : `🔑 *Chave Pix:* ${dados.chavePix || CHAVE_PIX_ASSESSORIA}`;

  const valorFormatado = formatCurrency(dados.valor);
  const dataFormatada = formatDate(dados.dataVencimento);

  switch (tipo) {
    case 'prevencao_3d':
      return `Olá, ${dados.nomeAtleta}! Tudo bem? 🏃‍♂️🏊‍♂️\n\nPassando para lembrar que sua mensalidade da *${NOME_ASSESSORIA}* vence em 3 dias (*${dataFormatada}*), no valor de *${valorFormatado}*.\n\n${pixTexto}\n\nCaso já tenha efetuado o pagamento, por favor desconsidere este lembrete. Bons treinos!`;

    case 'dia_vencimento':
      return `Olá, ${dados.nomeAtleta}! Tudo bem? 🏃‍♂️\n\nLembramos que *hoje (${dataFormatada})* é a data de vencimento da sua mensalidade da *${NOME_ASSESSORIA}* no valor de *${valorFormatado}*.\n\n${pixTexto}\n\nAssim que realizar o pagamento, por gentileza nos envie o comprovante por aqui. Obrigado!`;

    case 'atraso_2d':
      return `Olá, ${dados.nomeAtleta}! Esperamos que esteja tudo bem. 🤝\n\nNotamos em nosso sistema que a mensalidade com vencimento em *${dataFormatada}* (*${valorFormatado}*) ainda consta como pendente.\n\n${pixTexto}\n\nSe já efetuou o pagamento, nos envie o comprovante para regularizarmos. Qualquer dúvida estamos à disposição!`;

    case 'recibo':
      return `Olá, ${dados.nomeAtleta}! ✅\n\nConfirmamos o recebimento da sua mensalidade da *${NOME_ASSESSORIA}* no valor de *${valorFormatado}*. O comprovante foi anexado ao seu histórico.\n\nMuito obrigado e ótimos treinos! 🚀`;
  }
}
