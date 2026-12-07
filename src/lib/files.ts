import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';

/**
 * Archivos en el teléfono: fotos de las cajas (en la carpeta de documentos de
 * la app, que el sistema no borra) y respaldos (se comparten con el menú del
 * sistema para guardarlos en Drive, correo, WhatsApp…).
 */

export type PhotoResult = { uri: string } | { error: string } | null;

function photosDir() {
  const dir = new Directory(Paths.document, 'fotos');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

const IMAGE_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [4, 3],
  quality: 0.5,
};

/** Toma o elige una foto y la guarda dentro de la app. */
export async function pickPhoto(source: 'camera' | 'library', medId: string): Promise<PhotoResult> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return { error: 'Para tomar la foto, permite el uso de la cámara en los ajustes del teléfono.' };
  }
  const result =
    source === 'camera' ? await ImagePicker.launchCameraAsync(IMAGE_OPTIONS) : await ImagePicker.launchImageLibraryAsync(IMAGE_OPTIONS);
  if (result.canceled || !result.assets?.length) return null;
  const dest = new File(photosDir(), `${medId}-${Date.now()}.jpg`);
  await new File(result.assets[0].uri).copy(dest);
  return { uri: dest.uri };
}

export function deletePhoto(uri?: string) {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // Si ya no existe no pasa nada.
  }
}

export async function readPhotoBase64(uri: string): Promise<string | null> {
  try {
    const f = new File(uri);
    return f.exists ? await f.base64() : null;
  } catch {
    return null;
  }
}

export async function restorePhoto(medId: string, base64: string): Promise<string> {
  const dest = new File(photosDir(), `${medId}-${Date.now()}.jpg`);
  dest.create({ overwrite: true });
  await dest.write(base64, { encoding: 'base64' });
  return dest.uri;
}

/** Crea el archivo de respaldo y abre el menú para guardarlo o enviarlo. */
export async function saveBackupFile(json: string, fileName: string): Promise<'shared' | 'unavailable'> {
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(json);
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Guardar respaldo de Mis medicinas' });
  return 'shared';
}

/** Abre el selector de archivos y devuelve el texto del respaldo elegido. */
export async function pickBackupText(): Promise<string | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.length) return null;
  return new File(res.assets[0].uri).text();
}
