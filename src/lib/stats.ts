import { addDays, dateKey, startOfDay } from './dates';
import { doseStatus, dosesOn, withArchived } from './schedule';
import type { AppData, Dose, DoseStatus } from './types';

/** Estado de un día en el calendario. */
export type DayState = 'full' | 'partial' | 'none' | 'today' | 'future' | 'empty';

export interface DayProgress {
  state: DayState;
  taken: number;
  total: number;
  doses: { dose: Dose; status: DoseStatus }[];
}

/**
 * Cómo le fue a la persona un día:
 * completo (todas tomadas), parcial, sin tomar, hoy (en curso), futuro o sin tomas.
 */
export function dayProgress(data: AppData, day: Date, now: Date): DayProgress {
  const doses = dosesOn(withArchived(data), day).map((dose) => ({ dose, status: doseStatus(dose, data, now) }));
  const taken = doses.filter((d) => d.status === 'taken').length;
  const total = doses.length;
  const key = dateKey(day);
  const today = dateKey(now);
  let state: DayState;
  if (key > today) state = 'future';
  else if (total === 0) state = 'empty';
  else if (taken === total) state = 'full';
  else if (key === today) state = 'today';
  else if (taken === 0) state = 'none';
  else state = 'partial';
  return { state, taken, total, doses };
}

/**
 * Racha: días seguidos con todas las tomas, contando hacia atrás desde ayer
 * (y hoy, si ya está completo). Los días sin tomas programadas no la rompen.
 */
export function streak(data: AppData, now: Date): number {
  let count = dayProgress(data, now, now).state === 'full' ? 1 : 0;
  for (let i = 1; i <= 366; i++) {
    const s = dayProgress(data, addDays(startOfDay(now), -i), now).state;
    if (s === 'empty') continue;
    if (s !== 'full') break;
    count++;
  }
  return count;
}

/** Puntos: 100 por cada toma registrada a tiempo o tarde. */
export const POINTS_PER_DOSE = 100;
export const points = (data: AppData) => Object.values(data.log).filter((v) => v === 'taken').length * POINTS_PER_DOSE;
