import { ImageResponse } from 'next/og';
import { colourOf } from '@/components/cast/data';
import { artOf } from '@/components/cast/art';
import { INFO } from '@/lib/acervo/bancas';
import { PROVAS } from '@/lib/acervo/provas';

/** A sticker of the cast as an image file: the drawing over its own white edge. */
const adesivo = (quem: Parameters<typeof artOf>[0]) => {
  const arte = artOf(quem, 'capa');
  const borda = '<filter id="b" x="-20%" y="-20%" width="140%" height="150%"><feMorphology in="SourceAlpha" operator="dilate" radius="5"/><feComponentTransfer><feFuncR type="linear" slope="0" intercept="1"/><feFuncG type="linear" slope="0" intercept="1"/><feFuncB type="linear" slope="0" intercept="1"/></feComponentTransfer></filter>';
  return `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 260" width="720" height="780">${borda}<g filter="url(#b)">${arte}</g>${arte}</svg>`).toString('base64')}`;
};

/** The picture of an exam or of a board in a chat: its name beside the one of the class who stands for it. Never the board's logo. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = PROVAS.find(p => p.id === id);
  const b = INFO.find(b => b.id === (p?.banca ?? id));
  if (!b) return new Response('Não achamos essa prova.', { status: 404 });
  const n = p ? p.versoes[0].chave.length : PROVAS.filter(x => x.banca === b.id).length;
  const cor = colourOf(b.quem);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: cor, color: '#17131c' }}>
        {/* The sheet of this exam, one bubble per question; on a board's cover, one per exam. */}
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1200, height: 630, padding: 26, display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', gap: 16 }}>
          {Array.from({ length: n }, (_, i) => (
            <div key={i} style={{ width: 42, height: 42, borderRadius: 21, background: '#ffffff38' }} />
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- this is a picture being drawn, not a page */}
        <img alt='' src={adesivo(b.quem)} width={560} height={607} style={{ position: 'absolute', right: 14, bottom: -24 }} />
        <div style={{ position: 'absolute', left: 48, bottom: 48, width: 650, display: 'flex', flexDirection: 'column', background: '#fff', borderRadius: 52, padding: '38px 46px 42px' }}>
          <div style={{ fontSize: 34, color: '#676471', display: 'flex' }}>{p ? b.nome : 'QuizMaster'}</div>
          <div style={{ fontSize: p ? 190 : b.nome.length > 8 ? 104 : b.nome.length > 6 ? 124 : 150, lineHeight: 1, letterSpacing: -5, WebkitTextStroke: '6px #17131c', display: 'flex' }}>{p ? p.ano : b.nome}</div>
          <div style={{ fontSize: 38, lineHeight: 1.25, marginTop: 20, display: 'flex' }}>{p ? `${p.nome}${p.aplicacao ? `, ${p.aplicacao}` : ''}` : `${n} provas com o gabarito oficial`}</div>
          {p && <div style={{ fontSize: 32, marginTop: 6, color: '#676471', display: 'flex' }}>{`${n} questões no QuizMaster`}</div>}
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'cache-control': 'public, max-age=86400, s-maxage=2592000' } }
  );
}
