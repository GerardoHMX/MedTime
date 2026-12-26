import { useSyncExternalStore } from 'react';

import { dateKey, fromMinutes, minutesOfDay, stamp } from '@/lib/dates';
import { archiveMed, reviseSchedule } from '@/lib/history';
import { normalizePerDose } from '@/lib/quantity';
import { readValue, writeValue } from '@/lib/storage';
import type { AppData, Appointment, Medication, Settings } from '@/lib/types';

const STORAGE_KEY = 'mis-medicinas/v1';

export const emptyData = (): AppData => ({
  version: 1,
  meds: [],
  archived: [],
  appointments: [],
  log: {},
  snoozed: {},
  asNeeded: {},
  settings: { largeText: false, highContrast: false, autoVoice: true, voiceRate: 1 },
});

let data: AppData = emptyData();
let loaded = false;
const listeners = new Set<() => void>();
const changeHooks = new Set<(d: AppData) => void>();
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function emit() {
  for (const l of listeners) l();
}

function commit(next: AppData) {
  data = next;
  emit();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    writeValue(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
    for (const h of changeHooks) h(data);
  }, 300);
}

export async function loadData() {
  try {
    const raw = await readValue(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppData>;
      data = { ...emptyData(), ...parsed, settings: { ...emptyData().settings, ...parsed.settings } };
      // Corrige cantidades guardadas que ya no son válidas (p. ej. 1.5 cápsulas).
      data.meds = data.meds.map((m) => ({ ...m, perDose: normalizePerDose(m.form, m.perDose) }));
    }
  } catch {
    // Datos dañados: se empieza vacío en lugar de bloquear la app.
  }
  loaded = true;
  emit();
  for (const h of changeHooks) h(data);
}

export const getData = () => data;
export const isLoaded = () => loaded;

/** Se llama tras cada cambio guardado (p. ej. para reprogramar alarmas). */
export function onDataSaved(hook: (d: AppData) => void) {
  changeHooks.add(hook);
  return () => changeHooks.delete(hook);
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useData(): AppData {
  return useSyncExternalStore(subscribe, getData, getData);
}

export const useLoaded = () => useSyncExternalStore(subscribe, isLoaded, isLoaded);

const medOf = (key: string) => data.meds.find((m) => m.id === key.split('|')[1]);

const adjustStock = (meds: Medication[], id: string, delta: number) =>
  meds.map((m) => (m.id === id ? { ...m, stock: Math.max(0, m.stock + delta) } : m));

export const actions = {
  saveMed(med: Medication, now = new Date()) {
    const exists = data.meds.some((m) => m.id === med.id);
    commit({
      ...data,
      meds: exists ? data.meds.map((m) => (m.id === med.id ? reviseSchedule(m, med, data.log, now) : m)) : [...data.meds, { ...med, createdAt: med.createdAt ?? stamp(now) }],
    });
  },

  /** Quita la medicina y sus alarmas; el calendario conserva lo que ya pasó. */
  deleteMed(id: string, now = new Date()) {
    const med = data.meds.find((m) => m.id === id);
    if (!med) return;
    commit({
      ...data,
      meds: data.meds.filter((m) => m.id !== id),
      archived: [...(data.archived ?? []), archiveMed(med, data.log, now)],
    });
  },

  /** Deshace la eliminación. */
  restoreMed(med: Medication) {
    commit({
      ...data,
      meds: [...data.meds.filter((m) => m.id !== med.id), med],
      archived: (data.archived ?? []).filter((m) => m.id !== med.id),
    });
  },

  markTaken(key: string, now = new Date()) {
    const med = medOf(key);
    if (!med || data.log[key] === 'taken') return;
    const { [key]: _, ...snoozed } = data.snoozed;
    commit({
      ...data,
      log: { ...data.log, [key]: 'taken' },
      takenAt: { ...data.takenAt, [key]: stamp(now) },
      snoozed,
      meds: adjustStock(data.meds, med.id, -med.perDose),
    });
  },

  skip(key: string) {
    const { [key]: _, ...snoozed } = data.snoozed;
    commit({ ...data, log: { ...data.log, [key]: 'skipped' }, snoozed });
  },

  /** Quita el registro de una toma (y devuelve las unidades si se había tomado). */
  undo(key: string) {
    const med = medOf(key);
    const wasTaken = data.log[key] === 'taken';
    const { [key]: _, ...log } = data.log;
    const { [key]: _at, ...takenAt } = data.takenAt ?? {};
    commit({
      ...data,
      log,
      takenAt,
      meds: wasTaken && med ? adjustStock(data.meds, med.id, med.perDose) : data.meds,
    });
  },

  snooze(key: string, minutes = 10, now = new Date()) {
    // Con fecha: posponer a las 23:55 pasa al día siguiente.
    const at = new Date(now.getTime() + minutes * 60_000);
    commit({ ...data, snoozed: { ...data.snoozed, [key]: stamp(at) } });
    return fromMinutes(minutesOfDay(at));
  },

  logAsNeeded(medId: string, now = new Date()) {
    const med = data.meds.find((m) => m.id === medId);
    if (!med) return;
    const k = `${dateKey(now)}|${medId}`;
    commit({
      ...data,
      asNeeded: { ...data.asNeeded, [k]: [...(data.asNeeded[k] ?? []), fromMinutes(minutesOfDay(now))] },
      meds: adjustStock(data.meds, medId, -med.perDose),
    });
  },

  undoAsNeeded(medId: string, now = new Date()) {
    const med = data.meds.find((m) => m.id === medId);
    const k = `${dateKey(now)}|${medId}`;
    const list = data.asNeeded[k] ?? [];
    if (!med || !list.length) return;
    commit({
      ...data,
      asNeeded: { ...data.asNeeded, [k]: list.slice(0, -1) },
      meds: adjustStock(data.meds, medId, med.perDose),
    });
  },

  saveAppointment(appt: Appointment) {
    const list = data.appointments ?? [];
    const exists = list.some((a) => a.id === appt.id);
    commit({ ...data, appointments: exists ? list.map((a) => (a.id === appt.id ? appt : a)) : [...list, appt] });
  },

  deleteAppointment(id: string) {
    commit({ ...data, appointments: (data.appointments ?? []).filter((a) => a.id !== id) });
  },

  /** Reemplaza todo (al restaurar un respaldo). Conserva los ajustes de este dispositivo si el respaldo no trae. */
  replaceAll(next: AppData) {
    commit({
      ...emptyData(),
      ...next,
      settings: { ...emptyData().settings, ...data.settings, ...next.settings },
      meds: next.meds.map((m) => ({ ...m, perDose: normalizePerDose(m.form, m.perDose) })),
    });
  },

  updateSettings(patch: Partial<Settings>) {
    commit({ ...data, settings: { ...data.settings, ...patch } });
  },
};
