/* Dados fictícios, com datas relativas a hoje para a demonstração nunca "envelhecer". */
import { prazoConsiderado, somaUteis, type Arquivo, type Demanda, type TipoId } from './regras';

export function gerarExemplos(hoje: string): Demanda[] {
  const em = (n: number) => (n === 0 ? hoje : somaUteis(hoje, n));
  const quando = (n: number) => em(n) + 'T12:00:00.000Z';
  const anexo = (campo: string, nome: string): Arquivo => ({ campo, nome, tamanho: 184320 });

  const base = (n: number, tipo: TipoId, solicitante: string, area: string, aberta: number, prazo: number,
    dados: Record<string, string>, extra: Partial<Demanda> = {}): Demanda => ({
    id: 'JUR-' + String(n).padStart(4, '0'),
    tipo, solicitante, area, dados,
    criadoEm: quando(aberta),
    prazoPedido: em(prazo), prazoConsiderado: em(prazo),
    motivo: null, justificativa: '', checklist: {}, anexos: [],
    status: 'nova', ajuste: null, responsavel: null,
    historico: [{ em: quando(aberta), autor: solicitante, texto: 'Pedido enviado.' }],
    ...extra,
  });

  const d: Demanda[] = [
    base(1, 'fornecedor', 'Rafael Lima', 'Operações', -6, -1,
      { razao: 'Nuvem Norte Tecnologia Ltda.', cnpj: '11.222.333/0001-81', objeto: 'Licenças e suporte do sistema de consolidação de carteiras', valor: '480.000,00', vigencia: '24' },
      { anexos: [anexo('minuta', 'minuta-nuvem-norte-v3.pdf')], checklist: { gestor: 'sim', existeAnterior: 'nao', final: 'sim' } }),
    base(2, 'notificacao', 'Diego Alves', 'Compliance', -1, 0,
      { remetente: 'Órgão regulador (exemplo)', recebido: em(-1), assunto: 'Ofício pedindo esclarecimentos sobre política de suitability', valor: '0' },
      { anexos: [anexo('documento', 'oficio-recebido.pdf')], checklist: { completo: 'sim', respondido: 'nao' } }),
    base(3, 'cliente', 'Marina Costa', 'Comercial', -2, 3,
      { cliente: 'Família Exemplo Andrade', servico: 'Planejamento sucessório', condicoes: 'Taxa anual aprovada, cobrança trimestral, sem exceções', assessor: 'Marina Costa', valor: '1.200.000,00' },
      { anexos: [anexo('proposta', 'proposta-andrade.pdf')], checklist: { comercial: 'sim', kyc: 'sim', excecao: 'nao' } }),
    base(4, 'nda', 'Beatriz Nunes', 'Financeiro', -1, 1,
      { contraparte: 'Auditoria Horizonte S.A.', cnpj: '11.444.777/0001-61', finalidade: 'Proposta de auditoria das demonstrações do grupo', formato: 'Os dois lados (mútuo)' },
      { status: 'analise', responsavel: 'Bruno Teles', checklist: { dados: 'nao', antes: 'sim' } }),
    base(5, 'consulta', 'Camila Rocha', 'RH', -8, 9,
      { pergunta: 'Podemos alterar a política de trabalho híbrido sem aditivo?', contexto: 'A diretoria quer passar de dois para três dias presenciais a partir de março.', decisao: 'Comunicar a mudança ao time em janeiro.' },
      { checklist: { base: 'sim' } }),
    base(6, 'fornecedor', 'Beatriz Nunes', 'Financeiro', -3, 4,
      { razao: 'Limpa Fácil Serviços', cnpj: '11.222.333/0001-81', objeto: 'Limpeza e conservação do escritório do Rio de Janeiro', valor: '96.000,00', vigencia: '12' },
      { anexos: [anexo('minuta', 'minuta-limpeza.docx')], checklist: { gestor: 'sim', existeAnterior: 'nao', final: 'nao' } }),
    base(7, 'nda', 'Marina Costa', 'Comercial', 0, 1,
      { contraparte: 'Parceiro Exemplo Ltda.', cnpj: '11.444.777/0001-61', finalidade: 'Conversa inicial sobre parceria de indicação', formato: 'Os dois lados (mútuo)' },
      { motivo: 'preferencia', checklist: { dados: 'nao', antes: 'sim' } }),
    base(8, 'cliente', 'Marina Costa', 'Comercial', -4, 7,
      { cliente: 'Família Exemplo Moreira', servico: 'Gestão patrimonial', condicoes: 'Condições padrão do modelo vigente, taxa aprovada', assessor: 'Marina Costa', valor: '350.000,00' },
      { status: 'aguardando', responsavel: 'Ana Prado', anexos: [anexo('proposta', 'proposta-moreira.pdf')], checklist: { comercial: 'sim', kyc: 'sim', excecao: 'sim' } }),
    base(9, 'consulta', 'Rafael Lima', 'Operações', -12, -5,
      { pergunta: 'O termo de uso do novo portal precisa de revisão?', contexto: 'O portal de relatórios ganhou uma área de upload de documentos pelos clientes.', decisao: 'Liberar a área de upload.' },
      { status: 'concluida', responsavel: 'Bruno Teles', checklist: { base: 'sim' } }),
  ];

  // Caso "quero antes, sem fato externo": a fila usa o prazo mínimo do tipo.
  d[6].prazoConsiderado = prazoConsiderado('nda', d[6].prazoPedido, 'preferencia', hoje);

  const log = (i: number, autor: string, texto: string, n: number) => d[i].historico.push({ em: quando(n), autor, texto });
  d[4].ajuste = { nivel: 3, motivo: 'A comunicação ao time foi antecipada pela diretoria.', autor: 'Ana Prado', em: quando(0) };
  log(4, 'Ana Prado', 'Prioridade ajustada para "Alta": A comunicação ao time foi antecipada pela diretoria.', 0);
  log(3, 'Bruno Teles', 'Análise iniciada.', 0);
  d[7].pergunta = 'Qual é a cláusula fora do padrão? Envie o texto negociado com o cliente.';
  log(7, 'Ana Prado', 'Pergunta ao solicitante: ' + d[7].pergunta, -1);
  log(8, 'Bruno Teles', 'Concluída. Parecer enviado.', -5);
  return d;
}
