import { textoDeBusca } from '@/lib/acervo/busca';
import { fichaDe } from '@/lib/acervo/folha';
import { PROVAS } from '@/lib/acervo/provas';
import { search } from '@/lib/search';

const matches = (text: string, q: string) => search([text], q)[0];

it('forgives accents, capitals, order and one wrong letter', () => {
  const title = 'Revolução Industrial e fábricas';
  for (const q of ['', 'revolucao', 'FABRICA', 'industrial revol', 'revoluçao', 'revulução', 'indutrial', 'indsutrial', 'fabrrica', 'a revolução']) expect([q, matches(title, q)]).toEqual([q, true]);
  for (const q of ['francesa', 'revolução francesa', 'xyz', 'fax']) expect([q, matches(title, q)]).toEqual([q, false]);
});

describe('exams', () => {
  const fichas = PROVAS.map(fichaDe);
  const textos = fichas.map(textoDeBusca);
  const acha = (q: string) => {
    const r = search(textos, q);
    return fichas.filter((_, i) => r[i]);
  };
  it.each([
    ['enem dia 2 2019', 'enem-2019-dia2'],
    ['2019 ENEM segundo dia', 'enem-2019-dia2'],
    ['enem 2º dia 2019', 'enem-2019-dia2'],
    ['fuvest 2024', 'fuvest-2024-fase1'],
    ['fuveste 24', 'fuvest-2024-fase1'],
    ['matemática ime 2020', 'ime-2020-objetiva'],
    ['ita física 2015', 'ita-2015-fisica'],
    ['prova de fisca do ita 2015', 'ita-2015-fisica'],
    ['provao terceira serie 2024', 'provao-2024-301'],
    ['provão 3 ano dia 1 2024', 'provao-2024-301'],
    ['uerj 2º exame 2024', 'uerj-2024-eq2'],
  ])('%s', (q, id) => {
    const r = acha(q);
    expect(r.map(p => p.id)).toContain(id);
    const [banca, ano] = id.split('-');
    expect(r.every(p => p.banca === banca && p.ano === Number(ano))).toBe(true);
  });
  it('counts every word', () => {
    expect(acha('enem dia 2').every(p => p.nome === '2º dia')).toBe(true);
    expect(acha('provao terceira serie').every(p => p.serie === 3)).toBe(true);
    expect(acha('matematica ime').length).toBeGreaterThan(10);
    expect(acha('')).toHaveLength(fichas.length);
    expect(acha('ime redação alienígena')).toHaveLength(0);
  });
});
