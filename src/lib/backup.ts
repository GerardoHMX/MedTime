import type { AppData } from './types';

/** Formato del archivo de respaldo. Incluye las fotos para restaurar en otro teléfono. */
export interface BackupFile {
  app: 'mis-medicinas';
  format: 1;
  exportedAt: string;
  data: AppData;
  /** id del medicamento -> imagen JPEG en base64 */
  photos: Record<string, string>;
}

export const backupFileName = (now: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `mis-medicinas-respaldo-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
};

export function makeBackup(data: AppData, photos: Record<string, string>, now: Date): BackupFile {
  // Las rutas de fotos solo sirven en este dispositivo; las fotos van aparte.
  const clean: AppData = { ...data, meds: data.meds.map(({ photoUri: _p, ...m }) => m) };
  return { app: 'mis-medicinas', format: 1, exportedAt: now.toISOString(), data: clean, photos };
}

export type ParsedBackup = { ok: true; backup: BackupFile } | { ok: false; error: string };

/** Revisa que el archivo sea un respaldo válido antes de reemplazar nada. */
export function parseBackup(text: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'El archivo no se pudo leer. ¿Es un respaldo de MedTime?' };
  }
  const b = raw as Partial<BackupFile>;
  if (!b || b.app !== 'mis-medicinas' || !b.data || typeof b.data !== 'object') {
    return { ok: false, error: 'Este archivo no es un respaldo de MedTime.' };
  }
  if ((b.format ?? 0) > 1) {
    return { ok: false, error: 'Este respaldo es de una versión más nueva de la app. Actualiza la app e inténtalo de nuevo.' };
  }
  const d = b.data as Partial<AppData>;
  if (!Array.isArray(d.meds)) return { ok: false, error: 'El respaldo está incompleto: no tiene la lista de medicamentos.' };
  const valid = d.meds.every((m) => m && typeof m.id === 'string' && typeof m.name === 'string' && typeof m.startDate === 'string');
  if (!valid) return { ok: false, error: 'El respaldo tiene medicamentos dañados.' };
  return {
    ok: true,
    backup: {
      app: 'mis-medicinas',
      format: 1,
      exportedAt: String(b.exportedAt ?? ''),
      data: {
        ...(d as AppData),
        archived: Array.isArray(d.archived) ? d.archived : [],
        appointments: Array.isArray(d.appointments) ? d.appointments : [],
        log: d.log ?? {},
        takenAt: d.takenAt ?? {},
        snoozed: d.snoozed ?? {},
        asNeeded: d.asNeeded ?? {},
      },
      photos: b.photos && typeof b.photos === 'object' ? b.photos : {},
    },
  };
}
