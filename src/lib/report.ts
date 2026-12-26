import { addDays, capitalize, dateKey, longDate, parseDateKey, parseStamp, shortDate, startOfDay } from './dates';
import { amountLine, daysLeft, describeFrequency, doseStatus, dosesOn, LATE_AFTER_MIN, effectiveAt, withArchived } from './schedule';
import type { AppData, Dose, Medication } from './types';

/** Periodos que se pueden elegir, en días (incluyen hoy). */
export const REPORT_PERIODS = [
  { days: 7, label: '7 días' },
  { days: 30, label: '30 días' },
  { days: 90, label: '3 meses' },
];

export interface Tally {
  /** Tomas que ya debían registrarse. */
  total: number;
  taken: number;
  /** De las registradas, cuántas con más de una hora de retraso. */
  late: number;
  skipped: number;
  /** Ni registradas ni omitidas. */
  unlogged: number;
}

export interface ReportRow extends Tally {
  med: Medication;
  /** Solo "si lo necesito": veces que se tomó en el periodo. */
  asNeeded: number;
  note: string;
}

export interface Report extends Tally {
  from: Date;
  to: Date;
  rows: ReportRow[];
  /** Tomas omitidas o sin registro, por día, de la más reciente a la más antigua. */
  gaps: { date: string; items: { dose: Dose; skipped: boolean }[] }[];
}

const emptyTally = (): Tally => ({ total: 0, taken: 0, late: 0, skipped: 0, unlogged: 0 });

export const percent = (t: Tally) => (t.total ? Math.round((t.taken / t.total) * 100) : null);

function noteFor(med: Medication, archived: boolean, now: Date): string {
  if (archived) return 'Ya no está en su lista';
  if (med.startDate > dateKey(now)) return `Empieza el ${shortDate(parseDateKey(med.startDate))}`;
  if (daysLeft(med, now) === 0) return 'Tratamiento terminado';
  return '';
}

/** Cumplimiento de los últimos `days` días. No cuenta las tomas que aún no llegan. */
export function buildReport(data: AppData, days: number, now: Date): Report {
  const to = startOfDay(now);
  const from = addDays(to, 1 - days);
  const all = emptyTally();
  const byMed = new Map(withArchived(data).map((m) => [m.id, { ...emptyTally(), asNeeded: 0 }]));
  const gaps: Report['gaps'] = [];

  for (let i = 0; i < days; i++) {
    const day = addDays(to, -i);
    const items: Report['gaps'][number]['items'] = [];
    for (const dose of dosesOn(withArchived(data), day)) {
      const status = doseStatus(dose, data, now);
      if (['pending', 'future', 'snoozed', 'due'].includes(status)) continue;
      const at = data.takenAt?.[dose.key];
      const late = status === 'taken' && !!at && parseStamp(at).getTime() > effectiveAt(dose, {}).getTime() + LATE_AFTER_MIN * 60_000;
      for (const t of [all, byMed.get(dose.med.id)!]) {
        t.total++;
        if (status === 'taken') t.taken++;
        else if (status === 'skipped') t.skipped++;
        else t.unlogged++;
        if (late) t.late++;
      }
      if (status !== 'taken') items.push({ dose, skipped: status === 'skipped' });
    }
    if (items.length) gaps.push({ date: dateKey(day), items });
  }

  for (const [key, times] of Object.entries(data.asNeeded)) {
    const [date, id] = key.split('|');
    const t = byMed.get(id);
    if (t && date >= dateKey(from) && date <= dateKey(to)) t.asNeeded += times.length;
  }

  const rowsOf = (meds: Medication[], archived: boolean) =>
    meds.map((med) => ({ med, note: noteFor(med, archived, now), ...byMed.get(med.id)! }));
  const rows = [
    ...rowsOf(data.meds, false),
    // De las eliminadas, solo las que tuvieron actividad en el periodo.
    ...rowsOf(data.archived ?? [], true).filter((r) => r.total || r.asNeeded),
  ];
  return { ...all, from, to, rows, gaps };
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);

const MAX_GAP_DAYS = 31;

/** Informe para imprimir: sobrio y en claro, para que lo lea un médico. */
export function reportHtml(r: Report, patient: string, now: Date): string {
  const e = escapeHtml;
  const pct = percent(r);
  const rows = r.rows
    .map(({ med, ...t }) => {
      const archived = t.note === 'Ya no está en su lista';
      const schedule = med.mode === 'asNeeded' ? (archived ? '' : 'Solo si lo necesita') : describeFrequency(med);
      const extra = [med.instructions.join(', '), med.doctor && `Recetó: ${med.doctor}`, t.note].filter(Boolean).map((x) => `<div class="sub">${e(x)}</div>`);
      const cells =
        t.total === 0
          ? `<td colspan="4" class="wide">${t.asNeeded ? `${t.asNeeded} ${t.asNeeded === 1 ? 'vez' : 'veces'} en el periodo` : 'Sin tomas en el periodo'}</td>`
          : `<td><b>${t.taken}</b> de ${t.total}<div class="sub">${percent(t)}%</div></td><td>${t.late}</td><td>${t.skipped}</td><td>${t.unlogged}</td>`;
      return `<tr><td><b>${e(med.name)}</b><div>${e(amountLine(med))}</div>${extra.join('')}</td><td>${e(schedule)}</td>${cells}</tr>`;
    })
    .join('');
  const gaps = r.gaps
    .slice(0, MAX_GAP_DAYS)
    .map(
      (g) =>
        `<tr><td class="day">${e(capitalize(longDate(parseDateKey(g.date))))}</td><td>${g.items
          .map((x) => `${x.dose.time} ${e(x.dose.med.name)}${x.skipped ? ' (omitida)' : ''}`)
          .join(' · ')}</td></tr>`,
    )
    .join('');
  const more = r.gaps.length - MAX_GAP_DAYS;
  const period = `${shortDate(r.from)} de ${r.from.getFullYear()} al ${shortDate(r.to)} de ${r.to.getFullYear()}`;

  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Informe de medicinas ${dateKey(now)}</title>
<style>
@page { margin: 16mm 14mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #15172b; font: 12px/1.45 -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1 { margin: 0; font-size: 22px; }
h2 { margin: 22px 0 6px; font-size: 14px; }
.meta { margin: 4px 0 16px; color: #4a4d66; }
.meta b { color: #15172b; }
.sum { display: flex; border: 1px solid #c9cce0; }
.sum div { flex: 1; padding: 10px 12px; border-left: 1px solid #c9cce0; color: #4a4d66; }
.sum div:first-child { border-left: 0; }
.sum strong { display: block; font-size: 20px; color: #15172b; }
table { width: 100%; border-collapse: collapse; }
th { text-align: left; font-size: 11px; color: #4a4d66; border-bottom: 2px solid #15172b; padding: 5px 8px 5px 0; vertical-align: bottom; }
td { border-bottom: 1px solid #d9dbea; padding: 7px 8px 7px 0; vertical-align: top; }
tr { break-inside: avoid; }
thead { display: table-header-group; }
.sub { color: #4a4d66; font-size: 11px; }
.gaps td { padding-top: 3px; padding-bottom: 3px; }
.day { white-space: nowrap; width: 1%; padding-right: 16px; }
.foot { margin-top: 22px; padding-top: 8px; border-top: 1px solid #c9cce0; color: #4a4d66; font-size: 11px; }
</style></head><body>
<h1>Informe de medicinas</h1>
<p class="meta">${patient.trim() ? `<b>${e(patient.trim())}</b><br>` : ''}Del ${period}</p>
<div class="sum">
<div><strong>${pct === null ? '—' : `${pct}%`}</strong>${r.taken} de ${r.total} tomas registradas</div>
<div><strong>${r.late}</strong>con más de 1 hora de retraso</div>
<div><strong>${r.skipped}</strong>omitidas</div>
<div><strong>${r.unlogged}</strong>sin registro</div>
</div>
<h2>Medicinas</h2>
${rows ? `<table><thead><tr><th>Medicina</th><th>Horario actual</th><th>Registradas</th><th>Con retraso</th><th>Omitidas</th><th>Sin registro</th></tr></thead><tbody>${rows}</tbody></table>` : '<p>No hay medicinas.</p>'}
${gaps ? `<h2>Tomas omitidas o sin registro</h2><table class="gaps"><tbody>${gaps}</tbody></table>${more > 0 ? `<p class="sub">Y ${more} días más.</p>` : ''}` : ''}
<p class="foot">Generado con MedTime el ${e(longDate(now))} de ${now.getFullYear()}. Los datos los registró la persona en su teléfono: «sin registro» no siempre significa que no tomó la medicina.</p>
</body></html>`;
}

/** Resumen de hoy en texto, para enviarlo por WhatsApp o mensaje. */
export function todayText(data: AppData, patient: string, now: Date): string {
  const doses = dosesOn(withArchived(data), now).map((d) => ({ d, status: doseStatus(d, data, now) }));
  const taken = doses.filter((x) => x.status === 'taken').length;
  const label = (status: string) => {
    if (status === 'taken') return '✅';
    if (status === 'skipped') return '➖';
    return status === 'late' || status === 'due' ? '⚠️' : '🕒';
  };
  const word = (status: string) => {
    if (status === 'taken') return '';
    if (status === 'skipped') return ' (omitida)';
    return status === 'late' || status === 'due' ? ' (sin registrar)' : ' (más tarde)';
  };
  const title = `Medicinas de ${patient.trim() || 'hoy'}, ${longDate(now)}`;
  if (!doses.length) return `${title}\nHoy no hay tomas programadas.`;
  return [title, `${taken} de ${doses.length} tomas registradas`, ...doses.map((x) => `${label(x.status)} ${x.d.time} ${x.d.med.name}${word(x.status)}`)].join('\n');
}
