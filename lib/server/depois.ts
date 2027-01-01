import { after } from 'next/server';

/** Runs once the answer is on its way, and never spoils it. Outside a request, as in a test, it runs right away. */
export function depois(f: () => Promise<unknown>): void {
  const calado = () => f().catch((e: unknown) => console.error(e));
  try {
    after(calado);
  } catch {
    void calado();
  }
}
