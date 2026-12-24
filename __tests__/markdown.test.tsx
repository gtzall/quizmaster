import { renderToStaticMarkup } from 'react-dom/server';
import { Markdown } from '@/components/quiz/Markdown';

const html = (text: string) => renderToStaticMarkup(<Markdown text={text} />);

describe('Markdown', () => {
  it('renders bold, nested italics and paragraphs', () => {
    expect(html('**A linguagem dos _blogs_**\n\nna _web_ e snake_case')).toBe(
      '<div><p><strong>A linguagem dos <em>blogs</em></strong></p><p>na <em>web</em> e snake_case</p></div>'
    );
  });
  it('drops the escapes around brackets', () => {
    expect(html('onde a\n\\[vida passou.')).toBe('<div><p>onde a<br/>[vida passou.</p></div>');
  });
  it('leaves no sign of markup behind', () => {
    const cases: [string, string][] = [
      ['De HERZ, P. J _**\\]cultura\\[**_, n. 1', 'De HERZ, P. J <em><strong>]cultura[</strong></em>, n. 1'],
      ['2_h_ + _b_ e a _Wikipédia_nos', '2<em>h</em> + <em>b</em> e a <em>Wikipédia</em>nos'],
      ['nome_de_variavel e http://a.br/x_y_z', 'nome_de_variavel e http://a.br/x_y_z'],
      ['Em: [www.bbc.com](http://www.bbc.com/).', 'Em: www.bbc.com.'],
      ['N. ****O Livro****, CO<sub>2</sub>, bulimia\\*, S = 5 \\+ 4 moderna**.', 'N. <strong>O Livro</strong>, CO<sub>2</sub>, bulimia*, S = 5 + 4 moderna.'],
      ['![1 \\leq i](https://enem.dev/a.latex)', '<em>1 ≤ i</em>'],
    ];
    for (const [from, to] of cases) expect(html(from)).toBe(to.startsWith('<em>1') ? `<div><figure>${to}</figure></div>` : `<div><p>${to}</p></div>`);
    expect(html('Caixas:\n\n*   A: 4;\n*   \\-B: 3.')).toBe('<div><p>Caixas:</p><ul><li>A: 4;</li><li>B: 3.</li></ul></div>');
  });
  it('keeps the asterisks that are the text and point to a note, as in ENEM 2012 question 125', () => {
    const note = String.raw`não é a penúria\*\*, mas a abundância.` + '\n\n' + String.raw`(\*) fome excessiva, desejo descontrolado.  ` + '\n' + String.raw`(\*\*) miséria, pobreza.`;
    expect(html(note)).toBe('<div><p>não é a penúria**, mas a abundância.</p><p>(*) fome excessiva, desejo descontrolado.  <br/>(**) miséria, pobreza.</p></div>');
    // Not escaped and never closed: a slip of the source.
    expect(html('não é a penúria**, mas')).toBe('<div><p>não é a penúria, mas</p></div>');
  });
  it('only renders images from enem.dev and escapes HTML', () => {
    const out = html('![x](https://enem.dev/a.png)\n\n![y](https://evil.com/a.png) <script>alert(1)</script>');
    expect(out).toContain('<img src="https://enem.dev/a.png"');
    expect(out).not.toContain('evil.com');
    expect(out).not.toContain('<script>');
  });
});
