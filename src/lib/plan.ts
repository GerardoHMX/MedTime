import { appointmentReminders } from './appointments';
import { addDays, atTime, dateKey, startOfDay } from './dates';
import { daysOfStock, dosesOn, effectiveAt, needsRefill } from './schedule';
import type { Appointment, AppData, Dose, Medication } from './types';

/**
 * iOS solo guarda 64 notificaciones programadas por app. Programamos una
 * "ventana" de las próximas tomas como notificaciones de fecha exacta y la
 * recalculamos cada vez que cambian los datos o se abre la app. Así se
 * respetan las tomas ya registradas, las pospuestas y el fin del tratamiento.
 * Las medicinas de la misma hora comparten aviso para que la ventana dure más.
 */
export const MAX_SCHEDULED = 60;
export const WINDOW_DAYS = 60;
/** Si nadie registra la toma, la alarma se repite a estos minutos. */
export const REPEAT_AFTER_MIN = [10, 20];
/** Solo se repiten las tomas más próximas, para no gastar el cupo. */
const REPEATED_GROUPS = 8;
/** Lugares para los avisos de "abre la app". */
const REOPEN_SLOTS = 3;

/** Días de reserva en los que se avisa: no todos, para no cansar. */
const REFILL_DAYS = [5, 2, 1];
const REFILL_TIME = '10:00';

/** Tomas que suenan a la misma hora. */
export interface PlannedGroup {
  at: Date;
  doses: Dose[];
}

export interface PlannedReminder {
  at: Date;
  title: string;
  body: string;
  appointment: Appointment;
}

export interface NotificationPlan {
  /** Recordatorios de citas (tienen prioridad: son pocos y no se repiten). */
  appointments: PlannedReminder[];
  groups: PlannedGroup[];
  /** Repeticiones de las tomas próximas o que siguen sin registrarse. */
  repeats: PlannedGroup[];
  /** Si la ventana no cubre todo, avisos para abrir la app y renovar alarmas. */
  reopenAt: Date[];
  /** Medicinas por reponer. Se recalcula con cada toma registrada. */
  refill: { at: Date; meds: Medication[] } | null;
}

export function planNotifications(
  data: AppData,
  now: Date,
  opts: { maxDays?: number; max?: number } = {},
): NotificationPlan {
  const maxDays = opts.maxDays ?? WINDOW_DAYS;
  const today = startOfDay(now);

  const appointments = (data.appointments ?? [])
    .flatMap((a) => appointmentReminders(a, now).map((r) => ({ ...r, appointment: a })))
    .sort((x, y) => x.at.getTime() - y.at.getTime())
    .slice(0, 20);

  // Desde ayer: una toma de las 23:50 puede posponerse o repetirse después de medianoche.
  const byTime = new Map<number, PlannedGroup>();
  for (let i = -1; i < maxDays; i++) {
    for (const dose of dosesOn(data.meds, addDays(today, i))) {
      if (data.log[dose.key]) continue;
      const at = effectiveAt(dose, data.snoozed);
      const group = byTime.get(at.getTime());
      if (group) group.doses.push(dose);
      else byTime.set(at.getTime(), { at, doses: [dose] });
    }
  }
  const all = [...byTime.values()].sort((a, b) => a.at.getTime() - b.at.getTime());
  const future = all.filter((g) => g.at > now);

  const low = data.meds.filter((m) => needsRefill(m, now) && REFILL_DAYS.includes(daysOfStock(m) ?? -1));
  const todayAt = atTime(dateKey(now), REFILL_TIME);
  const refill = low.length ? { at: todayAt > now ? todayAt : atTime(dateKey(addDays(today, 1)), REFILL_TIME), meds: low } : null;

  const slots = Math.max(0, (opts.max ?? MAX_SCHEDULED) - appointments.length - REOPEN_SLOTS - (refill ? 1 : 0));
  const lastRepeat = REPEAT_AFTER_MIN[REPEAT_AFTER_MIN.length - 1] * 60_000;
  const repeats = all
    .filter((g) => g.at.getTime() + lastRepeat > now.getTime())
    .slice(0, REPEATED_GROUPS)
    .flatMap((g) => REPEAT_AFTER_MIN.map((min) => ({ ...g, at: new Date(g.at.getTime() + min * 60_000) })))
    .filter((g) => g.at > now)
    .slice(0, Math.floor(slots / 3));

  const groups = future.slice(0, slots - repeats.length);
  let continues = future.length > groups.length;
  // ¿Hay tomas después de la ventana? (revisamos una semana para cubrir días específicos)
  for (let i = maxDays; i < maxDays + 7 && !continues; i++) {
    continues = dosesOn(data.meds, addDays(today, i)).length > 0;
  }
  const last = groups[groups.length - 1]?.at.getTime();
  const day = 86_400_000;
  const reopenAt =
    continues && last
      ? [last - day, last + 5 * 60_000, last + day].map((t) => new Date(t)).filter((d) => d > now)
      : [];

  return { appointments, groups, repeats, reopenAt, refill };
}
