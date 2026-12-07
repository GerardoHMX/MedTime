import { backupFileName, type BackupFile, makeBackup, parseBackup } from '@/lib/backup';
import { pickBackupText, readPhotoBase64, restorePhoto, saveBackupFile } from '@/lib/files';

import { actions, getData } from './store';

/** Crea el respaldo (con fotos) y abre el menú para guardarlo o enviarlo. */
export async function createBackup(): Promise<{ ok: boolean; message: string }> {
  try {
    const data = getData();
    const photos: Record<string, string> = {};
    for (const m of data.meds) {
      if (!m.photoUri) continue;
      const b64 = await readPhotoBase64(m.photoUri);
      if (b64) photos[m.id] = b64;
    }
    const now = new Date();
    const json = JSON.stringify(makeBackup(data, photos, now));
    const res = await saveBackupFile(json, backupFileName(now));
    return res === 'shared'
      ? { ok: true, message: 'Respaldo listo. Guárdalo en un lugar seguro (Drive, correo…).' }
      : { ok: false, message: 'Este dispositivo no permite compartir archivos.' };
  } catch {
    return { ok: false, message: 'No se pudo crear el respaldo. Inténtalo de nuevo.' };
  }
}

export type PickedBackup = { backup: BackupFile; meds: number; appointments: number; date: string };

/** Elige un archivo y lo revisa. No cambia nada todavía. */
export async function pickBackup(): Promise<{ picked?: PickedBackup; error?: string } | null> {
  let text: string | null;
  try {
    text = await pickBackupText();
  } catch {
    return { error: 'No se pudo abrir el archivo.' };
  }
  if (text === null) return null;
  const parsed = parseBackup(text);
  if (!parsed.ok) return { error: parsed.error };
  const d = new Date(parsed.backup.exportedAt);
  return {
    picked: {
      backup: parsed.backup,
      meds: parsed.backup.data.meds.length,
      appointments: parsed.backup.data.appointments.length,
      date: Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('es'),
    },
  };
}

/** Reemplaza los datos actuales por los del respaldo (y restaura las fotos). */
export async function applyBackup(backup: BackupFile) {
  const meds = [];
  for (const m of backup.data.meds) {
    const b64 = backup.photos[m.id];
    meds.push(b64 ? { ...m, photoUri: await restorePhoto(m.id, b64) } : { ...m, photoUri: undefined });
  }
  actions.replaceAll({ ...backup.data, meds });
}
