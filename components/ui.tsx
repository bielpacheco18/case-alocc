'use client';

import { FileText, Handshake, Landmark, Lock, CircleHelp, type LucideIcon } from 'lucide-react';
import { encerrada, faixa, hojeLocal, NIVEIS, textoPrazo, TIPOS, type Demanda, type Pontos, type TipoId } from '@/lib/regras';

export const ICONES: Record<TipoId, LucideIcon> = {
  fornecedor: FileText, cliente: Handshake, notificacao: Landmark, nda: Lock, consulta: CircleHelp,
};

export const dataBR = (s: string) => s.slice(0, 10).split('-').reverse().join('/');
export const curta = (s: string) => dataBR(s).slice(0, 5);
/** Data de um carimbo de hora ISO, no fuso do escritório. */
export const diaDe = (iso: string) => curta(hojeLocal(new Date(iso)));
export const tituloDe = (d: Demanda) => TIPOS[d.tipo].titulo(d.dados);

/** O carimbo de prazo: a peça que se lê antes de qualquer texto. */
export function Carimbo({ d, hoje, grande }: { d: Demanda; hoje: string; grande?: boolean }) {
  const fechada = encerrada(d);
  const f = fechada ? 'fechada' : faixa(d.prazoConsiderado, hoje);
  return (
    <div className={`carimbo ${f}${grande ? ' grande' : ''}`}>
      <strong>{curta(d.prazoConsiderado)}</strong>
      <span>{fechada ? (d.status === 'cancelada' ? 'cancelada' : 'concluída') : textoPrazo(d.prazoConsiderado, hoje)}</span>
    </div>
  );
}

export const Nivel = ({ n }: { n: number }) => <span className={`nivel n${n}`}>{NIVEIS[n]}</span>;

const PARTES = [['prazo', 'Prazo'], ['risco', 'Risco'], ['valor', 'Valor'], ['espera', 'Espera']] as const;

export function Composicao({ p }: { p: Pontos }) {
  const partes = PARTES.filter(([k]) => p.partes[k] > 0);
  return (
    <div className="composicao">
      <div className="barra" aria-hidden="true">
        {partes.map(([k]) => <i key={k} className={`c-${k}`} style={{ width: `${p.partes[k]}%` }} />)}
      </div>
      <div className="legenda">
        {partes.map(([k, nome]) => <span key={k}><i className={`c-${k}`} />{nome} {p.partes[k]}</span>)}
        <b>{p.total} pontos</b>
      </div>
    </div>
  );
}

export function Historico({ d }: { d: Demanda }) {
  return (
    <ol className="historico">
      {[...d.historico].reverse().map((e, i) => (
        <li key={i}><time>{diaDe(e.em)}</time><span><b>{e.autor}</b> {e.texto}</span></li>
      ))}
    </ol>
  );
}

export function Etapas({ d }: { d: Demanda }) {
  if (d.status === 'cancelada') return <p className="meta">Pedido cancelado. Saiu da fila do Jurídico.</p>;
  const atual = d.status === 'concluida' ? 2 : d.status === 'nova' ? 0 : 1;
  const nomes = ['Na fila', d.status === 'aguardando' ? 'Aguardando você' : 'Em análise', 'Concluída'];
  return (
    <ol className="etapas">
      {nomes.map((n, i) => (
        <li key={n} className={i < atual ? 'feita' : i === atual ? 'atual' : ''} aria-current={i === atual ? 'step' : undefined}>{n}</li>
      ))}
    </ol>
  );
}

/** Lê o arquivo para guardar junto do registro. Acima do limite, guarda só o nome. */
const MAX_ANEXO = 700 * 1024;
export function lerArquivo(arquivo: File, campo: string) {
  const info = { campo, nome: arquivo.name, tamanho: arquivo.size };
  if (arquivo.size > MAX_ANEXO) return Promise.resolve(info);
  return new Promise<typeof info & { conteudo?: string }>((ok, falhou) => {
    const fr = new FileReader();
    fr.onload = () => ok({ ...info, conteudo: String(fr.result) });
    fr.onerror = () => falhou(new Error('Não foi possível ler o arquivo.'));
    fr.readAsDataURL(arquivo);
  });
}
