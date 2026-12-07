import { appointmentReminders } from './appointments';
import { addDays, atTime, startOfDay } from './dates';
import { dosesOn } from './schedule';
import type { Appointment, AppData, Dose } from './types';

/**
 * iOS solo guarda 64 notificaciones programadas por app. Programamos una
 * "ventana" de las próximas tomas como notificaciones de fecha exacta y la
 * recalculamos cada vez que cambian los datos o se abre la app. Así se
 * respetan las tomas ya registradas, las pospuestas y el fin del tratamiento.
 */
export const MAX_SCHEDULED = 60;
export const WINDOW_DAYS = 14;

export interface PlannedDose {
  dose: Dose;
  at: Date;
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
  doses: PlannedDose[];
  /** Si la ventana no cubre todo, aviso para abrir la app y renovar alarmas. */
  reopenReminderAt: Date | null;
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

  // El resto del cupo es para las tomas (y un aviso para reabrir la app).
  const max = Math.max(0, (opts.max ?? MAX_SCHEDULED) - appointments.length);

  const all: PlannedDose[] = [];
  for (let i = 0; i < maxDays; i++) {
    for (const dose of dosesOn(data.meds, addDays(today, i))) {
      if (data.log[dose.key]) continue;
      const at = atTime(dose.date, data.snoozed[dose.key] ?? dose.time);
      if (at > now) all.push({ dose, at });
    }
  }
  all.sort((a, b) => a.at.getTime() - b.at.getTime());

  const doses = all.slice(0, max);
  let continues = all.length > max;
  if (!continues) {
    // ¿Hay tomas después de la ventana? (revisamos una semana para cubrir días específicos)
    for (let i = maxDays; i < maxDays + 7 && !continues; i++) {
      continues = dosesOn(data.meds, addDays(today, i)).length > 0;
    }
  }
  const last = doses[doses.length - 1];
  const reopenReminderAt =
    continues && last ? new Date(last.at.getTime() + 5 * 60_000) : null;

  return { appointments, doses, reopenReminderAt };
}
