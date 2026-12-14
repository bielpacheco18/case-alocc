import { connection } from 'next/server';
import { ehTipo, type Demanda } from '@/lib/regras';
import * as banco from '@/lib/servidor';

/** Grava a nova versão de uma demanda (status, pergunta, resposta, ajuste de prioridade). */
export async function PATCH(req: Request, ctx: RouteContext<'/api/demandas/[id]'>) {
  await connection();
  if (!banco.configurado) return Response.json({ modo: 'local' }, { status: 501 });
  const { id } = await ctx.params;
  let nova: Demanda;
  try { nova = await req.json(); } catch { return Response.json({ erro: 'Corpo inválido.' }, { status: 400 }); }
  if (nova?.id !== id || !ehTipo(nova.tipo)) return Response.json({ erro: 'Demanda inválida.' }, { status: 400 });
  try {
    const atual = await banco.buscar(id);
    if (!atual) return Response.json({ erro: 'Demanda não encontrada.' }, { status: 404 });
    // O que o solicitante preencheu não muda depois de enviado.
    await banco.salvar({ ...nova, tipo: atual.tipo, dados: atual.dados, solicitante: atual.solicitante, area: atual.area, criadoEm: atual.criadoEm, prazoPedido: atual.prazoPedido, prazoConsiderado: atual.prazoConsiderado });
    return Response.json({ ok: true });
  } catch (e) {
    console.error(e);
    return Response.json({ erro: 'Não foi possível falar com o banco de dados.' }, { status: 502 });
  }
}
