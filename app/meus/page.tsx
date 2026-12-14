import type { Metadata } from 'next';
import { MeusPedidos } from '@/components/MeusPedidos';

export const metadata: Metadata = { title: 'Meus pedidos | Fila do Jurídico' };

export default function Pagina() {
  return <MeusPedidos />;
}
