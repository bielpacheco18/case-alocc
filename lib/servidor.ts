import 'server-only';
import type { Demanda } from './regras';

/* Acesso ao Supabase pela API REST. Só roda no servidor: a chave secreta nunca chega ao navegador. */
const URL = process.env.SUPABASE_URL;
const CHAVE = process.env.SUPABASE_SECRET_KEY;

export const configurado = Boolean(URL && CHAVE);

export class ErroBanco extends Error {
  constructor(public status: number) { super('Supabase respondeu ' + status); }
}

async function rest(caminho: string, init: RequestInit = {}) {
  const headers: Record<string, string> = { apikey: CHAVE!, 'Content-Type': 'application/json', ...(init.headers as Record<string, string>) };
  if (CHAVE!.startsWith('eyJ')) headers.Authorization = 'Bearer ' + CHAVE; // chave JWT antiga
  const r = await fetch(`${URL}/rest/v1/${caminho}`, { ...init, headers, cache: 'no-store' });
  if (!r.ok) throw new ErroBanco(r.status);
  const texto = await r.text();
  return texto ? JSON.parse(texto) : null;
}

export async function listar(): Promise<Demanda[]> {
  const linhas: { data: Demanda }[] = await rest('demandas?select=data&order=id');
  return linhas.map((l) => l.data);
}

export async function buscar(id: string): Promise<Demanda | null> {
  const linhas: { data: Demanda }[] = await rest('demandas?select=data&id=eq.' + encodeURIComponent(id));
  return linhas[0]?.data ?? null;
}

const proximoId = (lista: Demanda[]) =>
  'JUR-' + String(Math.max(0, ...lista.map((d) => Number(d.id.split('-')[1]) || 0)) + 1).padStart(4, '0');

/** Insere com o próximo número. Se outra pessoa pegou o número ao mesmo tempo (409), tenta de novo. */
export async function criar(demanda: Omit<Demanda, 'id'>): Promise<Demanda> {
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const nova = { ...demanda, id: proximoId(await listar()) } as Demanda;
    try {
      await rest('demandas', { method: 'POST', body: JSON.stringify({ id: nova.id, data: nova }) });
      return nova;
    } catch (e) {
      if (!(e instanceof ErroBanco && e.status === 409)) throw e;
    }
  }
  throw new Error('Não foi possível gerar o número do pedido.');
}

export async function salvar(d: Demanda) {
  await rest('demandas?id=eq.' + encodeURIComponent(d.id), {
    method: 'PATCH', body: JSON.stringify({ data: d, updated_at: new Date().toISOString() }),
  });
}

export async function semear(lista: Demanda[]) {
  await rest('demandas', {
    method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates' },
    body: JSON.stringify(lista.map((d) => ({ id: d.id, data: d }))),
  });
}

/** Apaga tudo. Só usado pelo botão de restaurar exemplos, e só quando PERMITIR_RESTAURAR=true. */
export async function limpar() {
  await rest('demandas?id=not.is.null', { method: 'DELETE' });
}

/** Texto para a tela: diz o que provavelmente está errado, sem revelar chave nem URL. */
export function descreverFalha(e: unknown): string {
  const base = 'Não foi possível falar com o banco de dados';
  if (e instanceof ErroBanco) {
    const dica: Record<number, string> = {
      401: 'a chave não foi aceita; use a secret key do projeto',
      403: 'a chave não tem permissão; use a secret key, não a publishable',
      404: 'a tabela demandas não existe; rode o schema.sql no SQL Editor',
    };
    return `${base} (Supabase respondeu ${e.status}${dica[e.status] ? ': ' + dica[e.status] : ''})`;
  }
  return `${base} (sem conexão; confira se SUPABASE_URL é https://SEU-PROJETO.supabase.co, sem barra no final)`;
}
