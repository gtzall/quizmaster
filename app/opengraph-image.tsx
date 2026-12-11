import { ImageResponse } from 'next/og';

export const alt = 'QuizMaster: a prova do ENEM, questão por questão';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  const grid = 'linear-gradient(rgba(52,96,160,0.17) 2px, transparent 2px), linear-gradient(90deg, rgba(52,96,160,0.17) 2px, transparent 2px)';
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: '#f4efe2',
          backgroundImage: grid,
          backgroundSize: '40px 40px',
          color: '#24262c',
          fontFamily: 'serif',
        }}
      >
        <div style={{ fontSize: 40, display: 'flex' }}>QuizMaster</div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 92, lineHeight: 1, letterSpacing: -3 }}>
          <span>A prova do ENEM,</span>
          <span style={{ color: '#1f3fae', fontStyle: 'italic' }}>questão por questão.</span>
        </div>
        <div style={{ fontSize: 30, display: 'flex', color: '#4d4f57' }}>Simulado, treino, modo estudo e duelo contra o robô.</div>
      </div>
    ),
    size
  );
}
