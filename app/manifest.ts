import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'QuizMaster',
    short_name: 'QuizMaster',
    description: 'Questões reais do ENEM com simulado, treino, modo estudo e duelo.',
    start_url: '/',
    display: 'browser',
    background_color: '#f4efe2',
    theme_color: '#f4efe2',
    lang: 'pt-BR',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
