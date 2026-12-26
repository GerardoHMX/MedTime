export type ShareResult = 'ok' | 'copied' | 'failed';

/** En el navegador se abre el informe en otra pestaña con el menú de imprimir, que permite guardarlo como PDF. */
export async function sharePdf(html: string, _fileName: string): Promise<ShareResult> {
  const tab = window.open('', '_blank');
  if (!tab) return 'failed';
  tab.document.open();
  tab.document.write(html);
  tab.document.close();
  tab.focus();
  tab.setTimeout(() => tab.print(), 300);
  return 'ok';
}

export async function shareText(message: string): Promise<ShareResult> {
  try {
    if (navigator.share) {
      await navigator.share({ text: message });
      return 'ok';
    }
    await navigator.clipboard.writeText(message);
    return 'copied';
  } catch (e) {
    // Cerrar el menú de compartir no es un error.
    return (e as Error).name === 'AbortError' ? 'ok' : 'failed';
  }
}
