import s from './booklet.module.css';

export interface CoverInfo {
  title: string;
  /** Short facts printed on the cover: area, size, time. */
  lines: string[];
}

/** What is printed on a booklet cover. `cor` paints it apart from the page. */
export function CoverFace({ info, cor, className = '' }: { info: CoverInfo; cor?: string; className?: string }) {
  return (
    <div className={`${s.face} ${className}`} data-cor={cor}>
      <span className={s.brand}>QuizMaster</span>
      <strong className={s.title}>{info.title}</strong>
      <ul className={s.lines}>
        {info.lines.map(l => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}
