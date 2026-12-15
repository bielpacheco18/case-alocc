# Fila do Jurídico

Protótipo para o case de Estágio em Desenvolvimento de Sistemas (Alocc). Todos os dados são fictícios.

**Stack:** Next.js 16.5 (App Router, Cache Components), React 19, TypeScript. Supabase opcional, sempre acessado pelo servidor.

| Pergunta do case | Onde responde |
|---|---|
| O que preciso enviar? | **Abrir pedido**: checklist, campos e anexos por tipo, com o painel "Faltam N itens" |
| Qual demanda atacar agora, e por quê? | **Fila**: bloco "Atacar agora", com a explicação e a composição dos pontos |
| O que está atrasado ou perto de vencer? | **Fila**: contadores que filtram e o carimbo de prazo colorido em cada linha |
| Em que pé está meu pedido? | **Meus pedidos**: etapa, posição na fila, perguntas do Jurídico e histórico |

## Como rodar

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # regras de prioridade e validação (node --test)
npm run build
```

Sem configuração, os dados ficam no navegador de quem abriu (bom para a demo). O seletor "Você está como" simula o login.
Para recomeçar a demonstração, abra uma janela anônima.

### Fila compartilhada com Supabase

1. Rode `supabase/schema.sql` no SQL Editor.
2. Copie `.env.example` para `.env.local` (ou cadastre as variáveis na Vercel) com `SUPABASE_URL` e `SUPABASE_SECRET_KEY`.
3. Na primeira abertura, o servidor grava os exemplos.

A chave secreta fica só no servidor. O navegador fala com `/api/demandas`, e o banco tem RLS ligado sem nenhuma
política, então ninguém acessa a tabela direto. O servidor também **valida de novo** cada pedido e recalcula o prazo
considerado: não adianta burlar o formulário no navegador.

### Deploy na Vercel

Importe o repositório (ou `npx vercel --prod`). Sem variáveis, sobe no modo local; com elas, no modo compartilhado.

## Também faz

- Busca na fila por número, nome, solicitante ou área, e filtro por tipo, somados aos contadores de prazo.
- "Sem resposta há N dias úteis" nos pedidos que aguardam o solicitante, em vermelho a partir de 3 (o prazo continua correndo).
- Cancelar o próprio pedido, com confirmação.
- "Restaurar dados de exemplo" no rodapé da fila. Com Supabase só funciona se `PERMITIR_RESTAURAR=true`.

## Estrutura

```
lib/regras.ts        tipos de demanda, validação, prioridade (sem React, testável)
lib/seed.ts          exemplos com datas relativas a hoje
lib/servidor.ts      acesso ao Supabase (server-only)
app/api/demandas     GET lista, POST cria (com validação), [id] PATCH atualiza
components/          telas: NovoPedido, MeusPedidos, Fila, Detalhe
```

## Roteiro de demonstração (3 minutos)

1. Como **Ana Prado**, abra a fila: o que vence, o que atacar agora e por quê.
2. Troque para **Rafael Lima** e abra uma revisão de contrato. Mostre o botão travado, o CNPJ inválido
   e o anexo que só aparece quando existe contrato anterior.
3. Peça a data de amanhã e escolha "sem fato externo": a fila usa o prazo mínimo.
4. Volte como Ana, abra o pedido e faça uma pergunta. Ele sai da fila e vai para "Aguardando".
5. Como Rafael, responda em **Meus pedidos**.
6. Como Ana, ajuste o nível de outra demanda com um motivo e mostre onde ele aparece.

## Como entendi o problema

O gargalo não é guardar pedidos, é **pedir certo** e **atender na ordem certa**, com o status visível
sem precisar perguntar. Priorizei, nesta ordem: entrada completa, fila explicável, acompanhamento.

## Tipos de demanda e por que esses campos

Critério para um campo ser obrigatório: **sem ele o Jurídico não consegue começar, ou não consegue priorizar.**

| Tipo | Por que existe | Exigências principais |
|---|---|---|
| Contrato com fornecedor | Volume recorrente, compromete dinheiro | CNPJ validado, valor, vigência, minuta, aprovação do gestor |
| Contrato com cliente | Trava receita | condições aprovadas, assessor, proposta, KYC concluído |
| Notificação ou ofício | Maior risco: prazo externo que não se negocia | remetente, data de chegada, documento completo |
| NDA | Simples e frequente, não deve esperar atrás de tudo | contraparte, finalidade, quem revela |
| Consulta ou parecer | Onde o pedido costuma chegar mais vago | pergunta em uma frase, contexto, decisão que depende |

Checklist tem dois comportamentos: **bloqueia** (precisa ser "Sim", como a aprovação do gestor) ou
**informa** (qualquer resposta, mas obrigatória).

## Priorização

`pontos = prazo + risco + valor + espera`, convertidos em nível. A tabela completa está na própria tela.

- **Prazo pesa mais** (até 50), porque é o que gera dano irreversível.
- **Risco é do tipo** (até 30), não da opinião de quem pede.
- **Valor** (até 15) desempata sem deixar contrato grande e folgado passar na frente de um vencido.
- **Espera** (até 10) evita que pedido pequeno fique esquecido.
- **Área e pessoa não pontuam**, de propósito: viraria disputa política.

### Contra o "tudo é urgente"

1. Não existe botão de urgência.
2. Cada tipo tem prazo mínimo. Pedir antes disso exige um **fato verificável** e uma justificativa.
3. Sem fato, a data desejada é registrada, mas a fila usa o prazo mínimo.

### Quando a regra erra

O Jurídico troca o nível e escreve o motivo. O ajuste aparece na linha da fila, na lista de ajustes,
no histórico e na tela de quem pediu (com o selo "Atualizado").

### Onde a regra ainda pode ser burlada

Alguém pode marcar "prazo judicial" sem ser verdade, ou escolher o tipo "Notificação" para ganhar risco.
A defesa hoje é a justificativa e o anexo visíveis, mais o rebaixamento manual. Um próximo passo é medir
prazos curtos por área e conversar com quem abusa.

## Premissas

- Time jurídico pequeno (2 a 5 pessoas), com volume de dezenas de demandas por semana.
- Dias úteis consideram fim de semana e feriados nacionais de 2026 e 2027, não os do Rio.
- "Até domingo" é a semana do calendário. Os pontos usam dias úteis.
- Enquanto aguarda o solicitante, o prazo continua correndo e a demanda sai da ordem de ataque.
- Os prazos mínimos (3 a 7 dias úteis) são chutes meus e precisam ser validados com o Jurídico.
- O CNPJ aceita o formato com letras (IN RFB 2.229/2024, emitido desde julho de 2026).

## O que decidi não fazer

- Login real e permissões. A API não exige login: qualquer pessoa com o link usa a fila. Use só dados fictícios.
- Upload em storage. Anexos de até 700 KB ficam junto do registro; maiores, só o nome.
- Notificação por Teams ou e-mail, integração com WhatsApp e painel de métricas.
- Controle de edição simultânea: se duas pessoas alterarem a mesma demanda, vale a última.
- Editar um pedido depois de enviado. Quem pediu pode cancelar (sai da fila), ou responder à pergunta do Jurídico; mudar o conteúdo exige abrir outro pedido.
- Reclassificar o tipo de uma demanda. O ajuste manual de nível cobre o caso e fica visível para todos.
- IA classificando pedidos: a regra precisa ser previsível e explicável.

## Uso de IA

Construído com o Claude a partir do enunciado. A IA propôs a regra, escreveu o código e os testes. A primeira versão era HTML puro;
depois migrei para Next.js, reaproveitando as regras e os testes sem mudança de comportamento.
Erros que apareceram e como foram percebidos:

| Erro | Como apareceu | Correção |
|---|---|---|
| O valor em reais era lido como zero na pontuação | No teste de navegador, um contrato de R$ 1,5 milhão ficou em último. Os testes unitários passavam porque usavam dados sem valor | Converter o texto antes de pontuar e criar teste de regressão |
| O primeiro clique em "Enviar pedido" se perdia (versão HTML puro) | O teste de ponta a ponta travou no envio | Na versão em Next.js o React só troca o que mudou na tela, e o problema deixou de existir |
| A IA conhece versões antigas do Next.js | O próprio projeto (AGENTS.md) avisa que a versão 16 mudou APIs | Ler a documentação que vem no pacote antes de escrever: `connection()` nas rotas da API, `RouteContext` e Cache Components |
| A explicação "por que está na frente" citava só as vantagens | Lendo a tela: "77 contra 75, por causa do risco (+15)" não fechava a conta | Mostrar também no que a demanda perde |

A lição para apresentar: **teste que passa não significa regra certa**; foi preciso olhar o resultado e
perguntar se a ordem fazia sentido.

## Apresentando para o Jurídico

Sem falar de sistema: "um lugar só para receber pedidos, que já chegam completos e em ordem". Começar
pela fila com casos reais deles, perguntar "vocês atacariam nessa ordem?" e ajustar os pesos na hora.

## Próximos passos

1. Validar tipos, prazos mínimos e pesos com o Jurídico usando 20 pedidos reais recentes.
2. Login Microsoft (SSO), permissões por papel e anexos no Supabase Storage.
3. Avisos no Teams quando houver pergunta, ajuste ou prazo vencendo.
