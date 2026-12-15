import { connection } from 'next/server';
import { hojeLocal } from '@/lib/regras';
import { gerarExemplos } from '@/lib/seed';
import * as banco from '@/lib/servidor';

/** Volta a fila para os dados de exemplo. Desligado por padrão: quem tem o link não deve poder apagar a fila compartilhada. */
export async function POST() {
  await connection();
  if (!banco.configurado) return Response.json({ modo: 'local' }, { status: 501 });
  if (process.env.PERMITIR_RESTAURAR !== 'true') {
    return Response.json({ erro: 'Restaurar está desligado neste ambiente. Defina PERMITIR_RESTAURAR=true para usar na demonstração.' }, { status: 403 });
  }
  try {
    await banco.limpar();
    await banco.semear(gerarExemplos(hojeLocal()));
    return Response.json({ ok: true });
  } catch (e) {
    console.error(e);
    return Response.json({ erro: 'Não foi possível falar com o banco de dados.' }, { status: 502 });
  }
}
