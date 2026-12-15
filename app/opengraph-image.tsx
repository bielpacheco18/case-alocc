import { ImageResponse } from 'next/og';

// Imagem que aparece quando o link é colado no WhatsApp, Teams ou LinkedIn.
export const alt = 'Fila do Jurídico';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const linhas = [
  { prazo: '11/12', texto: 'vencida há 1 dia útil', cor: '#c42b1f', fg: '#fff', titulo: 'Contrato com fornecedor', nivel: 'Crítica' },
  { prazo: '14/12', texto: 'vence hoje', cor: '#e36a0b', fg: '#fff', titulo: 'Ofício de órgão regulador', nivel: 'Crítica' },
  { prazo: '17/12', texto: 'vence em 3 dias', cor: '#f4c542', fg: '#13213a', titulo: 'Contrato com cliente', nivel: 'Alta' },
];

export default function Imagem() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#13213a', color: '#fff', padding: 64 }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', width: 440, paddingRight: 40 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05 }}>Fila do Jurídico</div>
          <div style={{ fontSize: 28, color: '#9aa7bf', marginTop: 20, lineHeight: 1.3 }}>
            Pedidos completos, na ordem certa e com o andamento à vista.
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', gap: 16 }}>
          {linhas.map((l) => (
            <div key={l.prazo} style={{ display: 'flex', alignItems: 'center', background: '#fff', borderRadius: 18, padding: 20, color: '#13213a' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: l.cor, color: l.fg, borderRadius: 12, width: 170, padding: '12px 0', textAlign: 'center' }}>
                <div style={{ fontSize: 44, fontWeight: 700 }}>{l.prazo}</div>
                <div style={{ fontSize: 17 }}>{l.texto}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 24, flex: 1 }}>
                <div style={{ fontSize: 30, fontWeight: 700 }}>{l.titulo}</div>
                <div style={{ fontSize: 22, color: '#5a6478', marginTop: 4 }}>{l.nivel}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
