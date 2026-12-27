import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { colourOf } from '@/components/cast/data';
import type { CharacterId } from '@/components/cast/types';
import { INFO } from '@/lib/acervo/bancas';
import { PROVAS } from '@/lib/acervo/provas';

/** One of the cast as an image file. */
const adesivo = async (quem: CharacterId) => `data:image/png;base64,${(await readFile(path.join(process.cwd(), 'assets/capa', `${quem}.png`))).toString('base64')}`;

/** The picture of an exam or of a board in a chat: its name beside the one of the class who stands for it. Never the board's logo. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = PROVAS.find(p => p.id === id);
  const b = INFO.find(b => b.id === (p?.banca ?? id));
  if (!b) return new Response('Não achamos essa prova.', { status: 404 });
  const n = p ? p.versoes[0].chave.length : PROVAS.filter(x => x.banca === b.id).length;
  const cor = colourOf(b.quem);
  const arte = await adesivo(b.quem);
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
        <img alt='' src={arte} width={700} height={719} style={{ position: 'absolute', right: -62, bottom: -46 }} />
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
