import { Atleta, Plano, Mensalidade, Despesa, DisparoWhatsApp, ResumoFinanceiroMes, PixConfig, Usuario, SessaoUsuario, TreinoEvento, FechamentoMesRegistro, MovimentoCaixinha, EstadoCaixaReserva, TipoMovimentoCaixinha, PastaFechamentoMes, AcaoMensalidadesExclusao, AtletaExcluidoRegistro, EstadoAtletasExcluidos, ResumoExclusaoAtleta, SexoAtleta } from '@/types';
import { INITIAL_PLANOS, INITIAL_ATLETAS, INITIAL_MENSALIDADES, INITIAL_DESPESAS, INITIAL_DISPAROS, INITIAL_TREINOS } from './mock-data';
import { supabase, isSupabaseConfigured } from './supabase';
import {
  compareNamesAlphabetically,
  formatarCompetenciaMesAno,
  inferirSexoPorNome,
  isAtletaEmCobrancaNaCompetencia,
  isCategoriaUsoPessoal,
  normalizarInicioCobrancaCompetencia,
} from './utils';
import {
  buildIdbMarker,
  dataUrlParaBlob,
  getCacheKeyDespesa,
  getCacheKeyMensalidade,
  hidratarAnexosIdbParaMemoria,
  isIdbMarker,
  obterAnexoEmMemoria,
  parseIdbMarker,
  registrarAnexoEmCache,
  removerAnexoDeCache,
} from './comprovantesCache';

export const DEFAULT_PIX_CONFIG: PixConfig = {
  tipo: 'Celular',
  chave: '11 95304-7051',
  titular: 'Assessoria Esportiva Zezé Moreira',
};

export const DEFAULT_ADMIN_USER: Usuario = {
  id: 'usr_admin_zeze_01',
  email: 'andre_lopes2003@yahoo.com.br',
  senha: 'Diplomata9864!',
  nome: 'André Gianotti',
  papel: 'admin',
  criado_em: '2026-11-28T00:00:00.000Z',
  atualizado_em: '2026-11-28T00:00:00.000Z',
};

const STORAGE_KEYS = {
  PLANOS: 'zeze_moreira_planos_v3',
  ATLETAS: 'zeze_moreira_atletas_v3',
  ATLETAS_EXCLUIDOS: 'zeze_moreira_atletas_excluidos_v1',
  ATLETAS_SEXO: 'zeze_moreira_atletas_sexo_v1',
  ATLETAS_INICIO_COBRANCA: 'zeze_moreira_atletas_inicio_cobranca_v1',
  MENSALIDADES: 'zeze_moreira_mensalidades_v3',
  MENSALIDADES_EXCLUIDAS: 'zeze_moreira_mensalidades_excluidas_v1',
  DESPESAS: 'zeze_moreira_despesas_v3',
  DESPESAS_EXCLUIDAS: 'zeze_moreira_despesas_excluidas_v1',
  DESPESAS_DETALHES: 'zeze_moreira_despesas_detalhes_v1',
  DISPAROS: 'zeze_moreira_disparos_v3',
  WHATSAPP_STATUS: 'zeze_moreira_whatsapp_status_v3',
  MAX_MATRICULA: 'zeze_moreira_max_matricula_v3',
  PIX_CONFIG: 'zeze_moreira_pix_config_v3',
  USUARIOS: 'zeze_moreira_usuarios_v3',
  SESSAO_PERSISTENTE: 'zeze_moreira_sessao_persistente_v3',
  SESSAO_TEMPORARIA: 'zeze_moreira_sessao_temporaria_v3',
  CREDENCIAIS_LEMBRADAS: 'zeze_moreira_credenciais_lembradas_v3',
  TREINOS: 'zeze_moreira_treinos_v1',
  FECHAMENTO_CAIXINHA: 'zeze_moreira_fechamento_caixinha_v1',
};

const MIN_DATA_URL_OFFLOAD_LEN = 512;

function getCacheKeyPorStorageKey(storageKey: string, itemId: string): string | null {
  if (storageKey === STORAGE_KEYS.DESPESAS) return getCacheKeyDespesa(itemId);
  if (storageKey === STORAGE_KEYS.MENSALIDADES) return getCacheKeyMensalidade(itemId);
  return null;
}

function prepararListaLeveLocalStorage<T>(key: string, value: T): T {
  if (
    (key !== STORAGE_KEYS.DESPESAS && key !== STORAGE_KEYS.MENSALIDADES) ||
    !Array.isArray(value)
  ) {
    return value;
  }

  let alterou = false;
  const leve = value.map((item: any) => {
    if (
      item?.id &&
      typeof item.comprovante_url === 'string' &&
      item.comprovante_url.startsWith('data:') &&
      item.comprovante_url.length > MIN_DATA_URL_OFFLOAD_LEN
    ) {
      const cacheKey = getCacheKeyPorStorageKey(key, item.id);
      if (cacheKey) {
        registrarAnexoEmCache(cacheKey, item.comprovante_url);
        alterou = true;
        return { ...item, comprovante_url: buildIdbMarker(cacheKey) };
      }
    }
    return item;
  });

  return (alterou ? leve : value) as unknown as T;
}

function reidratarListaDoLocalStorage<T>(key: string, value: T): T {
  if (
    (key !== STORAGE_KEYS.DESPESAS && key !== STORAGE_KEYS.MENSALIDADES) ||
    !Array.isArray(value)
  ) {
    return value;
  }

  let alterou = false;
  const hidratada = value.map((item: any) => {
    if (item?.id && isIdbMarker(item.comprovante_url)) {
      const cacheKey =
        parseIdbMarker(item.comprovante_url) || getCacheKeyPorStorageKey(key, item.id);
      if (cacheKey) {
        const cached = obterAnexoEmMemoria(cacheKey);
        if (cached) {
          alterou = true;
          return { ...item, comprovante_url: cached };
        }
      }
    }
    return item;
  });

  return (alterou ? hidratada : value) as unknown as T;
}

function descarregarAnexosAntigosNoLocalStorage(): boolean {
  if (typeof window === 'undefined') return false;
  let liberou = false;

  for (const key of [STORAGE_KEYS.DESPESAS, STORAGE_KEYS.MENSALIDADES]) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;

      const temPesado = parsed.some(
        (item: any) =>
          item?.id &&
          typeof item.comprovante_url === 'string' &&
          item.comprovante_url.startsWith('data:') &&
          item.comprovante_url.length > MIN_DATA_URL_OFFLOAD_LEN
      );
      if (!temPesado) continue;

      const leve = prepararListaLeveLocalStorage(key, parsed);
      localStorage.setItem(key, JSON.stringify(leve));
      liberou = true;
    } catch (err) {
      console.warn(`Falha ao compactar anexos antigos de ${key}:`, err);
    }
  }

  return liberou;
}

function isQuotaExceededError(error: any): boolean {
  return (
    error?.name === 'QuotaExceededError' ||
    error?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error?.code === 22 ||
    error?.code === 1014
  );
}

function resolverUrlParaNuvem(
  url?: string | null,
  fallbackCacheKey?: string
): string | null {
  if (!url) return null;
  if (isIdbMarker(url)) {
    const key = parseIdbMarker(url) || fallbackCacheKey;
    if (!key) return null;
    return obterAnexoEmMemoria(key) ?? null;
  }
  return url;
}

async function tentarUploadComprovanteSupabaseStorage(params: {
  pasta: 'despesas' | 'mensalidades';
  id: string;
  dataUrl?: string;
}): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase || !params.dataUrl?.startsWith('data:')) {
    return null;
  }
  const parsed = dataUrlParaBlob(params.dataUrl);
  if (!parsed) return null;

  const idLimpo = params.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const caminho = `${params.pasta}/${idLimpo}-${Date.now()}.${parsed.ext}`;

  try {
    const { error } = await supabase.storage
      .from('comprovantes')
      .upload(caminho, parsed.blob, {
        contentType: parsed.contentType,
        upsert: true,
      });

    if (error) {
      console.warn(
        'Upload direto no Supabase Storage indisponível (usando fallback seguro):',
        error.message
      );
      return null;
    }

    const { data } = supabase.storage.from('comprovantes').getPublicUrl(caminho);
    return data?.publicUrl || null;
  } catch (err) {
    console.warn('Falha ao enviar comprovante para o Supabase Storage:', err);
    return null;
  }
}

async function sincronizarMensalidadeComStorageSupabase(mensalidade: Mensalidade): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const sbClient = supabase;
  const copia = { ...mensalidade };

  try {
    if (copia.comprovante_url?.startsWith('data:')) {
      const storageUrl = await tentarUploadComprovanteSupabaseStorage({
        pasta: 'mensalidades',
        id: copia.id,
        dataUrl: copia.comprovante_url,
      });
      if (storageUrl) {
        copia.comprovante_url = storageUrl;
        const atuais = getStorageItem<Mensalidade[]>(STORAGE_KEYS.MENSALIDADES, INITIAL_MENSALIDADES);
        const atualizada = atuais.map((m) =>
          m.id === copia.id ? { ...m, comprovante_url: storageUrl } : m
        );
        setStorageItem(STORAGE_KEYS.MENSALIDADES, atualizada, true);
        removerAnexoDeCache(getCacheKeyMensalidade(copia.id));
      }
    }

    await sbClient
      .from('mensalidades')
      .upsert(serializarMensalidadeSupabase(copia), {
        onConflict: 'atleta_id,mes_referencia,ano_referencia',
      });
  } catch (error) {
    console.error('Erro ao sincronizar mensalidade no Supabase:', error);
  }
}

function getStorageItem<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    if (!item) return defaultValue;
    const parsed = JSON.parse(item) as T;
    return reidratarListaDoLocalStorage(key, parsed);
  } catch (error) {
    console.error(`Erro ao ler localStorage ${key}:`, error);
    return defaultValue;
  }
}

let isHydratingFromCloud = false;

function writeStorageIfChanged<T>(key: string, value: T): boolean {
  if (typeof window === 'undefined') return false;
  const payloadLeve = prepararListaLeveLocalStorage(key, value);
  const serialized = JSON.stringify(payloadLeve);
  try {
    if (localStorage.getItem(key) === serialized) {
      return false;
    }
    localStorage.setItem(key, serialized);
    return true;
  } catch (error: any) {
    if (isQuotaExceededError(error)) {
      descarregarAnexosAntigosNoLocalStorage();
      try {
        if (localStorage.getItem(key) === serialized) {
          return false;
        }
        localStorage.setItem(key, serialized);
        return true;
      } catch (retryErr) {
        console.error(`Erro ao sincronizar localStorage ${key} após limpeza:`, retryErr);
        return false;
      }
    }
    console.error(`Erro ao sincronizar localStorage ${key}:`, error);
    return false;
  }
}

function setStorageItem<T>(key: string, value: T, silent = false): boolean {
  if (typeof window === 'undefined') return false;
  const payloadLeve = prepararListaLeveLocalStorage(key, value);
  const serialized = JSON.stringify(payloadLeve);
  try {
    const existing = localStorage.getItem(key);
    if (existing === serialized) {
      return true; // Previne qualquer loop recursivo se o dado for idêntico
    }
    localStorage.setItem(key, serialized);
    if (!silent) {
      window.dispatchEvent(new Event('zeze_storage_updated'));
    }
    return true;
  } catch (error: any) {
    if (isQuotaExceededError(error)) {
      descarregarAnexosAntigosNoLocalStorage();
      try {
        localStorage.setItem(key, serialized);
        if (!silent) {
          window.dispatchEvent(new Event('zeze_storage_updated'));
        }
        return true;
      } catch (retryError: any) {
        console.error(`Erro ao salvar localStorage ${key} após limpeza:`, retryError);
        alert(
          'O espaço de armazenamento do navegador está cheio. Tente enviar um comprovante menor ou excluir anexos muito antigos.'
        );
        return false;
      }
    }
    console.error(`Erro ao salvar localStorage ${key}:`, error);
    return false;
  }
}

function getSessionStorageItem<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = sessionStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error(`Erro ao ler sessionStorage ${key}:`, error);
    return defaultValue;
  }
}

function setSessionStorageItem<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(value);
    const existing = sessionStorage.getItem(key);
    if (existing === serialized) {
      return;
    }
    sessionStorage.setItem(key, serialized);
    window.dispatchEvent(new Event('zeze_storage_updated'));
  } catch (error) {
    console.error(`Erro ao salvar sessionStorage ${key}:`, error);
  }
}


// Regra oficial da assessoria: faturamento e inadimplência válidos estritamente a partir de Dezembro/2026
function isCicloValidoCobranca(mes: number, ano: number): boolean {
  return ano > 2026 || (ano === 2026 && mes >= 12);
}

function getHojeLocalISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function pagamentoPertenceAoCaixaMes(m: Mensalidade, mes: number, ano: number): boolean {
  if (m.status !== 'pago') return false;
  if (!m.data_pagamento) {
    return m.mes_referencia === mes && m.ano_referencia === ano;
  }
  const dp = m.data_pagamento.trim();
  // Data pura YYYY-MM-DD ou meia-noite UTC gerada pelo input type="date"
  if (/^\d{4}-\d{2}-\d{2}$/.test(dp) || dp.endsWith('T00:00:00.000Z')) {
    const [yStr, mStr] = dp.split('-');
    return parseInt(yStr, 10) === ano && parseInt(mStr, 10) === mes;
  }
  // Timestamp com hora: converte para o fuso local do usuário
  const parsed = new Date(dp);
  if (!isNaN(parsed.getTime())) {
    return parsed.getFullYear() === ano && parsed.getMonth() + 1 === mes;
  }
  return m.mes_referencia === mes && m.ano_referencia === ano;
}

// Função auxiliar para higienizar duplicatas de despesas garantindo unicidade estrita
function sanitizarDespesasDuplicadas(despesas: Despesa[]): { lista: Despesa[]; alterou: boolean } {
  const mapa = new Map<string, Despesa>();
  let alterou = false;

  for (const d of despesas) {
    if (!d || !d.descricao) continue;
    let descNorm = d.descricao
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

    // Agrupa variações de teste ("Credito |Google Antigravity", "Crédito Google Antigravity App", etc.)
    if (descNorm.includes('googleantigravity')) {
      descNorm = 'creditogoogleantigravity';
    }

    const chave = `${descNorm}_${d.data_despesa}_${Number(d.valor).toFixed(2)}`;

    if (!mapa.has(chave)) {
      mapa.set(chave, { ...d });
    } else {
      alterou = true;
      const existente = mapa.get(chave)!;
      // Preserva o comprovante e a descrição detalhada se a duplicata possuir
      if (!existente.comprovante_url && d.comprovante_url) {
        existente.comprovante_url = d.comprovante_url;
        existente.comprovante_nome = d.comprovante_nome;
      }
      if (!existente.detalhes && d.detalhes) {
        existente.detalhes = d.detalhes;
      }
      // Se a descrição do outro registro for a oficial limpa, adota
      if (d.descricao.includes('Crédito Google Antigravity') && !d.descricao.includes('|') && !d.descricao.toLowerCase().includes('app')) {
        existente.descricao = 'Crédito Google Antigravity';
      }
    }
  }

  return { lista: Array.from(mapa.values()), alterou };
}

export function ordenarDespesasCronologicamente(
  despesas: Despesa[],
  direcao: 'desc' | 'asc' = 'desc'
): Despesa[] {
  const fator = direcao === 'desc' ? -1 : 1;
  return [...despesas].sort((a, b) => {
    const cmpData = (a.data_despesa || '').localeCompare(b.data_despesa || '');
    if (cmpData !== 0) return cmpData * fator;
    const cmpCriado = (a.created_at || '').localeCompare(b.created_at || '');
    if (cmpCriado !== 0) return cmpCriado * fator;
    return (a.id || '').localeCompare(b.id || '') * fator;
  });
}

export interface PublicacaoNuvemResultado {
  sucesso: boolean;
  mensagem: string;
  detalhes?: {
    planos: number;
    atletas: number;
    mensalidades: number;
    despesas: number;
    usuarios: number;
    treinos: number;
    pix: boolean;
  };
  erros?: string[];
}

function serializarPlanoSupabase(p: Plano) {
  return {
    id: p.id,
    nome: p.nome,
    descricao: p.descricao ?? null,
    valor_base: Number(p.valor_base ?? 0),
    created_at: p.created_at ?? new Date().toISOString(),
  };
}

function serializarAtletaSupabase(a: Atleta, fallbackMatricula: number) {
  return {
    id: a.id,
    matricula: a.matricula ?? fallbackMatricula,
    nome: a.nome,
    cpf: a.cpf ?? null,
    email: a.email ?? null,
    whatsapp: a.whatsapp || '',
    data_ingresso: a.data_ingresso || '2026-11-01',
    dia_vencimento: Math.min(Math.max(Number(a.dia_vencimento || 10), 1), 31),
    plano_id: a.plano_id || null,
    plano_nome: a.plano_nome ?? null,
    valor_mensalidade: Number(a.valor_mensalidade ?? 0),
    forma_pagamento_preferencial: a.forma_pagamento_preferencial || 'Pix',
    status: a.status || 'ativo',
    inicio_cobranca_competencia: a.inicio_cobranca_competencia || null,
    observacoes: a.observacoes ?? null,
    sexo: a.sexo || inferirSexoPorNome(a.nome),
    data_nascimento: a.data_nascimento ?? null,
    cidade: a.cidade ?? null,
    endereco: a.endereco ?? null,
    contato_emergencia_nome: a.contato_emergencia_nome ?? null,
    contato_emergencia_telefone: a.contato_emergencia_telefone ?? null,
    tipo_sanguineo: a.tipo_sanguineo ?? null,
    observacoes_medicas: a.observacoes_medicas ?? null,
    ficha_gerada_em: a.ficha_gerada_em ?? null,
    created_at: a.created_at ?? new Date().toISOString(),
  };
}

function normalizarSexoValor(valor: unknown): SexoAtleta | undefined {
  if (valor === 'masculino' || valor === 'feminino' || valor === 'a_confirmar') {
    return valor;
  }
  return undefined;
}

const atletasPendentesSexo = new Map<string, { sexo: SexoAtleta; salvoEm: number }>();
const atletasPendentesInicioCobranca = new Map<
  string,
  { competencia: string | null; salvoEm: number }
>();
const atletasPendentesUpsert = new Map<string, Atleta>();
const atletasProtegidosPosSave = new Map<string, { atleta: Atleta; salvoEm: number }>();

function limparAtletasProtegidosAntigos(agoraMs: number): void {
  atletasProtegidosPosSave.forEach((entry, id) => {
    if (agoraMs - entry.salvoEm > 20000) {
      atletasProtegidosPosSave.delete(id);
    }
  });
}

async function upsertAtletasComFallback(
  sbClient: NonNullable<typeof supabase>,
  registros: ReturnType<typeof serializarAtletaSupabase>[]
): Promise<{ error: any | null }> {
  const tentativas: Record<string, any>[][] = [
    registros,
    registros.map(({ inicio_cobranca_competencia: _i, ...rest }) => rest),
    registros.map(({ inicio_cobranca_competencia: _i, sexo: _s, ...rest }) => rest),
    registros.map(
      ({
        inicio_cobranca_competencia: _i,
        sexo: _s,
        data_nascimento: _dn,
        cidade: _c,
        endereco: _e,
        contato_emergencia_nome: _cen,
        contato_emergencia_telefone: _cet,
        tipo_sanguineo: _ts,
        observacoes_medicas: _om,
        ficha_gerada_em: _fg,
        plano_nome: _pn,
        ...basico
      }) => basico
    ),
  ];

  let ultimoErro: any = null;
  for (const lote of tentativas) {
    const { error } = await sbClient.from('atletas').upsert(lote, { onConflict: 'id' });
    if (!error) {
      return { error: null };
    }
    ultimoErro = error;
    const msg = String(error.message || '').toLowerCase();
    // Se não for erro de schema/coluna ausente, interrompe o loop de omissão de colunas
    if (!msg.includes('column') && !msg.includes('schema cache')) {
      break;
    }
  }

  return { error: ultimoErro };
}

async function persistirAtletaSexoEmConfig(
  sbClient: NonNullable<typeof supabase>,
  atletaId: string,
  sexo: SexoAtleta
): Promise<void> {
  try {
    const mapa = { ...getStorageItem<Record<string, SexoAtleta>>(STORAGE_KEYS.ATLETAS_SEXO, {}) };
    mapa[atletaId] = sexo;
    setStorageItem(STORAGE_KEYS.ATLETAS_SEXO, mapa);
    await sbClient.from('configuracoes').upsert(
      {
        chave: 'atletas_sexo_v1',
        valor: { itens: mapa, updated_at: new Date().toISOString() },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'chave' }
    );
  } catch (err) {
    console.warn('Falha ao sincronizar sexo auxiliar do atleta:', err);
  }
}

async function persistirAtletaInicioCobrancaEmConfig(
  sbClient: NonNullable<typeof supabase>,
  atletaId: string,
  competencia?: string
): Promise<void> {
  try {
    const mapa = {
      ...getStorageItem<Record<string, string>>(STORAGE_KEYS.ATLETAS_INICIO_COBRANCA, {}),
    };
    if (competencia) {
      mapa[atletaId] = competencia;
    } else {
      delete mapa[atletaId];
    }
    setStorageItem(STORAGE_KEYS.ATLETAS_INICIO_COBRANCA, mapa);
    await sbClient.from('configuracoes').upsert(
      {
        chave: 'atletas_inicio_cobranca_v1',
        valor: { itens: mapa, updated_at: new Date().toISOString() },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'chave' }
    );
  } catch (err) {
    console.warn('Falha ao sincronizar início de cobrança auxiliar do atleta:', err);
  }
}

async function persistirAtletaSupabase(
  updated: Atleta,
  fallbackMatricula: number
): Promise<{ synced: boolean; erro?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    atletasPendentesUpsert.delete(updated.id);
    atletasPendentesSexo.delete(updated.id);
    atletasPendentesInicioCobranca.delete(updated.id);
    return { synced: true };
  }
  const sbClient = supabase;
  let atletaAtual = updated;
  try {
    await persistirAtletaInicioCobrancaEmConfig(
      sbClient,
      atletaAtual.id,
      atletaAtual.inicio_cobranca_competencia
    );

    const payload = serializarAtletaSupabase(atletaAtual, fallbackMatricula);
    let { error } = await upsertAtletasComFallback(sbClient, [payload]);

    if (
      error &&
      String(error.message || '').toLowerCase().includes('matricula')
    ) {
      const { data: maxRow } = await sbClient
        .from('atletas')
        .select('matricula')
        .order('matricula', { ascending: false })
        .limit(1)
        .maybeSingle();
      const maxRemoto = Number(maxRow?.matricula || fallbackMatricula || 37);
      const novaMat = Math.max(maxRemoto, fallbackMatricula) + 1;
      atletaAtual = { ...atletaAtual, matricula: novaMat };
      setStorageItem(STORAGE_KEYS.MAX_MATRICULA, novaMat, true);
      const lista = getStorageItem<Atleta[]>(STORAGE_KEYS.ATLETAS, []);
      const idx = lista.findIndex((a) => a.id === atletaAtual.id);
      if (idx >= 0) {
        lista[idx] = { ...lista[idx], matricula: novaMat };
        setStorageItem(STORAGE_KEYS.ATLETAS, lista, true);
      }
      ({ error } = await upsertAtletasComFallback(sbClient, [
        serializarAtletaSupabase(atletaAtual, novaMat),
      ]));
    }

    if (atletaAtual.sexo) {
      await persistirAtletaSexoEmConfig(sbClient, atletaAtual.id, atletaAtual.sexo);
    }

    if (error) {
      console.error('Erro ao sincronizar atleta no Supabase:', error);
      return {
        synced: false,
        erro: `Atleta salvo neste navegador, mas falhou ao enviar para a nuvem: ${error.message}`,
      };
    }

    return { synced: true };
  } catch (err: any) {
    console.error('Erro inesperado ao sincronizar atleta no Supabase:', err);
    return {
      synced: false,
      erro: err?.message || 'Falha de rede ao sincronizar atleta na nuvem.',
    };
  } finally {
    const agoraMs = Date.now();
    atletasPendentesUpsert.delete(atletaAtual.id);
    atletasProtegidosPosSave.set(atletaAtual.id, {
      atleta: atletaAtual,
      salvoEm: agoraMs,
    });
    limparAtletasProtegidosAntigos(agoraMs);

    const entry = atletasPendentesSexo.get(atletaAtual.id);
    if (entry && agoraMs - entry.salvoEm > 15000) {
      atletasPendentesSexo.delete(atletaAtual.id);
    }
    const entryInicio = atletasPendentesInicioCobranca.get(atletaAtual.id);
    if (entryInicio && agoraMs - entryInicio.salvoEm > 15000) {
      atletasPendentesInicioCobranca.delete(atletaAtual.id);
    }
  }
}

function serializarMensalidadeSupabase(m: Mensalidade) {
  return {
    id: m.id,
    atleta_id: m.atleta_id,
    atleta_nome: m.atleta_nome ?? null,
    atleta_whatsapp: m.atleta_whatsapp ?? null,
    mes_referencia: m.mes_referencia,
    ano_referencia: m.ano_referencia,
    valor: Number(m.valor ?? 0),
    data_vencimento: m.data_vencimento,
    status: m.status || 'pendente',
    data_pagamento: m.data_pagamento ?? null,
    forma_pagamento: m.forma_pagamento ?? 'Pix',
    comprovante_url: resolverUrlParaNuvem(m.comprovante_url, getCacheKeyMensalidade(m.id)),
    comprovante_nome: m.comprovante_nome ?? null,
    comprovante_enviado_por_atleta: Boolean(m.comprovante_enviado_por_atleta),
    comprovante_enviado_em: m.comprovante_enviado_em ?? null,
    observacoes: m.observacoes ?? null,
    created_at: m.created_at ?? new Date().toISOString(),
  };
}

function serializarDespesaSupabase(d: Despesa) {
  return {
    id: d.id,
    descricao: d.descricao,
    detalhes: d.detalhes?.trim() || null,
    categoria: d.categoria,
    valor: Number(d.valor ?? 0),
    data_despesa: d.data_despesa,
    comprovante_url: resolverUrlParaNuvem(d.comprovante_url, getCacheKeyDespesa(d.id)),
    comprovante_nome: d.comprovante_nome ?? null,
    created_at: d.created_at ?? new Date().toISOString(),
  };
}

function serializarUsuarioSupabase(u: Usuario) {
  return {
    id: u.id,
    email: u.email,
    senha: u.senha,
    nome: u.nome,
    papel: u.papel,
    atleta_id: u.atleta_id ?? null,
    matricula_atleta: u.matricula_atleta ?? null,
    avatar_url: u.avatar_url ?? null,
    criado_em: u.criado_em ?? new Date().toISOString(),
    atualizado_em: u.atualizado_em ?? new Date().toISOString(),
  };
}

export interface PessoaTreinoRef {
  atleta_id?: string;
  nome: string;
  whatsapp?: string;
}

export function normalizarTextoComparacao(valor?: string | null): string {
  return (valor || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function normalizarTelefoneComparacao(valor?: string | null): string {
  const digits = (valor || '').replace(/\D/g, '');
  if (digits.length >= 12 && digits.startsWith('55')) {
    return digits.slice(2);
  }
  return digits;
}

export function correspondePessoaTreino(
  pessoa: PessoaTreinoRef,
  atleta: Pick<Atleta, 'id' | 'nome' | 'whatsapp'>
): boolean {
  if (pessoa.atleta_id) {
    if (pessoa.atleta_id === atleta.id) return true;
    const nomePessoa = normalizarTextoComparacao(pessoa.nome);
    const nomeAtleta = normalizarTextoComparacao(atleta.nome);
    return Boolean(nomePessoa && nomeAtleta && nomePessoa === nomeAtleta);
  }
  const nomePessoa = normalizarTextoComparacao(pessoa.nome);
  const nomeAtleta = normalizarTextoComparacao(atleta.nome);
  if (nomePessoa && nomeAtleta && nomePessoa === nomeAtleta) return true;
  const whatsPessoa = normalizarTelefoneComparacao(pessoa.whatsapp);
  const whatsAtleta = normalizarTelefoneComparacao(atleta.whatsapp);
  return Boolean(whatsPessoa.length >= 8 && whatsAtleta.length >= 8 && whatsPessoa === whatsAtleta);
}

const filasPresencaPorTreino = new Map<string, Promise<void>>();
const pendenciasPresencaPorTreino = new Map<string, number>();

function aplicarAlteracaoPresencaTreino(
  treino: TreinoEvento,
  atleta: Atleta,
  status: 'confirmado' | 'nao_vou' | null,
  agora: string
): TreinoEvento {
  const jaConfirmado = (treino.participantes || []).find((p) =>
    correspondePessoaTreino(p, atleta)
  );
  const participantes = (treino.participantes || []).filter(
    (p) => !correspondePessoaTreino(p, atleta)
  );
  const ausencias = (treino.ausencias || []).filter(
    (a) => !correspondePessoaTreino(a, atleta)
  );

  if (status === 'confirmado') {
    participantes.push({
      atleta_id: atleta.id,
      nome: atleta.nome,
      whatsapp: atleta.whatsapp,
      is_convidado: false,
      entrada_paga: jaConfirmado ? jaConfirmado.entrada_paga : treino.valor_entrada === 0,
      data_confirmacao: jaConfirmado?.data_confirmacao || agora,
    });
  } else if (status === 'nao_vou') {
    ausencias.push({
      atleta_id: atleta.id,
      nome: atleta.nome,
      whatsapp: atleta.whatsapp,
      data_resposta: agora,
    });
  }

  return {
    ...treino,
    participantes,
    ausencias,
    atualizado_em: agora,
  };
}

function enfileirarMutacaoPresencaSupabase(
  treinoId: string,
  atleta: Atleta,
  status: 'confirmado' | 'nao_vou' | null,
  agora: string,
  fallbackTreino: TreinoEvento
): void {
  if (!isSupabaseConfigured || !supabase) return;
  const sb = supabase;

  pendenciasPresencaPorTreino.set(
    treinoId,
    (pendenciasPresencaPorTreino.get(treinoId) || 0) + 1
  );

  const anterior = filasPresencaPorTreino.get(treinoId) || Promise.resolve();
  const proxima = anterior
    .catch(() => {})
    .then(async () => {
      let treinoMescladoFinal: TreinoEvento | null = null;
      try {
        const { data: remoto, error: readErr } = await sb
          .from('treinos')
          .select('*')
          .eq('id', treinoId)
          .maybeSingle();

        if (readErr) {
          console.warn('Falha ao ler treino atualizado no Supabase; enviando estado local:', readErr);
        }

        const baseTreino: TreinoEvento =
          !readErr && remoto ? (remoto as TreinoEvento) : fallbackTreino;

        const treinoMesclado = aplicarAlteracaoPresencaTreino(baseTreino, atleta, status, agora);

        const { error: upsertErr } = await sb
          .from('treinos')
          .upsert(serializarTreinoSupabase(treinoMesclado), { onConflict: 'id' });

        if (upsertErr) {
          console.warn('Falha ao persistir presença mesclada no Supabase:', upsertErr);
        } else {
          treinoMescladoFinal = treinoMesclado;
        }
      } catch (err) {
        console.warn('Erro ao sincronizar presença individual no Supabase:', err);
      } finally {
        const pendentesRestantes = Math.max(0, (pendenciasPresencaPorTreino.get(treinoId) || 1) - 1);
        if (pendentesRestantes === 0) {
          pendenciasPresencaPorTreino.delete(treinoId);
          if (treinoMescladoFinal) {
            const listaLocal = getStorageItem<TreinoEvento[]>(STORAGE_KEYS.TREINOS, INITIAL_TREINOS);
            const atualizados = listaLocal.map((t) =>
              t.id === treinoId ? treinoMescladoFinal! : t
            );
            if (
              writeStorageIfChanged(STORAGE_KEYS.TREINOS, atualizados) &&
              typeof window !== 'undefined'
            ) {
              window.dispatchEvent(new Event('zeze_storage_updated'));
            }
          }
        } else {
          pendenciasPresencaPorTreino.set(treinoId, pendentesRestantes);
        }
      }
    });

  filasPresencaPorTreino.set(treinoId, proxima);
}

function serializarTreinoSupabase(t: TreinoEvento) {
  return {
    id: t.id,
    titulo: t.titulo,
    subtitulo: t.subtitulo ?? null,
    categoria: t.categoria,
    data: t.data,
    horario_inicio: t.horario_inicio,
    horario_termino: t.horario_termino ?? null,
    local_nome: t.local_nome,
    endereco: t.endereco,
    link_maps: t.link_maps ?? null,
    valor_entrada: Number(t.valor_entrada ?? 0),
    descricao_valor: t.descricao_valor ?? null,
    banner_url: t.banner_url ?? null,
    parceria: t.parceria ?? null,
    observacoes: t.observacoes ?? null,
    vagas_limite: t.vagas_limite ?? null,
    participantes: t.participantes || [],
    ausencias: t.ausencias || [],
    status: t.status || 'agendado',
    criado_em: t.criado_em ?? new Date().toISOString(),
    atualizado_em: t.atualizado_em ?? new Date().toISOString(),
  };
}

const despesasPendentesUpsert = new Map<string, Despesa>();
const despesasProtegidasPosSave = new Map<string, { despesa: Despesa; salvoEm: number }>();
const despesasPendentesDelete = new Set<string>();
const atletasPendentesDelete = new Set<string>();
const mensalidadesPendentesDelete = new Set<string>();
const mensalidadesBaixaCanceladaLocal = new Set<string>();
let fechamentoCaixinhaPendente = false;
let fechamentoCaixinhaProtegidoAteMs = 0;
let atletasExcluidosPendente = false;
let atletasExcluidosProtegidoAteMs = 0;

const ESTADO_CAIXA_RESERVA_PADRAO: EstadoCaixaReserva = {
  fechamentos: [],
  movimentos_caixinha: [],
  updated_at: '2026-01-01T00:00:00.000Z',
};

const ESTADO_ATLETAS_EXCLUIDOS_PADRAO: EstadoAtletasExcluidos = {
  registros: [],
  updated_at: '2026-01-01T00:00:00.000Z',
};

function normalizarEstadoAtletasExcluidos(raw: any): EstadoAtletasExcluidos {
  if (!raw || !Array.isArray(raw.registros)) {
    return { ...ESTADO_ATLETAS_EXCLUIDOS_PADRAO };
  }
  const mapa = new Map<string, AtletaExcluidoRegistro>();
  for (const item of raw.registros) {
    if (!item || !item.id) continue;
    mapa.set(item.id, {
      ...item,
      mensalidades_canceladas_ids: Array.isArray(item.mensalidades_canceladas_ids)
        ? Array.from(new Set(item.mensalidades_canceladas_ids.filter(Boolean)))
        : [],
    });
  }
  return {
    registros: Array.from(mapa.values()),
    updated_at: typeof raw.updated_at === 'string' ? raw.updated_at : ESTADO_ATLETAS_EXCLUIDOS_PADRAO.updated_at,
  };
}

function isAtletaNoTombstone(
  atleta: Pick<Atleta, 'id' | 'matricula'>,
  registros: AtletaExcluidoRegistro[]
): boolean {
  return registros.some(
    (reg) =>
      reg.id === atleta.id ||
      (reg.matricula != null &&
        atleta.matricula != null &&
        Number(reg.matricula) === Number(atleta.matricula))
  );
}

function mesclarEstadosAtletasExcluidos(
  local: EstadoAtletasExcluidos,
  remoto: EstadoAtletasExcluidos
): EstadoAtletasExcluidos {
  const mapa = new Map<string, AtletaExcluidoRegistro>();
  const inserir = (reg: AtletaExcluidoRegistro) => {
    const existente = mapa.get(reg.id);
    if (!existente) {
      mapa.set(reg.id, {
        ...reg,
        mensalidades_canceladas_ids: Array.from(new Set(reg.mensalidades_canceladas_ids || [])),
      });
      return;
    }
    const canceladasUniao = Array.from(
      new Set([
        ...(existente.mensalidades_canceladas_ids || []),
        ...(reg.mensalidades_canceladas_ids || []),
      ])
    );
    const maisRecente =
      reg.excluido_em && (!existente.excluido_em || reg.excluido_em >= existente.excluido_em)
        ? { ...existente, ...reg }
        : { ...reg, ...existente };
    mapa.set(reg.id, {
      ...maisRecente,
      mensalidades_canceladas_ids: canceladasUniao,
    });
  };

  remoto.registros.forEach(inserir);
  local.registros.forEach(inserir);

  const updated_at =
    local.updated_at >= remoto.updated_at ? local.updated_at : remoto.updated_at;

  return {
    registros: Array.from(mapa.values()),
    updated_at,
  };
}

function coletarMensalidadesCanceladasIds(estadoExcluidos: EstadoAtletasExcluidos): Set<string> {
  const set = new Set<string>(getStorageItem<string[]>(STORAGE_KEYS.MENSALIDADES_EXCLUIDAS, []));
  estadoExcluidos.registros.forEach((reg) => {
    (reg.mensalidades_canceladas_ids || []).forEach((id) => {
      if (id) set.add(id);
    });
  });
  mensalidadesPendentesDelete.forEach((id) => set.add(id));
  return set;
}

async function persistirEstadoAtletasExcluidosSupabase(
  estado: EstadoAtletasExcluidos
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) {
    atletasExcluidosPendente = false;
    return true;
  }
  try {
    const { error } = await supabase.from('configuracoes').upsert(
      {
        chave: 'atletas_excluidos_v1',
        valor: estado,
        updated_at: estado.updated_at,
      },
      { onConflict: 'chave' }
    );
    if (error) {
      console.warn('Falha ao sincronizar atletas excluídos no Supabase:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Erro de rede ao sincronizar atletas excluídos:', err);
    return false;
  } finally {
    atletasExcluidosPendente = false;
    atletasExcluidosProtegidoAteMs = Date.now() + 15000;
  }
}

async function persistirEstadoCaixaReservaSupabase(estado: EstadoCaixaReserva): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) {
    fechamentoCaixinhaPendente = false;
    return true;
  }
  try {
    const { error } = await supabase.from('configuracoes').upsert(
      {
        chave: 'fechamento_caixinha_v1',
        valor: estado,
        updated_at: estado.updated_at,
      },
      { onConflict: 'chave' }
    );
    if (error) {
      console.warn('Falha ao sincronizar fechamento/caixinha no Supabase:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Erro de rede ao sincronizar fechamento/caixinha:', err);
    return false;
  } finally {
    fechamentoCaixinhaPendente = false;
    fechamentoCaixinhaProtegidoAteMs = Date.now() + 15000;
  }
}

function limparDespesasProtegidasAntigas(agoraMs: number): void {
  despesasProtegidasPosSave.forEach((entry, id) => {
    if (agoraMs - entry.salvoEm > 20000) {
      despesasProtegidasPosSave.delete(id);
    }
  });
}

async function persistirDetalheDespesaEmConfig(
  sbClient: NonNullable<typeof supabase>,
  despesaId: string,
  detalhes?: string
): Promise<void> {
  try {
    const mapa = { ...getStorageItem<Record<string, string>>(STORAGE_KEYS.DESPESAS_DETALHES, {}) };
    const textoLimpo = detalhes?.trim() || '';
    if (textoLimpo) {
      mapa[despesaId] = textoLimpo;
    } else {
      delete mapa[despesaId];
    }
    setStorageItem(STORAGE_KEYS.DESPESAS_DETALHES, mapa);
    await sbClient.from('configuracoes').upsert(
      {
        chave: 'despesas_detalhes_v1',
        valor: { itens: mapa, updated_at: new Date().toISOString() },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'chave' }
    );
  } catch (err) {
    console.warn('Falha ao sincronizar descrição auxiliar da despesa:', err);
  }
}

async function persistirDespesaSupabase(
  updated: Despesa
): Promise<{ synced: boolean; erro?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    despesasPendentesUpsert.delete(updated.id);
    return { synced: true };
  }

  const sbClient = supabase;
  try {
    const payloadCompleto = serializarDespesaSupabase(updated);
    const { error } = await sbClient.from('despesas').upsert(payloadCompleto, { onConflict: 'id' });
    if (!error) {
      return { synced: true };
    }

    console.warn('Tentando fallback no upsert de despesa no Supabase:', error.message);
    await persistirDetalheDespesaEmConfig(sbClient, updated.id, updated.detalhes);

    const { detalhes: _omittedDetalhes, ...semDetalhes } = payloadCompleto;
    const { error: err1b } = await sbClient.from('despesas').upsert(semDetalhes, { onConflict: 'id' });
    if (!err1b) {
      return { synced: true };
    }

    const { comprovante_nome: _omittedNome, ...semNome } = semDetalhes;
    const { error: err2 } = await sbClient.from('despesas').upsert(semNome, { onConflict: 'id' });
    if (!err2) {
      return { synced: true };
    }

    const { comprovante_url: _omittedUrl, ...dadosBasicos } = semNome;
    const { error: err3 } = await sbClient.from('despesas').upsert(dadosBasicos, { onConflict: 'id' });
    if (!err3) {
      return {
        synced: true,
        erro: 'Despesa salva na nuvem, mas o anexo excedeu o limite e ficou apenas neste navegador.',
      };
    }

    console.error('Erro ao salvar despesa no Supabase:', err3);
    return {
      synced: false,
      erro: 'Salva neste navegador, mas falhou ao enviar para a nuvem. Verifique a conexão.',
    };
  } catch (err: any) {
    console.error('Erro inesperado ao salvar despesa no Supabase:', err);
    return {
      synced: false,
      erro: 'Salva neste navegador, mas houve falha de rede ao sincronizar com a nuvem.',
    };
  } finally {
    despesasPendentesUpsert.delete(updated.id);
    despesasProtegidasPosSave.set(updated.id, {
      despesa: updated,
      salvoEm: Date.now(),
    });
    limparDespesasProtegidasAntigas(Date.now());
  }
}

export const DataService = {
  async inicializarAnexosLocais(): Promise<boolean> {
    const liberou = descarregarAnexosAntigosNoLocalStorage();
    const hidratados = await hidratarAnexosIdbParaMemoria();
    if ((liberou || hidratados > 0) && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('zeze_storage_updated'));
      return true;
    }
    return false;
  },

  isSupabaseConnected(): boolean {
    return Boolean(isSupabaseConfigured && supabase);
  },

  // --- SINCRONIZAÇÃO EM NUVEM (SUPABASE) ---
  async sincronizarComSupabase(): Promise<boolean> {
    if (!isSupabaseConfigured || !supabase) return false;
    isHydratingFromCloud = true;
    const inicioSyncMs = Date.now();
    try {
      const [resAtletas, resPlanos, resMensalidades, resDespesas] = await Promise.all([
        supabase.from('atletas').select('*').order('matricula', { ascending: true }),
        supabase.from('planos').select('*'),
        supabase.from('mensalidades').select('*'),
        supabase.from('despesas').select('*')
      ]);

      // Lê configurações globais (pix_config e marcador de base publicada)
      let configRows: any[] = [];
      try {
        const resConfig = await supabase.from('configuracoes').select('*');
        if (resConfig.data) {
          configRows = resConfig.data;
        }
      } catch {
        // Tabela configuracoes pode não estar criada ainda em bancos antigos
      }

      const temBaseLocal =
        typeof window !== 'undefined' &&
        (localStorage.getItem(STORAGE_KEYS.ATLETAS) !== null ||
          localStorage.getItem(STORAGE_KEYS.MENSALIDADES) !== null ||
          localStorage.getItem(STORAGE_KEYS.PIX_CONFIG) !== null);
      const nuvemJaPublicada = configRows.some((c: any) => c.chave === 'base_publicada_em');

      // Protege dados já existentes no navegador do Admin antes da 1ª publicação oficial na nuvem
      if (temBaseLocal && !nuvemJaPublicada) {
        return false;
      }

      let alterou = false;

      const rowPix = configRows.find((c: any) => c.chave === 'pix_config');
      if (rowPix?.valor && rowPix.valor.chave && rowPix.valor.titular) {
        if (writeStorageIfChanged(STORAGE_KEYS.PIX_CONFIG, rowPix.valor as PixConfig)) {
          alterou = true;
        }
      }

      const rowFechamento = configRows.find((c: any) => c.chave === 'fechamento_caixinha_v1');
      if (
        rowFechamento?.valor &&
        !fechamentoCaixinhaPendente &&
        Date.now() > fechamentoCaixinhaProtegidoAteMs
      ) {
        const remotoCaixa = rowFechamento.valor as EstadoCaixaReserva;
        const localCaixa = getStorageItem<EstadoCaixaReserva>(
          STORAGE_KEYS.FECHAMENTO_CAIXINHA,
          ESTADO_CAIXA_RESERVA_PADRAO
        );
        const remotoMaisNovo =
          !localCaixa.updated_at ||
          (remotoCaixa.updated_at && remotoCaixa.updated_at > localCaixa.updated_at);
        if (remotoMaisNovo && writeStorageIfChanged(STORAGE_KEYS.FECHAMENTO_CAIXINHA, remotoCaixa)) {
          alterou = true;
        }
      }

      // Merge monotônico de atletas excluídos (nunca desfaz exclusão local ou remota)
      const localExcluidos = this.getAtletasExcluidos();
      const rowAtletasExcluidos = configRows.find((c: any) => c.chave === 'atletas_excluidos_v1');
      const remotoExcluidos = normalizarEstadoAtletasExcluidos(rowAtletasExcluidos?.valor);
      const excluidosMesclados = mesclarEstadosAtletasExcluidos(localExcluidos, remotoExcluidos);
      const jaTinhaTombstoneLocal =
        typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEYS.ATLETAS_EXCLUIDOS) !== null;
      if (
        (excluidosMesclados.registros.length > 0 || jaTinhaTombstoneLocal) &&
        writeStorageIfChanged(STORAGE_KEYS.ATLETAS_EXCLUIDOS, excluidosMesclados)
      ) {
        alterou = true;
      }
      if (
        excluidosMesclados.registros.length > remotoExcluidos.registros.length &&
        !atletasExcluidosPendente &&
        Date.now() > atletasExcluidosProtegidoAteMs
      ) {
        void persistirEstadoAtletasExcluidosSupabase({
          ...excluidosMesclados,
          updated_at: new Date().toISOString(),
        });
      }

      const mensalidadesCanceladasSet = coletarMensalidadesCanceladasIds(excluidosMesclados);
      if (mensalidadesCanceladasSet.size > 0) {
        writeStorageIfChanged(
          STORAGE_KEYS.MENSALIDADES_EXCLUIDAS,
          Array.from(mensalidadesCanceladasSet)
        );
      }

      if (!resAtletas.error && resAtletas.data && resAtletas.data.length > 0) {
        const rowSexoAtletas = configRows.find((c: any) => c.chave === 'atletas_sexo_v1');
        const sexoRemoto: Record<string, SexoAtleta> =
          (rowSexoAtletas?.valor?.itens as Record<string, SexoAtleta>) || {};
        const sexoLocalMapa = getStorageItem<Record<string, SexoAtleta>>(STORAGE_KEYS.ATLETAS_SEXO, {});

        const rowInicioCobranca = configRows.find(
          (c: any) => c.chave === 'atletas_inicio_cobranca_v1'
        );
        const inicioRemoto: Record<string, string> =
          (rowInicioCobranca?.valor?.itens as Record<string, string>) || {};
        const inicioLocalMapa = getStorageItem<Record<string, string>>(
          STORAGE_KEYS.ATLETAS_INICIO_COBRANCA,
          {}
        );

        const agoraMs = Date.now();
        atletasPendentesSexo.forEach((v, k) => {
          if (agoraMs - v.salvoEm > 20000) atletasPendentesSexo.delete(k);
        });
        atletasPendentesInicioCobranca.forEach((v, k) => {
          if (agoraMs - v.salvoEm > 20000) atletasPendentesInicioCobranca.delete(k);
        });

        const mapaLocaisAtletas = new Map<string, Atleta>();
        getStorageItem<Atleta[]>(STORAGE_KEYS.ATLETAS, []).forEach((la) => mapaLocaisAtletas.set(la.id, la));

        const mapaSexoMesclado: Record<string, SexoAtleta> = { ...sexoLocalMapa, ...sexoRemoto };
        const mapaInicioMesclado: Record<string, string> = {};

        const atletasAtivosNuvem = resAtletas.data
          .filter(
            (a: any) =>
              !atletasPendentesDelete.has(a.id) &&
              !isAtletaNoTombstone(a, excluidosMesclados.registros)
          )
          .map((a: any) => {
            const pending = atletasPendentesSexo.get(a.id);
            const sexoResolvido =
              (pending && pending.salvoEm >= inicioSyncMs - 2000 ? pending.sexo : undefined) ||
              normalizarSexoValor(a.sexo) ||
              normalizarSexoValor(sexoRemoto[a.id]) ||
              normalizarSexoValor(mapaLocaisAtletas.get(a.id)?.sexo) ||
              inferirSexoPorNome(a.nome);
            mapaSexoMesclado[a.id] = sexoResolvido;

            const pendingInicio = atletasPendentesInicioCobranca.get(a.id);
            let inicioResolvido: string | undefined;
            if (pendingInicio && pendingInicio.salvoEm >= inicioSyncMs - 2000) {
              inicioResolvido = normalizarInicioCobrancaCompetencia(pendingInicio.competencia);
            } else {
              inicioResolvido =
                normalizarInicioCobrancaCompetencia(a.inicio_cobranca_competencia) ||
                normalizarInicioCobrancaCompetencia(inicioRemoto[a.id]) ||
                normalizarInicioCobrancaCompetencia(inicioLocalMapa[a.id]);
            }
            if (inicioResolvido) {
              mapaInicioMesclado[a.id] = inicioResolvido;
            }

            const { rg: _omittedRg, ...semRg } = a;
            return {
              ...semRg,
              sexo: sexoResolvido,
              ...(inicioResolvido ? { inicio_cobranca_competencia: inicioResolvido } : {}),
            };
          });

        writeStorageIfChanged(STORAGE_KEYS.ATLETAS_SEXO, mapaSexoMesclado);
        writeStorageIfChanged(STORAGE_KEYS.ATLETAS_INICIO_COBRANCA, mapaInicioMesclado);

        const mapaAtletas = new Map<string, Atleta>();
        for (const atl of atletasAtivosNuvem) {
          mapaAtletas.set(atl.id, atl as Atleta);
        }

        // Protege atletas recém-cadastrados/editados contra corrida de sync antes do Supabase concluir
        limparAtletasProtegidosAntigos(Date.now());
        atletasProtegidosPosSave.forEach((entry, id) => {
          if (
            entry.salvoEm >= inicioSyncMs - 2000 &&
            !atletasPendentesDelete.has(id) &&
            !isAtletaNoTombstone(entry.atleta, excluidosMesclados.registros)
          ) {
            mapaAtletas.set(id, entry.atleta);
          }
        });
        atletasPendentesUpsert.forEach((atletaPendente, id) => {
          if (
            !atletasPendentesDelete.has(id) &&
            !isAtletaNoTombstone(atletaPendente, excluidosMesclados.registros)
          ) {
            mapaAtletas.set(id, atletaPendente);
          }
        });

        const sortedAtletas = Array.from(mapaAtletas.values()).sort((a: any, b: any) => 
          compareNamesAlphabetically(a.nome, b.nome)
        );
        if (writeStorageIfChanged(STORAGE_KEYS.ATLETAS, sortedAtletas)) {
          alterou = true;
        }
        const maxMatRemoto = resAtletas.data.reduce((max: number, a: any) => Math.max(max, a.matricula || 0), 0);
        const maxMatExcluidos = excluidosMesclados.registros.reduce(
          (max: number, r) => Math.max(max, r.matricula || 0),
          0
        );
        const maxMatLocal = getStorageItem<number>(STORAGE_KEYS.MAX_MATRICULA, 37);
        writeStorageIfChanged(
          STORAGE_KEYS.MAX_MATRICULA,
          Math.max(maxMatRemoto, maxMatExcluidos, maxMatLocal, 37)
        );
      }
      if (resPlanos.data && resPlanos.data.length > 0) {
        if (writeStorageIfChanged(STORAGE_KEYS.PLANOS, resPlanos.data)) {
          alterou = true;
        }
      }
      if (!resMensalidades.error && resMensalidades.data && resMensalidades.data.length > 0) {
        // Protege mensalidades já pagas localmente contra eventual downgrade de cache remoto desatualizado
        const locaisMens = getStorageItem<Mensalidade[]>(STORAGE_KEYS.MENSALIDADES, []);
        const pagasLocaisPorId = new Map<string, Mensalidade>();
        const pagasLocaisPorChave = new Map<string, Mensalidade>();
        locaisMens.forEach((lm) => {
          if (lm.status === 'pago' && !mensalidadesBaixaCanceladaLocal.has(lm.id)) {
            pagasLocaisPorId.set(lm.id, lm);
            pagasLocaisPorChave.set(
              `${lm.atleta_id}_${lm.ano_referencia}_${lm.mes_referencia}`,
              lm
            );
          }
        });

        const sortedMens = [...resMensalidades.data]
          .filter(
            (m: any) =>
              isCicloValidoCobranca(m.mes_referencia, m.ano_referencia) &&
              !mensalidadesCanceladasSet.has(m.id)
          )
          .map((m: any) => {
            if (m.status !== 'pago') {
              const pagaLocal =
                pagasLocaisPorId.get(m.id) ||
                pagasLocaisPorChave.get(`${m.atleta_id}_${m.ano_referencia}_${m.mes_referencia}`);
              if (pagaLocal) {
                return pagaLocal;
              }
            }
            return m;
          })
          .sort((a: any, b: any) => compareNamesAlphabetically(a.atleta_nome, b.atleta_nome));
        if (writeStorageIfChanged(STORAGE_KEYS.MENSALIDADES, sortedMens)) {
          alterou = true;
        }
      }
      if (!resDespesas.error && resDespesas.data) {
        const rowDetalhesDespesas = configRows.find((c: any) => c.chave === 'despesas_detalhes_v1');
        const detalhesRemotos: Record<string, string> =
          (rowDetalhesDespesas?.valor?.itens as Record<string, string>) || {};
        const detalhesLocais = getStorageItem<Record<string, string>>(STORAGE_KEYS.DESPESAS_DETALHES, {});
        const mapaDetalhes = { ...detalhesLocais, ...detalhesRemotos };
        writeStorageIfChanged(STORAGE_KEYS.DESPESAS_DETALHES, mapaDetalhes);

        const excluidas = new Set(getStorageItem<string[]>(STORAGE_KEYS.DESPESAS_EXCLUIDAS, []));
        const despesasNuvem = resDespesas.data
          .filter((d: any) => !excluidas.has(d.id) && !despesasPendentesDelete.has(d.id))
          .map((d: any) => ({
            ...d,
            detalhes: d.detalhes || mapaDetalhes[d.id] || undefined,
          })) as Despesa[];

        const mapaDespesas = new Map<string, Despesa>();
        for (const d of despesasNuvem) {
          mapaDespesas.set(d.id, d);
        }

        // Preserva lançamentos cuja gravação iniciou antes ou durante esta leitura da nuvem
        limparDespesasProtegidasAntigas(Date.now());
        despesasProtegidasPosSave.forEach((entry, id) => {
          if (
            entry.salvoEm >= inicioSyncMs - 2000 &&
            !excluidas.has(id) &&
            !despesasPendentesDelete.has(id)
          ) {
            mapaDespesas.set(id, entry.despesa);
          }
        });
        despesasPendentesUpsert.forEach((despPendente, id) => {
          if (!excluidas.has(id) && !despesasPendentesDelete.has(id)) {
            mapaDespesas.set(id, despPendente);
          }
        });

        const { lista: despesasSanitizadas } = sanitizarDespesasDuplicadas(
          Array.from(mapaDespesas.values())
        );
        const despesasOrdenadas = ordenarDespesasCronologicamente(despesasSanitizadas);
        if (writeStorageIfChanged(STORAGE_KEYS.DESPESAS, despesasOrdenadas)) {
          alterou = true;
        }
      }

      // Sincroniza usuários do Supabase se a tabela estiver criada
      try {
        const resUsuarios = await supabase.from('usuarios').select('*');
        if (resUsuarios.data && resUsuarios.data.length > 0) {
          if (writeStorageIfChanged(STORAGE_KEYS.USUARIOS, resUsuarios.data)) {
            alterou = true;
          }
        }
      } catch (uErr) {
        // Tabela ainda opcional no Supabase
      }

      // Sincroniza treinos estritamente a partir da nuvem (remove treinos excluídos ou mocks antigos em cache)
      try {
        const resTreinos = await supabase.from('treinos').select('*');
        if (!resTreinos.error && resTreinos.data) {
          const possuiTreinosLocais =
            typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEYS.TREINOS) !== null;
          const locais = possuiTreinosLocais
            ? getStorageItem<TreinoEvento[]>(STORAGE_KEYS.TREINOS, [])
            : [];
          const mapaLocais = new Map<string, TreinoEvento>();
          locais.forEach((t) => mapaLocais.set(t.id, t));

          const treinosSincronizados: TreinoEvento[] = resTreinos.data.map((remoto: any) => {
            const local = mapaLocais.get(remoto.id);
            if (local && (pendenciasPresencaPorTreino.get(remoto.id) || 0) > 0) {
              return local;
            }
            if (
              local &&
              local.atualizado_em &&
              (!remoto.atualizado_em || local.atualizado_em > remoto.atualizado_em)
            ) {
              return local;
            }
            return remoto as TreinoEvento;
          });

          if (writeStorageIfChanged(STORAGE_KEYS.TREINOS, treinosSincronizados)) {
            alterou = true;
          }
        }
      } catch (tErr) {
        // Tabela treinos ainda opcional no Supabase
      }

      if (alterou && typeof window !== 'undefined') {
        window.dispatchEvent(new Event('zeze_storage_updated'));
      }

      return alterou;
    } catch (err) {
      console.warn('Sincronização em nuvem Supabase em background:', err);
      return false;
    } finally {
      isHydratingFromCloud = false;
    }
  },

  async publicarBaseLocalParaSupabase(): Promise<PublicacaoNuvemResultado> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        sucesso: false,
        mensagem:
          'Supabase não está conectado nesta publicação. Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY na Vercel e faça o Redeploy.',
      };
    }

    const erros: string[] = [];
    const planos = this.getPlanos();
    const atletas = this.getAtletas();
    const estadoAtletasExcluidos = this.getAtletasExcluidos();
    const mensalidadesCanceladasSet = coletarMensalidadesCanceladasIds(estadoAtletasExcluidos);
    const atletaIds = new Set(atletas.map((a) => a.id));
    const mensalidades = this.getMensalidades().filter((m) => !mensalidadesCanceladasSet.has(m.id));
    const despesas = this.getDespesas();
    const usuarios = this.getUsuarios();
    const treinos = this.getTreinos();
    const pixConfig = this.getPixConfig();

    // Para mensalidades preservadas de ex-atletas, assegura linha técnica inativa no Supabase
    // para satisfazer a FK de mensalidades sem violar o schema atual
    const atletasSuporteFK: Atleta[] = [];
    const idsSuporteAdicionados = new Set<string>();
    const maxMatBase = Math.max(
      getStorageItem<number>(STORAGE_KEYS.MAX_MATRICULA, 37),
      ...atletas.map((a) => a.matricula || 0),
      ...estadoAtletasExcluidos.registros.map((r) => r.matricula || 0)
    );
    let fallbackMatSuporte = maxMatBase + 1000;
    mensalidades.forEach((m) => {
      if (!atletaIds.has(m.atleta_id) && !idsSuporteAdicionados.has(m.atleta_id)) {
        const reg = estadoAtletasExcluidos.registros.find((r) => r.id === m.atleta_id);
        idsSuporteAdicionados.add(m.atleta_id);
        atletasSuporteFK.push({
          id: m.atleta_id,
          matricula: reg?.matricula ?? fallbackMatSuporte++,
          nome: reg?.nome || m.atleta_nome || 'Ex-atleta',
          cpf: reg?.cpf || '',
          email: '',
          whatsapp: reg?.whatsapp || m.atleta_whatsapp || '',
          data_ingresso: reg?.data_ingresso || '2026-11-01',
          dia_vencimento: reg?.dia_vencimento || 10,
          plano_id: reg?.plano_id || '',
          plano_nome: reg?.plano_nome,
          valor_mensalidade: reg?.valor_mensalidade ?? m.valor ?? 0,
          forma_pagamento_preferencial: 'Pix',
          status: 'inativo',
        });
      }
    });

    const atletasParaUpsert = [...atletas, ...atletasSuporteFK];

    const detalhes = {
      planos: 0,
      atletas: 0,
      mensalidades: 0,
      despesas: 0,
      usuarios: 0,
      treinos: 0,
      pix: false,
    };

    try {
      if (planos.length > 0) {
        const { error } = await supabase
          .from('planos')
          .upsert(planos.map(serializarPlanoSupabase), { onConflict: 'id' });
        if (error) erros.push(`Planos: ${error.message}`);
        else detalhes.planos = planos.length;
      }

      if (atletasParaUpsert.length > 0) {
        const { error: errAtletasPub } = await upsertAtletasComFallback(
          supabase,
          atletasParaUpsert.map((a, idx) => serializarAtletaSupabase(a, idx + 1))
        );
        if (errAtletasPub) erros.push(`Atletas: ${errAtletasPub.message}`);
        else detalhes.atletas = atletas.length;
      }

      if (mensalidadesCanceladasSet.size > 0) {
        const { error: delMensErr } = await supabase
          .from('mensalidades')
          .delete()
          .in('id', Array.from(mensalidadesCanceladasSet));
        if (delMensErr) erros.push(`Limpeza Mensalidades: ${delMensErr.message}`);
      }

      if (mensalidades.length > 0) {
        const { error } = await supabase
          .from('mensalidades')
          .upsert(mensalidades.map(serializarMensalidadeSupabase), {
            onConflict: 'atleta_id,mes_referencia,ano_referencia',
          });
        if (error) erros.push(`Mensalidades: ${error.message}`);
        else detalhes.mensalidades = mensalidades.length;
      }

      if (despesas.length > 0) {
        const { error } = await supabase
          .from('despesas')
          .upsert(despesas.map(serializarDespesaSupabase), { onConflict: 'id' });
        if (error) {
          const semDetalhes = despesas.map((d) => {
            const { detalhes: _omitted, ...rest } = serializarDespesaSupabase(d);
            return rest;
          });
          const { error: errFallback } = await supabase
            .from('despesas')
            .upsert(semDetalhes, { onConflict: 'id' });
          if (errFallback) erros.push(`Despesas: ${errFallback.message}`);
          else detalhes.despesas = despesas.length;
        } else {
          detalhes.despesas = despesas.length;
        }
      }

      if (usuarios.length > 0) {
        const { error } = await supabase
          .from('usuarios')
          .upsert(usuarios.map(serializarUsuarioSupabase), { onConflict: 'id' });
        if (error) erros.push(`Usuários: ${error.message}`);
        else detalhes.usuarios = usuarios.length;
      }

      const { data: treinosRemotos } = await supabase.from('treinos').select('id');
      const treinoIdsLocais = new Set(treinos.map((t) => t.id));
      const idsTreinosObsoletos = (treinosRemotos || [])
        .map((t: any) => t.id)
        .filter((id: string) => !treinoIdsLocais.has(id));
      if (idsTreinosObsoletos.length > 0) {
        const { error: delTrErr } = await supabase
          .from('treinos')
          .delete()
          .in('id', idsTreinosObsoletos);
        if (delTrErr) erros.push(`Limpeza Treinos: ${delTrErr.message}`);
      }

      if (treinos.length > 0) {
        const { error } = await supabase
          .from('treinos')
          .upsert(treinos.map(serializarTreinoSupabase), { onConflict: 'id' });
        if (error) erros.push(`Treinos: ${error.message}`);
        else detalhes.treinos = treinos.length;
      }

      const estadoCaixa = this.getEstadoCaixaReserva();
      const mapaDetalhesDesp = getStorageItem<Record<string, string>>(STORAGE_KEYS.DESPESAS_DETALHES, {});
      const mapaSexoAtletas = getStorageItem<Record<string, SexoAtleta>>(STORAGE_KEYS.ATLETAS_SEXO, {});
      const mapaInicioCobrancaAtletas = getStorageItem<Record<string, string>>(
        STORAGE_KEYS.ATLETAS_INICIO_COBRANCA,
        {}
      );
      const agora = new Date().toISOString();
      const { error: pixError } = await supabase.from('configuracoes').upsert(
        [
          { chave: 'pix_config', valor: pixConfig, updated_at: agora },
          { chave: 'fechamento_caixinha_v1', valor: estadoCaixa, updated_at: estadoCaixa.updated_at || agora },
          { chave: 'despesas_detalhes_v1', valor: { itens: mapaDetalhesDesp, updated_at: agora }, updated_at: agora },
          { chave: 'atletas_sexo_v1', valor: { itens: mapaSexoAtletas, updated_at: agora }, updated_at: agora },
          {
            chave: 'atletas_inicio_cobranca_v1',
            valor: { itens: mapaInicioCobrancaAtletas, updated_at: agora },
            updated_at: agora,
          },
          {
            chave: 'atletas_excluidos_v1',
            valor: estadoAtletasExcluidos,
            updated_at: estadoAtletasExcluidos.updated_at || agora,
          },
          {
            chave: 'base_publicada_em',
            valor: { publicado_em: agora, origem: 'admin-pc', atletas: atletas.length },
            updated_at: agora,
          },
        ],
        { onConflict: 'chave' }
      );
      if (pixError) {
        erros.push(`Configurações/Pix: ${pixError.message}`);
      } else {
        detalhes.pix = true;
      }

      if (erros.length > 0) {
        return {
          sucesso: false,
          mensagem: `Publicação parcial com avisos. Verifique se o SQL atualizado (supabase/schema.sql) foi executado no Supabase.`,
          detalhes,
          erros,
        };
      }

      return {
        sucesso: true,
        mensagem: `Base publicada na nuvem! (${detalhes.atletas} atletas, ${detalhes.mensalidades} mensalidades, ${detalhes.treinos} treinos e Chave Pix sincronizados).`,
        detalhes,
      };
    } catch (err: any) {
      return {
        sucesso: false,
        mensagem: err?.message || 'Erro inesperado ao publicar dados para o Supabase.',
        detalhes,
        erros,
      };
    }
  },

  // --- PLANOS ---
  getPlanos(): Plano[] {
    return getStorageItem<Plano[]>(STORAGE_KEYS.PLANOS, INITIAL_PLANOS);
  },

  // --- ATLETAS ---
  getAtletasExcluidos(): EstadoAtletasExcluidos {
    const raw = getStorageItem<EstadoAtletasExcluidos>(
      STORAGE_KEYS.ATLETAS_EXCLUIDOS,
      ESTADO_ATLETAS_EXCLUIDOS_PADRAO
    );
    return normalizarEstadoAtletasExcluidos(raw);
  },

  isAtletaExcluidoId(atletaId: string): boolean {
    if (!atletaId) return false;
    const excluidos = this.getAtletasExcluidos();
    return excluidos.registros.some((r) => r.id === atletaId);
  },

  getAtletas(): Atleta[] {
    const excluidos = this.getAtletasExcluidos();
    const rawList = getStorageItem<Atleta[]>(STORAGE_KEYS.ATLETAS, INITIAL_ATLETAS);
    const list = rawList.filter((a) => !isAtletaNoTombstone(a, excluidos.registros));
    let alterado = list.length !== rawList.length;

    // Garante que apenas os atletas oficiais do INITIAL_ATLETAS que NÃO foram excluídos estejam na base
    INITIAL_ATLETAS.forEach(init => {
      if (isAtletaNoTombstone(init, excluidos.registros)) {
        return;
      }
      const existe = list.some(
        a => a.id === init.id ||
             a.matricula === init.matricula || 
             (a.cpf && init.cpf && a.cpf.replace(/\D/g, '') === init.cpf.replace(/\D/g, ''))
      );
      if (!existe) {
        list.push(init);
        alterado = true;
      }
    });

    // Limpeza de quaisquer dados fictícios inseridos em versão de teste (mantendo 100% dos dados originais cadastrados)
    const FICTITIOUS_RGS = ['38.912.445-8', '29.415.882-1', '34.872.119-0', '42.118.993-4', '31.554.218-7'];
    const FICTITIOUS_OBS = [
      'Foco na Maratona Aquática 3k e Travessia Caraguá',
      'Treinos de terça e quinta',
      'Coordenação e treinamento intensivo',
      'Atleta de alto rendimento'
    ];

    const mapaSexo = { ...getStorageItem<Record<string, SexoAtleta>>(STORAGE_KEYS.ATLETAS_SEXO, {}) };
    let alterouMapaSexo = false;
    const mapaInicioCobranca = {
      ...getStorageItem<Record<string, string>>(STORAGE_KEYS.ATLETAS_INICIO_COBRANCA, {}),
    };
    let alterouMapaInicio = false;

    list.forEach((a: any) => {
      const isFictitiousRg = Boolean(a.rg && FICTITIOUS_RGS.includes(a.rg));
      const isFictitiousAlice = Boolean(a.matricula === 1 && (a.rg === '38.912.445-8' || a.cidade === 'Santos - SP' || a.endereco?.includes('Bartolomeu')));
      const isFictitiousBatch = Boolean(a.matricula && a.matricula <= 5 && (isFictitiousRg || a.endereco?.includes('Bartolomeu') || a.endereco?.includes('Domingos de Morais') || a.endereco?.includes('Bela Cintra') || a.endereco?.includes('Paulista') || a.endereco?.includes('Washington')));

      if (isFictitiousRg || isFictitiousAlice || isFictitiousBatch) {
        delete a.rg;
        delete a.data_nascimento;
        delete a.cidade;
        delete a.endereco;
        delete a.contato_emergencia_nome;
        delete a.contato_emergencia_telefone;
        delete a.tipo_sanguineo;
        delete a.observacoes_medicas;
        if (a.observacoes && FICTITIOUS_OBS.includes(a.observacoes)) {
          delete a.observacoes;
        }
        alterado = true;
      }

      if (a.rg !== undefined) {
        delete a.rg;
        alterado = true;
      }

      const sexoAtual = normalizarSexoValor(a.sexo);
      if (!sexoAtual) {
        const inferido = normalizarSexoValor(mapaSexo[a.id]) || inferirSexoPorNome(a.nome);
        a.sexo = inferido;
        mapaSexo[a.id] = inferido;
        alterado = true;
        alterouMapaSexo = true;
      } else if (mapaSexo[a.id] !== sexoAtual) {
        mapaSexo[a.id] = sexoAtual;
        alterouMapaSexo = true;
      }

      const inicioNormalizado = normalizarInicioCobrancaCompetencia(
        a.inicio_cobranca_competencia || mapaInicioCobranca[a.id]
      );
      if (inicioNormalizado) {
        if (a.inicio_cobranca_competencia !== inicioNormalizado) {
          a.inicio_cobranca_competencia = inicioNormalizado;
          alterado = true;
        }
        if (mapaInicioCobranca[a.id] !== inicioNormalizado) {
          mapaInicioCobranca[a.id] = inicioNormalizado;
          alterouMapaInicio = true;
        }
      } else if (a.inicio_cobranca_competencia) {
        delete a.inicio_cobranca_competencia;
        alterado = true;
      }
    });

    if (alterouMapaSexo) {
      setStorageItem(STORAGE_KEYS.ATLETAS_SEXO, mapaSexo);
    }
    if (alterouMapaInicio) {
      setStorageItem(STORAGE_KEYS.ATLETAS_INICIO_COBRANCA, mapaInicioCobranca);
    }

    if (alterado) {
      list.sort((a, b) => compareNamesAlphabetically(a.nome, b.nome));
      setStorageItem(STORAGE_KEYS.ATLETAS, list, true);
    }

    const currentMax = list.reduce((max, a) => Math.max(max, a.matricula || 0), 0);
    const maxExcluidos = excluidos.registros.reduce((max, r) => Math.max(max, r.matricula || 0), 0);
    const highestRegistered = getStorageItem<number>(STORAGE_KEYS.MAX_MATRICULA, 37);
    const novoMax = Math.max(currentMax, maxExcluidos);
    if (novoMax > highestRegistered) {
      setStorageItem(STORAGE_KEYS.MAX_MATRICULA, novoMax, true);
    }

    return list.sort((a, b) => compareNamesAlphabetically(a.nome, b.nome));
  },

  _gravarAtletaLocal(atleta: Omit<Atleta, 'id'> & { id?: string }): Atleta {
    const atletas = this.getAtletas();
    let updated: Atleta;

    if (atleta.id) {
      // Atualização de cadastro existente: preserva a matrícula original
      const index = atletas.findIndex(a => a.id === atleta.id);
      if (index >= 0) {
        const matriculaOriginal = atletas[index].matricula;
        const sexoResolvido =
          normalizarSexoValor(atleta.sexo) ||
          normalizarSexoValor(atletas[index].sexo) ||
          inferirSexoPorNome(atleta.nome);
        const competAnterior = normalizarInicioCobrancaCompetencia(
          atletas[index].inicio_cobranca_competencia
        );
        const competNova = normalizarInicioCobrancaCompetencia(atleta.inicio_cobranca_competencia);
        const inicioCobrancaResolvido =
          competNova === competAnterior
            ? competNova
            : normalizarInicioCobrancaCompetencia(atleta.inicio_cobranca_competencia, {
                limitarMaximoFuturo: true,
              });
        updated = {
          ...atleta,
          matricula: atleta.matricula || matriculaOriginal,
          sexo: sexoResolvido,
          inicio_cobranca_competencia: inicioCobrancaResolvido,
        } as Atleta;
        atletas[index] = updated;
      } else {
        const inicioCobrancaResolvido = normalizarInicioCobrancaCompetencia(
          atleta.inicio_cobranca_competencia,
          { limitarMaximoFuturo: true }
        );
        updated = {
          ...atleta,
          sexo: normalizarSexoValor(atleta.sexo) || inferirSexoPorNome(atleta.nome),
          inicio_cobranca_competencia: inicioCobrancaResolvido,
        } as Atleta;
        atletas.push(updated);
      }
    } else {
      // Novo Atleta: busca o maior número de matrícula e incrementa (nunca reutiliza)
      const highestRegistered = getStorageItem<number>(STORAGE_KEYS.MAX_MATRICULA, 37);
      const currentMaxInList = atletas.reduce((max, a) => Math.max(max, a.matricula || 0), 0);
      const maxExcluidos = this.getAtletasExcluidos().registros.reduce(
        (max, r) => Math.max(max, r.matricula || 0),
        0
      );
      const nextMatricula = Math.max(highestRegistered, currentMaxInList, maxExcluidos, 37) + 1;

      setStorageItem(STORAGE_KEYS.MAX_MATRICULA, nextMatricula);

      const inicioCobrancaResolvido = normalizarInicioCobrancaCompetencia(
        atleta.inicio_cobranca_competencia,
        { limitarMaximoFuturo: true }
      );

      updated = {
        ...atleta,
        sexo: normalizarSexoValor(atleta.sexo) || 'a_confirmar',
        inicio_cobranca_competencia: inicioCobrancaResolvido,
        id: `atl-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        matricula: nextMatricula,
        created_at: new Date().toISOString(),
      } as Atleta;
      atletas.push(updated);
    }

    const sexoPersistido = updated.sexo || 'a_confirmar';
    atletasPendentesSexo.set(updated.id, { sexo: sexoPersistido, salvoEm: Date.now() });
    const mapaSexoLocal = { ...getStorageItem<Record<string, SexoAtleta>>(STORAGE_KEYS.ATLETAS_SEXO, {}) };
    mapaSexoLocal[updated.id] = sexoPersistido;
    setStorageItem(STORAGE_KEYS.ATLETAS_SEXO, mapaSexoLocal);

    const inicioPersistido = updated.inicio_cobranca_competencia || null;
    atletasPendentesInicioCobranca.set(updated.id, {
      competencia: inicioPersistido,
      salvoEm: Date.now(),
    });
    const mapaInicioLocal = {
      ...getStorageItem<Record<string, string>>(STORAGE_KEYS.ATLETAS_INICIO_COBRANCA, {}),
    };
    if (inicioPersistido) {
      mapaInicioLocal[updated.id] = inicioPersistido;
    } else {
      delete mapaInicioLocal[updated.id];
    }
    setStorageItem(STORAGE_KEYS.ATLETAS_INICIO_COBRANCA, mapaInicioLocal);

    atletasPendentesDelete.delete(updated.id);
    atletasPendentesUpsert.set(updated.id, updated);

    atletas.sort((a, b) => compareNamesAlphabetically(a.nome, b.nome));
    setStorageItem(STORAGE_KEYS.ATLETAS, atletas);

    // Se definiu início futuro, remove eventuais mensalidades em aberto (nunca pagas) de meses anteriores
    if (updated.inicio_cobranca_competencia) {
      this._limparMensalidadesAbertasAntesInicioCobranca(updated);
    }

    // Sincroniza o ciclo oficial aberto e o mês corrente sem gerar cobrança para atletas futuros
    this.sincronizarMensalidadesDoCiclo(12, 2026);
    const hoje = new Date();
    const mesHoje = hoje.getMonth() + 1;
    const anoHoje = hoje.getFullYear();
    if (isCicloValidoCobranca(mesHoje, anoHoje) && !(mesHoje === 12 && anoHoje === 2026)) {
      this.sincronizarMensalidadesDoCiclo(mesHoje, anoHoje);
    }

    return updated;
  },

  saveAtleta(atleta: Omit<Atleta, 'id'> & { id?: string }): Atleta {
    const updated = this._gravarAtletaLocal(atleta);
    void persistirAtletaSupabase(updated, updated.matricula || 1);
    return updated;
  },

  async saveAtletaAsync(
    atleta: Omit<Atleta, 'id'> & { id?: string }
  ): Promise<{ atleta: Atleta; synced: boolean; erro?: string }> {
    const updated = this._gravarAtletaLocal(atleta);
    const resultado = await persistirAtletaSupabase(updated, updated.matricula || 1);
    return {
      atleta: updated,
      synced: resultado.synced,
      erro: resultado.erro,
    };
  },

  _limparMensalidadesAbertasAntesInicioCobranca(atleta: Atleta): void {
    const inicio = normalizarInicioCobrancaCompetencia(atleta.inicio_cobranca_competencia);
    if (!inicio) return;

    const todas = getStorageItem<Mensalidade[]>(STORAGE_KEYS.MENSALIDADES, INITIAL_MENSALIDADES);
    const idsRemovidos: string[] = [];
    const filtradas = todas.filter((m) => {
      const pertence =
        m.atleta_id === atleta.id ||
        Boolean(atleta.nome && m.atleta_nome === atleta.nome);
      if (pertence && m.status !== 'pago') {
        const compMens = formatarCompetenciaMesAno(m.mes_referencia, m.ano_referencia);
        if (compMens < inicio) {
          idsRemovidos.push(m.id);
          return false;
        }
      }
      return true;
    });

    if (idsRemovidos.length > 0) {
      setStorageItem(STORAGE_KEYS.MENSALIDADES, filtradas);
      if (isSupabaseConfigured && supabase) {
        const sbClient = supabase;
        idsRemovidos.forEach((mId) => {
          Promise.resolve(
            sbClient.from('mensalidades').delete().eq('id', mId).neq('status', 'pago')
          ).catch((err) => {
            console.warn('Erro ao remover mensalidade anterior ao início futuro no Supabase:', err);
          });
        });
      }
    }
  },

  toggleStatusAtleta(id: string): Atleta | null {
    const atletas = this.getAtletas();
    const index = atletas.findIndex(a => a.id === id);
    if (index === -1) return null;

    const novoStatus = atletas[index].status === 'ativo' ? 'inativo' : 'ativo';
    atletas[index].status = novoStatus;
    setStorageItem(STORAGE_KEYS.ATLETAS, atletas);

    // Persistência em Nuvem (Supabase)
    if (isSupabaseConfigured && supabase) {
      supabase.from('atletas').update({ status: novoStatus }).eq('id', id).then(({ error }) => {
        if (error) console.error('Erro ao atualizar status no Supabase:', error);
      });
    }

    // Se reativou o atleta, assegura sua cobrança no ciclo aberto
    if (novoStatus === 'ativo') {
      this.sincronizarMensalidadesDoCiclo(12, 2026);
    }

    return atletas[index];
  },

  registrarEmissaoFicha(id: string): Atleta | null {
    const atletas = this.getAtletas();
    const index = atletas.findIndex(a => a.id === id);
    if (index === -1) return null;

    const agora = new Date().toISOString();
    atletas[index] = {
      ...atletas[index],
      ficha_gerada_em: agora,
    };

    setStorageItem(STORAGE_KEYS.ATLETAS, atletas);

    // Persistência em Nuvem (Supabase)
    if (isSupabaseConfigured && supabase) {
      supabase.from('atletas').update({
        ficha_gerada_em: agora,
      }).eq('id', id).then(({ error }) => {
        if (error) console.warn('Supabase ficha_gerada_em sincronizacao:', error.message);
      });
    }

    return atletas[index];
  },

  // Leitura 100% pura (sem efeitos colaterais nem geração/alteração de mensalidades de outros atletas)
  getResumoExclusaoAtleta(atletaId: string): ResumoExclusaoAtleta {
    const now = new Date();
    const mesVigente = now.getMonth() + 1;
    const anoVigente = now.getFullYear();
    const competenciaVigente = anoVigente * 100 + mesVigente;

    const mensalidadesCanceladasSet = coletarMensalidadesCanceladasIds(this.getAtletasExcluidos());
    const doAtleta = getStorageItem<Mensalidade[]>(STORAGE_KEYS.MENSALIDADES, INITIAL_MENSALIDADES)
      .filter(
        (m) =>
          m.atleta_id === atletaId &&
          isCicloValidoCobranca(m.mes_referencia, m.ano_referencia) &&
          !mensalidadesCanceladasSet.has(m.id)
      )
      .sort((a, b) => {
        const compA = a.ano_referencia * 100 + a.mes_referencia;
        const compB = b.ano_referencia * 100 + b.mes_referencia;
        return compA - compB;
      });

    const mensalidadesPagas: Mensalidade[] = [];
    const mensalidadesPagasMesVigente: Mensalidade[] = [];
    const mensalidadesAbertasCobraveis: Mensalidade[] = [];
    const mensalidadesAVencerMesVigente: Mensalidade[] = [];
    const mensalidadesAtrasadas: Mensalidade[] = [];
    const mensalidadesAutoCanceladas: Mensalidade[] = [];

    doAtleta.forEach((m) => {
      const compM = m.ano_referencia * 100 + m.mes_referencia;
      if (m.status === 'pago') {
        mensalidadesPagas.push(m);
        if (
          compM === competenciaVigente ||
          pagamentoPertenceAoCaixaMes(m, mesVigente, anoVigente)
        ) {
          mensalidadesPagasMesVigente.push(m);
        }
        return;
      }

      // Mensalidades isentas (R$ 0,00) não pagas ou de meses futuros não pagos são canceladas automaticamente
      if (Number(m.valor) <= 0 || compM > competenciaVigente) {
        mensalidadesAutoCanceladas.push(m);
        return;
      }

      // Mensalidade em aberto (> R$ 0) no mês vigente (a vencer) ou em atraso -> exige decisão do admin
      mensalidadesAbertasCobraveis.push(m);
      if (m.status === 'atrasado') {
        mensalidadesAtrasadas.push(m);
      } else {
        mensalidadesAVencerMesVigente.push(m);
      }
    });

    const totalPagoMesVigente = mensalidadesPagasMesVigente.reduce((acc, m) => acc + Number(m.valor || 0), 0);
    const totalPagoGeral = mensalidadesPagas.reduce((acc, m) => acc + Number(m.valor || 0), 0);
    const totalAbertoCobravel = mensalidadesAbertasCobraveis.reduce((acc, m) => acc + Number(m.valor || 0), 0);

    return {
      mesVigente,
      anoVigente,
      mensalidadesPagas,
      mensalidadesPagasMesVigente,
      totalPagoMesVigente,
      totalPagoGeral,
      mensalidadesAbertasCobraveis,
      mensalidadesAVencerMesVigente,
      mensalidadesAtrasadas,
      totalAbertoCobravel,
      mensalidadesAutoCanceladas,
      exigeDecisaoFinanceira: mensalidadesAbertasCobraveis.length > 0,
    };
  },

  deleteAtleta(
    id: string,
    opcoes?: { acaoMensalidadesAbertas?: AcaoMensalidadesExclusao }
  ): void {
    const atletas = this.getAtletas();
    const atleta = atletas.find(a => a.id === id);
    const resumo = this.getResumoExclusaoAtleta(id);

    const acaoEfetiva: AcaoMensalidadesExclusao | undefined = resumo.exigeDecisaoFinanceira
      ? opcoes?.acaoMensalidadesAbertas || 'cancelar_abertas'
      : undefined;

    const idsCanceladas = new Set<string>(resumo.mensalidadesAutoCanceladas.map((m) => m.id));
    if (acaoEfetiva === 'cancelar_abertas') {
      resumo.mensalidadesAbertasCobraveis.forEach((m) => idsCanceladas.add(m.id));
    }

    const temMensalidadePreservada =
      resumo.mensalidadesPagas.length > 0 ||
      (acaoEfetiva === 'manter_cobranca' && resumo.mensalidadesAbertasCobraveis.length > 0);

    const agora = new Date().toISOString();

    // 1. Garante aposentadoria permanente da matrícula
    if (atleta?.matricula) {
      const highestRegistered = getStorageItem<number>(STORAGE_KEYS.MAX_MATRICULA, 37);
      if (atleta.matricula >= highestRegistered) {
        setStorageItem(STORAGE_KEYS.MAX_MATRICULA, atleta.matricula, true);
      }
    }

    // 2. Registra tombstone local e marca proteção contra corrida de sync
    atletasPendentesUpsert.delete(id);
    atletasProtegidosPosSave.delete(id);
    atletasPendentesDelete.add(id);
    idsCanceladas.forEach((mensId) => mensalidadesPendentesDelete.add(mensId));

    const estadoExcluidosAtual = this.getAtletasExcluidos();
    const novoRegistro: AtletaExcluidoRegistro = {
      id,
      matricula: atleta?.matricula,
      cpf: atleta?.cpf,
      nome: atleta?.nome || 'Atleta excluído',
      whatsapp: atleta?.whatsapp,
      data_ingresso: atleta?.data_ingresso,
      dia_vencimento: atleta?.dia_vencimento,
      plano_id: atleta?.plano_id,
      plano_nome: atleta?.plano_nome,
      valor_mensalidade: atleta?.valor_mensalidade,
      excluido_em: agora,
      acao_mensalidades_abertas: acaoEfetiva,
      mensalidades_canceladas_ids: Array.from(idsCanceladas),
    };
    const novoEstadoExcluidos: EstadoAtletasExcluidos = {
      registros: [
        ...estadoExcluidosAtual.registros.filter((r) => r.id !== id),
        novoRegistro,
      ],
      updated_at: agora,
    };
    atletasExcluidosPendente = true;
    atletasExcluidosProtegidoAteMs = Date.now() + 15000;
    setStorageItem(STORAGE_KEYS.ATLETAS_EXCLUIDOS, novoEstadoExcluidos, true);

    if (idsCanceladas.size > 0) {
      const mensExcluidas = new Set<string>(
        getStorageItem<string[]>(STORAGE_KEYS.MENSALIDADES_EXCLUIDAS, [])
      );
      idsCanceladas.forEach((mensId) => mensExcluidas.add(mensId));
      setStorageItem(STORAGE_KEYS.MENSALIDADES_EXCLUIDAS, Array.from(mensExcluidas), true);
    }

    // 3. Remove atleta imediatamente da lista local
    const filtrados = atletas.filter(a => a.id !== id);
    setStorageItem(STORAGE_KEYS.ATLETAS, filtrados, true);

    // 4. Atualiza mensalidades locais preservando pagas e (quando escolhido) abertas mantidas em cobrança
    const mensalidadesAtuais = getStorageItem<Mensalidade[]>(
      STORAGE_KEYS.MENSALIDADES,
      INITIAL_MENSALIDADES
    );
    const mensalidadesFiltradas = mensalidadesAtuais.filter((m) => !idsCanceladas.has(m.id));
    setStorageItem(STORAGE_KEYS.MENSALIDADES, mensalidadesFiltradas, true);

    // 5. Remove eventual credencial específica de portal do atleta
    const usuarios = this.getUsuarios();
    const usuariosFiltrados = usuarios.filter(
      (u) => !(u.papel === 'atleta' && (u.atleta_id === id || (atleta?.matricula && u.matricula_atleta === atleta.matricula)))
    );
    if (usuariosFiltrados.length !== usuarios.length) {
      setStorageItem(STORAGE_KEYS.USUARIOS, usuariosFiltrados, true);
    }

    // Notifica a interface imediatamente após todas as gravações locais atômicas
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('zeze_storage_updated'));
    }

    // 6. Persistência em Nuvem (Supabase) preservando integridade contábil (sem disparar ON DELETE CASCADE sobre pagas/mantidas)
    if (isSupabaseConfigured && supabase) {
      const sb = supabase;
      void persistirEstadoAtletasExcluidosSupabase(novoEstadoExcluidos);

      const listaCanceladas = Array.from(idsCanceladas);
      const removerCanceladasPromise =
        listaCanceladas.length > 0
          ? Promise.resolve(sb.from('mensalidades').delete().in('id', listaCanceladas))
              .then(({ error }) => {
                if (error) console.error('Erro ao cancelar mensalidades no Supabase:', error);
              })
              .finally(() => {
                listaCanceladas.forEach((mensId) => mensalidadesPendentesDelete.delete(mensId));
              })
          : Promise.resolve();

      void removerCanceladasPromise.then(() => {
        if (temMensalidadePreservada) {
          // Mantém linha técnica como inativa no Postgres para não acionar ON DELETE CASCADE nas mensalidades pagas/mantidas
          return Promise.resolve(
            sb.from('atletas').update({ status: 'inativo' }).eq('id', id)
          )
            .then(({ error }) => {
              if (error) console.warn('Erro ao inativar linha técnica do atleta no Supabase:', error);
            })
            .finally(() => {
              atletasPendentesDelete.delete(id);
            });
        }

        // Sem mensalidades a preservar: pode deletar fisicamente no Supabase
        return Promise.resolve(sb.from('atletas').delete().eq('id', id))
          .then(({ error }) => {
            if (error) console.error('Erro ao deletar atleta no Supabase:', error);
          })
          .finally(() => {
            atletasPendentesDelete.delete(id);
          });
      });
    } else {
      atletasPendentesDelete.delete(id);
      idsCanceladas.forEach((mensId) => mensalidadesPendentesDelete.delete(mensId));
    }
  },

  getHistoricoFinanceiroAtleta(atletaId: string): {
    mensalidades: Mensalidade[];
    totalPago: number;
    totalPendente: number;
    totalAtrasado: number;
    saldoDevedor: number;
  } {
    const todas = this.getMensalidades();
    const doAtleta = todas.filter(m => m.atleta_id === atletaId);

    const totalPago = doAtleta.filter(m => m.status === 'pago').reduce((acc, m) => acc + m.valor, 0);
    const totalPendente = doAtleta.filter(m => m.status === 'pendente').reduce((acc, m) => acc + m.valor, 0);
    const totalAtrasado = doAtleta.filter(m => m.status === 'atrasado').reduce((acc, m) => acc + m.valor, 0);
    const saldoDevedor = totalAtrasado + totalPendente;

    return {
      mensalidades: doAtleta,
      totalPago,
      totalPendente,
      totalAtrasado,
      saldoDevedor,
    };
  },

  importarAtletasEmLote(novosAtletas: Array<Partial<Atleta> & { nome: string; whatsapp: string }>): number {
    const atuais = this.getAtletas();
    const planos = this.getPlanos();
    const planoPadrao = planos[0] || INITIAL_PLANOS[0];

    const highestRegistered = getStorageItem<number>(STORAGE_KEYS.MAX_MATRICULA, 37);
    const currentMaxInList = atuais.reduce((max, a) => Math.max(max, a.matricula || 0), 0);
    const startMatricula = Math.max(highestRegistered, currentMaxInList, 37);

    const adicionados: Atleta[] = novosAtletas.map((item, idx) => ({
      id: `atl-import-${Date.now()}-${idx}`,
      matricula: item.matricula || (startMatricula + idx + 1),
      nome: item.nome.trim(),
      cpf: item.cpf || '',
      email: item.email || '',
      whatsapp: (item.whatsapp || '').replace(/\D/g, ''),
      data_ingresso: item.data_ingresso || new Date().toISOString().split('T')[0],
      dia_vencimento: Number(item.dia_vencimento) || 10,
      plano_id: item.plano_id || planoPadrao.id,
      plano_nome: item.plano_nome || planoPadrao.nome,
      valor_mensalidade: Number(item.valor_mensalidade) || planoPadrao.valor_base,
      forma_pagamento_preferencial: (item.forma_pagamento_preferencial as any) || 'Pix',
      status: 'ativo',
      observacoes: item.observacoes || 'Importado via lista',
      created_at: new Date().toISOString(),
    }));

    const todos = [...adicionados, ...atuais].sort((a, b) => compareNamesAlphabetically(a.nome, b.nome));
    setStorageItem(STORAGE_KEYS.ATLETAS, todos);
    this.sincronizarMensalidadesDoCiclo(12, 2026);
    return adicionados.length;
  },

  // --- MENSALIDADES ---
  sanitizarMensalidadesInicioOficial(): void {
    const list = getStorageItem<Mensalidade[]>(STORAGE_KEYS.MENSALIDADES, INITIAL_MENSALIDADES);
    const filtradas = list.filter(m => isCicloValidoCobranca(m.mes_referencia, m.ano_referencia));
    if (filtradas.length !== list.length) {
      setStorageItem(STORAGE_KEYS.MENSALIDADES, filtradas);
      // Limpa também eventuais registros anteriores a 12/2026 no Supabase caso configurado
      if (isSupabaseConfigured && supabase) {
        supabase
          .from('mensalidades')
          .delete()
          .or('ano_referencia.lt.2026,and(ano_referencia.eq.2026,mes_referencia.lt.12)')
          .then(({ error }) => {
            if (error) console.warn('Limpeza de ciclos anteriores a 12/2026 no Supabase:', error.message);
          });
      }
    }
  },

  sincronizarMensalidadesDoCiclo(mes: number, ano: number): Mensalidade[] {
    // Regra oficial: não gera nem exibe cobranças anteriores a Dezembro/2026
    if (!isCicloValidoCobranca(mes, ano)) {
      return [];
    }

    const possuiBaseLocalMensalidades =
      typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEYS.MENSALIDADES) !== null;
    const excluidos = this.getAtletasExcluidos();
    const mensalidadesCanceladasSet = coletarMensalidadesCanceladasIds(excluidos);
    const todasMensalidades = getStorageItem<Mensalidade[]>(STORAGE_KEYS.MENSALIDADES, INITIAL_MENSALIDADES)
      .filter(
        (m) =>
          isCicloValidoCobranca(m.mes_referencia, m.ano_referencia) &&
          !mensalidadesCanceladasSet.has(m.id)
      );
    const todosAtivos = this.getAtletas().filter(a => a.status === 'ativo');
    const atletasAtivos = todosAtivos.filter((a) =>
      isAtletaEmCobrancaNaCompetencia(a, mes, ano)
    );
    const atletasFuturosBloqueadosNoCiclo = todosAtivos.filter(
      (a) => !isAtletaEmCobrancaNaCompetencia(a, mes, ano)
    );

    let alterado = false;
    const novasMensalidades: Mensalidade[] = [];
    const atualizadasPendentes: Mensalidade[] = [];
    const idsBloqueadosRemovidos: string[] = [];

    if (atletasFuturosBloqueadosNoCiclo.length > 0) {
      const idsFuturos = new Set(atletasFuturosBloqueadosNoCiclo.map((a) => a.id));
      const nomesFuturos = new Set(
        atletasFuturosBloqueadosNoCiclo.map((a) => a.nome).filter(Boolean)
      );
      for (let i = todasMensalidades.length - 1; i >= 0; i--) {
        const m = todasMensalidades[i];
        if (
          m.mes_referencia === mes &&
          m.ano_referencia === ano &&
          m.status !== 'pago' &&
          (idsFuturos.has(m.atleta_id) || (m.atleta_nome && nomesFuturos.has(m.atleta_nome)))
        ) {
          idsBloqueadosRemovidos.push(m.id);
          todasMensalidades.splice(i, 1);
          alterado = true;
        }
      }
    }

    const mesFormatado = String(mes).padStart(2, '0');
    const hoje = getHojeLocalISO();

    atletasAtivos.forEach(atleta => {
      // Localiza a mensalidade pelo atleta_id ou pelo nome exato (se cadastrado sem id fixo)
      const idx = todasMensalidades.findIndex(
        m => (m.atleta_id === atleta.id || (atleta.nome && m.atleta_nome === atleta.nome)) &&
             m.mes_referencia === mes &&
             m.ano_referencia === ano
      );

      const dia = String(Math.min(atleta.dia_vencimento || 10, 28)).padStart(2, '0');
      const dataVenc = `${ano}-${mesFormatado}-${dia}`;
      const statusCalculado = dataVenc < hoje ? 'atrasado' : 'pendente';

      if (idx === -1) {
        // Nova mensalidade para o atleta ativo no ciclo
        const nova: Mensalidade = {
          id: `mens-${atleta.id}-${ano}-${mes}`,
          atleta_id: atleta.id,
          atleta_nome: atleta.nome,
          atleta_whatsapp: atleta.whatsapp,
          mes_referencia: mes,
          ano_referencia: ano,
          valor: atleta.valor_mensalidade,
          data_vencimento: dataVenc,
          status: statusCalculado,
          forma_pagamento: atleta.forma_pagamento_preferencial || 'Pix',
          created_at: new Date().toISOString(),
        };
        todasMensalidades.push(nova);
        novasMensalidades.push(nova);
        alterado = true;
      } else {
        // Atualiza dados cadastrais caso estejam pendentes/atrasados (preserva se já estiver pago)
        const existente = todasMensalidades[idx];
        if (existente.status !== 'pago') {
          let mudou = false;
          if (existente.atleta_id !== atleta.id) {
            existente.atleta_id = atleta.id;
            mudou = true;
          }
          if (existente.atleta_nome !== atleta.nome) {
            existente.atleta_nome = atleta.nome;
            mudou = true;
          }
          if (existente.atleta_whatsapp !== atleta.whatsapp) {
            existente.atleta_whatsapp = atleta.whatsapp;
            mudou = true;
          }
          if (existente.valor !== atleta.valor_mensalidade) {
            existente.valor = atleta.valor_mensalidade;
            mudou = true;
          }
          if (existente.data_vencimento !== dataVenc) {
            existente.data_vencimento = dataVenc;
            existente.status = statusCalculado;
            mudou = true;
          } else if (existente.status !== statusCalculado) {
            existente.status = statusCalculado;
            mudou = true;
          }
          if (mudou) {
            todasMensalidades[idx] = existente;
            atualizadasPendentes.push(existente);
            alterado = true;
          }
        }
      }
    });

    // Atualiza status de vencimento (pendente -> atrasado) EXCLUSIVAMENTE para ex-atletas
    // registrados no tombstone com a opção explícita 'manter_cobranca' (nunca altera atletas inativos ou outros registros)
    const exAtletasManterCobrancaIds = new Set(
      excluidos.registros
        .filter((r) => r.acao_mensalidades_abertas === 'manter_cobranca')
        .map((r) => r.id)
    );
    if (exAtletasManterCobrancaIds.size > 0) {
      todasMensalidades.forEach((m, idx) => {
        if (
          m.mes_referencia === mes &&
          m.ano_referencia === ano &&
          exAtletasManterCobrancaIds.has(m.atleta_id) &&
          m.status !== 'pago'
        ) {
          const statusCalculado = m.data_vencimento < hoje ? 'atrasado' : 'pendente';
          if (m.status !== statusCalculado) {
            todasMensalidades[idx] = { ...m, status: statusCalculado };
            atualizadasPendentes.push(todasMensalidades[idx]);
            alterado = true;
          }
        }
      });
    }

    // Sempre mantém e salva a base de mensalidades rigorosamente ordenada por nome
    todasMensalidades.sort((a, b) => compareNamesAlphabetically(a.atleta_nome, b.atleta_nome));
    if (alterado) {
      setStorageItem(STORAGE_KEYS.MENSALIDADES, todasMensalidades, isHydratingFromCloud);
      // Nunca envia fallback local inicial para a nuvem durante hidratação ou sem base local prévia
      if (isSupabaseConfigured && supabase && !isHydratingFromCloud && possuiBaseLocalMensalidades) {
        if (novasMensalidades.length > 0) {
          Promise.resolve(
            supabase
              .from('mensalidades')
              .upsert(novasMensalidades.map(serializarMensalidadeSupabase), {
                onConflict: 'atleta_id,mes_referencia,ano_referencia',
                ignoreDuplicates: true,
              })
          ).catch((err: any) => {
            console.warn('Erro ao inserir novas mensalidades do ciclo no Supabase:', err);
          });
        }
        if (atualizadasPendentes.length > 0) {
          atualizadasPendentes.forEach((m) => {
            Promise.resolve(
              supabase!
                .from('mensalidades')
                .update({
                  atleta_nome: m.atleta_nome ?? null,
                  atleta_whatsapp: m.atleta_whatsapp ?? null,
                  valor: Number(m.valor ?? 0),
                  data_vencimento: m.data_vencimento,
                  status: m.status,
                })
                .eq('atleta_id', m.atleta_id)
                .eq('mes_referencia', m.mes_referencia)
                .eq('ano_referencia', m.ano_referencia)
                .neq('status', 'pago')
            ).catch((err: any) => {
              console.warn('Erro ao atualizar mensalidade pendente no Supabase:', err);
            });
          });
        }
        if (idsBloqueadosRemovidos.length > 0) {
          idsBloqueadosRemovidos.forEach((mId) => {
            Promise.resolve(
              supabase!.from('mensalidades').delete().eq('id', mId).neq('status', 'pago')
            ).catch((err: any) => {
              console.warn('Erro ao limpar mensalidade futura bloqueada no Supabase:', err);
            });
          });
        }
      }
    }

    return todasMensalidades
      .filter(m => m.mes_referencia === mes && m.ano_referencia === ano)
      .sort((a, b) => compareNamesAlphabetically(a.atleta_nome, b.atleta_nome));
  },

  sanitizarComprovantesVazados(): void {
    const list = getStorageItem<Mensalidade[]>(STORAGE_KEYS.MENSALIDADES, INITIAL_MENSALIDADES);
    let alterado = false;
    list.forEach(m => {
      // Se comprovante_nome contiver o nome de outro atleta (ex: Edson), remove o vínculo indevido
      if (
        m.comprovante_nome &&
        m.comprovante_nome.toLowerCase().includes('edson') &&
        !m.atleta_nome?.toLowerCase().includes('edson')
      ) {
        m.comprovante_nome = undefined;
        m.comprovante_url = undefined;
        alterado = true;
      }
    });
    if (alterado) {
      setStorageItem(STORAGE_KEYS.MENSALIDADES, list);
    }
  },

  getMensalidades(mes?: number, ano?: number): Mensalidade[] {
    this.sanitizarComprovantesVazados();
    this.sanitizarMensalidadesInicioOficial();

    if (mes !== undefined && ano !== undefined) {
      return this.sincronizarMensalidadesDoCiclo(mes, ano);
    }
    // Sempre assegura que apenas o ciclo oficial a partir de Dezembro/2026 esteja sincronizado
    this.sincronizarMensalidadesDoCiclo(12, 2026);
    const mensalidadesCanceladasSet = coletarMensalidadesCanceladasIds(this.getAtletasExcluidos());
    const todas = getStorageItem<Mensalidade[]>(STORAGE_KEYS.MENSALIDADES, INITIAL_MENSALIDADES)
      .filter(
        (m) =>
          isCicloValidoCobranca(m.mes_referencia, m.ano_referencia) &&
          !mensalidadesCanceladasSet.has(m.id)
      );
    return todas.sort((a, b) => compareNamesAlphabetically(a.atleta_nome, b.atleta_nome));
  },

  gerarMensalidadesDoMes(mes: number, ano: number): Mensalidade[] {
    return this.sincronizarMensalidadesDoCiclo(mes, ano);
  },

  darBaixaMensalidade(params: {
    id: string;
    dataPagamento?: string;
    formaPagamento?: string;
    comprovanteUrl?: string;
    comprovanteNome?: string;
    observacoes?: string;
    enviarWhatsApp?: boolean;
    reciboMensagem?: string;
  }): Mensalidade | null {
    const list = this.getMensalidades();
    const index = list.findIndex(m => m.id === params.id);
    if (index === -1) return null;

    const mensalidade = list[index];
    mensalidadesBaixaCanceladaLocal.delete(mensalidade.id);
    mensalidade.status = 'pago';
    mensalidade.data_pagamento = params.dataPagamento || new Date().toISOString();
    if (params.formaPagamento) mensalidade.forma_pagamento = params.formaPagamento;
    mensalidade.comprovante_url = params.comprovanteUrl || undefined;
    mensalidade.comprovante_nome = params.comprovanteNome || undefined;
    mensalidade.comprovante_enviado_por_atleta = false;
    if (params.observacoes !== undefined) mensalidade.observacoes = params.observacoes;

    list[index] = mensalidade;
    setStorageItem(STORAGE_KEYS.MENSALIDADES, list);

    // Persistência em Nuvem (Supabase)
    void sincronizarMensalidadeComStorageSupabase(mensalidade);

    // Registra envio de recibo apenas quando o usuário confirmou o disparo no WhatsApp
    if (params.enviarWhatsApp && mensalidade.atleta_whatsapp) {
      this.registrarDisparo({
        mensalidade_id: mensalidade.id,
        atleta_id: mensalidade.atleta_id,
        atleta_nome: mensalidade.atleta_nome || 'Atleta',
        numero_destino: mensalidade.atleta_whatsapp,
        tipo_lembrete: 'recibo',
        mensagem:
          params.reciboMensagem ||
          `Confirmação de recebimento da mensalidade de ${mensalidade.mes_referencia}/${mensalidade.ano_referencia} emitida.`,
        status_envio: 'sucesso',
      });
    }

    return mensalidade;
  },

  cancelarBaixa(id: string): void {
    const list = this.getMensalidades();
    const index = list.findIndex(m => m.id === id);
    if (index === -1) return;

    const hoje = getHojeLocalISO();
    const dataVenc = list[index].data_vencimento;
    mensalidadesBaixaCanceladaLocal.add(list[index].id);

    list[index].status = dataVenc < hoje ? 'atrasado' : 'pendente';
    list[index].data_pagamento = undefined;
    list[index].comprovante_url = undefined;
    list[index].comprovante_nome = undefined;
    list[index].comprovante_enviado_por_atleta = false;
    list[index].comprovante_enviado_em = undefined;

    setStorageItem(STORAGE_KEYS.MENSALIDADES, list);
    removerAnexoDeCache(getCacheKeyMensalidade(list[index].id));

    // Persistência em Nuvem (Supabase)
    if (isSupabaseConfigured && supabase) {
      Promise.resolve(
        supabase
          .from('mensalidades')
          .upsert(serializarMensalidadeSupabase(list[index]), {
            onConflict: 'atleta_id,mes_referencia,ano_referencia',
          })
      ).catch((error: any) => {
        console.error('Erro ao cancelar baixa no Supabase:', error);
      });
    }
  },

  enviarComprovanteAtleta(params: {
    mensalidadeId: string;
    atletaId: string;
    comprovanteUrl: string;
    comprovanteNome: string;
  }): { success: boolean; message: string; mensalidade?: Mensalidade } {
    const list = this.getMensalidades();
    const index = list.findIndex((m) => m.id === params.mensalidadeId && m.atleta_id === params.atletaId);
    if (index === -1) {
      return { success: false, message: 'Mensalidade não localizada para este atleta.' };
    }
    if (list[index].status === 'pago') {
      return { success: false, message: 'Esta mensalidade já consta como paga.' };
    }

    const agora = new Date().toISOString();
    list[index] = {
      ...list[index],
      comprovante_url: params.comprovanteUrl,
      comprovante_nome: params.comprovanteNome,
      comprovante_enviado_por_atleta: true,
      comprovante_enviado_em: agora,
    };

    setStorageItem(STORAGE_KEYS.MENSALIDADES, list);
    void sincronizarMensalidadeComStorageSupabase(list[index]);

    return {
      success: true,
      message: 'Comprovante enviado com sucesso! Aguarde a conferência da coordenação.',
      mensalidade: list[index],
    };
  },

  // --- DESPESAS ---
  getDespesas(mes?: number, ano?: number): Despesa[] {
    const rawList = getStorageItem<Despesa[]>(STORAGE_KEYS.DESPESAS, INITIAL_DESPESAS);
    const { lista, alterou } = sanitizarDespesasDuplicadas(rawList);
    const ordenadas = ordenarDespesasCronologicamente(lista);
    if (alterou) {
      setStorageItem(STORAGE_KEYS.DESPESAS, ordenadas);
    }
    if (mes !== undefined && ano !== undefined) {
      const mesStr = String(mes).padStart(2, '0');
      const prefix = `${ano}-${mesStr}`;
      return ordenadas.filter(d => d.data_despesa && d.data_despesa.startsWith(prefix));
    }
    return ordenadas;
  },

  _gravarDespesaLocal(despesa: Omit<Despesa, 'id'> & { id?: string }): Despesa {
    const rawList = getStorageItem<Despesa[]>(STORAGE_KEYS.DESPESAS, INITIAL_DESPESAS);
    const { lista: despesas } = sanitizarDespesasDuplicadas(rawList);
    const detalhesLimpos = despesa.detalhes?.trim() || undefined;
    let updated: Despesa;

    if (despesa.id) {
      const index = despesas.findIndex(d => d.id === despesa.id);
      const existente = index >= 0 ? despesas[index] : undefined;
      updated = {
        ...despesa,
        detalhes: detalhesLimpos,
        created_at: despesa.created_at || existente?.created_at || new Date().toISOString(),
      } as Despesa;
      if (index >= 0) despesas[index] = updated;
      else despesas.unshift(updated);
    } else {
      // Barreira de Unicidade Estrita: Previne duplicatas acidentais
      let descNorm = despesa.descricao
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');

      if (descNorm.includes('googleantigravity')) {
        descNorm = 'creditogoogleantigravity';
      }

      const chaveNova = `${descNorm}_${despesa.data_despesa}_${Number(despesa.valor).toFixed(2)}`;

      const indexExistente = despesas.findIndex(d => {
        let dNorm = d.descricao
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');

        if (dNorm.includes('googleantigravity')) {
          dNorm = 'creditogoogleantigravity';
        }

        return `${dNorm}_${d.data_despesa}_${Number(d.valor).toFixed(2)}` === chaveNova;
      });

      if (indexExistente >= 0) {
        // Já existe um gasto idêntico cadastrado: atualiza em vez de duplicar
        updated = {
          ...despesas[indexExistente],
          ...despesa,
          id: despesas[indexExistente].id, // preserva o id existente
          detalhes: detalhesLimpos || despesas[indexExistente].detalhes,
          comprovante_url: despesa.comprovante_url || despesas[indexExistente].comprovante_url,
          comprovante_nome: despesa.comprovante_nome || despesas[indexExistente].comprovante_nome,
        };
        despesas[indexExistente] = updated;
      } else {
        // Novo gasto único
        updated = {
          ...despesa,
          detalhes: detalhesLimpos,
          id: `desp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          created_at: new Date().toISOString(),
        };
        despesas.unshift(updated);
      }
    }

    const despesasOrdenadas = ordenarDespesasCronologicamente(despesas);

    // Registra pendência antes mesmo de liberar o event loop para proteger contra sync concorrente
    despesasPendentesDelete.delete(updated.id);
    despesasPendentesUpsert.set(updated.id, updated);

    setStorageItem(STORAGE_KEYS.DESPESAS, despesasOrdenadas);
    if (!updated.comprovante_url) {
      removerAnexoDeCache(getCacheKeyDespesa(updated.id));
    }

    // Mantém mapa local de detalhamento sincronizado
    const mapaDetalhes = { ...getStorageItem<Record<string, string>>(STORAGE_KEYS.DESPESAS_DETALHES, {}) };
    if (updated.detalhes) {
      mapaDetalhes[updated.id] = updated.detalhes;
    } else {
      delete mapaDetalhes[updated.id];
    }
    setStorageItem(STORAGE_KEYS.DESPESAS_DETALHES, mapaDetalhes);

    // Garante que o id salvo não conste na lista de exclusões
    const excluidas = getStorageItem<string[]>(STORAGE_KEYS.DESPESAS_EXCLUIDAS, []);
    if (excluidas.includes(updated.id)) {
      setStorageItem(
        STORAGE_KEYS.DESPESAS_EXCLUIDAS,
        excluidas.filter(id => id !== updated.id)
      );
    }

    return updated;
  },

  saveDespesa(despesa: Omit<Despesa, 'id'> & { id?: string }): Despesa {
    const updated = this._gravarDespesaLocal(despesa);
    void persistirDespesaSupabase(updated);
    return updated;
  },

  async saveDespesaAsync(
    despesa: Omit<Despesa, 'id'> & { id?: string }
  ): Promise<{ despesa: Despesa; synced: boolean; erro?: string }> {
    let updated = this._gravarDespesaLocal(despesa);

    if (updated.comprovante_url?.startsWith('data:')) {
      const storageUrl = await tentarUploadComprovanteSupabaseStorage({
        pasta: 'despesas',
        id: updated.id,
        dataUrl: updated.comprovante_url,
      });
      if (storageUrl) {
        updated = { ...updated, comprovante_url: storageUrl };
        despesasPendentesUpsert.set(updated.id, updated);
        const atuais = getStorageItem<Despesa[]>(STORAGE_KEYS.DESPESAS, INITIAL_DESPESAS);
        const atualizada = atuais.map((d) =>
          d.id === updated.id ? { ...d, comprovante_url: storageUrl } : d
        );
        setStorageItem(STORAGE_KEYS.DESPESAS, atualizada, true);
        removerAnexoDeCache(getCacheKeyDespesa(updated.id));
      }
    }

    const resultado = await persistirDespesaSupabase(updated);
    return {
      despesa: updated,
      synced: resultado.synced,
      erro: resultado.erro,
    };
  },

  deleteDespesa(id: string): void {
    despesasPendentesUpsert.delete(id);
    despesasProtegidasPosSave.delete(id);
    despesasPendentesDelete.add(id);
    removerAnexoDeCache(getCacheKeyDespesa(id));

    const rawList = getStorageItem<Despesa[]>(STORAGE_KEYS.DESPESAS, INITIAL_DESPESAS);
    const { lista: todasDespesas } = sanitizarDespesasDuplicadas(rawList);
    const despesasFiltradas = todasDespesas.filter(d => d.id !== id);
    setStorageItem(STORAGE_KEYS.DESPESAS, despesasFiltradas);

    // Registra o ID na lista de exclusões para evitar que a nuvem ressuscite o item
    const excluidas = getStorageItem<string[]>(STORAGE_KEYS.DESPESAS_EXCLUIDAS, []);
    if (!excluidas.includes(id)) {
      excluidas.push(id);
      setStorageItem(STORAGE_KEYS.DESPESAS_EXCLUIDAS, excluidas);
    }

    // Remove eventual descrição auxiliar ao excluir despesa
    const mapaDetalhes = { ...getStorageItem<Record<string, string>>(STORAGE_KEYS.DESPESAS_DETALHES, {}) };
    const tinhaDetalhe = Boolean(mapaDetalhes[id]);
    if (tinhaDetalhe) {
      delete mapaDetalhes[id];
      setStorageItem(STORAGE_KEYS.DESPESAS_DETALHES, mapaDetalhes);
    }

    // Persistência em Nuvem (Supabase)
    if (isSupabaseConfigured && supabase) {
      const sbClient = supabase;
      if (tinhaDetalhe) {
        void persistirDetalheDespesaEmConfig(sbClient, id, undefined);
      }
      sbClient
        .from('despesas')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          despesasPendentesDelete.delete(id);
          if (error) console.error('Erro ao deletar despesa no Supabase:', error);
        });
    } else {
      despesasPendentesDelete.delete(id);
    }
  },

  // --- DISPAROS WHATSAPP ---
  getDisparos(): DisparoWhatsApp[] {
    return getStorageItem<DisparoWhatsApp[]>(STORAGE_KEYS.DISPAROS, INITIAL_DISPAROS);
  },

  registrarDisparo(dados: Omit<DisparoWhatsApp, 'id' | 'enviado_em'>): DisparoWhatsApp {
    const disparos = this.getDisparos();
    const novo: DisparoWhatsApp = {
      ...dados,
      id: `disp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      enviado_em: new Date().toISOString(),
    };
    disparos.unshift(novo);
    setStorageItem(STORAGE_KEYS.DISPAROS, disparos);

    // Persistência em Nuvem (Supabase)
    if (isSupabaseConfigured && supabase) {
      supabase.from('disparos_whatsapp').insert({
        id: novo.id,
        mensalidade_id: novo.mensalidade_id,
        atleta_id: novo.atleta_id,
        atleta_nome: novo.atleta_nome,
        numero_destino: novo.numero_destino,
        tipo_lembrete: novo.tipo_lembrete,
        mensagem: novo.mensagem,
        status_envio: novo.status_envio,
        erro: novo.erro,
        enviado_em: novo.enviado_em,
      }).then(({ error }) => {
        if (error) console.error('Erro ao registrar disparo no Supabase:', error);
      });
    }

    return novo;
  },

  // --- WHATSAPP STATUS ---
  getWhatsAppStatus(): { conectado: boolean; numero: string; ultimaChecagem: string } {
    return getStorageItem(STORAGE_KEYS.WHATSAPP_STATUS, {
      conectado: true,
      numero: '11 95304-7051',
      ultimaChecagem: new Date().toISOString(),
    });
  },

  setWhatsAppStatus(conectado: boolean): void {
    const status = {
      conectado,
      numero: '11 95304-7051',
      ultimaChecagem: new Date().toISOString(),
    };
    setStorageItem(STORAGE_KEYS.WHATSAPP_STATUS, status);
  },

  // --- CONFIGURAÇÃO CHAVE PIX & COBRANÇA ---
  getPixConfig(): PixConfig {
    return getStorageItem<PixConfig>(STORAGE_KEYS.PIX_CONFIG, DEFAULT_PIX_CONFIG);
  },

  setPixConfig(config: PixConfig): void {
    setStorageItem(STORAGE_KEYS.PIX_CONFIG, config);
    if (isSupabaseConfigured && supabase) {
      Promise.resolve(
        supabase.from('configuracoes').upsert(
          {
            chave: 'pix_config',
            valor: config,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'chave' }
        )
      ).catch((err: any) => {
        console.warn('Erro ao sincronizar PixConfig no Supabase:', err);
      });
    }
  },

  // --- RESUMO FINANCEIRO (DRE - REGIME DE CAIXA REAL) ---
  getResumoMes(mes: number, ano: number): ResumoFinanceiroMes {
    const todasMensalidades = this.getMensalidades();
    const despesas = this.getDespesas(mes, ano);

    // Entradas efetivas no Caixa Real do mês/ano selecionado pela data real do pagamento
    const total_recebido = todasMensalidades
      .filter(m => pagamentoPertenceAoCaixaMes(m, mes, ano))
      .reduce((acc, m) => acc + m.valor, 0);

    // Previsão, a vencer e inadimplência: para meses anteriores a 12/2026 (ex: Novembro/2026),
    // projeta o ciclo oficial de abertura (12/2026) com 0 atrasos.
    const mensalidadesPrevisao = isCicloValidoCobranca(mes, ano)
      ? this.getMensalidades(mes, ano)
      : this.getMensalidades(12, 2026);

    let total_previsto = 0;
    let total_pendente = 0;
    let total_atrasado = 0;

    mensalidadesPrevisao.forEach(m => {
      total_previsto += m.valor;
      if (m.status === 'atrasado' && isCicloValidoCobranca(mes, ano)) {
        total_atrasado += m.valor;
      } else if (m.status !== 'pago') {
        total_pendente += m.valor;
      }
    });

    const total_despesas = despesas.reduce((acc, d) => acc + d.valor, 0);
    const total_uso_pessoal = despesas
      .filter(d => isCategoriaUsoPessoal(d.categoria))
      .reduce((acc, d) => acc + d.valor, 0);
    const total_despesas_assessoria = Math.max(0, total_despesas - total_uso_pessoal);
    const resultado_operacional = total_recebido - total_despesas_assessoria;
    const saldo_liquido = total_recebido - total_despesas;
    const taxa_inadimplencia_percentual = total_previsto > 0
      ? Math.round((total_atrasado / total_previsto) * 100)
      : 0;

    return {
      mes,
      ano,
      total_previsto,
      total_recebido,
      total_pendente,
      total_atrasado,
      total_despesas,
      total_uso_pessoal,
      total_despesas_assessoria,
      resultado_operacional,
      saldo_liquido,
      taxa_inadimplencia_percentual,
    };
  },

  // --- FECHAMENTO MENSAL EM PASTAS & CAIXINHA DE RESERVA ---
  getEstadoCaixaReserva(): EstadoCaixaReserva {
    const raw = getStorageItem<EstadoCaixaReserva>(
      STORAGE_KEYS.FECHAMENTO_CAIXINHA,
      ESTADO_CAIXA_RESERVA_PADRAO
    );
    return {
      fechamentos: Array.isArray(raw?.fechamentos) ? raw.fechamentos : [],
      movimentos_caixinha: Array.isArray(raw?.movimentos_caixinha) ? raw.movimentos_caixinha : [],
      updated_at: raw?.updated_at || ESTADO_CAIXA_RESERVA_PADRAO.updated_at,
    };
  },

  _salvarEstadoCaixaReserva(estado: EstadoCaixaReserva): EstadoCaixaReserva {
    const atualizado: EstadoCaixaReserva = {
      ...estado,
      updated_at: new Date().toISOString(),
    };
    fechamentoCaixinhaPendente = true;
    fechamentoCaixinhaProtegidoAteMs = Date.now() + 15000;
    setStorageItem(STORAGE_KEYS.FECHAMENTO_CAIXINHA, atualizado);
    void persistirEstadoCaixaReservaSupabase(atualizado);
    return atualizado;
  },

  getPastasFechamentoAno(ano: number, incluirMesesVazios: boolean = false): PastaFechamentoMes[] {
    const estado = this.getEstadoCaixaReserva();
    const hoje = new Date();
    const anoHoje = hoje.getFullYear();
    const mesHoje = hoje.getMonth() + 1;
    const pastas: PastaFechamentoMes[] = [];

    for (let mes = 12; mes >= 1; mes--) {
      const id = `${ano}-${String(mes).padStart(2, '0')}`;
      const resumo = this.getResumoMes(mes, ano);
      const despMes = this.getDespesas(mes, ano);
      const fechamento = estado.fechamentos.find((f) => f.id === id) || null;
      const temMovimento =
        resumo.total_recebido > 0 ||
        resumo.total_despesas > 0 ||
        fechamento !== null ||
        (ano === anoHoje && mes === mesHoje);

      if (!incluirMesesVazios && !temMovimento) {
        continue;
      }

      const divergencia_pos_fechamento = fechamento
        ? Math.round(resumo.saldo_liquido * 100) !== Math.round(fechamento.saldo_liquido * 100)
        : false;

      pastas.push({
        id,
        mes,
        ano,
        resumo,
        qtd_despesas: despMes.length,
        fechamento,
        divergencia_pos_fechamento,
      });
    }

    return pastas;
  },

  fecharMesComCaixinha(params: {
    mes: number;
    ano: number;
    valorCaixinha: number;
    valorRetirada: number;
    observacao?: string;
  }): EstadoCaixaReserva {
    const { mes, ano, valorCaixinha, valorRetirada, observacao } = params;
    const competenciaId = `${ano}-${String(mes).padStart(2, '0')}`;
    const resumo = this.getResumoMes(mes, ano);
    const agora = new Date().toISOString();
    const dataHoje = agora.slice(0, 10);
    const estado = this.getEstadoCaixaReserva();

    const caixinhaLimpa = Math.max(0, Number(valorCaixinha) || 0);
    const retiradaLimpa = Math.max(0, Number(valorRetirada) || 0);

    const novoFechamento: FechamentoMesRegistro = {
      id: competenciaId,
      mes,
      ano,
      status: 'fechado',
      receitas_pagas: resumo.total_recebido,
      despesas_totais: resumo.total_despesas,
      saldo_liquido: resumo.saldo_liquido,
      valor_caixinha: caixinhaLimpa,
      valor_retirada: retiradaLimpa,
      observacao: observacao?.trim() || undefined,
      fechado_em: agora,
    };

    const fechamentosFiltrados = estado.fechamentos.filter((f) => f.id !== competenciaId);
    fechamentosFiltrados.unshift(novoFechamento);

    // Substitui eventual movimento anterior vinculado à mesma competência
    const movimentosFiltrados = estado.movimentos_caixinha.filter(
      (m) => m.competencia_id !== competenciaId
    );

    if (caixinhaLimpa > 0) {
      const mesesNomes = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
      ];
      movimentosFiltrados.unshift({
        id: `cx-${competenciaId}-${Date.now()}`,
        tipo: 'sobra_mes',
        valor: caixinhaLimpa,
        descricao: `Sobra do fechamento de ${mesesNomes[mes - 1]} / ${ano}${
          observacao?.trim() ? ` — ${observacao.trim()}` : ''
        }`,
        data: dataHoje,
        competencia_id: competenciaId,
        criado_em: agora,
      });
    }

    return this._salvarEstadoCaixaReserva({
      fechamentos: fechamentosFiltrados,
      movimentos_caixinha: movimentosFiltrados,
      updated_at: agora,
    });
  },

  reabrirMesFechamento(mes: number, ano: number): EstadoCaixaReserva {
    const competenciaId = `${ano}-${String(mes).padStart(2, '0')}`;
    const estado = this.getEstadoCaixaReserva();
    return this._salvarEstadoCaixaReserva({
      fechamentos: estado.fechamentos.filter((f) => f.id !== competenciaId),
      movimentos_caixinha: estado.movimentos_caixinha.filter(
        (m) => m.competencia_id !== competenciaId
      ),
      updated_at: new Date().toISOString(),
    });
  },

  registrarMovimentoCaixinha(params: {
    tipo: Exclude<TipoMovimentoCaixinha, 'sobra_mes'>;
    valor: number;
    descricao: string;
    data: string;
  }): EstadoCaixaReserva {
    const estado = this.getEstadoCaixaReserva();
    const agora = new Date().toISOString();
    const novoMov: MovimentoCaixinha = {
      id: `cx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tipo: params.tipo,
      valor: Math.max(0, Number(params.valor) || 0),
      descricao: params.descricao.trim(),
      data: params.data || agora.slice(0, 10),
      criado_em: agora,
    };

    return this._salvarEstadoCaixaReserva({
      fechamentos: estado.fechamentos,
      movimentos_caixinha: [novoMov, ...estado.movimentos_caixinha],
      updated_at: agora,
    });
  },

  excluirMovimentoCaixinha(id: string): EstadoCaixaReserva {
    const estado = this.getEstadoCaixaReserva();
    return this._salvarEstadoCaixaReserva({
      fechamentos: estado.fechamentos,
      movimentos_caixinha: estado.movimentos_caixinha.filter((m) => m.id !== id),
      updated_at: new Date().toISOString(),
    });
  },

  // --- GESTÃO DE USUÁRIOS E AUTENTICAÇÃO ---
  getUsuarios(): Usuario[] {
    const list = getStorageItem<Usuario[]>(STORAGE_KEYS.USUARIOS, [DEFAULT_ADMIN_USER]);
    if (!list || list.length === 0) {
      this.saveUsuarios([DEFAULT_ADMIN_USER]);
      return [DEFAULT_ADMIN_USER];
    }
    const adminExiste = list.some(u => u.papel === 'admin');
    if (!adminExiste) {
      list.unshift(DEFAULT_ADMIN_USER);
      this.saveUsuarios(list);
    }
    return list.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
  },

  saveUsuarios(usuarios: Usuario[]): void {
    setStorageItem(STORAGE_KEYS.USUARIOS, usuarios);
  },

  saveUsuario(usuario: Usuario): void {
    const list = this.getUsuarios();
    const index = list.findIndex(u => u.id === usuario.id || u.email.toLowerCase() === usuario.email.toLowerCase());
    if (index >= 0) {
      list[index] = usuario;
    } else {
      list.push(usuario);
    }
    this.saveUsuarios(list);

    if (isSupabaseConfigured && supabase) {
      Promise.resolve(supabase.from('usuarios').upsert(usuario)).catch((err: any) => {
        console.warn('Erro ao sincronizar usuário no Supabase:', err);
      });
    }
  },

  getSessao(): SessaoUsuario | null {
    const temporaria = getSessionStorageItem<SessaoUsuario | null>(STORAGE_KEYS.SESSAO_TEMPORARIA, null);
    if (temporaria) return temporaria;

    const persistente = getStorageItem<SessaoUsuario | null>(STORAGE_KEYS.SESSAO_PERSISTENTE, null);
    if (persistente) return persistente;

    return null;
  },

  setSessao(sessao: SessaoUsuario, lembrar: boolean): void {
    if (lembrar) {
      setStorageItem(STORAGE_KEYS.SESSAO_PERSISTENTE, sessao);
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(STORAGE_KEYS.SESSAO_TEMPORARIA);
      }
    } else {
      setSessionStorageItem(STORAGE_KEYS.SESSAO_TEMPORARIA, sessao);
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEYS.SESSAO_PERSISTENTE);
      }
    }
  },

  clearSessao(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.SESSAO_PERSISTENTE);
      sessionStorage.removeItem(STORAGE_KEYS.SESSAO_TEMPORARIA);
      window.dispatchEvent(new Event('zeze_storage_updated'));
    }
  },

  getCredenciaisLembradas(): { usuario: string; senha: string; lembrar: boolean } | null {
    return getStorageItem<{ usuario: string; senha: string; lembrar: boolean } | null>(
      STORAGE_KEYS.CREDENCIAIS_LEMBRADAS,
      null
    );
  },

  setCredenciaisLembradas(usuario: string, senha: string, lembrar: boolean): void {
    if (typeof window === 'undefined') return;
    if (lembrar) {
      setStorageItem(STORAGE_KEYS.CREDENCIAIS_LEMBRADAS, {
        usuario,
        senha,
        lembrar: true,
      });
    } else {
      localStorage.removeItem(STORAGE_KEYS.CREDENCIAIS_LEMBRADAS);
    }
  },

  autenticar(emailOuUsuario: string, senhaDigitada: string, lembrar: boolean = false): { success: boolean; message: string; sessao?: SessaoUsuario } {
    const termo = (emailOuUsuario || '').trim().toLowerCase();
    const senha = (senhaDigitada || '').trim();

    if (!termo) {
      return { success: false, message: 'Por favor, informe seu usuário ou e-mail.' };
    }
    if (!senha) {
      return { success: false, message: 'Por favor, informe sua senha de acesso.' };
    }

    const usuarios = this.getUsuarios();
    const user = usuarios.find(
      u => u.papel === 'admin' && (u.email.toLowerCase() === termo || u.nome.toLowerCase() === termo)
    );

    if (!user) {
      return { success: false, message: 'Usuário administrador ou e-mail não encontrado.' };
    }

    if (user.senha !== senha) {
      return { 
        success: false, 
        message: 'Senha incorreta. Verifique maiúsculas/minúsculas e se a tecla Caps Lock está ativada.' 
      };
    }

    const { senha: _, ...usuarioSemSenha } = user;
    const sessao: SessaoUsuario = {
      usuario: usuarioSemSenha,
      token: `tok_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      lembrar,
      autenticadoEm: new Date().toISOString(),
    };

    this.setSessao(sessao, lembrar);

    // Memoriza ou limpa as credenciais salvas no formulário
    this.setCredenciaisLembradas(user.email, senha, lembrar);

    return {
      success: true,
      message: `Bem-vindo de volta, ${user.nome}!`,
      sessao,
    };
  },

  autenticarAtleta(
    identificador: string,
    senhaDigitada: string,
    lembrar: boolean = false
  ): { success: boolean; message: string; sessao?: SessaoUsuario } {
    const termoRaw = (identificador || '').trim();
    const termoLower = termoRaw.toLowerCase();
    const termoDigits = termoRaw.replace(/\D/g, '');
    const senha = (senhaDigitada || '').trim();

    if (!termoRaw) {
      return { success: false, message: 'Informe seu CPF ou e-mail cadastrado.' };
    }
    if (!senha) {
      return { success: false, message: 'Informe sua senha de acesso (6 primeiros dígitos do CPF na 1ª vez).' };
    }

    const atletas = this.getAtletas();
    const atleta = atletas.find((a) => {
      const emailMatch = a.email && a.email.trim().toLowerCase() === termoLower;
      const cpfDigits = (a.cpf || '').replace(/\D/g, '');
      const cpfMatch = termoDigits.length >= 6 && cpfDigits === termoDigits;
      return Boolean(emailMatch || cpfMatch);
    });

    if (!atleta) {
      return { success: false, message: 'Atleta não localizado. Confira seu CPF ou e-mail cadastrado na assessoria.' };
    }

    if (atleta.status !== 'ativo') {
      return {
        success: false,
        message: 'Acesso restrito a atletas ativos. Seu cadastro consta como inativo/trancado; procure a coordenação.',
      };
    }

    const usuarios = this.getUsuarios();
    const usuarioAtleta = usuarios.find(
      (u) =>
        u.papel === 'atleta' &&
        (u.atleta_id === atleta.id ||
          (atleta.matricula && u.matricula_atleta === atleta.matricula) ||
          (atleta.email && u.email.toLowerCase() === atleta.email.toLowerCase()))
    );

    const cpfDigits = (atleta.cpf || '').replace(/\D/g, '');
    const senhaPadraoInicial = cpfDigits.length >= 6 ? cpfDigits.slice(0, 6) : '';

    if (usuarioAtleta) {
      if (usuarioAtleta.senha !== senha) {
        return { success: false, message: 'Senha incorreta. Confira sua senha pessoal ou procure a coordenação.' };
      }
    } else {
      if (!senhaPadraoInicial) {
        return {
          success: false,
          message: 'Seu cadastro está sem CPF completo para acesso inicial. Solicite atualização à coordenação.',
        };
      }
      if (senha !== senhaPadraoInicial) {
        return {
          success: false,
          message: 'Senha incorreta. No primeiro acesso, utilize os 6 primeiros dígitos do seu CPF.',
        };
      }
    }

    const usuarioSessao: Omit<Usuario, 'senha'> = {
      id: usuarioAtleta?.id || `usr_atleta_${atleta.id}`,
      email: atleta.email || cpfDigits,
      nome: atleta.nome,
      papel: 'atleta',
      atleta_id: atleta.id,
      matricula_atleta: atleta.matricula,
    };

    const sessao: SessaoUsuario = {
      usuario: usuarioSessao,
      token: `tok_atl_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      lembrar,
      autenticadoEm: new Date().toISOString(),
    };

    this.setSessao(sessao, lembrar);

    return {
      success: true,
      message: `Bem-vindo(a), ${atleta.nome}!`,
      sessao,
    };
  },

  validarAtletaAtivoSessao(sessao: SessaoUsuario | null): Atleta | null {
    if (!sessao || sessao.usuario.papel !== 'atleta') return null;
    const atletas = this.getAtletas();
    const atleta = atletas.find(
      (a) =>
        (sessao.usuario.atleta_id && a.id === sessao.usuario.atleta_id) ||
        (sessao.usuario.matricula_atleta && a.matricula === sessao.usuario.matricula_atleta) ||
        (sessao.usuario.email && a.email && a.email.toLowerCase() === sessao.usuario.email.toLowerCase())
    );
    if (!atleta || atleta.status !== 'ativo') return null;
    return atleta;
  },

  alterarSenhaAtleta(
    atletaId: string,
    senhaAtual: string,
    novaSenha: string
  ): { success: boolean; message: string } {
    const atletas = this.getAtletas();
    const atleta = atletas.find((a) => a.id === atletaId);
    if (!atleta || atleta.status !== 'ativo') {
      return { success: false, message: 'Atleta ativo não localizado.' };
    }

    const atualTrim = (senhaAtual || '').trim();
    const novaTrim = (novaSenha || '').trim();
    if (novaTrim.length < 6) {
      return { success: false, message: 'A nova senha deve possuir no mínimo 6 caracteres.' };
    }

    const usuarios = this.getUsuarios();
    const existing = usuarios.find(
      (u) =>
        u.papel === 'atleta' &&
        (u.atleta_id === atleta.id ||
          (atleta.matricula && u.matricula_atleta === atleta.matricula))
    );

    const cpfDigits = (atleta.cpf || '').replace(/\D/g, '');
    const senhaEsperada = existing ? existing.senha : cpfDigits.slice(0, 6);

    if (!senhaEsperada || atualTrim !== senhaEsperada) {
      return { success: false, message: 'A Senha Atual informada está incorreta.' };
    }

    const agora = new Date().toISOString();
    const atualizado: Usuario = {
      id: existing?.id || `usr_atleta_${atleta.id}`,
      email: (atleta.email || cpfDigits || atleta.id).toLowerCase(),
      senha: novaTrim,
      nome: atleta.nome,
      papel: 'atleta',
      atleta_id: atleta.id,
      matricula_atleta: atleta.matricula,
      criado_em: existing?.criado_em || agora,
      atualizado_em: agora,
    };

    this.saveUsuario(atualizado);
    return { success: true, message: 'Sua senha pessoal foi atualizada com sucesso!' };
  },

  alterarCredenciaisAdmin(
    senhaAtual: string, 
    novoEmail: string, 
    novaSenha?: string
  ): { success: boolean; message: string; usuario?: Usuario } {
    const usuarios = this.getUsuarios();
    const adminIndex = usuarios.findIndex(u => u.papel === 'admin');

    if (adminIndex === -1) {
      return { success: false, message: 'Administrador não localizado na base.' };
    }

    const admin = usuarios[adminIndex];

    if (admin.senha !== senhaAtual.trim()) {
      return { success: false, message: 'A Senha Atual digitada está incorreta.' };
    }

    const emailLimpo = (novoEmail || '').trim().toLowerCase();
    if (!emailLimpo || !emailLimpo.includes('@')) {
      return { success: false, message: 'Informe um endereço de e-mail válido.' };
    }

    admin.email = emailLimpo;

    if (novaSenha && novaSenha.trim() !== '') {
      if (novaSenha.trim().length < 6) {
        return { success: false, message: 'A nova senha deve possuir no mínimo 6 caracteres.' };
      }
      admin.senha = novaSenha.trim();
    }

    admin.atualizado_em = new Date().toISOString();

    usuarios[adminIndex] = admin;
    this.saveUsuarios(usuarios);

    const sessaoAtual = this.getSessao();
    if (sessaoAtual && sessaoAtual.usuario.papel === 'admin') {
      sessaoAtual.usuario.email = admin.email;
      this.setSessao(sessaoAtual, sessaoAtual.lembrar);
    }

    const lembradas = this.getCredenciaisLembradas();
    if (lembradas && lembradas.lembrar) {
      this.setCredenciaisLembradas(admin.email, admin.senha, true);
    }

    return {
      success: true,
      message: 'Credenciais atualizadas com sucesso!',
      usuario: admin,
    };
  },

  // ==========================================
  // Calendário de Treinos & Eventos
  // ==========================================
  getTreinos(ano?: number, mes?: number): TreinoEvento[] {
    let list = getStorageItem<TreinoEvento[]>(STORAGE_KEYS.TREINOS, INITIAL_TREINOS);

    // Migração única: remove os 2 treinos iniciais legados de Jan/Fev 2027 já excluídos pelo Admin
    if (typeof window !== 'undefined' && !localStorage.getItem('zeze_moreira_treinos_seed_v2_cleaned')) {
      const legacyIds = new Set(['treino-2027-01-17-cantao-represa', 'treino-2027-02-07-enseada-guaruja']);
      const limpos = list.filter((t) => !legacyIds.has(t.id));
      if (limpos.length !== list.length) {
        list = limpos;
        try {
          localStorage.setItem(STORAGE_KEYS.TREINOS, JSON.stringify(limpos));
        } catch {
          // Ignora falha de quota
        }
      }
      try {
        localStorage.setItem('zeze_moreira_treinos_seed_v2_cleaned', '1');
      } catch {
        // Ignora falha de quota
      }
    }

    let filtrados = [...list];

    if (ano) {
      filtrados = filtrados.filter((t) => {
        const [a] = t.data.split('-');
        return Number(a) === ano;
      });
    }

    if (mes) {
      filtrados = filtrados.filter((t) => {
        const [, m] = t.data.split('-');
        return Number(m) === mes;
      });
    }

    // Ordenação cronológica por data e horário
    return filtrados.sort((a, b) => {
      const cmp = a.data.localeCompare(b.data);
      if (cmp !== 0) return cmp;
      return a.horario_inicio.localeCompare(b.horario_inicio);
    });
  },

  saveTreinos(treinos: TreinoEvento[]): void {
    setStorageItem(STORAGE_KEYS.TREINOS, treinos);
  },

  sincronizarTreinoSupabase(treino: TreinoEvento): void {
    if (isSupabaseConfigured && supabase) {
      Promise.resolve(
        supabase.from('treinos').upsert(serializarTreinoSupabase(treino), { onConflict: 'id' })
      ).catch((err: any) => {
        console.warn('Sincronização opcional de treino no Supabase:', err);
      });
    }
  },

  saveTreino(treino: TreinoEvento): TreinoEvento {
    const list = getStorageItem<TreinoEvento[]>(STORAGE_KEYS.TREINOS, INITIAL_TREINOS);
    const index = list.findIndex((t) => t.id === treino.id);

    const agora = new Date().toISOString();
    const treinoAtualizado: TreinoEvento = {
      ...treino,
      atualizado_em: agora,
    };

    if (index >= 0) {
      list[index] = treinoAtualizado;
    } else {
      treinoAtualizado.criado_em = agora;
      list.push(treinoAtualizado);
    }

    this.saveTreinos(list);
    this.sincronizarTreinoSupabase(treinoAtualizado);
    return treinoAtualizado;
  },

  deleteTreino(id: string): boolean {
    const list = getStorageItem<TreinoEvento[]>(STORAGE_KEYS.TREINOS, INITIAL_TREINOS);
    const novaLista = list.filter((t) => t.id !== id);
    if (novaLista.length !== list.length) {
      this.saveTreinos(novaLista);
      if (isSupabaseConfigured && supabase) {
        Promise.resolve(supabase.from('treinos').delete().eq('id', id)).catch((err: any) => {
          console.warn('Exclusão opcional de treino no Supabase:', err);
        });
      }
      return true;
    }
    return false;
  },

  definirPresencaAtleta(
    treinoId: string,
    atleta: Atleta,
    status: 'confirmado' | 'nao_vou' | null
  ): TreinoEvento | null {
    const list = getStorageItem<TreinoEvento[]>(STORAGE_KEYS.TREINOS, INITIAL_TREINOS);
    const index = list.findIndex((t) => t.id === treinoId);
    if (index < 0) return null;

    const agora = new Date().toISOString();
    const atualizado = aplicarAlteracaoPresencaTreino(list[index], atleta, status, agora);
    list[index] = atualizado;

    this.saveTreinos(list);
    enfileirarMutacaoPresencaSupabase(treinoId, atleta, status, agora, atualizado);
    return atualizado;
  },

  togglePresencaAtleta(treinoId: string, atleta: Atleta): TreinoEvento | null {
    const list = getStorageItem<TreinoEvento[]>(STORAGE_KEYS.TREINOS, INITIAL_TREINOS);
    const index = list.findIndex((t) => t.id === treinoId);
    if (index < 0) return null;

    const estaConfirmado = (list[index].participantes || []).some((p) =>
      correspondePessoaTreino(p, atleta)
    );
    const proximoStatus: 'confirmado' | null = estaConfirmado ? null : 'confirmado';
    const agora = new Date().toISOString();
    const atualizado = aplicarAlteracaoPresencaTreino(list[index], atleta, proximoStatus, agora);
    list[index] = atualizado;

    this.saveTreinos(list);
    enfileirarMutacaoPresencaSupabase(treinoId, atleta, proximoStatus, agora, atualizado);
    return atualizado;
  },

  toggleEntradaPaga(treinoId: string, participanteNome: string): TreinoEvento | null {
    const list = getStorageItem<TreinoEvento[]>(STORAGE_KEYS.TREINOS, INITIAL_TREINOS);
    const treino = list.find((t) => t.id === treinoId);
    if (!treino) return null;

    const participante = treino.participantes.find(
      (p) => p.nome.toLowerCase() === participanteNome.toLowerCase()
    );
    if (participante) {
      participante.entrada_paga = !participante.entrada_paga;
      treino.atualizado_em = new Date().toISOString();
      this.saveTreinos(list);
      this.sincronizarTreinoSupabase(treino);
      return treino;
    }
    return null;
  },

  addConvidadoTreino(treinoId: string, nome: string, whatsapp?: string): TreinoEvento | null {
    const list = getStorageItem<TreinoEvento[]>(STORAGE_KEYS.TREINOS, INITIAL_TREINOS);
    const treino = list.find((t) => t.id === treinoId);
    if (!treino) return null;

    const existe = treino.participantes.some(
      (p) => p.nome.toLowerCase() === nome.trim().toLowerCase()
    );
    if (!existe) {
      treino.participantes.push({
        nome: nome.trim(),
        whatsapp: whatsapp ? whatsapp.replace(/\D/g, '') : undefined,
        is_convidado: true,
        entrada_paga: treino.valor_entrada === 0,
        data_confirmacao: new Date().toISOString(),
      });
      treino.atualizado_em = new Date().toISOString();
      this.saveTreinos(list);
      this.sincronizarTreinoSupabase(treino);
      return treino;
    }
    return null;
  },

  removerParticipanteTreino(treinoId: string, participanteNome: string): TreinoEvento | null {
    const list = getStorageItem<TreinoEvento[]>(STORAGE_KEYS.TREINOS, INITIAL_TREINOS);
    const treino = list.find((t) => t.id === treinoId);
    if (!treino) return null;

    const inicialLen = treino.participantes.length;
    treino.participantes = treino.participantes.filter(
      (p) => p.nome.toLowerCase() !== participanteNome.toLowerCase()
    );

    if (treino.participantes.length !== inicialLen) {
      treino.atualizado_em = new Date().toISOString();
      this.saveTreinos(list);
      this.sincronizarTreinoSupabase(treino);
      return treino;
    }
    return null;
  }
};
