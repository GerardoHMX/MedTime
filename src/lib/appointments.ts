import { atTime, dateKey, daysBetween, longDate, parseDateKey, shortDate, startOfDay, WEEKDAY_NAMES } from './dates';
import type { Appointment, AppointmentKind } from './types';

export const APPOINTMENT_KINDS: { kind: AppointmentKind; label: string; hint: string }[] = [
  { kind: 'consulta', label: 'Consulta', hint: 'Con tu médico o especialista' },
  { kind: 'revision', label: 'Revisión', hint: 'Control o seguimiento' },
  { kind: 'laboratorio', label: 'Análisis de laboratorio', hint: 'Sangre, orina…' },
  { kind: 'resonancia', label: 'Resonancia magnética', hint: 'Estudio de imagen' },
  { kind: 'tomografia', label: 'Tomografía', hint: 'Estudio de imagen' },
  { kind: 'rayosx', label: 'Rayos X', hint: 'Radiografía' },
  { kind: 'ultrasonido', label: 'Ultrasonido', hint: 'Ecografía' },
  { kind: 'dental', label: 'Dentista', hint: 'Consulta dental' },
  { kind: 'vacuna', label: 'Vacuna', hint: 'Aplicación de vacuna' },
  { kind: 'otro', label: 'Otro', hint: 'Cualquier otra cita' },
];

export const kindLabel = (k: AppointmentKind) => APPOINTMENT_KINDS.find((x) => x.kind === k)?.label ?? 'Cita';

/** Título visible: el que escribió la persona o el nombre del tipo. */
export const appointmentTitle = (a: Appointment) => a.title.trim() || kindLabel(a.kind);

/** Opciones de recordatorio, en minutos antes. */
export const REMINDER_OPTIONS: { minutes: number; label: string }[] = [
  { minutes: 2 * 1440, label: '2 días antes' },
  { minutes: 1440, label: '1 día antes' },
  { minutes: 120, label: '2 horas antes' },
  { minutes: 60, label: '1 hora antes' },
  { minutes: 0, label: 'A la hora' },
];

export const DEFAULT_REMINDERS = [1440, 120];

export const appointmentAt = (a: Appointment) => atTime(a.date, a.time);

/** Citas desde hoy, ordenadas por fecha y hora. */
export function upcomingAppointments(list: Appointment[], now: Date): Appointment[] {
  const today = dateKey(now);
  return list.filter((a) => a.date >= today).sort((x, y) => appointmentAt(x).getTime() - appointmentAt(y).getTime());
}

export function pastAppointments(list: Appointment[], now: Date): Appointment[] {
  const today = dateKey(now);
  return list.filter((a) => a.date < today).sort((x, y) => appointmentAt(y).getTime() - appointmentAt(x).getTime());
}

/** "Hoy", "Mañana", "En 5 días", "Hace 3 días". */
export function relativeDay(date: string, now: Date): string {
  const d = daysBetween(startOfDay(now), parseDateKey(date));
  if (d === 0) return 'Hoy';
  if (d === 1) return 'Mañana';
  if (d === -1) return 'Ayer';
  if (d > 1) return `En ${d} días`;
  return `Hace ${-d} días`;
}

/** Recordatorios futuros de una cita, con su texto. */
export function appointmentReminders(a: Appointment, now: Date): { at: Date; title: string; body: string }[] {
  const at = appointmentAt(a);
  const title = appointmentTitle(a);
  const where = [a.doctor, a.place].filter((x) => x.trim()).join(' · ');
  return [...new Set(a.reminders)]
    .map((min) => {
      const when =
        min === 0
          ? 'Es ahora'
          : min >= 1440
            ? `${min === 1440 ? 'Mañana' : `En ${min / 1440} días`}, ${WEEKDAY_NAMES[at.getDay()]} ${shortDate(at)} a las ${a.time}`
            : `Hoy a las ${a.time} (en ${min >= 60 ? `${min / 60} h` : `${min} min`})`;
      return {
        at: new Date(at.getTime() - min * 60_000),
        title: `${title}`,
        body: [when, where, a.notes.trim() ? `Recuerda: ${a.notes.trim()}` : ''].filter(Boolean).join('. '),
      };
    })
    .filter((r) => r.at > now)
    .sort((x, y) => x.at.getTime() - y.at.getTime());
}

/** "lunes 8 de diciembre · 10:30" */
export const appointmentWhen = (a: Appointment) => `${longDate(parseDateKey(a.date))} · ${a.time}`;
