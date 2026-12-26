import { addDays, dateKey, minutesOfDay, startOfDay, toMinutes } from './dates';
import { LATE_AFTER_MIN, timesOn } from './schedule';
import type { AppData, Medication, ScheduleFields } from './types';

const scheduleOf = (m: Medication): ScheduleFields => ({
  mode: m.mode,
  everyHours: m.everyHours,
  firstTime: m.firstTime,
  times: m.times,
  weekdays: m.weekdays,
  startDate: m.startDate,
  durationDays: m.durationDays,
});

const sameSchedule = (a: Medication, b: Medication) => JSON.stringify(scheduleOf(a)) === JSON.stringify(scheduleOf(b));

/**
 * Cambia el horario sin alterar el pasado: los días anteriores conservan el
 * horario que tenían. Hoy se respetan las tomas ya registradas, y cada una
 * reemplaza a una toma del horario nuevo para no pedir la misma dosis dos veces.
 * Las horas nuevas que hoy ya pasaron solo se piden si había una toma sin registrar.
 */
export function reviseSchedule(old: Medication, next: Medication, log: AppData['log'], now: Date): Medication {
  if (sameSchedule(old, next)) return { ...next, history: old.history };
  const today = dateKey(now);
  const history = (old.history ?? []).filter((r) => r.until <= today);
  // Si ya hay una revisión que llega hasta hoy, los días pasados están cubiertos.
  if (old.startDate < today && !history.some((r) => r.until === today)) {
    history.push({ ...scheduleOf(old), until: today });
  }
  const prefix = `${today}|${old.id}|`;
  const logged = Object.keys(log)
    .filter((k) => k.startsWith(prefix))
    .map((k) => k.slice(prefix.length));
  const nowMin = minutesOfDay(now);
  const owed = timesOn(old, now).filter((t) => !logged.includes(t) && toMinutes(t) <= nowMin).length;
  const remaining = timesOn({ ...next, history: [] }, now).slice(logged.length);
  const stale = remaining.filter((t) => toMinutes(t) < nowMin - LATE_AFTER_MIN);
  const dropped = Math.max(0, stale.length - owed);
  if (logged.length || dropped) {
    const upcoming = remaining.slice(dropped);
    history.push({
      mode: 'times',
      everyHours: next.everyHours,
      firstTime: next.firstTime,
      times: [...new Set([...logged, ...upcoming])].sort(),
      weekdays: [],
      startDate: today,
      durationDays: 1,
      until: dateKey(addDays(startOfDay(now), 1)),
    });
  }
  return { ...next, history };
}

/** Medicina eliminada: sin tomas nuevas, pero su historial sigue en el calendario. */
export function archiveMed(med: Medication, log: AppData['log'], now: Date): Medication {
  return { ...reviseSchedule(med, { ...med, mode: 'asNeeded' }, log, now), photoUri: undefined };
}
