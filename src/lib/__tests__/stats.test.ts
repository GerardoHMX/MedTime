import { describe, expect, it } from '@jest/globals';

import { doseKey } from '../schedule';
import { dayProgress, points, streak } from '../stats';
import type { AppData, Medication } from '../types';

const med: Medication = {
  id: 'm',
  name: 'Metformina',
  dose: '850 mg',
  perDose: 1,
  form: 'Tableta',
  color: '#3BA7FF',
  mode: 'times',
  everyHours: 8,
  firstTime: '08:00',
  times: ['08:00', '20:00'],
  weekdays: [],
  startDate: '2026-11-01',
  durationDays: 0,
  instructions: [],
  stock: 50,
  doctor: '',
};
const data = (log: AppData['log']): AppData => ({
  version: 1,
  meds: [med],
  appointments: [],
  log,
  snoozed: {},
  asNeeded: {},
  settings: { largeText: false, highContrast: false, autoVoice: true, voiceRate: 1 },
});
const both = (d: string) => ({ [doseKey(d, 'm', '08:00')]: 'taken' as const, [doseKey(d, 'm', '20:00')]: 'taken' as const });
const now = new Date(2026, 11, 6, 12, 0);

describe('dayProgress', () => {
  it('completo, parcial, sin tomar, hoy y futuro', () => {
    const d = data({ ...both('2026-12-04'), [doseKey('2026-12-05', 'm', '08:00')]: 'taken', [doseKey('2026-12-06', 'm', '08:00')]: 'taken' });
    expect(dayProgress(d, new Date(2026, 11, 4), now).state).toBe('full');
    expect(dayProgress(d, new Date(2026, 11, 5), now).state).toBe('partial');
    expect(dayProgress(d, new Date(2026, 11, 3), now).state).toBe('none');
    expect(dayProgress(d, new Date(2026, 11, 6), now)).toMatchObject({ state: 'today', taken: 1, total: 2 });
    expect(dayProgress(d, new Date(2026, 11, 7), now).state).toBe('future');
    expect(dayProgress(d, new Date(2026, 9, 1), now).state).toBe('empty');
  });
});

describe('racha y puntos', () => {
  it('cuenta días completos seguidos hasta ayer y se rompe con uno incompleto', () => {
    const d = data({ ...both('2026-12-03'), ...both('2026-12-04'), ...both('2026-12-05'), [doseKey('2026-12-02', 'm', '08:00')]: 'taken' });
    expect(streak(d, now)).toBe(3);
  });
  it('hoy suma si ya está completo', () => {
    expect(streak(data({ ...both('2026-12-05'), ...both('2026-12-06') }), now)).toBe(2);
  });
  it('100 puntos por toma registrada', () => {
    expect(points(data({ ...both('2026-12-05'), x: 'skipped' }))).toBe(200);
  });
});
