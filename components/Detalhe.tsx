'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { encerrada as fechada, MOTIVOS, NIVEIS, pontuar, STATUS, textoPrazo, TIPOS, type Demanda, type StatusId } from '@/lib/regras';
import { useFila } from './FilaProvider';
import { Composicao, dataBR, diaDe, Historico, Nivel, tituloDe } from './ui';

/** Painel lateral de atendimento. Abre com o id da demanda; fecha com Esc ou o botão. */
export function Detalhe({ id, fechar }: { id: string | null; fechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { demandas } = useFila();
  const d = demandas.find((x) => x.id === id);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (d && !dlg.open) dlg.showModal();
    if (!d && dlg.open) dlg.close();
  }, [d]);

  return (
    <dialog ref={ref} className="detalhe" aria-label="Detalhe da demanda" onClose={fechar}>
      {/* key: os campos do formulário recomeçam vazios ao trocar de demanda */}
      {d && <Conteudo key={d.id} d={d} />}
    </dialog>
  );
}

function Conteudo({ d }: { d: Demanda }) {
  const { hoje, eu, alterar, avisar } = useFila();
  const [pergunta, setPergunta] = useState('');
  const [nivel, setNivel] = useState(d.ajuste ? String(d.ajuste.nivel) : '');
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const t = TIPOS[d.tipo];
  const p = pontuar(d, hoje);
  const encerrada = fechada(d);

  async function mudar(fn: (x: Demanda) => void, texto: string, msg: string) {
    setEnviando(true);
    try {
      await alterar(d.id, (x) => { fn(x); x.historico.push({ em: new Date().toISOString(), autor: eu.nome, texto }); return x; });
      avisar(msg);
    } catch (e) { avisar((e as Error).message); } finally { setEnviando(false); }
  }

  const status = (s: StatusId) => mudar((x) => { x.status = s; x.responsavel = eu.nome; },
    s === 'analise' ? 'Análise iniciada.' : 'Concluída.', s === 'analise' ? 'Análise iniciada.' : 'Demanda concluída.');

  const perguntar = () => {
    const texto = pergunta.trim();
    if (!texto) return avisar('Escreva a pergunta antes de enviar.');
    return mudar((x) => { x.status = 'aguardando'; x.pergunta = texto; x.responsavel = eu.nome; }, 'Pergunta ao solicitante: ' + texto, 'Pergunta enviada.');
  };

  const ajustar = () => {
    const texto = motivo.trim();
    if (texto.length < 10) return avisar('Escreva o motivo do ajuste (ao menos 10 caracteres).');
    const n = Number(nivel) || null;
    return mudar((x) => { x.ajuste = n ? { nivel: n, motivo: texto, autor: eu.nome, em: new Date().toISOString() } : null; },
      n ? `Prioridade ajustada para "${NIVEIS[n]}": ${texto}` : `Prioridade voltou a seguir a regra: ${texto}`, 'Ajuste salvo.');
  };

  return (
    <>
      <form method="dialog" className="fechar"><button aria-label="Fechar"><X size={18} /></button></form>
      <h2>{tituloDe(d)}</h2>
      <p className="meta">{d.id}, {t.nome}. {d.solicitante} ({d.area}), em {diaDe(d.criadoEm)}</p>
      <p><Nivel n={p.nivel} /> {STATUS[d.status]}. Prazo {dataBR(d.prazoConsiderado)}{encerrada ? '' : `, ${textoPrazo(d.prazoConsiderado, hoje)}`}.</p>
      <Composicao p={p} />
      {d.motivo && (
        <p className="nota">Prazo curto. {MOTIVOS[d.motivo].rotulo}{d.justificativa ? `: ${d.justificativa}` : ''}. Data pedida: {dataBR(d.prazoPedido)}.</p>
      )}

      <dl>
        {t.campos.map((c) => (
          <div key={c.id}><dt>{c.rotulo}</dt><dd>{c.tipo === 'data' ? dataBR(d.dados[c.id] ?? '') : d.dados[c.id]}</dd></div>
        ))}
        {t.checklist.filter((q) => d.checklist[q.id]).map((q) => (
          <div key={q.id}><dt>{q.pergunta}</dt><dd>{d.checklist[q.id] === 'sim' ? 'Sim' : 'Não'}</dd></div>
        ))}
      </dl>

      {d.anexos.length > 0 && (
        <>
          <h3>Anexos</h3>
          <ul className="anexos">
            {d.anexos.map((a, i) => {
              const rotulo = t.anexos.find((x) => x.id === a.campo)?.rotulo ?? 'Resposta do solicitante';
              return (
                <li key={i}>{rotulo}:{' '}
                  {a.conteudo?.startsWith('data:')
                    ? <a href={a.conteudo} download={a.nome}>{a.nome}</a>
                    : <>{a.nome} <small>(sem arquivo no protótipo)</small></>}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {!encerrada && (
        <fieldset disabled={enviando} className="atender">
          <h3>Atender</h3>
          <div className="acoes">
            {d.status !== 'analise' && <button type="button" className="primario" onClick={() => status('analise')}>Começar análise</button>}
            <button type="button" onClick={() => status('concluida')}>Concluir</button>
          </div>

          {d.status !== 'aguardando' ? (
            <div className="campo">
              <label htmlFor="perg">Pedir informação ao solicitante</label>
              <textarea id="perg" rows={2} value={pergunta} onChange={(e) => setPergunta(e.target.value)} />
              <button type="button" onClick={perguntar}>Enviar pergunta</button>
            </div>
          ) : <p className="nota">Pergunta enviada: {d.pergunta}</p>}

          <h3>A regra errou? Ajuste o nível</h3>
          <div className="campo">
            <label htmlFor="nivel">Nível</label>
            <select id="nivel" value={nivel} onChange={(e) => setNivel(e.target.value)}>
              <option value="">Seguir a regra ({NIVEIS[p.nivelRegra]})</option>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{NIVEIS[n]}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="motivo-aj">Motivo (aparece na fila e para quem pediu)</label>
            <textarea id="motivo-aj" rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
            <button type="button" onClick={ajustar}>Salvar ajuste</button>
          </div>
        </fieldset>
      )}

      <h3>Histórico</h3>
      <Historico d={d} />
    </>
  );
}
