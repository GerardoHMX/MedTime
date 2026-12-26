import {
  addDays,
  atTime,
  dateKey,
  daysBetween,
  fromMinutes,
  minutesOfDay,
  parseDateKey,
  parseStamp,
  startOfDay,
  toMinutes,
} from './dates';
import { formatAmount, ruleFor } from './quantity';
import type { AppData, Dose, DoseStatus, Medication } from './types';

/** Horas sugeridas al elegir "N veces al día". */
export const SUGGESTED_TIMES: Record<number, string[]> = {
  1: ['09:00'],
  2: ['08:00', '20:00'],
  3: ['08:00', '14:00', '20:00'],
  4: ['08:00', '12:00', '16:00', '20:00'],
  5: ['07:00', '10:30', '14:00', '17:30', '21:00'],
  6: ['06:00', '09:00', '12:00', '15:00', '18:00', '21:00'],
};

export const INTERVAL_OPTIONS = [4, 6, 8, 12, 24];

/** Minutos después de la hora en que una toma pasa a "atrasada". */
export const LATE_AFTER_MIN = 60;

/** Horas del día en que suena la alarma de un medicamento, ordenadas. */
export function dailyTimes(med: Pick<Medication, 'mode' | 'everyHours' | 'firstTime' | 'times'>): string[] {
  if (med.mode === 'asNeeded') return [];
  if (med.mode === 'interval') {
    const every = Math.max(1, med.everyHours);
    const count = Math.max(1, Math.round(24 / every));
    const base = toMinutes(med.firstTime);
    const out = Array.from({ length: count }, (_, i) => fromMinutes(base + i * every * 60));
    return [...new Set(out)].sort();
  }
  return [...new Set(med.times)].sort();
}

/** Último día (exclusivo) del tratamiento, o null si es continuo. */
export function endDate(med: Medication): Date | null {
  return med.durationDays > 0 ? addDays(parseDateKey(med.startDate), med.durationDays) : null;
}

export function isActiveOn(med: Medication, day: Date): boolean {
  const d = startOfDay(day);
  if (d < parseDateKey(med.startDate)) return false;
  const end = endDate(med);
  if (end && d >= end) return false;
  return med.weekdays.length === 0 || med.weekdays.includes(d.getDay());
}

export const doseKey = (date: string, medId: string, time: string) => `${date}|${medId}|${time}`;

/** La medicina con el horario que tenía ese día. */
function scheduleAt(med: Medication, day: Date): Medication {
  const key = dateKey(day);
  const past = med.history?.find((r) => key < r.until);
  return past ? { ...med, ...past } : med;
}

/** Medicinas actuales y eliminadas, para ver el historial completo. */
export const withArchived = (data: Pick<AppData, 'meds' | 'archived'>) => [...data.meds, ...(data.archived ?? [])];

/**
 * Horas de un medicamento en un día concreto. En "cada N horas" el tratamiento
 * empieza en la primera toma: el día de inicio no incluye horas anteriores a
 * ella, y esas tomas nocturnas pasan al día siguiente del último
 * (7 días cada 8 horas = 21 tomas).
 */
export function timesOn(current: Medication, day: Date): string[] {
  const times = scheduledTimes(current, day);
  if (!current.createdAt) return times;
  // Lo anterior a agregarla no se pide; se deja una hora de margen para la toma que toca ahora.
  const from = parseStamp(current.createdAt).getTime() - LATE_AFTER_MIN * 60_000;
  return times.filter((t) => atTime(dateKey(day), t).getTime() >= from);
}

function scheduledTimes(current: Medication, day: Date): string[] {
  const d = startOfDay(day);
  const med = scheduleAt(current, d);
  const times = dailyTimes(med);
  if (med.mode !== 'interval') return isActiveOn(med, d) ? times : [];
  const first = toMinutes(med.firstTime);
  const isStart = dateKey(d) === med.startDate;
  const end = endDate(med);
  if (end && dateKey(d) === dateKey(end) && med.weekdays.length === 0) {
    return times.filter((t) => toMinutes(t) < first);
  }
  if (!isActiveOn(med, d)) return [];
  return isStart ? times.filter((t) => toMinutes(t) >= first) : times;
}

export function dosesOn(meds: Medication[], day: Date): Dose[] {
  const date = dateKey(day);
  const out: Dose[] = [];
  for (const med of meds) {
    for (const time of timesOn(med, day)) out.push({ med, date, time, key: doseKey(date, med.id, time) });
  }
  return out.sort((a, b) => a.time.localeCompare(b.time) || a.med.name.localeCompare(b.med.name));
}

/** Momento en que suena una toma: su hora o, si se pospuso, la nueva. */
export function effectiveAt(dose: Dose, snoozed: AppData['snoozed']): Date {
  const at = atTime(dose.date, dose.time);
  const value = snoozed[dose.key];
  if (!value) return at;
  const until = value.includes('T') ? parseStamp(value) : atTime(dose.date, value);
  return until > at ? until : at;
}

export function doseStatus(dose: Dose, data: Pick<AppData, 'log' | 'snoozed'>, now: Date): DoseStatus {
  const logged = data.log[dose.key];
  if (logged) return logged;
  const today = dateKey(now);
  if (dose.date > today) return 'future';
  const at = atTime(dose.date, dose.time);
  const rings = effectiveAt(dose, data.snoozed);
  if (now < rings) return rings > at ? 'snoozed' : 'pending';
  const late = LATE_AFTER_MIN * 60_000;
  // Las tomas de anoche siguen vigentes un rato después de medianoche.
  if (dose.date < today) return now.getTime() < rings.getTime() + late ? 'due' : 'missed';
  return now.getTime() >= at.getTime() + late ? 'late' : 'due';
}

/** Tomas de anoche que siguen vigentes (pospuestas o recién sonadas). */
export function carriedOver(data: AppData, now: Date): Dose[] {
  return dosesOn(data.meds, addDays(startOfDay(now), -1)).filter((d) => ['due', 'snoozed'].includes(doseStatus(d, data, now)));
}

export const STATUS_LABEL: Record<DoseStatus, string> = {
  taken: 'Tomada',
  skipped: 'Omitida',
  missed: 'No tomada',
  late: 'Atrasada',
  due: 'Es la hora',
  snoozed: 'Pospuesta',
  pending: 'Pendiente',
  future: 'Programada',
};

/** Unidades que se usan al día en promedio. */
export function unitsPerDay(med: Medication): number {
  const perWeek = med.weekdays.length ? med.weekdays.length / 7 : 1;
  return dailyTimes(med).length * med.perDose * perWeek;
}

/** Días que alcanzan las unidades disponibles, o null si no aplica. */
export function daysOfStock(med: Medication): number | null {
  const perDay = unitsPerDay(med);
  return perDay > 0 ? Math.floor(med.stock / perDay) : null;
}

export const LOW_STOCK_DAYS = 5;

/**
 * ¿Hay que reponer? Solo si quedan pocos días de medicamento y además no
 * alcanza para lo que falta del tratamiento.
 */
export function needsRefill(med: Medication, today: Date): boolean {
  const stockDays = daysOfStock(med);
  if (stockDays === null || stockDays > LOW_STOCK_DAYS) return false;
  const left = daysLeft(med, today);
  if (left === null) return true;
  // Solo las tomas que faltan: hoy, las que aún no llegan.
  const nowMin = minutesOfDay(today);
  let needed = 0;
  for (let i = 0; i <= left; i++) {
    const times = timesOn(med, addDays(startOfDay(today), i));
    needed += (i === 0 ? times.filter((t) => toMinutes(t) >= nowMin).length : times.length) * med.perDose;
  }
  return med.stock < needed;
}

/** Días restantes de tratamiento (incluye hoy), o null si es continuo. */
export function daysLeft(med: Medication, today: Date): number | null {
  const end = endDate(med);
  return end ? Math.max(0, daysBetween(today, end)) : null;
}

/** Cumplimiento de un día: tomas registradas sobre tomas que ya debían tomarse. */
export function adherenceOn(data: AppData, day: Date, now: Date) {
  const statuses = dosesOn(withArchived(data), day).map((d) => doseStatus(d, data, now));
  const due = statuses.filter((s) => !['pending', 'future', 'snoozed', 'due'].includes(s));
  const taken = due.filter((s) => s === 'taken').length;
  return { taken, total: due.length };
}

/** Horas en el orden en que se toman, empezando por la primera toma. */
export function timesInOrder(med: Pick<Medication, 'mode' | 'everyHours' | 'firstTime' | 'times'>): string[] {
  const t = dailyTimes(med);
  if (med.mode !== 'interval') return t;
  const i = t.indexOf(med.firstTime);
  return i <= 0 ? t : [...t.slice(i), ...t.slice(0, i)];
}

/** Texto de la frecuencia, p. ej. "Cada 8 horas desde las 08:00". */
export function describeFrequency(med: Medication): string {
  if (med.mode === 'asNeeded') return 'Solo si lo necesitas';
  if (med.mode === 'interval') return `Cada ${med.everyHours} horas desde las ${med.firstTime}`;
  const t = dailyTimes(med);
  return `${t.length} ${t.length === 1 ? 'vez' : 'veces'} al día: ${t.join(', ')}`;
}

const UNITS: Record<Medication['form'], [string, string]> = {
  Tableta: ['tableta', 'tabletas'],
  Cápsula: ['cápsula', 'cápsulas'],
  Jarabe: ['ml', 'ml'],
  Gotas: ['gota', 'gotas'],
  Inyección: ['inyección', 'inyecciones'],
  Inhalador: ['inhalación', 'inhalaciones'],
  Crema: ['aplicación', 'aplicaciones'],
};

/** Nombre de la unidad según la cantidad: ½ y 1 en singular, más de 1 en plural. */
export function unitWord(med: Pick<Medication, 'form' | 'perDose'>): string {
  const [one, many] = UNITS[med.form] ?? [med.form.toLowerCase(), med.form.toLowerCase()];
  return med.perDose <= 1 ? one : many;
}

/** "1 tableta", "½ tableta", "1½ tabletas", "2 cápsulas", "2.5 ml", "10 gotas"… */
export function amountText(med: Pick<Medication, 'form' | 'perDose'>): string {
  return `${formatAmount(med.perDose, ruleFor(med.form).halves)} ${unitWord(med)}`;
}

/** Unidades disponibles con el mismo formato (14½ si se parten tabletas). */
export const stockText = (med: Pick<Medication, 'form' | 'stock'>) => formatAmount(med.stock, ruleFor(med.form).halves);

/** "500 mg · 1 tableta" (sin repetir si la dosis ya lo dice). */
export function amountLine(med: Pick<Medication, 'form' | 'perDose' | 'dose'>): string {
  return [med.dose.trim(), amountText(med)].filter(Boolean).join(' · ');
}

/** "Metformina 850 mg · 1 tableta · Con alimentos" */
export function doseDescription(med: Medication): string {
  const notes = med.instructions.length ? ` · ${med.instructions.join(', ')}` : '';
  return `${med.name} ${amountLine(med)}${notes}`;
}
