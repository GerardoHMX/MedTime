// En la versión web se usa el almacenamiento del navegador.
export async function readValue(key: string): Promise<string | null> {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export async function writeValue(key: string, value: string): Promise<void> {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    // Almacenamiento no disponible (modo privado): la app sigue funcionando en memoria.
  }
}
