'use client';

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { hojeLocal, type Demanda } from '@/lib/regras';
import { gerarExemplos } from '@/lib/seed';

// Login simulado. Em produção viria do SSO Microsoft.
export const PESSOAS = [
  { nome: 'Marina Costa', area: 'Comercial' },
  { nome: 'Rafael Lima', area: 'Operações' },
  { nome: 'Beatriz Nunes', area: 'Financeiro' },
  { nome: 'Camila Rocha', area: 'RH' },
  { nome: 'Diego Alves', area: 'Compliance' },
  { nome: 'Ana Prado', area: 'Jurídico' },
  { nome: 'Bruno Teles', area: 'Jurídico' },
] as const;
export type Pessoa = (typeof PESSOAS)[number];

const CHAVE = 'fila-juridico:v2';
const lerLocal = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const gravarLocal = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

async function pedir<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json' } });
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(corpo.erro ?? `Erro ${r.status}`);
  return corpo as T;
}

interface Contexto {
  pronto: boolean;
  erro: string | null;
  modo: 'local' | 'remoto';
  hoje: string;
  demandas: Demanda[];
  eu: Pessoa;
  ehJuridico: boolean;
  trocarPessoa: (nome: string) => void;
  criar: (d: Omit<Demanda, 'id'>) => Promise<Demanda>;
  alterar: (id: string, mudar: (d: Demanda) => Demanda) => Promise<void>;
  restaurar: () => Promise<void>;
  vistos: Record<string, number>;
  marcarVistos: (lista: Demanda[]) => void;
  aviso: string | null;
  avisar: (t: string) => void;
}

const Ctx = createContext<Contexto | null>(null);
export const useFila = () => {
  const c = use(Ctx);
  if (!c) throw new Error('useFila fora do FilaProvider');
  return c;
};

const proximoId = (lista: Demanda[]) =>
  'JUR-' + String(Math.max(0, ...lista.map((d) => Number(d.id.split('-')[1]) || 0)) + 1).padStart(4, '0');

export function FilaProvider({ children }: { children: ReactNode }) {
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [modo, setModo] = useState<'local' | 'remoto'>('local');
  const [hoje, setHoje] = useState('');
  const [demandas, setDemandas] = useState<Demanda[]>([]);
  const [eu, setEu] = useState<Pessoa>(PESSOAS[5]);
  const [vistos, setVistos] = useState<Record<string, number>>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const avisar = useCallback((t: string) => {
    setAviso(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAviso(null), 4000);
  }, []);

  const carregar = useCallback(async (): Promise<Demanda[]> => {
    const r = await fetch('/api/demandas', { cache: 'no-store' });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro ?? `Erro ${r.status}`);
    const corpo: Demanda[] | { modo: 'local' } = await r.json();
    if (!Array.isArray(corpo)) {
      setModo('local');
      let lista = lerLocal<Demanda[]>(CHAVE);
      if (!lista?.length) { lista = gerarExemplos(hojeLocal()); gravarLocal(CHAVE, lista); }
      return lista;
    }
    setModo('remoto');
    return corpo;
  }, []);

  // Carga inicial: só no navegador, porque depende da data de hoje e do armazenamento local.
  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const lista = await carregar();
        if (!ativo) return;
        const salvo = lerLocal<string>('fila-juridico:perfil');
        const pessoa = PESSOAS.find((p) => p.nome === salvo) ?? PESSOAS[5];
        setEu(pessoa);
        setVistos(lerLocal('fila-juridico:vistos:' + pessoa.nome) ?? {});
        setHoje(hojeLocal());
        setDemandas(lista);
      } catch (e) {
        if (ativo) setErro((e as Error).message);
      } finally {
        if (ativo) setPronto(true);
      }
    })();
    return () => { ativo = false; };
  }, [carregar]);

  // Outra aba (modo local) ou outra pessoa (modo remoto) mudou a fila.
  useEffect(() => {
    if (!pronto || erro) return;
    const atualizar = () => carregar().then(setDemandas).catch(() => {});
    if (modo === 'local') {
      const ouvir = (e: StorageEvent) => { if (e.key === CHAVE) atualizar(); };
      window.addEventListener('storage', ouvir);
      return () => window.removeEventListener('storage', ouvir);
    }
    const id = setInterval(() => { if (document.visibilityState === 'visible') atualizar(); }, 15000);
    return () => clearInterval(id);
  }, [pronto, erro, modo, carregar]);

  const trocarPessoa = useCallback((nome: string) => {
    const p = PESSOAS.find((x) => x.nome === nome) ?? PESSOAS[0];
    setEu(p);
    setVistos(lerLocal('fila-juridico:vistos:' + p.nome) ?? {});
    gravarLocal('fila-juridico:perfil', p.nome);
  }, []);

  const marcarVistos = useCallback((lista: Demanda[]) => {
    setVistos((v) => {
      const novo = { ...v, ...Object.fromEntries(lista.map((d) => [d.id, d.historico.length])) };
      gravarLocal('fila-juridico:vistos:' + eu.nome, novo);
      return novo;
    });
  }, [eu.nome]);

  const criar = useCallback(async (d: Omit<Demanda, 'id'>) => {
    if (modo === 'remoto') {
      const nova = await pedir<Demanda>('/api/demandas', { method: 'POST', body: JSON.stringify(d) });
      setDemandas(await carregar());
      return nova;
    }
    const lista = lerLocal<Demanda[]>(CHAVE) ?? [];
    const nova = { ...d, id: proximoId(lista) } as Demanda;
    if (!gravarLocal(CHAVE, [...lista, nova])) throw new Error('O navegador não conseguiu guardar. Use anexos menores.');
    setDemandas([...lista, nova]);
    return nova;
  }, [modo, carregar]);

  /** Lê a versão mais recente, aplica a mudança e grava. Se duas pessoas mudarem juntas, vale a última. */
  const alterar = useCallback(async (id: string, mudar: (d: Demanda) => Demanda) => {
    const lista = await carregar();
    const atual = lista.find((d) => d.id === id);
    if (!atual) throw new Error('Demanda não encontrada.');
    const nova = mudar(structuredClone(atual));
    if (modo === 'remoto') {
      await pedir(`/api/demandas/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(nova) });
      setDemandas(await carregar());
    } else {
      const atualizada = lista.map((d) => (d.id === id ? nova : d));
      if (!gravarLocal(CHAVE, atualizada)) throw new Error('O navegador não conseguiu guardar.');
      setDemandas(atualizada);
    }
  }, [modo, carregar]);

  const restaurar = useCallback(async () => {
    if (modo === 'remoto') {
      await pedir('/api/demandas/restaurar', { method: 'POST' });
      setDemandas(await carregar());
    } else {
      const lista = gerarExemplos(hojeLocal());
      if (!gravarLocal(CHAVE, lista)) throw new Error('O navegador não conseguiu guardar.');
      setDemandas(lista);
    }
    setVistos({});
    gravarLocal('fila-juridico:vistos:' + eu.nome, {});
  }, [modo, carregar, eu.nome]);

  const valor = useMemo<Contexto>(() => ({
    pronto, erro, modo, hoje, demandas, eu, ehJuridico: eu.area === 'Jurídico', trocarPessoa,
    criar, alterar, restaurar, vistos, marcarVistos, aviso, avisar,
  }), [pronto, erro, modo, hoje, demandas, eu, trocarPessoa, criar, alterar, restaurar, vistos, marcarVistos, aviso, avisar]);

  return <Ctx value={valor}>{children}</Ctx>;
}
