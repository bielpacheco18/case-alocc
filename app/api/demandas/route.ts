import { connection } from 'next/server';
import { ehTipo, hojeLocal, montarDemanda, paraRascunho, pendencias, type Demanda } from '@/lib/regras';
import { gerarExemplos } from '@/lib/seed';
import * as banco from '@/lib/servidor';

const semBanco = () => Response.json({ modo: 'local' }, { status: 501 });
const falha = (e: unknown) => {
  console.error(e);
  return Response.json({ erro: 'Não foi possível falar com o banco de dados.' }, { status: 502 });
};

/** Lista a fila. Na primeira vez, com o banco vazio, grava os exemplos. Sem banco, avisa o navegador para usar o modo local. */
export async function GET() {
  await connection();
  if (!banco.configurado) return Response.json({ modo: 'local' });
  try {
    let lista = await banco.listar();
    if (!lista.length) {
      await banco.semear(gerarExemplos(hojeLocal()));
      lista = await banco.listar();
    }
    return Response.json(lista);
  } catch (e) { return falha(e); }
}

/** Cria um pedido. Valida de novo aqui: o navegador pode ser burlado, o servidor não. */
export async function POST(req: Request) {
  await connection();
  if (!banco.configurado) return semBanco();
  let corpo: Partial<Demanda>;
  try { corpo = await req.json(); } catch { return Response.json({ erro: 'Corpo inválido.' }, { status: 400 }); }
  if (!ehTipo(corpo.tipo) || typeof corpo.solicitante !== 'string' || typeof corpo.area !== 'string') {
    return Response.json({ erro: 'Pedido sem tipo ou solicitante.' }, { status: 400 });
  }
  const hoje = hojeLocal();
  const rascunho = paraRascunho(corpo as Demanda);
  const faltando = pendencias(rascunho, hoje);
  if (faltando.length) return Response.json({ erro: 'Pedido incompleto.', faltando }, { status: 422 });
  try {
    const nova = await banco.criar(montarDemanda(rascunho, { nome: corpo.solicitante, area: corpo.area }, hoje, new Date().toISOString()));
    return Response.json(nova, { status: 201 });
  } catch (e) { return falha(e); }
}
