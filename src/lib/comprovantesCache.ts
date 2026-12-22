const IDB_NAME = 'zeze_moreira_anexos_v1';
const IDB_STORE = 'comprovantes';
const IDB_VERSION = 1;
export const IDB_MARKER_PREFIX = 'idb://';

const anexosMemoria = new Map<string, string>();
let dbPromise: Promise<IDBDatabase | null> | null = null;
let hidratacaoPromise: Promise<number> | null = null;

export function isIdbMarker(url?: string | null): boolean {
  return Boolean(url && url.startsWith(IDB_MARKER_PREFIX));
}

export function buildIdbMarker(cacheKey: string): string {
  return `${IDB_MARKER_PREFIX}${cacheKey}`;
}

export function parseIdbMarker(marker?: string | null): string | null {
  if (!marker || !marker.startsWith(IDB_MARKER_PREFIX)) return null;
  return marker.slice(IDB_MARKER_PREFIX.length);
}

export function getCacheKeyDespesa(id: string): string {
  return `despesa:${id}`;
}

export function getCacheKeyMensalidade(id: string): string {
  return `mensalidade:${id}`;
}

function abrirBancoAnexos(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        console.warn('IndexedDB indisponível para cache de comprovantes:', request.error);
        resolve(null);
      };
    } catch (err) {
      console.warn('Falha ao abrir IndexedDB:', err);
      resolve(null);
    }
  });

  return dbPromise;
}

export function registrarAnexoEmCache(cacheKey: string, dataUrl: string): void {
  if (!cacheKey || !dataUrl) return;
  const anterior = anexosMemoria.get(cacheKey);
  anexosMemoria.set(cacheKey, dataUrl);
  if (anterior === dataUrl) return;

  void abrirBancoAnexos().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({
        id: cacheKey,
        url: dataUrl,
        updated_at: Date.now(),
      });
    } catch (err) {
      console.warn('Erro ao gravar anexo no IndexedDB:', err);
    }
  });
}

export function removerAnexoDeCache(cacheKey: string): void {
  if (!cacheKey) return;
  anexosMemoria.delete(cacheKey);
  void abrirBancoAnexos().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(cacheKey);
    } catch (err) {
      console.warn('Erro ao remover anexo do IndexedDB:', err);
    }
  });
}

export function obterAnexoEmMemoria(cacheKey: string): string | undefined {
  return anexosMemoria.get(cacheKey);
}

export async function obterAnexoAsync(cacheKey: string): Promise<string | undefined> {
  const mem = anexosMemoria.get(cacheKey);
  if (mem) return mem;

  const db = await abrirBancoAnexos();
  if (!db) return undefined;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(cacheKey);
      req.onsuccess = () => {
        const val = req.result?.url as string | undefined;
        if (val) {
          anexosMemoria.set(cacheKey, val);
        }
        resolve(val);
      };
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

export async function hidratarAnexosIdbParaMemoria(): Promise<number> {
  if (hidratacaoPromise) return hidratacaoPromise;

  hidratacaoPromise = (async () => {
    const db = await abrirBancoAnexos();
    if (!db) return 0;

    return new Promise<number>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = () => {
          const rows = Array.isArray(req.result) ? req.result : [];
          let count = 0;
          for (const row of rows) {
            if (row?.id && typeof row?.url === 'string' && row.url.length > 0) {
              if (!anexosMemoria.has(row.id)) {
                anexosMemoria.set(row.id, row.url);
                count += 1;
              }
            }
          }
          resolve(count);
        };
        req.onerror = () => resolve(0);
      } catch {
        resolve(0);
      }
    });
  })();

  return hidratacaoPromise;
}

/**
 * Converte Data URL (data:<mime>;base64,...) em Blob para upload ao Supabase Storage.
 */
export function dataUrlParaBlob(
  dataUrl: string
): { blob: Blob; contentType: string; ext: string } | null {
  if (!dataUrl.startsWith('data:')) return null;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;

  const header = dataUrl.slice(5, commaIdx);
  const base64Data = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/^([^;]+)/);
  const contentType = mimeMatch?.[1] || 'application/octet-stream';

  try {
    const binary = atob(base64Data);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    let ext = 'bin';
    if (contentType.includes('pdf')) ext = 'pdf';
    else if (contentType.includes('jpeg') || contentType.includes('jpg')) ext = 'jpg';
    else if (contentType.includes('png')) ext = 'png';
    else if (contentType.includes('webp')) ext = 'webp';

    return {
      blob: new Blob([bytes], { type: contentType }),
      contentType,
      ext,
    };
  } catch {
    return null;
  }
}

/**
 * Resolve uma URL que pode ser HTTPS, Data URL ou marcador idb:// para uso na UI.
 */
export async function resolverUrlComprovanteAsync(url?: string | null): Promise<string | undefined> {
  if (!url) return undefined;
  const cacheKey = parseIdbMarker(url);
  if (!cacheKey) return url;
  return obterAnexoAsync(cacheKey);
}

/**
 * Detecta se a URL do comprovante representa uma imagem exibível inline.
 */
export function isImagemComprovanteUrl(url?: string | null): boolean {
  if (!url) return false;
  if (url.startsWith('data:image')) return true;
  return /\.(jpeg|jpg|gif|png|webp)(\?|$)/i.test(url);
}
