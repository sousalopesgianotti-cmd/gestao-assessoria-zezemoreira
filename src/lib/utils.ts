import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { PixConfig, Mensalidade, ItemVarredura, TreinoEvento, FaixaEtariaInfo, SexoAtleta, Atleta } from "@/types";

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

/**
 * Ordenação alfabética rigorosa (A-Z) para nomes em português brasileiro,
 * ignorando espaços extras e diferenças de acentuação/maiúsculas.
 */
export function compareNamesAlphabetically(nameA?: string, nameB?: string): number {
  const a = (nameA || '').trim();
  const b = (nameB || '').trim();
  return a.localeCompare(b, 'pt-BR', { sensitivity: 'base' });
}

const DIAS_VENCIMENTO_PADRAO = [5, 10, 15, 20, 25, 28, 30];

/**
 * Extrai o dia numérico (1..31) de uma string de data YYYY-MM-DD (ou ISO).
 */
export function extractDiaVencimento(dataVencimento?: string): number | null {
  if (!dataVencimento) return null;
  const datePart = dataVencimento.split('T')[0];
  const partes = datePart.split('-');
  if (partes.length !== 3) return null;
  const dia = parseInt(partes[2], 10);
  return !isNaN(dia) && dia >= 1 && dia <= 31 ? dia : null;
}

/**
 * Combina os dias padrão com quaisquer dias reais presentes nos registros,
 * retornando a lista única ordenada numericamente.
 */
export function buildVencimentoDiasOptions(diasEncontrados: Array<number | null | undefined>): number[] {
  const set = new Set<number>(DIAS_VENCIMENTO_PADRAO);
  diasEncontrados.forEach((dia) => {
    if (typeof dia === 'number' && !isNaN(dia) && dia >= 1 && dia <= 31) {
      set.add(dia);
    }
  });
  return Array.from(set).sort((a, b) => a - b);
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

/**
 * Calcula a diferença em dias corridos locais entre a data atual (00:00) e a data de vencimento.
 * 0 = vence hoje, > 0 = vence no futuro, < 0 = já venceu.
 */
export function getDiferencaDiasVencimento(
  dataVencimento?: string,
  dataReferencia: Date = new Date()
): number | null {
  if (!dataVencimento) return null;
  const [anoStr, mesStr, diaStr] = dataVencimento.split('T')[0].split('-');
  if (!anoStr || !mesStr || !diaStr) return null;
  const ano = Number(anoStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);
  if (isNaN(ano) || isNaN(mes) || isNaN(dia)) return null;

  const hoje = new Date(
    dataReferencia.getFullYear(),
    dataReferencia.getMonth(),
    dataReferencia.getDate()
  );
  const vencimento = new Date(ano, mes - 1, dia);
  return Math.round((vencimento.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Seleciona automaticamente o tipo de lembrete adequado conforme status e distância da data de vencimento.
 */
export function resolverTipoCobranca(
  mensalidade: Pick<Mensalidade, 'status' | 'data_vencimento'>,
  dataReferencia: Date = new Date()
): 'prevencao_3d' | 'dia_vencimento' | 'atraso_2d' {
  const diffDias = getDiferencaDiasVencimento(mensalidade.data_vencimento, dataReferencia);
  if (mensalidade.status === 'atrasado' || (diffDias !== null && diffDias < 0)) {
    return 'atraso_2d';
  }
  if (diffDias === 0) {
    return 'dia_vencimento';
  }
  return 'prevencao_3d';
}

export function buildWhatsAppMessage(
  tipo: 'prevencao_3d' | 'dia_vencimento' | 'atraso_2d' | 'recibo',
  dados: {
    nomeAtleta: string;
    valor: number;
    dataVencimento: string;
    chavePix?: string;
    pixConfig?: PixConfig;
    dataReferencia?: Date;
    mesReferencia?: number;
    anoReferencia?: number;
    dataPagamento?: string;
    formaPagamento?: string;
    temComprovante?: boolean;
    observacoes?: string;
  }
): string {
  const pixTexto = dados.pixConfig
    ? `▸ *Chave Pix (${dados.pixConfig.tipo}):* ${dados.pixConfig.chave}\n▸ *Beneficiário:* ${dados.pixConfig.titular}`
    : `▸ *Chave Pix:* ${dados.chavePix || CHAVE_PIX_ASSESSORIA}`;

  const valorFormatado = formatCurrency(dados.valor);
  const dataFormatada = formatDate(dados.dataVencimento);
  const diffDias = getDiferencaDiasVencimento(dados.dataVencimento, dados.dataReferencia);
  const instrucaoComprovante = 'Por gentileza, enviar o comprovante aqui nesse canal quando fizer, para atualização do sistema !';

  const msgAtraso = `Olá, ${dados.nomeAtleta}! Esperamos que esteja tudo bem.\n\nNotamos em nosso sistema que a mensalidade com vencimento em *${dataFormatada}* (*${valorFormatado}*) ainda consta como pendente.\n\n${pixTexto}\n\n${instrucaoComprovante} Qualquer dúvida estamos à disposição!`;
  const msgVenceHoje = `Olá, ${dados.nomeAtleta}! Tudo bem?\n\nLembramos que *hoje (${dataFormatada})* é a data de vencimento da sua mensalidade da *${NOME_ASSESSORIA}* no valor de *${valorFormatado}*.\n\n${pixTexto}\n\n${instrucaoComprovante} Obrigado!`;

  switch (tipo) {
    case 'prevencao_3d': {
      if (diffDias === 0) return msgVenceHoje;
      if (diffDias !== null && diffDias < 0) return msgAtraso;

      const prazoTexto =
        diffDias === 1
          ? `vence *amanhã (${dataFormatada})*`
          : diffDias !== null && diffDias > 1
            ? `vence em ${diffDias} dias (*${dataFormatada}*)`
            : `tem vencimento no dia *${dataFormatada}*`;

      return `Olá, ${dados.nomeAtleta}! Tudo bem?\n\nPassando para lembrar que sua mensalidade da *${NOME_ASSESSORIA}* ${prazoTexto}, no valor de *${valorFormatado}*.\n\n${pixTexto}\n\n${instrucaoComprovante}\n\nCaso já tenha efetuado o pagamento, por favor desconsidere este lembrete. Bons treinos!`;
    }

    case 'dia_vencimento': {
      // A palavra "hoje" só pode ser inserida se a data do vencimento for exatamente hoje (diffDias === 0)
      if (diffDias === 0) return msgVenceHoje;
      if (diffDias !== null && diffDias < 0) return msgAtraso;

      const referenciaData =
        diffDias === 1 ? `*amanhã (${dataFormatada})*` : `no dia *${dataFormatada}*`;

      return `Olá, ${dados.nomeAtleta}! Tudo bem?\n\nLembramos que ${referenciaData} é a data de vencimento da sua mensalidade da *${NOME_ASSESSORIA}* no valor de *${valorFormatado}*.\n\n${pixTexto}\n\n${instrucaoComprovante} Obrigado!`;
    }

    case 'atraso_2d':
      return msgAtraso;

    case 'recibo': {
      const refTexto =
        dados.mesReferencia && dados.anoReferencia
          ? `${String(dados.mesReferencia).padStart(2, '0')}/${dados.anoReferencia}`
          : dataFormatada;
      const dataPgtoFormatada = dados.dataPagamento ? formatDate(dados.dataPagamento) : formatDate(new Date().toISOString());
      const linhasDetalhes = [
        `▸ *Referência:* ${refTexto}`,
        `▸ *Valor Pago:* *${valorFormatado}*`,
        `▸ *Data do Pagamento:* ${dataPgtoFormatada}`,
        ...(dados.formaPagamento ? [`▸ *Forma de Pagamento:* ${dados.formaPagamento}`] : []),
        ...(dados.temComprovante ? [`▸ *Comprovante:* Registrado em nosso sistema`] : []),
        ...(dados.observacoes ? [`▸ *Observação:* ${dados.observacoes}`] : []),
      ];

      return `Olá, ${dados.nomeAtleta}!\n\nConfirmamos o recebimento da sua mensalidade da *${NOME_ASSESSORIA}*!\n\n${linhasDetalhes.join('\n')}\n\nMuito obrigado pela pontualidade e ótimos treinos!`;
    }
  }
}

/**
 * Filtra as mensalidades elegíveis para a Varredura da Régua (Decision D17):
 * - Vencimento nos próximos 3 dias corridos (0 a +3 dias)
 * - Vencimentos anteriores a hoje com status pendente/atrasado
 * - Ignora mensalidades pagas, isentas (valor <= 0) ou sem WhatsApp
 */
export function calcularItensVarreduraRegua(
  mensalidades: Mensalidade[],
  dataReferencia: Date = new Date()
): ItemVarredura[] {
  const elegiveis: ItemVarredura[] = [];

  for (const m of mensalidades) {
    if (m.status === 'pago') continue;
    if (m.valor <= 0) continue;
    if (!m.atleta_whatsapp || m.atleta_whatsapp.trim() === '') continue;

    const diffDias = getDiferencaDiasVencimento(m.data_vencimento, dataReferencia);
    if (diffDias === null) continue;

    if (diffDias < 0) {
      const diasAtraso = Math.abs(diffDias);
      elegiveis.push({
        mensalidade: m,
        tipoDisparo: 'atraso_2d',
        categoriaPrazo: 'atrasado',
        diasDiferenca: diffDias,
        descricaoPrazo: diasAtraso === 1 ? 'Venceu ontem' : `Atrasado há ${diasAtraso} dias`,
        selecionado: true,
      });
    } else if (diffDias === 0) {
      elegiveis.push({
        mensalidade: m,
        tipoDisparo: 'dia_vencimento',
        categoriaPrazo: 'hoje',
        diasDiferenca: 0,
        descricaoPrazo: 'Vence Hoje',
        selecionado: true,
      });
    } else if (diffDias >= 1 && diffDias <= 3) {
      elegiveis.push({
        mensalidade: m,
        tipoDisparo: 'prevencao_3d',
        categoriaPrazo: 'a_vencer',
        diasDiferenca: diffDias,
        descricaoPrazo: diffDias === 1 ? 'Vence amanhã' : `Vence em ${diffDias} dias`,
        selecionado: true,
      });
    }
  }

  // Ordena por urgência: primeiro os mais atrasados, depois hoje, depois os próximos
  return elegiveis.sort((a, b) => a.diasDiferenca - b.diasDiferenca);
}

const MESES_EXTENSO = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
];

export function formatDateTime(dateString: string | undefined): string {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const dia = String(d.getDate()).padStart(2, '0');
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const ano = d.getFullYear();
    const horas = String(d.getHours()).padStart(2, '0');
    const minutos = String(d.getMinutes()).padStart(2, '0');
    return `${dia}/${mes}/${ano} às ${horas}:${minutos}`;
  } catch {
    return dateString;
  }
}

export function formatDataExtensoPadrao(date: Date = new Date(), localidade: string = "São Bernardo do Campo - SP"): string {
  const dia = date.getDate();
  const mesExtenso = MESES_EXTENSO[date.getMonth()];
  const ano = date.getFullYear();
  return `${localidade}, ${dia} de ${mesExtenso} de ${ano}`;
}

export function buildWhatsAppTreinoMessage(treino: TreinoEvento): string {
  const [ano, mes, dia] = treino.data.split('-');
  const d = new Date(Number(ano), Number(mes) - 1, Number(dia));
  const diasSemana = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  const diaSemanaStr = diasSemana[d.getDay()];
  const dataFormatada = `${dia}/${mes}/${ano}`;

  const descValor = treino.descricao_valor?.trim();
  let precoLine = '';
  if (treino.valor_entrada > 0) {
    const valFormatado = `R$ ${treino.valor_entrada.toFixed(2).replace('.', ',')}`;
    precoLine = `\n💵 *Preço do Local:* ${valFormatado}${descValor ? ` (${descValor})` : ''}`;
  } else if (descValor) {
    precoLine = `\n💵 *Preço do Local:* ${descValor}`;
  }

  let listaConfirmados = '';
  if (treino.participantes.length > 0) {
    listaConfirmados = `\n\n👥 *ATLETAS CONFIRMADOS (${treino.participantes.length}):*\n` +
      treino.participantes.map((p, idx) => `✅ ${idx + 1}. ${p.nome}${p.is_convidado ? ' (Convidado)' : ''}`).join('\n');
  } else {
    listaConfirmados = '\n\n👥 *ATLETAS CONFIRMADOS:* Seja o primeiro a confirmar presença!';
  }

  const parceriaStr = treino.parceria ? `\n🤝 *Parceria:* ${treino.parceria}` : '';
  const mapsStr = treino.link_maps ? `\n🗺️ *Localização (GPS):* ${treino.link_maps}` : '';
  const obsStr = treino.observacoes ? `\n\n⚠️ *Orientações:* ${treino.observacoes}` : '';

  return `🌊 *ASSESSORIA ESPORTIVA ZEZÉ MOREIRA — TREINO OFICIAL* 🏊‍♂️

📍 *${treino.titulo.toUpperCase()}*${treino.subtitulo ? `\n_${treino.subtitulo}_` : ''}
📅 *Data:* ${diaSemanaStr}, ${dataFormatada}
⏰ *Horário:* ${treino.horario_inicio}${treino.horario_termino ? ` até ${treino.horario_termino}` : ''}
📍 *Local:* ${treino.local_nome}
🏠 *Endereço:* ${treino.endereco}${mapsStr}${parceriaStr}${precoLine}${listaConfirmados}${obsStr}

📲 *Confirme sua presença com a coordenação técnica!*
_Assessoria Esportiva Zezé Moreira • Desde 1990_`;
}

/**
 * Processa e comprime imagens tiradas no celular (Android/iOS) via canvas para evitar estouro
 * de armazenamento mantendo legibilidade do comprovante; PDFs até 2.5MB são lidos diretamente.
 */
export async function compactarComprovanteMobile(
  file: File
): Promise<{ url: string; nome: string }> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isImage = file.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);

  if (!isPdf && !isImage) {
    throw new Error('Formato não suportado. Envie uma imagem (JPG, PNG) ou arquivo PDF.');
  }

  if (isPdf) {
    if (file.size > 2.5 * 1024 * 1024) {
      throw new Error('O PDF excede 2,5 MB. Se preferir, envie uma captura de tela (imagem) do comprovante.');
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ url: reader.result as string, nome: file.name });
      reader.onerror = () => reject(new Error('Falha ao ler o arquivo PDF.'));
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível abrir a imagem selecionada.'));
    reader.onload = () => {
      const rawDataUrl = reader.result as string;
      const img = new window.Image();
      img.onerror = () => resolve({ url: rawDataUrl, nome: file.name });
      img.onload = () => {
        try {
          const maxDim = 1280;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({ url: rawDataUrl, nome: file.name });
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.78);
          resolve({ url: compressed, nome: file.name });
        } catch {
          resolve({ url: rawDataUrl, nome: file.name });
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * 13 Faixas Etárias oficiais (01 - 15 a 19 anos até 13 - 75 anos acima).
 */
export const FAIXAS_ETARIAS_OFICIAIS: FaixaEtariaInfo[] = [
  { codigo: '01', label: '15 a 19 anos', minIdade: 15, maxIdade: 19 },
  { codigo: '02', label: '20 a 24 anos', minIdade: 20, maxIdade: 24 },
  { codigo: '03', label: '25 a 29 anos', minIdade: 25, maxIdade: 29 },
  { codigo: '04', label: '30 a 34 anos', minIdade: 30, maxIdade: 34 },
  { codigo: '05', label: '35 a 39 anos', minIdade: 35, maxIdade: 39 },
  { codigo: '06', label: '40 a 44 anos', minIdade: 40, maxIdade: 44 },
  { codigo: '07', label: '45 a 49 anos', minIdade: 45, maxIdade: 49 },
  { codigo: '08', label: '50 a 54 anos', minIdade: 50, maxIdade: 54 },
  { codigo: '09', label: '55 a 59 anos', minIdade: 55, maxIdade: 59 },
  { codigo: '10', label: '60 a 64 anos', minIdade: 60, maxIdade: 64 },
  { codigo: '11', label: '65 a 69 anos', minIdade: 65, maxIdade: 69 },
  { codigo: '12', label: '70 a 74 anos', minIdade: 70, maxIdade: 74 },
  { codigo: '13', label: '75 anos acima', minIdade: 75, maxIdade: null },
];

export function extrairAnoNascimento(dataNascimento?: string): number | null {
  if (!dataNascimento) return null;
  const anoStr = dataNascimento.split('T')[0].split('-')[0];
  const ano = Number(anoStr);
  if (!ano || isNaN(ano) || ano < 1900 || ano > 2100) return null;
  return ano;
}

/**
 * Calcula a idade de referência pelo ano do aniversário (anoReferencia - anoNascimento),
 * garantindo transição automática de faixa etária desde janeiro do novo ano.
 */
export function calcularIdadeNoAno(
  dataNascimento?: string,
  anoReferencia: number = new Date().getFullYear()
): number | null {
  const anoNasc = extrairAnoNascimento(dataNascimento);
  if (anoNasc === null) return null;
  const idade = anoReferencia - anoNasc;
  return idade >= 0 ? idade : null;
}

export interface ResultadoFaixaEtaria {
  categoriaId: string; // '01'..'13' | 'abaixo_15' | 'sem_data'
  codigo: string;
  label: string;
  textoCompleto: string;
  idadeNoAno: number | null;
}

/**
 * Determina a Faixa Etária oficial pelo ano de aniversário (anoReferencia - anoNascimento).
 */
export function calcularFaixaEtaria(
  dataNascimento?: string,
  anoReferencia: number = new Date().getFullYear()
): ResultadoFaixaEtaria {
  const idadeNoAno = calcularIdadeNoAno(dataNascimento, anoReferencia);
  if (idadeNoAno === null) {
    return {
      categoriaId: 'sem_data',
      codigo: '',
      label: 'Aguardando data de nascimento',
      textoCompleto: 'Aguardando data de nascimento',
      idadeNoAno: null,
    };
  }

  if (idadeNoAno < 15) {
    return {
      categoriaId: 'abaixo_15',
      codigo: '00',
      label: 'Abaixo de 15 anos',
      textoCompleto: 'Abaixo de 15 anos',
      idadeNoAno,
    };
  }

  const faixa =
    FAIXAS_ETARIAS_OFICIAIS.find(
      (f) => idadeNoAno >= f.minIdade && (f.maxIdade === null || idadeNoAno <= f.maxIdade)
    ) || FAIXAS_ETARIAS_OFICIAIS[FAIXAS_ETARIAS_OFICIAIS.length - 1];

  return {
    categoriaId: faixa.codigo,
    codigo: faixa.codigo,
    label: faixa.label,
    textoCompleto: `${faixa.codigo} - ${faixa.label}`,
    idadeNoAno,
  };
}

export function formatarSexoAtleta(sexo?: SexoAtleta): string {
  if (sexo === 'masculino') return 'Masculino';
  if (sexo === 'feminino') return 'Feminino';
  return 'A confirmar';
}

const NOMES_MASCULINOS_SEGUROS = new Set([
  'adriano', 'alan', 'alberto', 'alessandro', 'alex', 'alexandre', 'anderson', 'andre', 'antonio',
  'arthur', 'artur', 'augusto', 'bernardo', 'bruno', 'caio', 'carlos', 'celso', 'cesar', 'claudio',
  'cristiano', 'daniel', 'danilo', 'davi', 'david', 'diego', 'diogo', 'dorivaldo', 'douglas',
  'edison', 'edson', 'eduardo', 'elias', 'emerson', 'enzo', 'eric', 'erico', 'evandro', 'everton',
  'fabiano', 'fabio', 'fabricio', 'felipe', 'fernando', 'filipe', 'flavio', 'francisco', 'gabriel',
  'gilberto', 'gilmar', 'giovani', 'guilherme', 'gustavo', 'heitor', 'henrique', 'hugo', 'igor',
  'isaac', 'ivan', 'jair', 'jefferson', 'joao', 'joaquim', 'jonatas', 'jonathan', 'jorge', 'jose',
  'juliano', 'julio', 'kleber', 'leandro', 'leonardo', 'lucas', 'lucca', 'luciano', 'luis', 'luiz',
  'marcelo', 'marcio', 'marco', 'marcos', 'mario', 'mateus', 'matheus', 'mauricio', 'mauro',
  'miguel', 'murilo', 'nathan', 'nelson', 'nicolas', 'nilton', 'otavio', 'paulo', 'pedro',
  'rafael', 'renan', 'renato', 'ricardo', 'roberto', 'robson', 'rodrigo', 'rogerio', 'romualdo',
  'ronaldo', 'rubens', 'samuel', 'sergio', 'silvio', 'thiago', 'tiago', 'vagner', 'valdir',
  'victor', 'vinicius', 'vitor', 'wagner', 'walter', 'wellington', 'wesley', 'william', 'wilson',
  'yuri',
]);

const NOMES_FEMININOS_SEGUROS = new Set([
  'adriana', 'alessandra', 'alice', 'aline', 'amanda', 'ana', 'andrea', 'andreia', 'angelica',
  'barbara', 'beatriz', 'bianca', 'bruna', 'camila', 'carina', 'carla', 'carolina', 'caroline',
  'catarina', 'celia', 'cintia', 'claudia', 'cristiana', 'cristiane', 'cristina', 'daiane',
  'daniela', 'daniele', 'dayane', 'debora', 'denise', 'edna', 'elaine', 'eliana', 'eliane',
  'elisangela', 'elizabeth', 'emanuelle', 'erica', 'fabiana', 'fernanda', 'flavia', 'gabriela',
  'gabrielle', 'giovana', 'giovanna', 'giselle', 'gisele', 'helena', 'ingrid', 'isabel',
  'isabela', 'isabella', 'isadora', 'jana', 'janaina', 'jaqueline', 'jessica', 'joana', 'julia',
  'juliana', 'karina', 'karine', 'katia', 'kelly', 'lara', 'larissa', 'laura', 'leticia',
  'lilian', 'liliane', 'livia', 'lorena', 'luana', 'luciana', 'luisa', 'luiza', 'marcela',
  'marcia', 'maria', 'mariana', 'marina', 'marlene', 'marta', 'mayara', 'melissa', 'michele',
  'michelle', 'milena', 'miriam', 'monica', 'natalia', 'nathalia', 'nicole', 'paloma', 'patricia',
  'paula', 'priscila', 'priscilla', 'rafaela', 'raquel', 'regina', 'renata', 'rita', 'roberta',
  'rosana', 'rosangela', 'sabrina', 'sandra', 'sara', 'sarah', 'silvana', 'simone', 'sofia',
  'sonia', 'stephany', 'stephanie', 'suelen', 'sueli', 'talita', 'tatiana', 'tatiane', 'thais',
  'valeria', 'vanessa', 'vera', 'veronica', 'vitoria', 'vivian', 'viviane', 'yasmin',
]);

/**
 * Classificação conservadora de sexo pelo primeiro nome (sem inventar quando houver dúvida).
 */
export function inferirSexoPorNome(nomeCompleto?: string): SexoAtleta {
  if (!nomeCompleto || !nomeCompleto.trim()) return 'a_confirmar';
  const primeiro = nomeCompleto
    .trim()
    .split(/\s+/)[0]
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');

  if (!primeiro) return 'a_confirmar';
  if (NOMES_MASCULINOS_SEGUROS.has(primeiro) && !NOMES_FEMININOS_SEGUROS.has(primeiro)) {
    return 'masculino';
  }
  if (NOMES_FEMININOS_SEGUROS.has(primeiro) && !NOMES_MASCULINOS_SEGUROS.has(primeiro)) {
    return 'feminino';
  }
  return 'a_confirmar';
}

/**
 * Verifica se a categoria da despesa corresponde a "Uso Pessoal" (normalizado).
 */
export function isCategoriaUsoPessoal(categoria?: string | null): boolean {
  return (categoria || '').trim().toLowerCase() === 'uso pessoal';
}

const MESES_NOMES_PT = [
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

export const MAX_MESES_ATLETA_FUTURO = 2;

export function formatarCompetenciaMesAno(mes: number, ano: number): string {
  return `${ano}-${String(mes).padStart(2, '0')}`;
}

export function isCompetenciaValida(valor?: string | null): valor is string {
  return Boolean(valor && /^\d{4}-(0[1-9]|1[0-2])$/.test(valor.trim()));
}

export function getCompetenciaAtual(baseDate: Date = new Date()): {
  mes: number;
  ano: number;
  competencia: string;
} {
  const mes = baseDate.getMonth() + 1;
  const ano = baseDate.getFullYear();
  return { mes, ano, competencia: formatarCompetenciaMesAno(mes, ano) };
}

export function adicionarMesesCompetencia(competenciaBase: string, deltaMeses: number): string {
  const [anoStr, mesStr] = competenciaBase.split('-');
  const totalMeses = Number(anoStr) * 12 + (Number(mesStr) - 1) + deltaMeses;
  const ano = Math.floor(totalMeses / 12);
  const mes = (totalMeses % 12) + 1;
  return formatarCompetenciaMesAno(mes, ano);
}

export function calcularDiferencaMesesCompetencia(compA: string, compB: string): number {
  const [anoA, mesA] = compA.split('-').map(Number);
  const [anoB, mesB] = compB.split('-').map(Number);
  return (anoB - anoA) * 12 + (mesB - mesA);
}

export function formatarRotuloCompetencia(
  competencia?: string | null,
  estilo: 'curto' | 'extenso' = 'curto'
): string {
  if (!isCompetenciaValida(competencia)) return '';
  const [anoStr, mesStr] = competencia.trim().split('-');
  const mes = Number(mesStr);
  if (estilo === 'extenso') {
    return `${MESES_NOMES_PT[mes - 1]} / ${anoStr}`;
  }
  return `${mesStr}/${anoStr}`;
}

/**
 * Normaliza e aplica o limite máximo de +2 meses à frente do mês atual quando aplicável.
 */
export function normalizarInicioCobrancaCompetencia(
  valor?: string | null,
  options?: { limitarMaximoFuturo?: boolean; baseDate?: Date }
): string | undefined {
  const limpo = (valor || '').trim();
  if (!isCompetenciaValida(limpo)) return undefined;

  if (options?.limitarMaximoFuturo) {
    const { competencia: compAtual } = getCompetenciaAtual(options.baseDate);
    if (limpo <= compAtual) {
      return undefined;
    }
    const compMax = adicionarMesesCompetencia(compAtual, MAX_MESES_ATLETA_FUTURO);
    return limpo > compMax ? compMax : limpo;
  }

  return limpo;
}

export interface OpcaoInicioCobrancaAtleta {
  valor: string;
  label: string;
  badge: string;
  mesesAFrente: number;
}

export function getOpcoesInicioCobrancaAtleta(
  baseDate: Date = new Date()
): OpcaoInicioCobrancaAtleta[] {
  const { competencia: compAtual } = getCompetenciaAtual(baseDate);
  const opcoes: OpcaoInicioCobrancaAtleta[] = [
    {
      valor: '',
      label: `${formatarRotuloCompetencia(compAtual, 'extenso')} (Imediato — mês atual)`,
      badge: 'Imediato',
      mesesAFrente: 0,
    },
  ];

  for (let delta = 1; delta <= MAX_MESES_ATLETA_FUTURO; delta++) {
    const comp = adicionarMesesCompetencia(compAtual, delta);
    const sufixo = delta === 1 ? '+1 mês' : `+${delta} meses (máximo)`;
    opcoes.push({
      valor: comp,
      label: `${formatarRotuloCompetencia(comp, 'extenso')} (${sufixo})`,
      badge: `+${delta} ${delta === 1 ? 'mês' : 'meses'}`,
      mesesAFrente: delta,
    });
  }

  return opcoes;
}

export function isAtletaEmCobrancaNaCompetencia(
  atleta: Pick<Atleta, 'inicio_cobranca_competencia'>,
  mes: number,
  ano: number
): boolean {
  const inicio = atleta.inicio_cobranca_competencia?.trim();
  if (!isCompetenciaValida(inicio)) return true;
  return formatarCompetenciaMesAno(mes, ano) >= inicio;
}

export type SituacaoInicioCobrancaAtleta =
  | 'imediato'
  | 'futuro'
  | 'inicia_neste_mes'
  | 'ja_iniciado';

export function classificarInicioCobrancaAtleta(
  atleta: Pick<Atleta, 'inicio_cobranca_competencia'>,
  baseDate: Date = new Date()
): {
  situacao: SituacaoInicioCobrancaAtleta;
  competencia: string | null;
  mesesRestantes: number;
  rotuloCurto: string;
  rotuloExtenso: string;
} {
  const inicio = atleta.inicio_cobranca_competencia?.trim();
  if (!isCompetenciaValida(inicio)) {
    return {
      situacao: 'imediato',
      competencia: null,
      mesesRestantes: 0,
      rotuloCurto: '',
      rotuloExtenso: '',
    };
  }

  const { competencia: compAtual } = getCompetenciaAtual(baseDate);
  const rotuloCurto = formatarRotuloCompetencia(inicio, 'curto');
  const rotuloExtenso = formatarRotuloCompetencia(inicio, 'extenso');
  const diff = calcularDiferencaMesesCompetencia(compAtual, inicio);

  if (diff > 0) {
    return {
      situacao: 'futuro',
      competencia: inicio,
      mesesRestantes: diff,
      rotuloCurto,
      rotuloExtenso,
    };
  }

  if (diff === 0) {
    return {
      situacao: 'inicia_neste_mes',
      competencia: inicio,
      mesesRestantes: 0,
      rotuloCurto,
      rotuloExtenso,
    };
  }

  return {
    situacao: 'ja_iniciado',
    competencia: inicio,
    mesesRestantes: 0,
    rotuloCurto,
    rotuloExtenso,
  };
}
