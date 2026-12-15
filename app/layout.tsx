import type { Metadata } from 'next';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import './globals.css';
import { FilaProvider } from '@/components/FilaProvider';
import { Shell } from '@/components/Shell';

// Na Vercel, usa o domínio real para montar o endereço absoluto da imagem de prévia.
const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(dominio ? `https://${dominio}` : 'http://localhost:3000'),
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
