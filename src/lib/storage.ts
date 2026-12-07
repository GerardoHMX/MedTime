import Storage from 'expo-sqlite/kv-store';

// Guardado local en el teléfono (SQLite). Sin internet y sin costo.
export async function readValue(key: string): Promise<string | null> {
  return Storage.getItem(key);
}

export async function writeValue(key: string, value: string): Promise<void> {
  await Storage.setItem(key, value);
}
