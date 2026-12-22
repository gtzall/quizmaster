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
  it('only renders images from enem.dev and escapes HTML', () => {
    const out = html('![x](https://enem.dev/a.png)\n\n![y](https://evil.com/a.png) <script>alert(1)</script>');
    expect(out).toContain('<img src="https://enem.dev/a.png"');
    expect(out).not.toContain('evil.com');
    expect(out).not.toContain('<script>');
  });
});
