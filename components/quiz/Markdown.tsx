import { Fragment, type ReactNode } from 'react';
import { safeImageUrl } from '@/lib/questions/enem';
import { Zoom } from './Zoom';

const IMAGE = /!\[([^\]]*)\]\(([^)\s]+)\)/;
/** Images, links, bare addresses (left alone), bold, italics and subscripts. An italic may touch a letter on one side only, as in "2_h_". */
const INLINE =
  /(!\[[^\]]*\]\([^)\s]+\)|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s)>]+|\*\*[^*]+\*\*|\*(?!\s)[^*\n]+(?<!\s)\*|(?<![\p{L}\d])_(?!\s)[^_\n]+(?<!\s)_|_(?!\s)[^_\n]+(?<!\s)_(?![\p{L}\d])|<sub>[^<]+<\/sub>)/gu;

/** The API escapes signs that belong to the text. They wait as private characters while the markup is read. */
const HOLD = 0xe000;
const hold = (t: string) => t.replace(/\\([[\]()*_#.!+=~<>-])/g, (_, c: string) => String.fromCharCode(HOLD + c.charCodeAt(0)));
const release = (t: string) => t.replace(/[\ue000-\ue07f]/g, c => String.fromCharCode(c.charCodeAt(0) - HOLD));

function inline(text: string, key: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const k = `${key}-${i}`;
    const img = part.startsWith('![') && IMAGE.exec(part);
    if (img) {
      // A formula the API kept as code: its text says it, the file is not a picture.
      if (img[2].endsWith('.latex')) return <em key={k}>{release(img[1]).replace(/\\leq/g, '≤').replace(/\\geq/g, '≥')}</em>;
      const src = safeImageUrl(img[2]);
      return src ? <Zoom key={k} src={src} alt={release(img[1]) || 'Imagem da questão'} /> : null;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={k}>{inline(part.slice(2, -2), k)}</strong>;
    if (/^(\*[^*]+\*|_[^_]+_)$/.test(part)) return <em key={k}>{inline(part.slice(1, -1), k)}</em>;
    if (part.startsWith('<sub>')) return <sub key={k}>{release(part.slice(5, -6))}</sub>;
    const link = /^\[([^\]]+)\]\([^)\s]+\)$/.exec(part);
    // A sign that never closes is a slip of the source.
    const lines = release(link ? link[1] : part.replace(/\*\*|(?<=^|\n)_(?=[^\s_])/g, '')).split('\n');
    return (
      <Fragment key={k}>
        {lines.map((l, j) => (
          <Fragment key={j}>
            {j > 0 && <br />}
            {l}
          </Fragment>
        ))}
      </Fragment>
    );
  });
}

/** The line that says where a text came from: "SILVA, A. Livro. São Paulo..." or "Disponível em". */
const SOURCE = /^(Disponível em|Fonte:|[A-ZÀ-Ý][A-ZÀ-Ý.;' -]{2,}[,.]\s)/;

/**
 * Renders the small Markdown subset used by the ENEM API (paragraphs, bold,
 * italic, lists, images) as React elements. No HTML is ever injected.
 */
export function Markdown({ text, className }: { text: string; className?: string }) {
  const blocks = hold(text)
    // Line feeds of Windows, control characters, titles inside an image and doubled stars.
    .replace(/[\0-\x08\x0b-\x1f]/g, '')
    .replace(/(\]\([^)\s]+)\s+"[^"]*"\)/g, '$1)')
    .replace(/\*{4}/g, '**')
    // A list starts a block of its own.
    .replace(/(^|\n)((?!\*\s{2,})[^\n]+)\n(?=\*\s{2,})/g, '$1$2\n\n')
    .split(/\n{2,}/)
    .map(b => b.trim())
    .filter(Boolean);
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        const heading = /^#{1,6}\s+(.*)$/.exec(b);
        if (heading) return <p key={i}><strong>{inline(heading[1], `h${i}`)}</strong></p>;
        if (/^!\[[^\]]*\]\([^)\s]+\)$/.test(b)) return <figure key={i}>{inline(b, `f${i}`)}</figure>;
        if (/^\*\s{2,}/.test(b))
          return (
            <ul key={i}>
              {b.split(/^\*\s{2,}/m).filter(Boolean).map((item, j) => (
                <li key={j}>{inline(item.trim().replace(new RegExp(`^${String.fromCharCode(HOLD + 45)}\\s*`), ''), `l${i}-${j}`)}</li>
              ))}
            </ul>
          );
        return (
          <p key={i} data-ref={SOURCE.test(release(b)) || undefined}>
            {inline(b, `p${i}`)}
          </p>
        );
      })}
    </div>
  );
}
