import { limiteDe } from '@/lib/acervo/folha';
import { PROVAS } from '@/lib/acervo/provas';
import type { Prova } from '@/lib/acervo/tipos';
import { problemas } from '@/lib/acervo/validar';

const boa = (): Prova => structuredClone(PROVAS.find(p => p.id === 'uerj-2024-eq2')!);

describe('exam collection', () => {
  it('has no problem in any exam', () => {
    expect(PROVAS.length).toBeGreaterThan(100);
    expect(problemas(PROVAS)).toEqual([]);
  });

  it.each<[string, (p: Prova) => void]>([
    ['link da prova ausente', p => (p.versoes[0].prova = '')],
    ['link do gabarito ausente', p => (p.versoes[0].gabarito = 'https://cursinho.example/gabarito.pdf')],
    ['letra impossível na questão 2: E', p => (p.versoes[0].chave = `DE${p.versoes[0].chave.slice(2)}`)],
    ['blocos vão até a 60, a prova até a 59', p => (p.versoes[0].chave = p.versoes[0].chave.slice(0, -1))],
    ['59 respostas em vez de 60', p => p.versoes.push({ ...p.versoes[0], nome: 'Outra', chave: p.versoes[0].chave.slice(1) })],
    ['chave de Inglês errada', p => (p.versoes[0].linguas!['Inglês'] = 'ABC')],
    ['línguas não batem com a chave', p => (p.versoes[0].linguas = undefined)],
    ['id fora do padrão', p => (p.id = 'fuvest-2024')],
  ])('refuses: %s', (erro, estraga) => {
    const p = boa();
    estraga(p);
    expect(problemas([p]).join('\n')).toContain(erro);
  });

  it('refuses the same exam twice', () => expect(problemas([boa(), boa()])).toEqual([expect.stringContaining('id repetido')]));
});

it('counts down only when the printed time belongs to this exam alone', () => {
  for (const p of PROVAS.filter(p => p.banca === 'encceja' && p.minutos)) expect(p.dividido).toBeTruthy();
  expect(limiteDe({ minutos: 240, dividido: 'a prova de Matemática' })).toBeNull();
  expect(limiteDe({ minutos: 300, dividido: null })).toBe(300);
});
