import { config } from '../config';
import { normalizeCnpj } from '../utils/cnpj';
import { normalizeCep } from '../utils/cep';
import { isIsoDate } from '../utils/dates';

export type LookupErrorCode = 'not_found' | 'timeout' | 'rate_limited' | 'unavailable';

export class LookupError extends Error {
  constructor(public code: LookupErrorCode, message: string, public detail?: string) {
    super(message);
  }
}

export interface CnpjData {
  cnpj: string;
  razaoSocial: string | null;
  nomeFantasia: string | null;
  openingDate: string | null; // YYYY-MM-DD
  situation: string | null; // descricao_situacao_cadastral
  situationCode: number | null;
  address: {
    cep: string | null;
    street: string | null;
    number: string | null;
    complement: string | null;
    neighborhood: string | null;
    city: string | null;
    state: string | null;
  };
  checkedAt: string; // ISO — momento da consulta
}

export interface CepData {
  cep: string;
  street: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
}

const str = (v: unknown): string | null => {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t ? t : null;
};

const USER_AGENT = 'prax-comodatos/1.0 (+consulta cadastral)';

async function attempt(url: string): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.brasilApiTimeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json', 'User-Agent': USER_AGENT } });
    if (res.status === 404 || res.status === 400) throw new LookupError('not_found', 'Registro não encontrado');
    if (res.status === 429) throw new LookupError('rate_limited', 'Limite de consultas da BrasilAPI atingido', 'HTTP 429');
    if (!res.ok) throw new LookupError('unavailable', `BrasilAPI respondeu ${res.status}`, `HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    if (err instanceof LookupError) throw err;
    const cause = (err as any)?.cause?.code ?? (err as any)?.cause?.message ?? (err as Error).message;
    if ((err as Error).name === 'AbortError') throw new LookupError('timeout', 'Tempo esgotado na BrasilAPI', 'timeout');
    throw new LookupError('unavailable', 'BrasilAPI indisponível', String(cause));
  } finally {
    clearTimeout(timer);
  }
}

/** Uma nova tentativa para falhas transitórias de rede/timeout; erros definitivos (404, 429) não repetem. */
async function fetchJson(url: string): Promise<any> {
  try {
    return await attempt(url);
  } catch (err) {
    if (err instanceof LookupError && (err.code === 'timeout' || (err.code === 'unavailable' && !/^HTTP 4/.test(err.detail ?? '')))) {
      // A BrasilAPI responde 503 quando a Minha Receita (fonte) falha ou passa de 5 s; uma pausa curta costuma resolver.
      await new Promise((r) => setTimeout(r, config.env === 'test' ? 10 : 900));
      try {
        return await attempt(url);
      } catch (err2) {
        if (err2 instanceof LookupError) console.error(`[brasilapi] falha (${err2.code}): ${err2.detail ?? err2.message}`);
        throw err2;
      }
    }
    throw err;
  }
}

/** Teste de conectividade usado pelo painel administrativo (CNPJ público de exemplo). */
export async function diagnoseBrasilApi() {
  const started = Date.now();
  const url = `${config.brasilApiBaseUrl}/api/cnpj/v1/00000000000191`;
  try {
    const raw = await attempt(url);
    return { ok: true, ms: Date.now() - started, detail: `HTTP 200 — ${String(raw?.razao_social ?? 'resposta recebida')}` };
  } catch (err) {
    const e = err as LookupError;
    return { ok: false, ms: Date.now() - started, code: e.code, detail: e.detail ?? e.message };
  }
}

export function normalizeCnpjResponse(raw: any, cnpj: string, now = new Date()): CnpjData {
  const open = str(raw?.data_inicio_atividade);
  return {
    cnpj,
    razaoSocial: str(raw?.razao_social),
    nomeFantasia: str(raw?.nome_fantasia),
    openingDate: open && isIsoDate(open.slice(0, 10)) ? open.slice(0, 10) : null,
    situation: str(raw?.descricao_situacao_cadastral)?.toUpperCase() ?? null,
    situationCode: Number.isFinite(Number(raw?.situacao_cadastral)) ? Number(raw.situacao_cadastral) : null,
    address: {
      cep: str(raw?.cep)?.replace(/\D/g, '') ?? null,
      street: str(raw?.logradouro),
      number: str(raw?.numero),
      complement: str(raw?.complemento),
      neighborhood: str(raw?.bairro),
      city: str(raw?.municipio),
      state: str(raw?.uf)?.toUpperCase() ?? null,
    },
    checkedAt: now.toISOString(),
  };
}

const cache = new Map<string, { at: number; data: unknown }>();
const TTL_MS = 5 * 60_000;
const MAX_CACHE = 500;

function cacheGet<T>(key: string): T | null {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.data as T;
  cache.delete(key);
  return null;
}
function cacheSet(key: string, data: unknown) {
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
  cache.set(key, { at: Date.now(), data });
}
export function clearLookupCache() {
  cache.clear();
}

/** `fresh: true` ignora o cache (usado na decisão do cadastro). */
export async function lookupCnpj(input: string, opts: { fresh?: boolean } = {}): Promise<CnpjData> {
  const cnpj = normalizeCnpj(input);
  const key = `cnpj:${cnpj}`;
  if (!opts.fresh) {
    const hit = cacheGet<CnpjData>(key);
    if (hit) return hit;
  }
  const raw = await fetchJson(`${config.brasilApiBaseUrl}/api/cnpj/v1/${encodeURIComponent(cnpj)}`);
  const data = normalizeCnpjResponse(raw, cnpj);
  cacheSet(key, data);
  return data;
}

export async function lookupCep(input: string): Promise<CepData> {
  const cep = normalizeCep(input);
  const key = `cep:${cep}`;
  const hit = cacheGet<CepData>(key);
  if (hit) return hit;
  const raw = await fetchJson(`${config.brasilApiBaseUrl}/api/cep/v2/${cep}`);
  const data: CepData = {
    cep,
    street: str(raw?.street),
    neighborhood: str(raw?.neighborhood),
    city: str(raw?.city),
    state: str(raw?.state)?.toUpperCase() ?? null,
  };
  cacheSet(key, data);
  return data;
}
