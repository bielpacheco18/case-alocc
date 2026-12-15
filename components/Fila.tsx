'use client';

import { useMemo, useState } from 'react';
import { combina, diasAguardando, encerrada, faixa, NIVEIS, ordenarFila, porQueNaFrente, pontuar, TIPOS, type Demanda, type Faixa, type TipoId } from '@/lib/regras';
import { useFila } from './FilaProvider';
import { Detalhe } from './Detalhe';
import { Carimbo, Composicao, diaDe, ICONES, Nivel, tituloDe } from './ui';

type Filtro = 'todas' | Faixa;

export function Fila() {
  const { hoje, demandas, ehJuridico, trocarPessoa, restaurar, avisar, modo } = useFila();
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [aberta, setAberta] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState<TipoId | ''>('');
  const [confirmaRestaurar, setConfirmaRestaurar] = useState(false);

  const fila = useMemo(() => ordenarFila(demandas, hoje), [demandas, hoje]);

  if (!ehJuridico) {
    return (
      <div className="vazio">
        <h1>Fila do Jurídico</h1>
        <p>Esta tela é de quem atende os pedidos.</p>
        <button type="button" className="primario" onClick={() => trocarPessoa('Ana Prado')}>Ver como Ana Prado (Jurídico)</button>
      </div>
    );
  }

  // Os contadores incluem o que aguarda o solicitante: o prazo continua correndo.
  const abertas = demandas.filter((d) => !encerrada(d));
  const conta = (f: Faixa) => abertas.filter((d) => faixa(d.prazoConsiderado, hoje) === f).length;
  const contadores: [Filtro, string, number][] = [
    ['todas', 'Abertas', abertas.length], ['vencida', 'Vencidas', conta('vencida')],
    ['hoje', 'Vencem hoje', conta('hoje')], ['semana', 'Até domingo', conta('semana')],
  ];
  const filtrando = filtro !== 'todas' || busca.trim() !== '' || tipo !== '';
  const passa = (d: Demanda) => (filtro === 'todas' || faixa(d.prazoConsiderado, hoje) === filtro) && (!tipo || d.tipo === tipo) && combina(d, busca);
  const visiveis = fila.map((d, i) => [d, i + 1] as const).filter(([d]) => passa(d));
  const pendentes = demandas.filter((d) => d.status === 'aguardando' && passa(d));
  const ajustes = demandas.filter((d) => d.ajuste && !encerrada(d)).sort((a, b) => b.ajuste!.em.localeCompare(a.ajuste!.em));
  const primeira = fila[0];

  const linha = (d: Demanda, pos?: number) => {
    const p = pontuar(d, hoje);
    const Icone = ICONES[d.tipo];
    const espera = diasAguardando(d, hoje);
    return (
      <li key={d.id}>
        <button type="button" className="linha" onClick={() => setAberta(d.id)} data-id={d.id}>
          <span className="pos">{pos ? `${pos}º` : ''}</span>
          <Carimbo d={d} hoje={hoje} />
          <span className="quem">
            <strong>{tituloDe(d)}</strong>
            <span><Icone size={14} aria-hidden="true" /> {TIPOS[d.tipo].nome}, por {d.solicitante} ({d.area})
              {d.status === 'analise' && <>. Em análise com {d.responsavel}</>}</span>
            {espera !== null && <span className={espera >= 3 ? 'espera longa' : 'espera'}>{espera === 0 ? 'Pergunta enviada hoje' : `Sem resposta há ${espera} ${espera === 1 ? 'dia útil' : 'dias úteis'}`}{espera >= 3 && '. O prazo continua correndo'}</span>}
            {d.ajuste && <span className="ajuste">Ajustada por {d.ajuste.autor}: {d.ajuste.motivo}</span>}
            {d.prazoPedido !== d.prazoConsiderado && <span>Pediu para {dataCurta(d.prazoPedido)}, sem fato externo</span>}
          </span>
          <span className="peso"><Nivel n={p.nivel} /><small>{p.total} pts</small></span>
        </button>
      </li>
    );
  };

  return (
    <>
      <h1>Fila do Jurídico</h1>
      <div className="contadores" role="group" aria-label="Filtrar por prazo">
        {contadores.map(([id, nome, n]) => (
          <button key={id} type="button" className={`contador ${id}`} aria-pressed={filtro === id} onClick={() => setFiltro(id)}>
            <b>{n}</b>{nome}
          </button>
        ))}
      </div>

      <div className="busca" role="search">
        <label className="oculto" htmlFor="busca">Buscar na fila</label>
        <input id="busca" type="search" placeholder="Buscar por número, nome, solicitante ou área" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <label className="oculto" htmlFor="tipo-f">Filtrar por tipo</label>
        <select id="tipo-f" value={tipo} onChange={(e) => setTipo(e.target.value as TipoId | '')}>
          <option value="">Todos os tipos</option>
          {(Object.keys(TIPOS) as TipoId[]).map((t) => <option key={t} value={t}>{TIPOS[t].nome}</option>)}
        </select>
        {filtrando && <button type="button" onClick={() => { setFiltro('todas'); setBusca(''); setTipo(''); }}>Limpar filtros</button>}
      </div>

      {primeira && !filtrando && (
        <section className="agora" aria-labelledby="agora-titulo">
          <Carimbo d={primeira} hoje={hoje} grande />
          <div className="agora-texto">
            <p className="chamada">Atacar agora</p>
            <h2 id="agora-titulo">{tituloDe(primeira)}</h2>
            <p className="meta">{primeira.id}, {TIPOS[primeira.tipo].nome}, pedido por {primeira.solicitante}</p>
            <p className="porque">{porQueNaFrente(primeira, fila[1], hoje)}</p>
            <Composicao p={primeira.p} />
          </div>
          <button type="button" className="primario" onClick={() => setAberta(primeira.id)}>Abrir demanda</button>
        </section>
      )}

      {visiveis.length
        ? <ul className="lista">{visiveis.map(([d, pos]) => linha(d, pos))}</ul>
        : <p className="vazio-curto">Nada na fila com estes filtros.</p>}

      {pendentes.length > 0 && (
        <>
          <h2>Aguardando o solicitante</h2>
          <ul className="lista parada">{pendentes.map((d) => linha(d))}</ul>
        </>
      )}

      <details className="regra">
        <summary>Como a ordem é calculada</summary>
        <p>Primeiro o nível, depois os pontos. Empate: vence primeiro, depois entrou primeiro.</p>
        <table>
          <tbody>
            <tr><th>Prazo</th><td>vencida 50, hoje 45, até 2 dias úteis 35, até 5: 25, até 10: 10</td></tr>
            <tr><th>Risco do tipo</th><td>notificação 30, contratos 15, NDA e consulta 5</td></tr>
            <tr><th>Valor</th><td>a partir de R$ 1 milhão 15, de R$ 100 mil 10, abaixo disso 5</td></tr>
            <tr><th>Espera</th><td>2 por dia útil parado, até 10</td></tr>
            <tr><th>Nível</th><td>Crítica 65 ou mais, Alta 45, Normal 25, Baixa abaixo de 25</td></tr>
          </tbody>
        </table>
        <p>Quem pede não escolhe urgência. O Jurídico pode trocar o nível, sempre com motivo visível para todos.</p>
      </details>
      {ajustes.length > 0 && (
        <details className="regra">
          <summary>Ajustes manuais em aberto ({ajustes.length})</summary>
          <ul>{ajustes.map((d) => (
            <li key={d.id}><b>{d.id}</b> {tituloDe(d)}: &quot;{NIVEIS[d.ajuste!.nivel]}&quot; por {d.ajuste!.autor} em {diaDe(d.ajuste!.em)}. {d.ajuste!.motivo}</li>
          ))}</ul>
        </details>
      )}

      <div className="rodape-demo">
        {!confirmaRestaurar
          ? <button type="button" className="discreto" onClick={() => setConfirmaRestaurar(true)}>Restaurar dados de exemplo</button>
          : (
            <div className="confirma" role="group" aria-label="Confirmar restauração">
              <span>{modo === 'remoto' ? 'Apaga todos os pedidos da fila compartilhada e volta aos exemplos.' : 'Apaga os pedidos guardados neste navegador e volta aos exemplos.'}</span>
              <button type="button" className="perigo" onClick={async () => {
                try { await restaurar(); avisar('Dados de exemplo restaurados.'); } catch (e) { avisar((e as Error).message); }
                setConfirmaRestaurar(false);
              }}>Sim, restaurar</button>
              <button type="button" onClick={() => setConfirmaRestaurar(false)}>Voltar</button>
            </div>
          )}
      </div>

      <Detalhe id={aberta} fechar={() => setAberta(null)} />
    </>
  );
}

const dataCurta = (s: string) => s.slice(5).split('-').reverse().join('/');
