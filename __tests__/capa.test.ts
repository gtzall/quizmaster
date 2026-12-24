import { CAST_IDS, ROBOT_IDS } from '@/components/cast';
import { artOf } from '@/components/cast/art';

/** A page forgives an attribute without a value; an image file does not, and the character vanishes from the cover. */
it('every drawing is valid as an image file', () => {
  for (const id of [...CAST_IDS, ...ROBOT_IDS]) {
    expect([id, /<\w+[^>]*\s(?!\/)[\w-]+=?(?=[\s/>])/.test(artOf(id, 'x').replace(/\s[\w:-]+="[^"]*"/g, ''))]).toEqual([id, false]);
  }
});
