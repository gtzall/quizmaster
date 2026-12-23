export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Ref for a message that shows up below the fold or under a bar: it comes into view once, when it appears. */
export const bringUp = (e: HTMLElement | null) => e?.scrollIntoView({ block: 'center' });
