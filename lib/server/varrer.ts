import { unstable_cache } from 'next/cache';
import { dayOf } from '../game/ranking';
import { varrerAvisos } from './avisos';
import { depois } from './depois';
import { varrerRecados } from './recados';

/** Once a day, whichever server gets there first, takes away the reports and messages past their time. */
export const varrerHoje = () =>
  depois(() =>
    unstable_cache(
      async () => {
        await varrerAvisos();
        await varrerRecados();
        return true;
      },
      ['varrer', dayOf(Date.now())],
      { revalidate: 2 * 24 * 3600 }
    )()
  );
