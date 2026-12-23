import { matches } from '@/lib/search';

it('forgives accents, capitals, order and one wrong letter', () => {
  const title = 'Revolução Industrial e fábricas';
  for (const q of ['', 'revolucao', 'FABRICA', 'industrial revol', 'revoluçao', 'revulução', 'indutrial', 'indsutrial', 'fabrrica']) expect([q, matches(title, q)]).toEqual([q, true]);
  for (const q of ['francesa', 'revolução francesa', 'xyz', 'fax']) expect([q, matches(title, q)]).toEqual([q, false]);
});
