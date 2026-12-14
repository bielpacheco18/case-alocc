import type { Metadata } from 'next';
import { NovoPedido } from '@/components/NovoPedido';

export const metadata: Metadata = { title: 'Abrir pedido | Fila do Jurídico' };

export default function Pagina() {
  return <NovoPedido />;
}
