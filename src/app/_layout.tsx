import { Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { Silkscreen_700Bold, useFonts } from '@expo-google-fonts/silkscreen';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppLoader } from '@/components/AppLoader';
import { showSnack, SnackbarHost } from '@/components/Snackbar';
import { useTheme } from '@/components/theme';
import { listenToResponses, rescheduleAll, setupNotifications } from '@/lib/notifications';
import { actions, getData, loadData, onDataSaved, useLoaded } from '@/state/store';

// Mantiene la pantalla de inicio nativa hasta que se dibuje el cargador animado.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Silkscreen_700Bold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black });
  const loaded = useLoaded();
  const { c } = useTheme();
  const ready = fontsLoaded && loaded;
  // El cargador se queda montado un momento para desvanecerse.
  const [loaderGone, setLoaderGone] = useState(false);

  useEffect(() => {
    SplashScreen.hide();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setLoaderGone(true), 320);
    return () => clearTimeout(t);
  }, [ready]);

  // Cargar datos y mantener las alarmas al día.
  useEffect(() => {
    setupNotifications().catch(() => {});
    loadData();
    const off = onDataSaved((d) => rescheduleAll(d));
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') rescheduleAll(getData());
    });
    return () => {
      off();
      sub.remove();
    };
  }, []);

  // Botones de la notificación ("Ya la tomé", "En 10 minutos") o tocarla.
  useEffect(() => {
    if (!loaded) return;
    return listenToResponses((action, payload) => {
      if (payload.kind === 'appointment') {
        router.push('/citas');
        return;
      }
      const key = payload.doseKey;
      if (payload.kind !== 'dose' || !key) return;
      if (action === 'taken') {
        actions.markTaken(key);
        showSnack('Toma registrada', () => actions.undo(key));
      } else if (action === 'snooze') {
        const until = actions.snooze(key);
        showSnack(`Te lo recordaré a las ${until}`);
      } else {
        router.push({ pathname: '/alarma', params: { key } });
      }
    });
  }, [loaded]);

  if (!ready) return <AppLoader />;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {/* Sin pestañas: Inicio tiene solo lo necesario y cada cosa vive en su propia pantalla. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="medicinas" />
        <Stack.Screen name="medicamento/[id]" />
        <Stack.Screen name="calendario" />
        <Stack.Screen name="citas" />
        <Stack.Screen name="cita/[id]" />
        <Stack.Screen name="ajustes" />
        <Stack.Screen name="alarma" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
      </Stack>
      <SnackbarHost />
      {loaderGone ? null : <AppLoader visible={false} />}
    </SafeAreaProvider>
  );
}
