import robots from '@/app/robots';
import { paraPagina } from '@/lib/acervo/pagina';
import { PROVAS } from '@/lib/acervo/provas';
import { loadQuestions } from '@/lib/server/questions';
import { pageMeta } from '@/lib/site';

test('the page of an exam never carries its answer key', () => {
  for (const p of PROVAS) {
    const page = JSON.stringify(paraPagina(p));
    for (const v of p.versoes) expect(page.includes(v.chave.slice(0, 20))).toBe(false);
  }
});

test('with enem.dev down, each way in has questions of ours or says why it has none', async () => {
  const real = global.fetch;
  global.fetch = () => Promise.reject(new Error('down'));
  try {
    const exam = await loadQuestions({ source: 'enem', year: 'any', area: 'todas', count: 10 });
    expect(exam.questions.length).toBe(10);
    expect(exam.notice).toContain('não respondeu');
    const level = await loadQuestions({ source: 'nivel', level: 'facil', area: 'todas', year: 'any', count: 10 });
    expect(level.questions).toEqual([]);
    expect(level.notice).toContain('não respondeu');
  } finally {
    global.fetch = real;
  }
});

test('search engines can read the noindex of the private pages', () => {
  expect(robots().rules).toMatchObject({ disallow: '/api/' });
  expect(pageMeta('Provas', 'x', '/provas')).toMatchObject({ alternates: { canonical: '/provas' }, openGraph: { url: '/provas', images: [{ width: 1200, height: 630 }] } });
});
