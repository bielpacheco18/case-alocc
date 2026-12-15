'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Inbox, ListOrdered, SquarePen } from 'lucide-react';
import type { ReactNode } from 'react';
import { PESSOAS, useFila } from './FilaProvider';

export function Shell({ children }: { children: ReactNode }) {
  const caminho = usePathname();
  const { pronto, erro, modo, eu, trocarPessoa, demandas, vistos, aviso, ehJuridico } = useFila();

  const novidades = demandas.filter((d) =>
    d.solicitante === eu.nome && d.historico.length > (vistos[d.id] ?? 0) && d.historico.at(-1)?.autor !== eu.nome).length;

  const links = [
    { href: '/novo', nome: 'Abrir pedido', Icone: SquarePen },
    { href: '/meus', nome: 'Meus pedidos', Icone: Inbox, extra: !ehJuridico && novidades ? novidades : 0 },
    { href: '/fila', nome: 'Fila do Jurídico', Icone: ListOrdered },
  ];

  return (
    <div className="app">
      <aside className="lateral">
        <div className="marca">
          <b>Fila do Jurídico</b>
          <span>Protótipo com dados fictícios</span>
        </div>
        <nav aria-label="Telas">
          {links.map(({ href, nome, Icone, extra }) => (
            <Link key={href} href={href} aria-current={caminho === href ? 'page' : undefined}>
              <Icone size={18} aria-hidden="true" />
              {nome}
              {extra ? <span className="contagem" aria-label={`${extra} com novidade`}>{extra}</span> : null}
            </Link>
          ))}
        </nav>
        <label className="perfil">
          <span>Você está como</span>
          <select value={eu.nome} onChange={(e) => trocarPessoa(e.target.value)} disabled={!pronto}>
            {PESSOAS.map((p) => <option key={p.nome} value={p.nome}>{p.nome} ({p.area})</option>)}
          </select>
        </label>
        <p className="modo">{!pronto ? '\u00a0' : modo === 'remoto' ? 'Fila compartilhada (Supabase)' : 'Dados guardados só neste navegador'}</p>
      </aside>

      <main id="conteudo">
        {erro ? (
          <div className="vazio"><h1>Não foi possível carregar a fila</h1><p>{erro}. Confira SUPABASE_URL, SUPABASE_SECRET_KEY e o schema.sql.</p></div>
        ) : pronto ? children : (
          <div className="carregando" aria-busy="true"><span /><span /><span /></div>
        )}
      </main>

      <div className={`aviso${aviso ? ' visivel' : ''}`} role="status" aria-live="polite">{aviso}</div>
    </div>
  );
}
