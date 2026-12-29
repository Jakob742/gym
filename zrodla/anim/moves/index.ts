import type { MoveDef } from '../kit.ts';
import arms from './arms.ts';
import chest from './chest_delts.ts';
import back from './back.ts';
import legs from './legs_abs.ts';
export const MOVES: Record<string, MoveDef> = { ...arms, ...chest, ...back, ...legs };
