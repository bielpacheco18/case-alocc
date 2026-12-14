import type { Metadata } from 'next';
import { Fila } from '@/components/Fila';

export const metadata: Metadata = { title: 'Fila | Fila do Jurídico' };

export default function Pagina() {
  return <Fila />;
}
