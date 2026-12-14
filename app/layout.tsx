import type { Metadata } from 'next';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import './globals.css';
import { FilaProvider } from '@/components/FilaProvider';
import { Shell } from '@/components/Shell';

export const metadata: Metadata = {
  title: 'Fila do Jurídico',
  description: 'Protótipo de fila de demandas para o Jurídico (case Alocc)',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR">
      <body>
        <FilaProvider>
          <Shell>{children}</Shell>
        </FilaProvider>
      </body>
    </html>
  );
}
