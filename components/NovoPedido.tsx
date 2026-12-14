'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import {
  anexosVisiveis, montarDemanda, MOTIVOS, pendencias, prazoMinimo, precisaMotivo, TIPOS,
  type Campo, type MotivoId, type Rascunho, type Resposta, type TipoId,
} from '@/lib/regras';
import { useFila } from './FilaProvider';
import { dataBR, ICONES, lerArquivo } from './ui';

const novo = (tipo: TipoId): Rascunho => ({ tipo, dados: {}, checklist: {}, anexos: {}, prazo: '', motivo: '', justificativa: '' });

// Pendência -> id do campo que recebe o foco ao clicar nela
const alvo = (campo: string) =>
  campo.startsWith('check-') ? `q-${campo.slice(6)}-sim`
    : campo.startsWith('anexo-') ? `a-${campo.slice(6)}`
      : campo === 'motivo' ? 'motivo-vencimento'
        : campo === 'justificativa' ? 'f-just' : `f-${campo}`;

export function NovoPedido() {
  const { hoje, eu, ehJuridico, criar, avisar } = useFila();
  const router = useRouter();
  const [r, setR] = useState<Rascunho | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (!r) {
    return (
      <>
        <h1>Do que você precisa?</h1>
        <p className="sub">Escolha o tipo. Antes de preencher, você vê tudo o que o Jurídico precisa para começar.</p>
        {ehJuridico && <p className="nota">Você está como alguém do Jurídico. Para testar como solicitante, troque a pessoa no menu.</p>}
        <div className="tipos">
          {(Object.keys(TIPOS) as TipoId[]).map((id) => {
            const Icone = ICONES[id];
            return (
              <button key={id} type="button" className="tipo" onClick={() => setR(novo(id))}>
                <Icone size={22} aria-hidden="true" />
                <strong>{TIPOS[id].nome}</strong>
                <span>{TIPOS[id].resumo}</span>
              </button>
            );
          })}
        </div>
      </>
    );
  }

  const t = TIPOS[r.tipo];
  const falta = pendencias(r, hoje);
  const curto = precisaMotivo(r.tipo, r.prazo, hoje) && r.prazo >= hoje;
  const set = (parte: Partial<Rascunho>) => setR({ ...r, ...parte });
  const dado = (id: string, v: string) => set({ dados: { ...r.dados, [id]: v } });

  async function anexar(campo: string, arquivo?: File) {
    const anexos = { ...r!.anexos };
    try {
      if (arquivo) anexos[campo] = await lerArquivo(arquivo, campo);
      else delete anexos[campo];
      setR((atual) => (atual ? { ...atual, anexos } : atual));
    } catch (e) { avisar((e as Error).message); }
  }

  async function enviar() {
    if (falta.length || !r) return;
    setEnviando(true);
    try {
      const criada = await criar(montarDemanda(r, eu, hoje, new Date().toISOString()));
      avisar(`Pedido ${criada.id} enviado.`);
      router.push('/meus');
    } catch (e) {
      avisar((e as Error).message);
      setEnviando(false);
    }
  }

  const campo = (c: Campo) => {
    const v = r.dados[c.id] ?? '';
    const comum = { id: `f-${c.id}`, value: v, onChange: (e: { target: { value: string } }) => dado(c.id, e.target.value) };
    return (
      <div className="campo" key={c.id}>
        <label htmlFor={`f-${c.id}`}>{c.rotulo}</label>
        {c.tipo === 'area' ? <textarea rows={3} {...comum} />
          : c.tipo === 'opcao' ? (
            <select {...comum}><option value="">Selecione</option>{c.opcoes!.map((o) => <option key={o}>{o}</option>)}</select>
          ) : c.tipo === 'data' ? <input type="date" max={hoje} {...comum} />
            : c.tipo === 'numero' ? <input type="number" min={1} {...comum} />
              : <input type="text" inputMode={c.tipo === 'valor' ? 'decimal' : undefined} placeholder={c.tipo === 'valor' ? '0,00' : undefined} {...comum} />}
        {c.dica && <small>{c.dica}</small>}
      </div>
    );
  };

  return (
    <>
      <button type="button" className="voltar" onClick={() => setR(null)}><ArrowLeft size={16} /> Trocar o tipo</button>
      <h1>{t.nome}</h1>
      <div className="formulario">
        <form onSubmit={(e) => { e.preventDefault(); enviar(); }} noValidate>
          <h2>Confirme antes de enviar</h2>
          {t.checklist.map((q) => (
            <fieldset key={q.id} className="pergunta">
              <legend>{q.pergunta}</legend>
              <div className="sim-nao">
                {(['sim', 'nao'] as Resposta[]).map((v) => (
                  <label key={v}>
                    <input type="radio" id={`q-${q.id}-${v}`} name={`q-${q.id}`} value={v} checked={r.checklist[q.id] === v}
                      onChange={() => set({ checklist: { ...r.checklist, [q.id]: v } })} />
                    {v === 'sim' ? 'Sim' : 'Não'}
                  </label>
                ))}
              </div>
              {q.exigeSim && <small>Precisa ser &quot;Sim&quot; para enviar</small>}
            </fieldset>
          ))}

          <h2>Dados do pedido</h2>
          {t.campos.map(campo)}
          <div className="campo">
            <label htmlFor="f-prazo">{t.rotuloPrazo}</label>
            <input id="f-prazo" type="date" value={r.prazo} onChange={(e) => set({ prazo: e.target.value })} />
            <small>{t.sla
              ? `O Jurídico precisa de ${t.sla} dias úteis. A partir de ${dataBR(prazoMinimo(r.tipo, hoje))} não é preciso justificar.`
              : 'A data que está no documento recebido.'}</small>
          </div>

          {curto && (
            <div className="curto">
              <fieldset>
                <legend>Essa data é menor que o prazo mínimo. O que a define?</legend>
                {(Object.keys(MOTIVOS) as MotivoId[]).map((id) => (
                  <label key={id}>
                    <input type="radio" id={`motivo-${id}`} name="motivo" value={id} checked={r.motivo === id} onChange={() => set({ motivo: id })} />
                    {MOTIVOS[id].rotulo}
                  </label>
                ))}
              </fieldset>
              {r.motivo && MOTIVOS[r.motivo].conta && (
                <div className="campo">
                  <label htmlFor="f-just">Qual é o fato? (multa, vencimento, reunião marcada)</label>
                  <textarea id="f-just" rows={2} value={r.justificativa} onChange={(e) => set({ justificativa: e.target.value })} />
                </div>
              )}
              {r.motivo && (
                <p className="efeito">{MOTIVOS[r.motivo].conta
                  ? `A fila vai considerar ${dataBR(r.prazo)}. O Jurídico vê a justificativa e pode rever.`
                  : `A fila vai considerar ${dataBR(prazoMinimo(r.tipo, hoje))}. Sua data aparece como desejada, mas não passa na frente de outros pedidos.`}</p>
              )}
            </div>
          )}

          {anexosVisiveis(r.tipo, r.checklist).length > 0 && <h2>Anexos</h2>}
          {anexosVisiveis(r.tipo, r.checklist).map((a) => (
            <div className="campo" key={a.id}>
              <label htmlFor={`a-${a.id}`}>{a.rotulo}</label>
              <input id={`a-${a.id}`} type="file" accept={a.aceita} onChange={(e) => anexar(a.id, e.target.files?.[0])} />
              {r.anexos[a.id] && (
                <small className="ok"><Check size={14} /> {r.anexos[a.id]!.nome}
                  {!r.anexos[a.id]!.conteudo && ' (arquivo grande: o protótipo guarda só o nome)'}</small>
              )}
            </div>
          ))}
        </form>

        <aside className="falta" aria-live="polite">
          <h2>{falta.length ? `Falta${falta.length > 1 ? 'm' : ''} ${falta.length} ${falta.length > 1 ? 'itens' : 'item'}` : 'Tudo certo para enviar'}</h2>
          <ul>
            {falta.map((f) => (
              <li key={f.campo}>
                <button type="button" className="link" onClick={() => document.getElementById(alvo(f.campo))?.focus()}>{f.texto}</button>
              </li>
            ))}
          </ul>
          <button type="button" className="primario" disabled={falta.length > 0 || enviando} onClick={enviar}>
            {enviando ? 'Enviando…' : 'Enviar pedido'}
          </button>
        </aside>
      </div>
    </>
  );
}
