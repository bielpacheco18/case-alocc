/* Regras de negócio da Fila do Jurídico. Sem React e sem rede: roda no navegador, no servidor e nos testes. */

export type TipoId = 'fornecedor' | 'cliente' | 'notificacao' | 'nda' | 'consulta';
export type StatusId = 'nova' | 'analise' | 'aguardando' | 'concluida' | 'cancelada';
export type MotivoId = 'vencimento' | 'judicial' | 'assinatura' | 'preferencia';
export type Resposta = 'sim' | 'nao';
export type Faixa = 'vencida' | 'hoje' | 'semana' | 'depois';

export interface Campo {
  id: string;
  rotulo: string;
  tipo: 'texto' | 'cnpj' | 'area' | 'valor' | 'numero' | 'opcao' | 'data';
  dica?: string;
  min?: number;
  opcoes?: string[];
  ateHoje?: boolean;
}
export interface AnexoDef { id: string; rotulo: string; aceita: string; se?: [string, Resposta] }
export interface Pergunta { id: string; pergunta: string; exigeSim?: boolean }
export interface TipoDef {
  nome: string;
  resumo: string;
  risco: number;
  sla: number;
  rotuloPrazo: string;
  prazoExterno?: boolean;
  titulo: (d: Record<string, string>) => string;
  campos: Campo[];
  anexos: AnexoDef[];
  checklist: Pergunta[];
}

export interface Arquivo { campo: string; nome: string; tamanho: number; conteudo?: string }
export interface Evento { em: string; autor: string; texto: string }
export interface Ajuste { nivel: number; motivo: string; autor: string; em: string }

export interface Demanda {
  id: string;
  tipo: TipoId;
  solicitante: string;
  area: string;
  dados: Record<string, string>;
  criadoEm: string;
  prazoPedido: string;
  prazoConsiderado: string;
  motivo: MotivoId | null;
  justificativa: string;
  checklist: Record<string, Resposta>;
  anexos: Arquivo[];
  status: StatusId;
  ajuste: Ajuste | null;
  responsavel: string | null;
  pergunta?: string;
  historico: Evento[];
}

export interface Rascunho {
  tipo: TipoId;
  dados: Record<string, string>;
  checklist: Record<string, Resposta>;
  anexos: Record<string, Arquivo | undefined>;
  prazo: string;
  motivo: MotivoId | '';
  justificativa: string;
}

// ---------- Tipos de demanda ----------
// sla = dias úteis mínimos que o Jurídico precisa. risco = pontos fixos do tipo.
const DOC = '.pdf,.doc,.docx,.png,.jpg,.jpeg';

export const TIPOS: Record<TipoId, TipoDef> = {
  fornecedor: {
    nome: 'Revisão de contrato com fornecedor',
    resumo: 'Antes de assinar com quem presta serviço ou vende para o grupo.',
    risco: 15, sla: 7, rotuloPrazo: 'Data-limite para assinatura',
    titulo: (d) => d.razao,
    campos: [
      { id: 'razao', rotulo: 'Razão social do fornecedor', tipo: 'texto' },
      { id: 'cnpj', rotulo: 'CNPJ', tipo: 'cnpj', dica: '00.000.000/0000-00 (aceita letras)' },
      { id: 'objeto', rotulo: 'Objeto do contrato', tipo: 'area', min: 20, dica: 'O que será contratado e para quê' },
      { id: 'valor', rotulo: 'Valor total (R$)', tipo: 'valor' },
      { id: 'vigencia', rotulo: 'Vigência (meses)', tipo: 'numero' },
    ],
    anexos: [
      { id: 'minuta', rotulo: 'Minuta do contrato', aceita: DOC },
      { id: 'anterior', rotulo: 'Contrato anterior com o fornecedor', aceita: DOC, se: ['existeAnterior', 'sim'] },
    ],
    checklist: [
      { id: 'gestor', pergunta: 'O gestor da área já aprovou a contratação?', exigeSim: true },
      { id: 'existeAnterior', pergunta: 'Já existe contrato anterior com este fornecedor?' },
      { id: 'final', pergunta: 'A minuta anexada é a versão final da outra parte?' },
    ],
  },
  cliente: {
    nome: 'Contrato com cliente',
    resumo: 'Elaboração ou revisão de contrato para uma família atendida.',
    risco: 15, sla: 5, rotuloPrazo: 'Data prevista de assinatura',
    titulo: (d) => d.cliente,
    campos: [
      { id: 'cliente', rotulo: 'Nome do cliente', tipo: 'texto' },
      { id: 'servico', rotulo: 'Tipo de serviço contratado', tipo: 'opcao', opcoes: ['Gestão patrimonial', 'Consultoria de investimentos', 'Planejamento sucessório', 'Concierge e serviços administrativos', 'Outro'] },
      { id: 'condicoes', rotulo: 'Condições comerciais aprovadas', tipo: 'area', min: 20, dica: 'Taxa, periodicidade, exceções negociadas' },
      { id: 'assessor', rotulo: 'Assessor responsável', tipo: 'texto' },
      { id: 'valor', rotulo: 'Receita anual estimada (R$)', tipo: 'valor' },
    ],
    anexos: [{ id: 'proposta', rotulo: 'Proposta comercial aprovada', aceita: DOC }],
    checklist: [
      { id: 'comercial', pergunta: 'As condições comerciais foram aprovadas pelo gestor comercial?', exigeSim: true },
      { id: 'kyc', pergunta: 'O cadastro (KYC) do cliente está concluído?', exigeSim: true },
      { id: 'excecao', pergunta: 'Há alguma cláusula fora do modelo padrão?' },
    ],
  },
  notificacao: {
    nome: 'Notificação ou ofício recebido',
    resumo: 'Chegou algo de órgão público, justiça ou contraparte com prazo para responder.',
    risco: 30, sla: 0, rotuloPrazo: 'Prazo legal para resposta', prazoExterno: true,
    titulo: (d) => d.remetente,
    campos: [
      { id: 'remetente', rotulo: 'Quem enviou', tipo: 'texto', dica: 'Órgão, tribunal ou empresa' },
      { id: 'recebido', rotulo: 'Data em que chegou', tipo: 'data', ateHoje: true },
      { id: 'assunto', rotulo: 'Do que se trata', tipo: 'area', min: 20 },
      { id: 'valor', rotulo: 'Valor envolvido (R$, use 0 se não houver)', tipo: 'valor' },
    ],
    anexos: [{ id: 'documento', rotulo: 'Documento recebido (completo)', aceita: DOC }],
    checklist: [
      { id: 'completo', pergunta: 'O anexo tem todas as páginas, inclusive o comprovante de recebimento?', exigeSim: true },
      { id: 'respondido', pergunta: 'Alguém já respondeu ou falou com o remetente?' },
    ],
  },
  nda: {
    nome: 'Acordo de confidencialidade (NDA)',
    resumo: 'Antes de trocar informação sensível com um terceiro.',
    risco: 5, sla: 3, rotuloPrazo: 'Preciso assinar até',
    titulo: (d) => d.contraparte,
    campos: [
      { id: 'contraparte', rotulo: 'Contraparte', tipo: 'texto' },
      { id: 'cnpj', rotulo: 'CNPJ da contraparte', tipo: 'cnpj', dica: '00.000.000/0000-00 (aceita letras)' },
      { id: 'finalidade', rotulo: 'Finalidade da troca de informações', tipo: 'area', min: 20 },
      { id: 'formato', rotulo: 'Quem revela informação', tipo: 'opcao', opcoes: ['Os dois lados (mútuo)', 'Só o grupo Alocc', 'Só a contraparte'] },
    ],
    anexos: [],
    checklist: [
      { id: 'dados', pergunta: 'Haverá compartilhamento de dados de clientes?' },
      { id: 'antes', pergunta: 'Confirmo que nenhuma informação sensível foi enviada ainda?' },
    ],
  },
  consulta: {
    nome: 'Consulta ou parecer',
    resumo: 'Uma dúvida jurídica que trava uma decisão.',
    risco: 5, sla: 5, rotuloPrazo: 'Preciso da resposta até',
    titulo: (d) => d.pergunta,
    campos: [
      { id: 'pergunta', rotulo: 'Sua pergunta, em uma frase', tipo: 'texto', min: 15 },
      { id: 'contexto', rotulo: 'Contexto', tipo: 'area', min: 40, dica: 'O que aconteceu, quem está envolvido, o que você já sabe' },
      { id: 'decisao', rotulo: 'Que decisão depende da resposta', tipo: 'area', min: 15 },
    ],
    anexos: [],
    checklist: [{ id: 'base', pergunta: 'Já procurei a resposta em políticas internas ou pedidos anteriores?', exigeSim: true }],
  },
};

export const ehTipo = (t: unknown): t is TipoId => typeof t === 'string' && Object.hasOwn(TIPOS, t);

// Fatos verificáveis que permitem pedir abaixo do prazo mínimo.
export const MOTIVOS: Record<MotivoId, { rotulo: string; conta: boolean }> = {
  vencimento: { rotulo: 'Contrato ou obrigação vence nessa data', conta: true },
  judicial: { rotulo: 'Prazo legal, judicial ou de órgão regulador', conta: true },
  assinatura: { rotulo: 'Assinatura já agendada com a outra parte', conta: true },
  preferencia: { rotulo: 'Gostaria de receber antes, sem fato externo', conta: false },
};
const ehMotivo = (m: unknown): m is MotivoId => typeof m === 'string' && Object.hasOwn(MOTIVOS, m);

export const STATUS: Record<StatusId, string> = {
  nova: 'Na fila', analise: 'Em análise', aguardando: 'Aguardando solicitante', concluida: 'Concluída', cancelada: 'Cancelada',
};

export const NIVEIS: Record<number, string> = { 5: 'Fazer primeiro', 4: 'Crítica', 3: 'Alta', 2: 'Normal', 1: 'Baixa' };

// ---------- Datas (sempre 'AAAA-MM-DD', sem fuso) ----------
const FERIADOS = new Set([
  '2026-01-01', '2026-02-16', '2026-02-17', '2026-04-03', '2026-04-21', '2026-05-01', '2026-06-04',
  '2026-09-07', '2026-10-12', '2026-11-02', '2026-11-15', '2026-11-20', '2026-12-25',
  '2027-01-01', '2027-02-08', '2027-02-09', '2027-03-26', '2027-04-21', '2027-05-01', '2027-05-27',
  '2027-09-07', '2027-10-12', '2027-11-02', '2027-11-15', '2027-11-20', '2027-12-25',
]);

const paraData = (s: string) => new Date(s + 'T12:00:00Z');
const paraTexto = (d: Date) => d.toISOString().slice(0, 10);
export const somaDias = (s: string, n: number) => { const d = paraData(s); d.setUTCDate(d.getUTCDate() + n); return paraTexto(d); };
const ehUtil = (s: string) => { const dia = paraData(s).getUTCDay(); return dia !== 0 && dia !== 6 && !FERIADOS.has(s); };

/** Data de hoje no fuso do escritório (Rio), igual no navegador e no servidor. */
export function hojeLocal(agora: Date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
}

export function somaUteis(s: string, n: number) {
  let d = s;
  const passo = n < 0 ? -1 : 1;
  for (let falta = Math.abs(n); falta > 0;) {
    d = somaDias(d, passo);
    if (ehUtil(d)) falta--;
  }
  return d;
}

/** Dias úteis de `de` até `ate` (negativo se `ate` já passou). */
export function diasUteis(de: string, ate: string) {
  if (de === ate) return 0;
  const sinal = ate > de ? 1 : -1;
  let a = sinal > 0 ? de : ate;
  const b = sinal > 0 ? ate : de;
  let n = 0;
  while (a < b) { a = somaDias(a, 1); if (ehUtil(a)) n++; }
  return n * sinal;
}

export const fimDaSemana = (hoje: string) => somaDias(hoje, (7 - paraData(hoje).getUTCDay()) % 7);

/** Em que faixa de prazo a demanda está, por data de calendário. */
export function faixa(prazo: string, hoje: string): Faixa {
  if (prazo < hoje) return 'vencida';
  if (prazo === hoje) return 'hoje';
  if (prazo <= fimDaSemana(hoje)) return 'semana';
  return 'depois';
}

// ---------- Anti-"tudo é urgente" ----------
export const prazoMinimo = (tipo: TipoId, hoje: string) => somaUteis(hoje, TIPOS[tipo].sla);

export const precisaMotivo = (tipo: TipoId, prazo: string, hoje: string) =>
  !TIPOS[tipo].prazoExterno && Boolean(prazo) && prazo < prazoMinimo(tipo, hoje);

/** Data que a fila usa. Só antecipa abaixo do mínimo quando existe fato verificável. */
export function prazoConsiderado(tipo: TipoId, prazoPedido: string, motivo: string | null | undefined, hoje: string) {
  if (!precisaMotivo(tipo, prazoPedido, hoje)) return prazoPedido;
  return ehMotivo(motivo) && MOTIVOS[motivo].conta ? prazoPedido : prazoMinimo(tipo, hoje);
}

// ---------- Prioridade ----------
export interface Pontos {
  partes: { prazo: number; risco: number; valor: number; espera: number };
  total: number;
  nivelRegra: number;
  nivel: number;
  diasAberta: number;
}

function pontosPrazo(prazo: string, hoje: string) {
  if (prazo < hoje) return 50;
  if (prazo === hoje) return 45;
  const n = diasUteis(hoje, prazo);
  if (n <= 2) return 35;
  if (n <= 5) return 25;
  if (n <= 10) return 10;
  return 0;
}

const pontosValor = (v: number) => (v >= 1e6 ? 15 : v >= 1e5 ? 10 : v > 0 ? 5 : 0);

export function pontuar(dem: Demanda, hoje: string): Pontos {
  const aberta = Math.max(0, diasUteis(dem.criadoEm.slice(0, 10), hoje));
  const partes = {
    prazo: pontosPrazo(dem.prazoConsiderado, hoje),
    risco: TIPOS[dem.tipo].risco,
    valor: pontosValor(lerValor(dem.dados.valor) || 0), // vem como o usuário digitou
    espera: Math.min(10, aberta * 2),
  };
  const total = partes.prazo + partes.risco + partes.valor + partes.espera;
  const nivelRegra = total >= 65 ? 4 : total >= 45 ? 3 : total >= 25 ? 2 : 1;
  const nivel = dem.ajuste ? dem.ajuste.nivel : nivelRegra;
  return { partes, total, nivelRegra, nivel, diasAberta: aberta };
}

export type NaFila = Demanda & { p: Pontos };

/** Fila de trabalho: só o que depende do Jurídico, já na ordem de ataque. */
export function ordenarFila(demandas: Demanda[], hoje: string): NaFila[] {
  return demandas
    .filter((d) => d.status === 'nova' || d.status === 'analise')
    .map((d) => ({ ...d, p: pontuar(d, hoje) }))
    .sort((a, b) =>
      b.p.nivel - a.p.nivel ||
      b.p.total - a.p.total ||
      a.prazoConsiderado.localeCompare(b.prazoConsiderado) ||
      a.criadoEm.localeCompare(b.criadoEm));
}

export function textoPrazo(prazo: string, hoje: string) {
  if (prazo === hoje) return 'vence hoje';
  const n = diasUteis(hoje, prazo);
  if (prazo < hoje) {
    const atraso = Math.max(1, Math.abs(n));
    return `vencida há ${atraso} ${atraso === 1 ? 'dia útil' : 'dias úteis'}`;
  }
  if (n <= 1) return 'vence no próximo dia útil';
  return `vence em ${n} dias úteis`;
}

/** Frase que explica por que `a` está na frente de `b`. */
export function porQueNaFrente(a: NaFila, b: NaFila | undefined, hoje: string) {
  if (!b) return 'É a única demanda aberta na fila.';
  if (a.ajuste && a.p.nivel > b.p.nivel) return `O Jurídico ajustou o nível para "${NIVEIS[a.p.nivel]}": ${a.ajuste.motivo}`;
  if (b.ajuste && (b.p.nivelRegra > a.p.nivel || (b.p.nivelRegra === a.p.nivel && b.p.total > a.p.total))) {
    return 'A demanda seguinte foi rebaixada manualmente pelo Jurídico.';
  }
  const nomes = { prazo: 'prazo', risco: 'risco do tipo', valor: 'valor envolvido', espera: 'tempo de espera' } as const;
  const chaves = Object.keys(nomes) as (keyof typeof nomes)[];
  const difs = chaves.map((k) => [nomes[k], a.p.partes[k] - b.p.partes[k]] as const);
  const lista = (itens: string[]) => itens.join(', ').replace(/, ([^,]*)$/, ' e $1');
  const ganha = lista(difs.filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]).map(([nome, n]) => `${nome} (+${n})`));
  const perde = lista(difs.filter(([, n]) => n < 0).map(([nome, n]) => `${nome} (${n})`));
  if (a.p.total === b.p.total) {
    return a.prazoConsiderado < b.prazoConsiderado
      ? `Empata em pontos com a próxima e vence antes (${textoPrazo(a.prazoConsiderado, hoje)}).`
      : 'Empata em pontos e prazo com a próxima; entrou primeiro na fila.';
  }
  return `Soma ${a.p.total} pontos contra ${b.p.total} da próxima. Ganha em ${ganha}${perde ? `, mesmo perdendo em ${perde}` : ''}.`;
}

// ---------- Validação ----------
export function cnpjValido(valor: string) {
  const c = String(valor || '').toUpperCase().replace(/[.\-/\s]/g, '');
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1{13}$/.test(c)) return false;
  // IN RFB 2.229/2024: cada caractere vale (código ASCII - 48), módulo 11.
  const dv = (base: string) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) soma += (base.charCodeAt(base.length - 1 - i) - 48) * (2 + (i % 8));
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = dv(c.slice(0, 12));
  return c.slice(12) === `${d1}${dv(c.slice(0, 12) + d1)}`;
}

/** "1.250.000,50" -> 1250000.5. Devolve NaN se não for um valor em reais. */
export function lerValor(texto: unknown) {
  const t = String(texto ?? '').replace(/R\$|\s/g, '');
  if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(t)) return NaN;
  return Number(t.replace(/\./g, '').replace(',', '.'));
}

export const anexosVisiveis = (tipo: TipoId, checklist: Record<string, Resposta>) =>
  TIPOS[tipo].anexos.filter((a) => !a.se || checklist[a.se[0]] === a.se[1]);

export interface Pendencia { campo: string; texto: string }

/** Lista o que falta. Lista vazia = pode enviar. */
export function pendencias(r: Rascunho, hoje: string): Pendencia[] {
  const t = TIPOS[r.tipo];
  const falta: Pendencia[] = [];
  const add = (campo: string, texto: string) => falta.push({ campo, texto });

  for (const c of t.campos) {
    const v = String(r.dados[c.id] ?? '').trim();
    if (!v) add(c.id, c.rotulo);
    else if (c.tipo === 'cnpj' && !cnpjValido(v)) add(c.id, `${c.rotulo}: dígitos verificadores não conferem`);
    else if (c.tipo === 'valor' && Number.isNaN(lerValor(v))) add(c.id, `${c.rotulo}: use o formato 1.000,00`);
    else if (c.tipo === 'numero' && !(Number.isInteger(Number(v)) && Number(v) > 0)) add(c.id, `${c.rotulo}: informe um número inteiro`);
    else if (c.tipo === 'opcao' && !c.opcoes?.includes(v)) add(c.id, `${c.rotulo}: escolha uma opção da lista`);
    else if (c.tipo === 'data' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) add(c.id, `${c.rotulo}: data inválida`);
    else if (c.tipo === 'data' && c.ateHoje && v > hoje) add(c.id, `${c.rotulo}: não pode ser no futuro`);
    else if (c.min && v.length < c.min) add(c.id, `${c.rotulo}: escreva ao menos ${c.min} caracteres`);
  }

  if (!r.prazo) add('prazo', t.rotuloPrazo);
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(r.prazo)) add('prazo', `${t.rotuloPrazo}: data inválida`);
  else if (!t.prazoExterno && r.prazo < hoje) add('prazo', `${t.rotuloPrazo}: a data já passou`);
  else if (precisaMotivo(r.tipo, r.prazo, hoje)) {
    if (!ehMotivo(r.motivo)) add('motivo', 'Motivo do prazo curto');
    else if (MOTIVOS[r.motivo].conta && String(r.justificativa || '').trim().length < 20) {
      add('justificativa', 'Explique o fato que define a data (ao menos 20 caracteres)');
    }
  }

  for (const q of t.checklist) {
    if (!r.checklist[q.id]) add('check-' + q.id, `Responder: ${q.pergunta}`);
    else if (q.exigeSim && r.checklist[q.id] !== 'sim') add('check-' + q.id, `É preciso "Sim" em: ${q.pergunta}`);
  }
  for (const a of anexosVisiveis(r.tipo, r.checklist)) {
    if (!r.anexos[a.id]) add('anexo-' + a.id, `Anexar: ${a.rotulo}`);
  }
  return falta;
}

/** Monta a demanda a partir do rascunho. O servidor chama de novo para não confiar no navegador. */
export function montarDemanda(r: Rascunho, quem: { nome: string; area: string }, hoje: string, agora: string): Omit<Demanda, 'id'> {
  const t = TIPOS[r.tipo];
  const curto = precisaMotivo(r.tipo, r.prazo, hoje);
  return {
    tipo: r.tipo,
    solicitante: quem.nome, area: quem.area,
    criadoEm: agora,
    dados: Object.fromEntries(t.campos.map((c) => [c.id, String(r.dados[c.id] ?? '').trim()])),
    checklist: Object.fromEntries(t.checklist.map((q) => [q.id, r.checklist[q.id]])),
    anexos: anexosVisiveis(r.tipo, r.checklist).map((a) => ({ ...(r.anexos[a.id] as Arquivo), campo: a.id })),
    prazoPedido: r.prazo,
    prazoConsiderado: prazoConsiderado(r.tipo, r.prazo, r.motivo, hoje),
    motivo: curto && ehMotivo(r.motivo) ? r.motivo : null,
    justificativa: curto ? r.justificativa.trim() : '',
    status: 'nova', ajuste: null, responsavel: null,
    historico: [{ em: agora, autor: quem.nome, texto: 'Pedido enviado.' }],
  };
}

/** Rascunho a partir de uma demanda recebida (para revalidar no servidor). */
export function paraRascunho(d: Pick<Demanda, 'tipo' | 'dados' | 'checklist' | 'anexos' | 'prazoPedido' | 'motivo' | 'justificativa'>): Rascunho {
  return {
    tipo: d.tipo, dados: d.dados ?? {}, checklist: d.checklist ?? {},
    anexos: Object.fromEntries((d.anexos ?? []).map((a) => [a.campo, a])),
    prazo: d.prazoPedido, motivo: d.motivo ?? '', justificativa: d.justificativa ?? '',
  };
}


// ---------- Fim de vida, espera e busca ----------
/** Concluída ou cancelada: sai da fila e deixa de contar prazo. */
export const encerrada = (d: Pick<Demanda, 'status'>) => d.status === 'concluida' || d.status === 'cancelada';

/** Dias úteis desde a última pergunta ao solicitante. Nulo se a demanda não está aguardando resposta. */
export function diasAguardando(d: Demanda, hoje: string): number | null {
  if (d.status !== 'aguardando') return null;
  const ev = [...d.historico].reverse().find((e) => e.texto.startsWith('Pergunta ao solicitante'));
  if (!ev) return null;
  return Math.max(0, diasUteis(hojeLocal(new Date(ev.em)), hoje));
}

const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Busca por número, título, solicitante, área ou nome do tipo. Termo vazio aceita tudo. */
export function combina(d: Demanda, termo: string): boolean {
  const t = semAcento(termo.trim());
  if (!t) return true;
  const palheiro = semAcento([d.id, TIPOS[d.tipo].titulo(d.dados), d.solicitante, d.area, TIPOS[d.tipo].nome].join(' '));
  return t.split(/\s+/).every((parte) => palheiro.includes(parte));
}
