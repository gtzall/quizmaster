import type { CSSProperties } from 'react';
import { colourOf } from '@/components/cast/data';
import type { CharacterId } from '@/components/cast/types';

/** Paints a panel, a column or a bar in the colour of the person it belongs to. */
export const paint = (look: CharacterId) => ({ '--c': colourOf(look) }) as CSSProperties;
