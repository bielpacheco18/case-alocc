'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { encerrada, NIVEIS, ordenarFila, TIPOS, type Demanda } from '@/lib/regras';
import { useFila } from './FilaProvider';
import { Carimbo, dataBR, Etapas, Historico, lerArquivo, tituloDe } from './ui';

export function MeusPedidos() {
  const { eu, ehJuridico } = useFila();
  if (ehJuridico) {
    return (
      <div className="vazio">
        <h1>Meus pedidos</h1>
        <p>Escolha um solicitante em &quot;Você está como&quot; para ver os pedidos dele.</p>
      </div>
    );
  }
  // key: ao trocar de pessoa, a foto de "o que já foi visto" recomeça
  return <Lista key={eu.nome} />;
}

function Lista() {
  const { hoje, demandas, eu, vistos, marcarVistos } = useFila();
  // Foto do que já tinha sido visto ao abrir a tela: o selo "Atualizado" fica até sair dela.
  const [vistosAoAbrir] = useState(vistos);
  const meus = useMemo(() => demandas
    .filter((d) => d.solicitante === eu.nome)
    .sort((a, b) => Number(encerrada(a)) - Number(encerrada(b)) || b.id.localeCompare(a.id)),
  [demandas, eu.nome]);
  const fila = useMemo(() => ordenarFila(demandas, hoje), [demandas, hoje]);

  useEffect(() => { marcarVistos(meus); }, [meus, marcarVistos]);

  if (!meus.length) {
    return (
      <div className="vazio">
        <h1>Meus pedidos</h1>
        <p>Você ainda não abriu nenhum pedido.</p>
        <Link className="botao primario" href="/novo">Abrir o primeiro pedido</Link>
      </div>
    );
  }

  return (
    <>
      <h1>Meus pedidos</h1>
      <div className="pedidos">
        {meus.map((d) => {
          const pos = fila.findIndex((f) => f.id === d.id);
          const novo = d.historico.length > (vistosAoAbrir[d.id] ?? 0) && d.historico.at(-1)?.autor !== eu.nome;
          return (
            <article key={d.id} className="pedido">
              <Carimbo d={d} hoje={hoje} />
              <div className="corpo">
                <h2>{tituloDe(d)} {novo && <span className="novo">Atualizado</span>}</h2>
                <p className="meta">{d.id}, {TIPOS[d.tipo].nome}{d.responsavel ? `. Com ${d.responsavel}` : ''}</p>
                <Etapas d={d} />
                {pos >= 0 && <p className="posicao">É a <b>{pos + 1}ª de {fila.length}</b> na fila do Jurídico.</p>}
                {d.prazoPedido !== d.prazoConsiderado && (
                  <p className="nota">Você pediu para {dataBR(d.prazoPedido)}. A fila considera {dataBR(d.prazoConsiderado)}.</p>
                )}
                {d.ajuste && (
                  <p className="nota ajuste">{d.ajuste.autor} mudou a prioridade para &quot;{NIVEIS[d.ajuste.nivel]}&quot;: {d.ajuste.motivo}</p>
                )}
                {d.status === 'aguardando' && <Responder d={d} />}
                {!encerrada(d) && <Cancelar d={d} />}
                <details><summary>Histórico</summary><Historico d={d} /></details>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

function Responder({ d }: { d: Demanda }) {
  const { eu, alterar, avisar } = useFila();
  const [texto, setTexto] = useState('');
  const [arquivo, setArquivo] = useState<File | undefined>();
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    const resposta = texto.trim();
    if (!resposta) return avisar('Escreva a resposta antes de enviar.');
    setEnviando(true);
    try {
      const anexo = arquivo && await lerArquivo(arquivo, 'resposta');
      await alterar(d.id, (x) => {
        x.status = 'analise';
        if (anexo) x.anexos.push(anexo);
        x.historico.push({ em: new Date().toISOString(), autor: eu.nome, texto: 'Resposta: ' + resposta + (anexo ? ` (anexo: ${anexo.nome})` : '') });
        return x;
      });
      avisar('Resposta enviada.');
    } catch (e) {
      avisar((e as Error).message);
      setEnviando(false);
    }
  }

  return (
    <div className="pendencia">
      <p><b>O Jurídico precisa de você:</b> {d.pergunta}</p>
      <label htmlFor={`r-${d.id}`} className="oculto">Sua resposta</label>
      <textarea id={`r-${d.id}`} rows={2} value={texto} onChange={(e) => setTexto(e.target.value)} />
      <label className="arquivo">Anexo (opcional) <input type="file" onChange={(e) => setArquivo(e.target.files?.[0])} /></label>
      <button type="button" className="primario" disabled={enviando} onClick={enviar}>{enviando ? 'Enviando…' : 'Enviar resposta'}</button>
    </div>
  );
}

function Cancelar({ d }: { d: Demanda }) {
  const { eu, alterar, avisar } = useFila();
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function cancelar() {
    setEnviando(true);
    try {
      await alterar(d.id, (x) => {
        x.status = 'cancelada';
        x.historico.push({ em: new Date().toISOString(), autor: eu.nome, texto: 'Pedido cancelado pelo solicitante.' });
        return x;
      });
      avisar('Pedido cancelado.');
    } catch (e) {
      avisar((e as Error).message);
      setEnviando(false);
    }
  }

  if (!confirmando) return <button type="button" className="discreto" onClick={() => setConfirmando(true)}>Cancelar este pedido</button>;
  return (
    <div className="confirma" role="group" aria-label="Confirmar cancelamento">
      <span>O pedido sai da fila do Jurídico. Para retomar, será preciso abrir outro.</span>
      <button type="button" className="perigo" disabled={enviando} onClick={cancelar}>{enviando ? 'Cancelando…' : 'Sim, cancelar'}</button>
      <button type="button" disabled={enviando} onClick={() => setConfirmando(false)}>Voltar</button>
    </div>
  );
}
