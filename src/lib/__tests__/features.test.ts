import { describe, expect, it } from '@jest/globals';

import { APPOINTMENT_KINDS, appointmentReminders, appointmentTitle, pastAppointments, relativeDay, upcomingAppointments } from '../appointments';
import { makeBackup, parseBackup } from '../backup';
import { planNotifications } from '../plan';
import type { AppData, Appointment, Medication } from '../types';

const appt = (over: Partial<Appointment> = {}): Appointment => ({
  id: 'a1',
  kind: 'resonancia',
  title: 'Resonancia de rodilla',
  date: '2026-12-08',
  time: '10:30',
  doctor: 'Dr. Ruiz',
  place: 'Hospital Ángeles',
  notes: 'Ayuno de 6 horas',
  reminders: [1440, 120],
  ...over,
});

const med: Medication = {
  id: 'm1',
  name: 'Metformina',
  dose: '850 mg',
  perDose: 1,
  form: 'Tableta',
  color: '#fff',
  mode: 'times',
  everyHours: 8,
  firstTime: '08:00',
  times: ['08:30', '20:30'],
  weekdays: [],
  startDate: '2026-11-01',
  durationDays: 0,
  instructions: [],
  stock: 4,
  doctor: '',
  photoUri: 'file:///solo-en-este-telefono.jpg',
};

const data = (over: Partial<AppData> = {}): AppData => ({
  version: 1,
  meds: [med],
  appointments: [appt()],
  log: {},
  snoozed: {},
  asNeeded: {},
  settings: { largeText: false, highContrast: false, autoVoice: true, voiceRate: 1 },
  ...over,
});

const now = new Date(2026, 11, 6, 12, 0); // domingo 6 dic, 12:00

describe('citas', () => {
  it('ofrece cuatro tipos y conserva el nombre de los anteriores', () => {
    expect(APPOINTMENT_KINDS.map((k) => k.label)).toEqual(['Consulta', 'Revisión', 'Análisis de laboratorio', 'Otro']);
    expect(appointmentTitle(appt({ kind: 'dental', title: '' }))).toBe('Dentista');
  });
  it('separa próximas y pasadas, ordenadas', () => {
    const list = [appt({ id: 'b', date: '2026-12-20' }), appt({ id: 'a', date: '2026-12-08' }), appt({ id: 'p', date: '2026-12-01' })];
    expect(upcomingAppointments(list, now).map((a) => a.id)).toEqual(['a', 'b']);
    expect(pastAppointments(list, now).map((a) => a.id)).toEqual(['p']);
  });
  it('días relativos', () => {
    expect(relativeDay('2026-12-06', now)).toBe('Hoy');
    expect(relativeDay('2026-12-07', now)).toBe('Mañana');
    expect(relativeDay('2026-12-10', now)).toBe('En 4 días');
  });
  it('recordatorios: un día y dos horas antes, con preparación', () => {
    const r = appointmentReminders(appt(), now);
    expect(r.map((x) => x.at)).toEqual([new Date(2026, 11, 7, 10, 30), new Date(2026, 11, 8, 8, 30)]);
    expect(r[0].body).toContain('Mañana');
    expect(r[0].body).toContain('Recuerda: Ayuno de 6 horas');
  });
  it('no programa recordatorios que ya pasaron', () => {
    expect(appointmentReminders(appt({ date: '2026-12-06', time: '13:00' }), now).map((x) => x.at)).toEqual([]);
  });
});

describe('plan de notificaciones con citas', () => {
  it('programa los recordatorios de citas junto con las tomas', () => {
    const plan = planNotifications(data(), now, { maxDays: 2 });
    expect(plan.appointments).toHaveLength(2);
    expect(plan.groups.length).toBeGreaterThan(0);
  });
});

describe('respaldo', () => {
  it('ida y vuelta sin perder datos; las rutas de fotos no viajan', () => {
    const b = makeBackup(data(), { m1: 'BASE64' }, now);
    expect(b.data.meds[0].photoUri).toBeUndefined();
    const parsed = parseBackup(JSON.stringify(b));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.backup.data.meds[0].name).toBe('Metformina');
      expect(parsed.backup.data.appointments[0].title).toBe('Resonancia de rodilla');
      expect(parsed.backup.photos.m1).toBe('BASE64');
    }
  });
  it('rechaza archivos que no son respaldos', () => {
    expect(parseBackup('hola').ok).toBe(false);
    expect(parseBackup('{"app":"otra"}').ok).toBe(false);
    expect(parseBackup('{"app":"mis-medicinas","format":9,"data":{"meds":[]}}').ok).toBe(false);
    expect(parseBackup('{"app":"mis-medicinas","format":1,"data":{"meds":[{"x":1}]}}').ok).toBe(false);
  });
});
