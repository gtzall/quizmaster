import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'QuizMaster',
    short_name: 'QuizMaster',
    description: 'Questões reais do ENEM com simulado, treino, modo estudo e duelo.',
    start_url: '/',
    display: 'browser',
    background_color: '#fbfbfd',
    theme_color: '#fbfbfd',
    lang: 'pt-BR',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      // For the shortcut on the home screen: not every phone draws an SVG there.
      { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
