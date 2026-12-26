import { describe, expect, it } from '@jest/globals';

import { archiveMed } from '../history';
import { buildReport, percent, reportHtml, todayText } from '../report';
import type { AppData, Medication } from '../types';

const med = (over: Partial<Medication> = {}): Medication => ({
  id: 'm', name: 'Losartán', dose: '50 mg', perDose: 1, form: 'Tableta', color: '#fff', mode: 'times', everyHours: 8,
  firstTime: '08:00', times: ['08:00', '20:00'], weekdays: [], startDate: '2026-12-01', durationDays: 0, instructions: [],
  stock: 30, doctor: '', ...over,
});
const data = (over: Partial<AppData> = {}): AppData => ({
  version: 1, meds: [med()], appointments: [], log: {}, snoozed: {}, asNeeded: {},
  settings: { largeText: false, highContrast: false, autoVoice: true, voiceRate: 1 }, ...over,
});
const now = new Date(2026, 11, 20, 12);
const log: AppData['log'] = { '2026-12-19|m|08:00': 'taken', '2026-12-19|m|20:00': 'skipped', '2026-12-20|m|08:00': 'taken' };
const takenAt = { '2026-12-19|m|08:00': '2026-12-19T09:30', '2026-12-20|m|08:00': '2026-12-20T08:05' };

describe('informe', () => {
  it('cuenta registradas, con retraso, omitidas y sin registro; no las que faltan hoy', () => {
    const r = buildReport(data({ log, takenAt }), 3, now);
    expect(r).toMatchObject({ total: 5, taken: 2, late: 1, skipped: 1, unlogged: 2 });
    expect(percent(r)).toBe(40);
    expect(r.gaps.map((g) => [g.date, g.items.length])).toEqual([['2026-12-19', 1], ['2026-12-18', 2]]);
  });
  it('incluye las eliminadas con actividad y las de "si lo necesito"', () => {
    const d = data({
      meds: [med({ id: 'n', name: 'Paracetamol', mode: 'asNeeded' })],
      archived: [archiveMed(med(), log, now), med({ id: 'z', mode: 'asNeeded' })],
      log,
      asNeeded: { '2026-12-19|n': ['10:00', '18:00'], '2026-11-01|n': ['10:00'] },
    });
    const r = buildReport(d, 7, now);
    expect(r.rows.map((x) => [x.med.name, x.asNeeded, x.note])).toEqual([['Paracetamol', 2, ''], ['Losartán', 0, 'Ya no está en su lista']]);
  });
  it('sin datos no divide entre cero', () => {
    expect(percent(buildReport(data({ meds: [] }), 7, now))).toBeNull();
  });
  it('el texto escrito por la persona no se interpreta como HTML', () => {
    const html = reportHtml(buildReport(data({ meds: [med({ name: '<img src=x>', doctor: 'A & B' })] }), 7, now), '<b>Ana</b>', now);
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;b&gt;Ana&lt;/b&gt;');
    expect(html).toContain('A &amp; B');
  });
  it('resumen de hoy para un familiar', () => {
    expect(todayText(data({ log }), 'Rosa', now)).toBe('Medicinas de Rosa, domingo 20 de diciembre\n1 de 2 tomas registradas\n✅ 08:00 Losartán\n🕒 20:00 Losartán (más tarde)');
  });
});
