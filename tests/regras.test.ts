import * as R from "../lib/regras.ts";
import test from "node:test";
import assert from "node:assert/strict";

const HOJE = '2026-12-14'; // segunda-feira

const dem = (extra: Partial<R.Demanda>): R.Demanda => ({
  id: "x", tipo: "nda", dados: {}, status: "nova", solicitante: "", area: "", prazoPedido: "", motivo: null, justificativa: "", checklist: {}, anexos: [], responsavel: null, historico: [],
  criadoEm: HOJE + 'T12:00:00Z', prazoConsiderado: '2027-01-29', ajuste: null, ...extra,
});

test('dias úteis pulam fim de semana e feriado', () => {
  assert.equal(R.diasUteis('2026-12-24', '2026-12-28'), 1); // 25 é Natal
  assert.equal(R.diasUteis(HOJE, '2026-12-11'), -1);
  assert.equal(R.somaUteis('2026-12-31', 1), '2027-01-04');
});

test('faixas: vencida, hoje, semana e depois', () => {
  assert.equal(R.faixa('2026-12-11', HOJE), 'vencida');
  assert.equal(R.faixa(HOJE, HOJE), 'hoje');
  assert.equal(R.faixa('2026-12-20', HOJE), 'semana');
  assert.equal(R.faixa('2026-12-21', HOJE), 'depois');
});

test('pedir para antes sem fato externo não fura a fila', () => {
  const minimo = R.prazoMinimo('fornecedor', HOJE);
  assert.equal(R.prazoConsiderado('fornecedor', '2026-12-15', 'preferencia', HOJE), minimo);
  assert.equal(R.prazoConsiderado('fornecedor', '2026-12-15', 'assinatura', HOJE), '2026-12-15');
});

test('notificação usa sempre o prazo legal', () => {
  assert.equal(R.prazoConsiderado('notificacao', '2026-12-15', undefined, HOJE), '2026-12-15');
});

test('risco alto vence empate de prazo', () => {
  const fila = R.ordenarFila([
    dem({ id: 'nda', prazoConsiderado: HOJE }),
    dem({ id: 'notif', tipo: 'notificacao', prazoConsiderado: HOJE }),
  ], HOJE);
  assert.deepEqual(fila.map((d) => d.id), ['notif', 'nda']);
});

test('tempo parado soma pontos, com teto', () => {
  const p = R.pontuar(dem({ criadoEm: '2026-11-02T12:00:00Z' }), HOJE);
  assert.equal(p.partes.espera, 10);
});

test('ajuste do Jurídico passa na frente da regra', () => {
  const fila = R.ordenarFila([
    dem({ id: 'critica', tipo: 'notificacao', prazoConsiderado: HOJE }),
    dem({ id: 'ajustada', ajuste: { nivel: 5, motivo: 'pedido da diretoria', autor: 'Ana', em: HOJE } }),
  ], HOJE);
  assert.equal(fila[0].id, 'ajustada');
});

test('aguardando solicitante e concluída saem da fila', () => {
  assert.equal(R.ordenarFila([dem({ status: 'aguardando' }), dem({ status: 'concluida' })], HOJE).length, 0);
});

test('CNPJ numérico e alfanumérico', () => {
  assert.ok(R.cnpjValido('11.222.333/0001-81'));
  assert.ok(R.cnpjValido('12.ABC.345/01DE-35')); // exemplo da Receita Federal
  assert.ok(!R.cnpjValido('11.222.333/0001-80'));
  assert.ok(!R.cnpjValido('00.000.000/0000-00'));
});

test('valor em reais não é lido errado', () => {
  assert.equal(R.lerValor('1.250.000,50'), 1250000.5);
  assert.equal(R.lerValor('R$ 80.000'), 80000);
  assert.ok(Number.isNaN(R.lerValor('1,250,000')));
  assert.ok(Number.isNaN(R.lerValor('1500.50')));
});

test('só envia quando não falta nada', () => {
  const r: R.Rascunho = {
    tipo: 'consulta', prazo: '2027-01-15', anexos: {}, checklist: { base: 'sim' }, motivo: '', justificativa: '',
    dados: {
      pergunta: 'Podemos usar o e-mail do cliente?',
      contexto: 'O time comercial quer enviar um informativo mensal para a base.',
      decisao: 'Lançar o informativo em janeiro.',
    },
  };
  assert.deepEqual(R.pendencias(r, HOJE), []);
  assert.equal(R.pendencias({ ...r, checklist: { base: 'nao' } }, HOJE).length, 1);
});

test('contrato anterior só é exigido quando existe', () => {
  const ids = (check: Record<string, R.Resposta>) => R.anexosVisiveis('fornecedor', check).map((a) => a.id);
  assert.deepEqual(ids({ existeAnterior: 'nao' }), ['minuta']);
  assert.deepEqual(ids({ existeAnterior: 'sim' }), ['minuta', 'anterior']);
});

// Regressão: o formulário guarda o valor como digitado; Number('1.500.000,00') dava NaN e zerava os pontos.
test('valor digitado em reais conta na prioridade', () => {
  assert.equal(R.pontuar(dem({ dados: { valor: '1.500.000,00' } }), HOJE).partes.valor, 15);
  assert.equal(R.pontuar(dem({ dados: { valor: '480.000,00' } }), HOJE).partes.valor, 10);
  assert.equal(R.pontuar(dem({ dados: { valor: '0' } }), HOJE).partes.valor, 0);
});

test('servidor recalcula o prazo considerado e não aceita opção fora da lista', () => {
  const r = {
    tipo: 'nda' as const, prazo: R.somaUteis(HOJE, 1), motivo: 'preferencia' as const, justificativa: '', anexos: {},
    checklist: { dados: 'nao' as const, antes: 'sim' as const },
    dados: { contraparte: 'X Ltda.', cnpj: '11.444.777/0001-61', finalidade: 'Avaliar uma parceria comercial', formato: 'Os dois lados (mútuo)' },
  };
  assert.deepEqual(R.pendencias(r, HOJE), []);
  const d = R.montarDemanda(r, { nome: 'A', area: 'B' }, HOJE, HOJE + 'T12:00:00Z');
  assert.equal(d.prazoConsiderado, R.prazoMinimo('nda', HOJE));
  assert.equal(R.pendencias({ ...r, dados: { ...r.dados, formato: 'qualquer' } }, HOJE).length, 1);
});

test('cancelada e concluída saem da fila', () => {
  const lista = [dem({ id: 'a' }), dem({ id: 'b', status: 'cancelada' }), dem({ id: 'c', status: 'concluida' })];
  assert.deepEqual(R.ordenarFila(lista, HOJE).map((d) => d.id), ['a']);
  assert.equal(R.encerrada(lista[1]), true);
  assert.equal(R.encerrada(lista[0]), false);
});

test('conta há quantos dias úteis o solicitante não responde', () => {
  const pergunta = { em: '2026-12-09T15:00:00Z', autor: 'Ana', texto: 'Pergunta ao solicitante: falta o anexo' };
  assert.equal(R.diasAguardando(dem({ status: 'aguardando', historico: [pergunta] }), HOJE), 3); // quarta até segunda
  assert.equal(R.diasAguardando(dem({ status: 'analise', historico: [pergunta] }), HOJE), null);
});

test('busca ignora acento e caixa e exige todas as palavras', () => {
  const d = dem({ id: 'JUR-0007', tipo: 'fornecedor', solicitante: 'Beatriz Nunes', area: 'Financeiro', dados: { razao: 'Nuvem Serviços Ltda.' } });
  assert.equal(R.combina(d, 'servicos nuvem'), true);
  assert.equal(R.combina(d, 'jur-0007'), true);
  assert.equal(R.combina(d, 'financeiro contrato'), true); // "contrato" está no nome do tipo
  assert.equal(R.combina(d, 'rh'), false);
  assert.equal(R.combina(d, '  '), true);
});
