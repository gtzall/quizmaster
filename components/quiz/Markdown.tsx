import { Fragment, type ReactNode } from 'react';
import { safeImageUrl } from '@/lib/questions/enem';
import { Zoom } from './Zoom';

const INLINE = /(!\[[^\]]*\]\([^)\s]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|(?<![\p{L}\d])_[^_\n]+_(?![\p{L}\d]))/gu;

function inline(text: string, key: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const k = `${key}-${i}`;
    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(part);
    if (img) {
      const src = safeImageUrl(img[2]);
      return src ? <Zoom key={k} src={src} alt={img[1] || 'Imagem da questão'} /> : null;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={k}>{inline(part.slice(2, -2), k)}</strong>;
    if (/^(\*[^*]+\*|_[^_]+_)$/.test(part)) return <em key={k}>{part.slice(1, -1)}</em>;
    // The API escapes brackets and stars that belong to the text.
    const lines = part.replace(/\\([[\]()*_#.!-])/g, '$1').split('\n');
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
 * italic, images) as React elements. No HTML is ever injected.
 */
export function Markdown({ text, className }: { text: string; className?: string }) {
  const blocks = text
    .replace(/\r/g, '')
    .split(/\n{2,}/)
    .map(b => b.trim())
    .filter(Boolean);
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        const heading = /^#{1,6}\s+(.*)$/.exec(b);
        if (heading) return <p key={i}><strong>{inline(heading[1], `h${i}`)}</strong></p>;
        if (/^!\[[^\]]*\]\([^)\s]+\)$/.test(b)) return <figure key={i}>{inline(b, `f${i}`)}</figure>;
        return (
          <p key={i} data-ref={SOURCE.test(b) || undefined}>
            {inline(b, `p${i}`)}
          </p>
        );
      })}
    </div>
  );
}
