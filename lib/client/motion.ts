export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Time for a movement to end before the next screen is built, so no frame of it is lost. */
export const pausa = (ms: number) => new Promise<void>(r => setTimeout(r, calm() ? 0 : ms));

/** Ref for a message that shows up below the fold or under a bar: it comes into view once, when it appears. */
export const bringUp = (e: HTMLElement | null) => e?.scrollIntoView({ block: 'center' });
