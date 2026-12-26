import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Share } from 'react-native';

export type ShareResult = 'ok' | 'copied' | 'failed';

const MARGIN = 40;

/** Crea el PDF en el teléfono y abre el menú para enviarlo o guardarlo. */
export async function sharePdf(html: string, fileName: string): Promise<ShareResult> {
  try {
    const { uri } = await Print.printToFileAsync({ html, margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } });
    const file = new File(Paths.cache, fileName);
    if (file.exists) file.delete();
    await new File(uri).move(file);
    if (!(await Sharing.isAvailableAsync())) return 'failed';
    await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Compartir informe' });
    return 'ok';
  } catch {
    return 'failed';
  }
}

export async function shareText(message: string): Promise<ShareResult> {
  try {
    await Share.share({ message });
    return 'ok';
  } catch {
    return 'failed';
  }
}
