import { Share } from 'react-native';

import { WEB_URL } from '@/lib/config';

import { Btn } from './ui';

/** En la app instalada (iOS/Android) no hace falta el aviso de instalación. */
export function InstallCard() {
  return null;
}

/** Compartir el enlace de la app desde el teléfono. */
export function ShareAppButton() {
  if (!WEB_URL) return null;
  return (
    <Btn
      icon="share"
      label="Compartir la app"
      onPress={() =>
        Share.share({ message: `Te recomiendo Mis medicinas para recordar tus medicamentos: ${WEB_URL}` }).catch(() => {})
      }
    />
  );
}
