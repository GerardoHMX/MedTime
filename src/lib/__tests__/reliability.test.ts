import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { archiveMed, reviseSchedule } from '../history';
import { planNotifications } from '../plan';
import { carriedOver, doseKey, dosesOn, doseStatus } from '../schedule';
import { dayProgress, streak } from '../stats';
import type { AppData, Medication } from '../types';
import { actions, getData } from '@/state/store';

jest.mock('@/lib/storage', () => ({ readValue: async () => null, writeValue: async () => {} }));

const med = (over: Partial<Medication> = {}): Medication => ({
  id: 'm', name: 'Losartán', dose: '50 mg', perDose: 1, form: 'Tableta', color: '#fff', mode: 'times', everyHours: 8,
  firstTime: '08:00', times: ['08:00'], weekdays: [], startDate: '2026-12-01', durationDays: 0, instructions: [],
  stock: 30, doctor: '', ...over,
});
const data = (over: Partial<AppData> = {}): AppData => ({
  version: 1, meds: [med()], appointments: [], log: {}, snoozed: {}, asNeeded: {},
  settings: { largeText: false, highContrast: false, autoVoice: true, voiceRate: 1 }, ...over,
});
const key = (day: number, time = '08:00') => doseKey(`2026-12-${String(day).padStart(2, '0')}`, 'm', time);
const taken = (...keys: string[]) => Object.fromEntries(keys.map((k) => [k, 'taken' as const]));
const nineteenDays = taken(...Array.from({ length: 19 }, (_, i) => key(i + 1)));
const times = (m: Medication, now: Date) => dosesOn([m], now).map((d) => d.time);

describe('posponer cerca de medianoche', () => {
  const k = key(20, '23:50');
  const d = data({ meds: [med({ times: ['23:50'], startDate: '2026-12-20', durationDays: 1 })], snoozed: { [k]: '2026-12-21T00:05' } });
  it('vuelve a sonar al día siguiente', () => {
    expect(planNotifications(d, new Date(2026, 11, 20, 23, 55)).groups.map((g) => g.at)).toEqual([new Date(2026, 11, 21, 0, 5)]);
  });
  it('se puede registrar después de medianoche', () => {
    const status = (h: number, m: number) => doseStatus(dosesOn(d.meds, new Date(2026, 11, 20))[0], d, new Date(2026, 11, 21, h, m));
    expect([status(0, 1), status(0, 6), status(1, 5)]).toEqual(['snoozed', 'due', 'missed']);
    expect(carriedOver(d, new Date(2026, 11, 21, 0, 6)).map((x) => x.key)).toEqual([k]);
  });
  it('posponer antes de la hora no pierde la alarma original', () => {
    const early = data({ snoozed: { [key(20)]: '2026-12-20T07:10' } });
    expect(planNotifications(early, new Date(2026, 11, 20, 7, 30)).groups[0].at).toEqual(new Date(2026, 11, 20, 8, 0));
  });
});

describe('historial al editar o eliminar', () => {
  const now = new Date(2026, 11, 20, 7);
  it('cambiar la hora conserva la racha y aplica desde hoy', () => {
    const m = reviseSchedule(med(), med({ times: ['09:00'] }), nineteenDays, now);
    expect(streak(data({ meds: [m], log: nineteenDays }), now)).toBe(19);
    expect(times(m, now)).toEqual(['09:00']);
  });
  it('no vuelve a pedir una toma de hoy ya registrada', () => {
    const log = taken(key(20));
    const noon = new Date(2026, 11, 20, 12);
    expect(times(reviseSchedule(med(), med({ times: ['09:00'] }), log, noon), noon)).toEqual(['08:00']);
    const three = reviseSchedule(med({ times: ['08:00', '14:00', '20:00'] }), med({ times: ['09:00', '15:00', '21:00'] }), log, noon);
    expect(times(three, noon)).toEqual(['08:00', '15:00', '21:00']);
    expect(times(three, new Date(2026, 11, 21))).toEqual(['09:00', '15:00', '21:00']);
  });
  it('varios cambios, el mismo día y en días distintos', () => {
    const once = reviseSchedule(med(), med({ times: ['09:00'] }), {}, now);
    const twice = reviseSchedule(once, { ...once, times: ['10:00'] }, {}, now);
    const later = reviseSchedule(twice, { ...twice, times: ['11:00'] }, {}, new Date(2026, 11, 25, 7));
    expect([19, 20, 24, 25].map((d) => times(later, new Date(2026, 11, d))[0])).toEqual(['08:00', '10:00', '10:00', '11:00']);
  });
  it('eliminar conserva los días pasados y quita los siguientes', () => {
    const d = data({ meds: [], archived: [archiveMed(med(), nineteenDays, now)], log: nineteenDays });
    expect(streak(d, now)).toBe(19);
    expect(dayProgress(d, now, now).total).toBe(0);
    expect(planNotifications(d, now).groups).toEqual([]);
  });
});

describe('alarmas que insisten y duran más', () => {
  const now = new Date(2026, 11, 20, 7);
  const minutes = (d: AppData, at: Date) => planNotifications(d, at).repeats.slice(0, 2).map((g) => `${g.at.getHours()}:${g.at.getMinutes()}`);
  it('se repite a los 10 y 20 minutos, aunque se abra la app sin registrar', () => {
    expect(minutes(data(), now)).toEqual(['8:10', '8:20']);
    expect(minutes(data(), new Date(2026, 11, 20, 8, 12))[0]).toBe('8:20');
  });
  it('deja de insistir al registrar', () => {
    const p = planNotifications(data({ log: taken(key(20)) }), new Date(2026, 11, 20, 8, 5));
    expect(p.repeats.every((g) => g.at.getDate() > 20)).toBe(true);
  });
  it('5 medicinas 3 veces al día: un aviso por hora y al menos 12 días, dentro del límite de iOS', () => {
    const meds = [1, 2, 3, 4, 5].map((i) => med({ id: `m${i}`, times: ['08:00', '14:00', '20:00'] }));
    const p = planNotifications(data({ meds }), now);
    expect(p.groups[0].doses).toHaveLength(5);
    expect(p.groups[p.groups.length - 1].at.getTime() - now.getTime()).toBeGreaterThan(12 * 86_400_000);
    expect(p.groups.length + p.repeats.length + p.reopenAt.length).toBeLessThanOrEqual(60);
  });
});

describe('agregar una medicina a media tarde', () => {
  const three = ['08:00', '14:00', '20:00'];
  it('no pide las tomas anteriores, ni de hoy ni de días previos', () => {
    const m = med({ times: three, createdAt: '2026-12-20T17:00' });
    expect([19, 20, 21].map((d) => times(m, new Date(2026, 11, d)))).toEqual([[], ['20:00'], three]);
  });
  it('mantiene la toma de hace menos de una hora', () => {
    expect(times(med({ times: three, createdAt: '2026-12-20T14:30' }), new Date(2026, 11, 20))).toEqual(['14:00', '20:00']);
  });
  it('al editar, una hora nueva que ya pasó no sale atrasada, pero una toma pendiente no se pierde', () => {
    const at = new Date(2026, 11, 20, 17);
    expect(times(reviseSchedule(med({ times: ['20:00'] }), med({ times: ['08:00'] }), {}, at), at)).toEqual([]);
    expect(times(reviseSchedule(med(), med({ times: ['09:00'] }), {}, at), at)).toEqual(['09:00']);
  });
});

describe('aviso para reponer', () => {
  const at = (stock: number, h: number) => planNotifications(data({ meds: [med({ stock })] }), new Date(2026, 11, 20, h)).refill?.at;
  it('avisa a las 10:00 con 5, 2 y 1 días', () => {
    expect(at(5, 9)).toEqual(new Date(2026, 11, 20, 10));
    expect(at(2, 12)).toEqual(new Date(2026, 11, 21, 10));
    expect([30, 4, 3, 0].map((s) => at(s, 9))).toEqual([undefined, undefined, undefined, undefined]);
  });
});

describe('acciones', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    actions.replaceAll(data({ log: nineteenDays }));
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });
  it('posponer a las 23:55 guarda la fecha siguiente', () => {
    expect(actions.snooze(key(20), 10, new Date(2026, 11, 20, 23, 55))).toBe('00:05');
    expect(getData().snoozed[key(20)]).toBe('2026-12-21T00:05');
  });
  it('guarda la hora real de la toma y deshacer la quita', () => {
    actions.markTaken(key(20), new Date(2026, 11, 20, 8, 12));
    expect(getData().takenAt).toEqual({ [key(20)]: '2026-12-20T08:12' });
    actions.undo(key(20));
    expect(getData().takenAt).toEqual({});
  });
  it('anota cuándo se agregó una medicina y lo conserva al editarla', () => {
    actions.saveMed(med({ id: 'n' }), new Date(2026, 11, 20, 17));
    actions.saveMed({ ...getData().meds[1], name: 'Otra' }, new Date(2026, 11, 22, 9));
    expect(getData().meds[1]).toMatchObject({ name: 'Otra', createdAt: '2026-12-20T17:00' });
  });
  it('eliminar y deshacer deja todo como estaba', () => {
    const original = getData().meds[0];
    actions.deleteMed('m', new Date(2026, 11, 20, 7));
    expect(getData().meds).toHaveLength(0);
    expect(getData().archived).toHaveLength(1);
    actions.restoreMed(original);
    expect(getData().meds).toEqual([original]);
    expect(getData().archived).toHaveLength(0);
  });
});
