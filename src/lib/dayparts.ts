import { toMinutes } from './dates';

/**
 * Momentos del día. Agrupar las tomas así ("mañana", "tarde", "noche") es como
 * lo dicen los médicos y como lo recuerdan las personas, y cada momento tiene
 * su color e ícono para reconocerlo de un vistazo.
 */
export type DaypartKey = 'madrugada' | 'manana' | 'tarde' | 'noche';

export const DAYPARTS: { key: DaypartKey; label: string; greeting: string; from: number; to: number }[] = [
  { key: 'madrugada', label: 'Madrugada', greeting: 'Buenas noches', from: 0, to: 5 * 60 },
  { key: 'manana', label: 'Mañana', greeting: 'Buenos días', from: 5 * 60, to: 12 * 60 },
  { key: 'tarde', label: 'Tarde', greeting: 'Buenas tardes', from: 12 * 60, to: 19 * 60 },
  { key: 'noche', label: 'Noche', greeting: 'Buenas noches', from: 19 * 60, to: 24 * 60 },
];

export function daypartOf(hhmm: string): DaypartKey {
  const m = toMinutes(hhmm);
  return (DAYPARTS.find((d) => m >= d.from && m < d.to) ?? DAYPARTS[0]).key;
}

export const daypartInfo = (key: DaypartKey) => DAYPARTS.find((d) => d.key === key)!;

/** Agrupa elementos con hora en momentos del día, en orden y sin grupos vacíos. */
export function groupByDaypart<T>(items: T[], timeOf: (item: T) => string) {
  return DAYPARTS.map((d) => ({ ...d, items: items.filter((it) => daypartOf(timeOf(it)) === d.key) })).filter(
    (g) => g.items.length > 0,
  );
}

/** "16:30" → "4:30 de la tarde" */
export function spokenTime(hhmm: string): string {
  const [h, m] = hhmm.split(':');
  return `${Number(h) % 12 || 12}:${m} de la ${daypartInfo(daypartOf(hhmm)).label.toLowerCase()}`;
}
