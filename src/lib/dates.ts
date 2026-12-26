// Fechas siempre en hora local. Nunca usar toISOString para "hoy".

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** "2026-12-06" -> Date a medianoche local (no UTC). */
export const parseDateKey = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Días completos entre dos fechas locales (b - a). */
export const daysBetween = (a: Date, b: Date) =>
  Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000);

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Minutos -> "HH:MM", envolviendo a las 24 h. */
export const fromMinutes = (total: number) => {
  const m = ((Math.round(total) % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
};

export const minutesOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes();

/** Fecha + "HH:MM" -> Date local. */
export const atTime = (dateKeyStr: string, hhmm: string) => {
  const d = parseDateKey(dateKeyStr);
  const [h, m] = hhmm.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
};

/** Fecha y hora local, "YYYY-MM-DDTHH:MM". */
export const stamp = (d: Date) => `${dateKey(d)}T${fromMinutes(minutesOfDay(d))}`;

/** "YYYY-MM-DDTHH:MM" -> Date local. */
export const parseStamp = (s: string) => {
  const [date, time] = s.split('T');
  return atTime(date, time);
};

export const WEEKDAY_SHORT = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
export const WEEKDAY_NAMES = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
];
const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/** "domingo 6 de diciembre" (texto propio: Intl no es igual en todos los dispositivos). */
export const longDate = (d: Date) =>
  `${WEEKDAY_NAMES[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`;

export const shortDate = (d: Date) => `${d.getDate()} de ${MONTHS[d.getMonth()]}`;

/** "enero de 2027" */
export const monthTitle = (d: Date) => `${MONTHS[d.getMonth()]} de ${d.getFullYear()}`;

/** Días de un mes empezando en lunes; null son los huecos antes del día 1. */
export function monthGrid(month: Date): (Date | null)[] {
  const [y, m] = [month.getFullYear(), month.getMonth()];
  const gaps = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  return [...Array<null>(gaps).fill(null), ...Array.from({ length: days }, (_, i) => new Date(y, m, i + 1))];
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
