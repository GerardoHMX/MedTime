import { describe, expect, it } from '@jest/globals';

import { dateKey, monthGrid } from '../dates';
import {
  adherenceOn,
  amountText,
  dailyTimes,
  daysLeft,
  daysOfStock,
  doseKey,
  doseStatus,
  dosesOn,
  isActiveOn,
  needsRefill,
  timesInOrder,
} from '../schedule';
import { daypartOf, groupByDaypart, spokenTime } from '../dayparts';
import { planNotifications } from '../plan';
import { formatAmount, normalizePerDose, parseAmount, snapToStep } from '../quantity';
import type { AppData, Medication } from '../types';

const med = (over: Partial<Medication> = {}): Medication => ({
  id: 'm1',
  name: 'Amoxicilina',
  dose: '500 mg',
  perDose: 1,
  form: 'Cápsula',
  color: '#ef6c4a',
  mode: 'interval',
  everyHours: 8,
  firstTime: '08:00',
  times: [],
  weekdays: [],
  startDate: '2026-12-01',
  durationDays: 7,
  instructions: [],
  stock: 20,
  doctor: '',
  ...over,
});

const data = (meds: Medication[], over: Partial<AppData> = {}): AppData => ({
  version: 1,
  meds,
  appointments: [],
  log: {},
  snoozed: {},
  asNeeded: {},
  settings: { largeText: false, highContrast: false, autoVoice: true, voiceRate: 1 },
  ...over,
});

describe('dailyTimes', () => {
  it('cada 8 horas desde las 08:00 da 3 tomas que cruzan la medianoche', () => {
    expect(dailyTimes(med())).toEqual(['00:00', '08:00', '16:00']);
  });
  it('cada 6 horas desde las 07:30', () => {
    expect(dailyTimes(med({ everyHours: 6, firstTime: '07:30' }))).toEqual([
      '01:30',
      '07:30',
      '13:30',
      '19:30',
    ]);
  });
  it('horas específicas se ordenan y no se repiten', () => {
    expect(dailyTimes(med({ mode: 'times', times: ['20:30', '08:30', '08:30'] }))).toEqual([
      '08:30',
      '20:30',
    ]);
  });
  it('según necesidad no tiene horas', () => {
    expect(dailyTimes(med({ mode: 'asNeeded' }))).toEqual([]);
  });
});

describe('isActiveOn', () => {
  const m = med({ startDate: '2026-12-01', durationDays: 7 });
  it('respeta inicio y fin (7 días = del 1 al 7)', () => {
    expect(isActiveOn(m, new Date(2026, 10, 30))).toBe(false);
    expect(isActiveOn(m, new Date(2026, 11, 1))).toBe(true);
    expect(isActiveOn(m, new Date(2026, 11, 7))).toBe(true);
    expect(isActiveOn(m, new Date(2026, 11, 8))).toBe(false);
  });
  it('continuo no termina', () => {
    expect(isActiveOn(med({ durationDays: 0 }), new Date(2030, 0, 1))).toBe(true);
  });
  it('solo ciertos días de la semana', () => {
    const lunes = med({ durationDays: 0, weekdays: [1] });
    expect(isActiveOn(lunes, new Date(2026, 11, 7))).toBe(true); // lunes
    expect(isActiveOn(lunes, new Date(2026, 11, 6))).toBe(false); // domingo
  });
});

describe('doseStatus', () => {
  const m = med({ mode: 'times', times: ['09:00'], durationDays: 0 });
  const d = data([m]);
  const [dose] = dosesOn([m], new Date(2026, 11, 6));
  it('pendiente, es la hora y atrasada', () => {
    expect(doseStatus(dose, d, new Date(2026, 11, 6, 8, 59))).toBe('pending');
    expect(doseStatus(dose, d, new Date(2026, 11, 6, 9, 0))).toBe('due');
    expect(doseStatus(dose, d, new Date(2026, 11, 6, 10, 0))).toBe('late');
  });
  it('días pasados sin registro = no tomada; futuros = programada', () => {
    expect(doseStatus(dose, d, new Date(2026, 11, 7, 8))).toBe('missed');
    expect(doseStatus(dose, d, new Date(2026, 11, 5, 8))).toBe('future');
  });
  it('registro y posponer', () => {
    expect(doseStatus(dose, data([m], { log: { [dose.key]: 'taken' } }), new Date(2026, 11, 6, 12))).toBe('taken');
    const s = data([m], { snoozed: { [dose.key]: '09:10' } });
    expect(doseStatus(dose, s, new Date(2026, 11, 6, 9, 5))).toBe('snoozed');
    expect(doseStatus(dose, s, new Date(2026, 11, 6, 9, 10))).toBe('due');
  });
});

describe('inventario y duración', () => {
  it('días que alcanzan las unidades', () => {
    expect(daysOfStock(med({ stock: 9, mode: 'times', times: ['08:00', '20:00'] }))).toBe(4);
    expect(daysOfStock(med({ mode: 'asNeeded' }))).toBeNull();
  });
  it('días restantes de tratamiento', () => {
    expect(daysLeft(med(), new Date(2026, 11, 6))).toBe(2);
    expect(daysLeft(med({ durationDays: 0 }), new Date(2026, 11, 6))).toBeNull();
  });
});

describe('adherenceOn', () => {
  it('cuenta solo tomas que ya debían tomarse', () => {
    const m = med({ mode: 'times', times: ['08:00', '20:00'], durationDays: 0 });
    const k = doseKey('2026-12-06', m.id, '08:00');
    expect(adherenceOn(data([m], { log: { [k]: 'taken' } }), new Date(2026, 11, 6), new Date(2026, 11, 6, 12))).toEqual({
      taken: 1,
      total: 1,
    });
  });
});

describe('planNotifications', () => {
  const now = new Date(2026, 11, 6, 10, 0);
  it('programa solo tomas futuras, sin las ya registradas, ordenadas', () => {
    const m = med({ mode: 'times', times: ['09:00', '12:00', '20:00'], durationDays: 0, startDate: '2026-11-01' });
    const k12 = doseKey(dateKey(now), m.id, '12:00');
    const plan = planNotifications(data([m], { log: { [k12]: 'taken' } }), now, { maxDays: 2, max: 60 });
    expect(plan.groups.map((g) => `${g.doses[0].date} ${g.doses[0].time}`)).toEqual([
      '2026-12-06 20:00',
      '2026-12-07 09:00',
      '2026-12-07 12:00',
      '2026-12-07 20:00',
    ]);
  });
  it('usa la hora pospuesta', () => {
    const m = med({ mode: 'times', times: ['09:30'], durationDays: 0, startDate: '2026-11-01' });
    const k = doseKey('2026-12-06', m.id, '09:30');
    const plan = planNotifications(data([m], { snoozed: { [k]: '10:05' } }), now, { maxDays: 1, max: 60 });
    expect(plan.groups[0].at).toEqual(new Date(2026, 11, 6, 10, 5));
  });
  it('respeta el límite y avisa para abrir la app al final', () => {
    const m = med({ mode: 'interval', everyHours: 4, durationDays: 0, startDate: '2026-11-01' });
    const plan = planNotifications(data([m]), now, { maxDays: 30, max: 10 });
    expect(plan.groups.length + plan.repeats.length + plan.reopenAt.length).toBeLessThanOrEqual(10);
    expect(plan.reopenAt.length).toBeGreaterThan(0);
  });
  it('sin reaviso si cubre todo el tratamiento', () => {
    const plan = planNotifications(data([med()]), now, { maxDays: 14, max: 60 });
    expect(plan.reopenAt).toEqual([]);
  });
});

describe('tratamiento "cada N horas"', () => {
  const m = med({ startDate: '2026-12-01', durationDays: 7 });
  const count = (from: Date, days: number) =>
    Array.from({ length: days }, (_, i) => dosesOn([m], new Date(from.getFullYear(), from.getMonth(), from.getDate() + i)).length).reduce(
      (a, b) => a + b,
      0,
    );
  it('el primer día empieza en la primera toma', () => {
    expect(dosesOn([m], new Date(2026, 11, 1)).map((d) => d.time)).toEqual(['08:00', '16:00']);
  });
  it('la toma nocturna faltante queda al día siguiente del último', () => {
    expect(dosesOn([m], new Date(2026, 11, 8)).map((d) => d.time)).toEqual(['00:00']);
  });
  it('7 días cada 8 horas = 21 tomas', () => {
    expect(count(new Date(2026, 10, 28), 14)).toBe(21);
  });
  it('se muestran en el orden en que se toman', () => {
    expect(timesInOrder(m)).toEqual(['08:00', '16:00', '00:00']);
  });
});

describe('needsRefill', () => {
  const today = new Date(2026, 11, 6, 10);
  it('no pide reponer si alcanza para lo que falta del tratamiento', () => {
    expect(needsRefill(med({ stock: 15 }), today)).toBe(false);
  });
  it('pide reponer si no alcanza', () => {
    expect(needsRefill(med({ stock: 2 }), today)).toBe(true);
  });
  it('tratamiento continuo con pocas unidades', () => {
    expect(needsRefill(med({ durationDays: 0, stock: 6 }), today)).toBe(true);
    expect(needsRefill(med({ durationDays: 0, stock: 60 }), today)).toBe(false);
  });
});

describe('momentos del día', () => {
  it('clasifica las horas', () => {
    expect(daypartOf('00:00')).toBe('madrugada');
    expect(daypartOf('04:59')).toBe('madrugada');
    expect(daypartOf('05:00')).toBe('manana');
    expect(daypartOf('11:59')).toBe('manana');
    expect(daypartOf('12:00')).toBe('tarde');
    expect(daypartOf('19:00')).toBe('noche');
    expect(daypartOf('23:59')).toBe('noche');
  });
  it('dice la hora como se habla', () => {
    expect(['00:15', '09:00', '12:00', '16:30', '21:05'].map(spokenTime)).toEqual([
      '12:15 de la madrugada', '9:00 de la mañana', '12:00 de la tarde', '4:30 de la tarde', '9:05 de la noche',
    ]);
  });
  it('el mes empieza en lunes', () => {
    const jan = monthGrid(new Date(2027, 0, 1)); // viernes
    expect(jan.findIndex(Boolean)).toBe(4);
    expect(jan).toHaveLength(35);
    expect(monthGrid(new Date(2028, 1, 1)).filter(Boolean)).toHaveLength(29);
  });
  it('agrupa en orden sin grupos vacíos', () => {
    const g = groupByDaypart(['20:00', '08:00', '09:00'], (t) => t);
    expect(g.map((x) => [x.key, x.items])).toEqual([
      ['manana', ['08:00', '09:00']],
      ['noche', ['20:00']],
    ]);
  });
});

describe('textos de cantidad', () => {
  it('singular y plural según la presentación', () => {
    expect(amountText(med({ form: 'Gotas', perDose: 1 }))).toBe('1 gota');
    expect(amountText(med({ form: 'Gotas', perDose: 10 }))).toBe('10 gotas');
    expect(amountText(med({ form: 'Jarabe', perDose: 5 }))).toBe('5 ml');
    expect(amountText(med({ form: 'Crema', perDose: 1 }))).toBe('1 aplicación');
    expect(amountText(med({ form: 'Tableta', perDose: 0.5 }))).toBe('½ tableta');
    expect(amountText(med({ form: 'Tableta', perDose: 1.5 }))).toBe('1½ tabletas');
    expect(amountText(med({ form: 'Jarabe', perDose: 2.5 }))).toBe('2.5 ml');
  });
  it('reponer: no cuenta las tomas de hoy que ya pasaron', () => {
    // 6 dic 17:00: faltan 00:00, 08:00, 16:00 del 7 + 00:00 del 8 = 4 tomas
    expect(needsRefill(med({ stock: 4 }), new Date(2026, 11, 6, 17))).toBe(false);
    expect(needsRefill(med({ stock: 3 }), new Date(2026, 11, 6, 17))).toBe(true);
  });
});

describe('cantidades por presentación', () => {
  it('tabletas admiten medios; cápsulas, gotas e inhalador solo enteros', () => {
    expect(normalizePerDose('Tableta', 0.5)).toBe(0.5);
    expect(normalizePerDose('Tableta', 1.3)).toBe(1.5);
    expect(normalizePerDose('Cápsula', 1.5)).toBe(2);
    expect(normalizePerDose('Cápsula', 0.5)).toBe(1);
    expect(normalizePerDose('Gotas', 2.4)).toBe(2);
    expect(normalizePerDose('Inhalador', 0)).toBe(1);
    expect(normalizePerDose('Jarabe', 2.5)).toBe(2.5);
  });
  it('interpreta lo escrito', () => {
    expect(parseAmount('2')).toBe(2);
    expect(parseAmount('2,5')).toBe(2.5);
    expect(parseAmount('½')).toBe(0.5);
    expect(parseAmount('1 1/2')).toBe(1.5);
    expect(parseAmount('1½')).toBe(1.5);
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
  });
  it('formato y redondeo', () => {
    expect(formatAmount(0.5, true)).toBe('½');
    expect(formatAmount(14.5, true)).toBe('14½');
    expect(formatAmount(14.5, false)).toBe('14.5');
    expect(formatAmount(3, true)).toBe('3');
    expect(snapToStep(7.6, 1, 1, 365)).toBe(8);
    expect(snapToStep(999, 1, 1, 365)).toBe(365);
  });
});
