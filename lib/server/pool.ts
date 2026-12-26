/** Lets at most `n` jobs run at a time. After one fails nothing new starts, so a broken store is not asked a thousand times. */
export function poolOf(n: number) {
  let free = n;
  let failed: { why: unknown } | null = null;
  const waiting: (() => void)[] = [];
  return async <T>(job: () => Promise<T>): Promise<T> => {
    if (free > 0) free--;
    else await new Promise<void>(go => waiting.push(go));
    try {
      if (failed) throw failed.why;
      return await job();
    } catch (why) {
      failed ??= { why };
      throw why;
    } finally {
      const next = waiting.shift();
      if (next) next();
      else free++;
    }
  };
}
export type Pool = ReturnType<typeof poolOf>;

/** Waits for every job to stop, also when one fails, so nothing goes on writing after the answer was given. */
export async function all(jobs: Promise<unknown>[]): Promise<void> {
  const bad = (await Promise.allSettled(jobs)).find(r => r.status === 'rejected');
  if (bad) throw bad.reason;
}
