import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';

import { ANDROID_APK_URL, WEB_URL } from '@/lib/config';

import { showSnack } from './Snackbar';
import { useTheme } from './theme';
import { Btn, Capsule, Panel, T } from './ui';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface Window {
    __installPrompt?: InstallPromptEvent;
  }
}

const ua = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent);
const isIOS = () =>
  /iphone|ipad|ipod/i.test(ua()) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = () => /android/i.test(ua());
const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

function useInstallPrompt() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | undefined>(() => window.__installPrompt);
  const [installed, setInstalled] = useState(isStandalone);
  useEffect(() => {
    const ready = () => setPrompt(window.__installPrompt);
    const done = () => {
      setInstalled(true);
      setPrompt(undefined);
    };
    window.addEventListener('installpromptready', ready);
    window.addEventListener('appinstalled', done);
    return () => {
      window.removeEventListener('installpromptready', ready);
      window.removeEventListener('appinstalled', done);
    };
  }, []);
  return { prompt, installed };
}

/**
 * Instalar la app desde el enlace compartido:
 * - Chrome/Edge/Android: botón que abre el instalador del navegador.
 * - iPhone/iPad (Safari): pasos para "Agregar a pantalla de inicio".
 * - Android con APK publicado: descarga de la app completa (con alarmas).
 */
export function InstallCard() {
  const { c } = useTheme();
  const { prompt, installed } = useInstallPrompt();
  if (installed) return null;
  const apk = !!ANDROID_APK_URL && isAndroid();

  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    window.__installPrompt = undefined;
    if (outcome === 'accepted') showSnack('¡Listo! Encontrarás Mis medicinas en tu pantalla de inicio.');
  };

  return (
    <Panel style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Capsule color={c.red} width={56} />
        <View style={{ flex: 1 }}>
          <T weight="black" size={19}>
            Instala Mis medicinas
          </T>
          <T size={16} color={c.soft}>
            Ábrela desde tu pantalla de inicio, como cualquier app.
          </T>
        </View>
      </View>
      {apk ? <Btn variant="green" icon="download" label="Descargar app para Android" onPress={() => Linking.openURL(ANDROID_APK_URL)} /> : null}
      {prompt ? (
        <Btn variant="yellow" icon="download" label="Instalar en este dispositivo" onPress={install} />
      ) : isIOS() ? (
        <View style={{ gap: 4 }}>
          <T weight="black">En iPhone o iPad (Safari):</T>
          <T color={c.soft}>1. Toca el botón Compartir (el cuadro con la flecha hacia arriba).</T>
          <T color={c.soft}>2. Elige «Agregar a pantalla de inicio».</T>
          <T color={c.soft}>3. Toca «Agregar».</T>
        </View>
      ) : (
        <T color={c.soft}>Abre el menú de tu navegador y elige «Instalar app» o «Agregar a pantalla de inicio».</T>
      )}
    </Panel>
  );
}

/** Compartir el enlace: usa el menú de compartir del dispositivo o lo copia. */
export function ShareAppButton() {
  const url = WEB_URL || (typeof location !== 'undefined' ? location.origin : '');
  if (!url) return null;
  const text = 'Te recomiendo Mis medicinas para recordar tus medicamentos';
  return (
    <Btn
      icon="share"
      label="Compartir la app"
      onPress={async () => {
        try {
          if (navigator.share) {
            await navigator.share({ title: 'Mis medicinas', text, url });
            return;
          }
          await navigator.clipboard.writeText(`${text}: ${url}`);
          showSnack('Enlace copiado. Pégalo en WhatsApp, correo o mensaje.');
        } catch {
          // La persona canceló el menú de compartir.
        }
      }}
    />
  );
}
