import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

/**
 * Versión web: la foto se guarda como imagen dentro de los datos del navegador
 * (calidad reducida para no llenar el espacio) y el respaldo se descarga.
 */

export type PhotoResult = { uri: string } | { error: string } | null;

export async function pickPhoto(source: 'camera' | 'library', _medId: string): Promise<PhotoResult> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.4, base64: true };
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.length) return null;
  const a = result.assets[0];
  if (a.base64) return { uri: `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}` };
  return a.uri.startsWith('data:') ? { uri: a.uri } : { error: 'No se pudo leer la foto.' };
}

export function deletePhoto(_uri?: string) {}

export async function readPhotoBase64(uri: string): Promise<string | null> {
  const i = uri.indexOf('base64,');
  return uri.startsWith('data:') && i > 0 ? uri.slice(i + 7) : null;
}

export async function restorePhoto(_medId: string, base64: string): Promise<string> {
  return `data:image/jpeg;base64,${base64}`;
}

export async function saveBackupFile(json: string, fileName: string): Promise<'shared' | 'unavailable'> {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'shared';
}

export async function pickBackupText(): Promise<string | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain'] });
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  if (a.file) return a.file.text();
  return (await fetch(a.uri)).text();
}
