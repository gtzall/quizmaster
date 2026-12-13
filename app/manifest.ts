import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'QuizMaster',
    short_name: 'QuizMaster',
    description: 'Questões reais do ENEM com simulado, treino, modo estudo e duelo.',
    start_url: '/',
    display: 'browser',
    background_color: '#ffcb05',
    theme_color: '#ffcb05',
    lang: 'pt-BR',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
