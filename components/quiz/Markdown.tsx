import { Fragment, type ReactNode } from 'react';
import { safeImageUrl } from '@/lib/questions/enem';

const INLINE = /(!\[[^\]]*\]\([^)\s]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|(?<![\p{L}\d])_[^_\n]+_(?![\p{L}\d]))/gu;

function inline(text: string, key: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const k = `${key}-${i}`;
    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(part);
    if (img) {
      const src = safeImageUrl(img[2]);
      // eslint-disable-next-line @next/next/no-img-element -- remote exam images of unknown size
      return src ? <img key={k} src={src} alt={img[1] || 'Imagem da questão'} loading='lazy' /> : null;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={k}>{inline(part.slice(2, -2), k)}</strong>;
    if (/^(\*[^*]+\*|_[^_]+_)$/.test(part)) return <em key={k}>{part.slice(1, -1)}</em>;
    const lines = part.split('\n');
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
        return <p key={i}>{inline(b, `p${i}`)}</p>;
      })}
    </div>
  );
}
