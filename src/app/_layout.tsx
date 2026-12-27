import { AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible';
import { Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { Silkscreen_700Bold, useFonts } from '@expo-google-fonts/silkscreen';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppLoader } from '@/components/AppLoader';
import { showSnack, SnackbarHost } from '@/components/Snackbar';
import { useTheme } from '@/components/theme';
import { listenToResponses, rescheduleAll, setupNotifications } from '@/lib/notifications';
import { actions, getData, loadData, isLoaded, onDataSaved, useLoaded } from '@/state/store';

// Mantiene la pantalla de inicio nativa hasta que se dibuje el cargador animado.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold, Silkscreen_700Bold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black });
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

  // En la web, el navegador muestra estos colores alrededor de la app.
  useEffect(() => {
    if (Platform.OS !== 'web' || !ready) return;
    document.body.style.backgroundColor = c.bg;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', c.bg);
  }, [ready, c.bg]);

  // Cargar datos y mantener las alarmas al día.
  useEffect(() => {
    setupNotifications().catch(() => {});
    loadData();
    const off = onDataSaved((d) => rescheduleAll(d));
    const sub = AppState.addEventListener('change', (s) => {
      // Sin datos cargados se cancelarían todas las alarmas.
      if (s === 'active' && isLoaded()) rescheduleAll(getData());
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
      if (payload.kind === 'refill') {
        router.push('/medicinas');
        return;
      }
      if (payload.kind !== 'dose' || !payload.doseKeys?.length) return;
      // Un aviso viejo o repetido no debe tocar lo que ya se registró.
      const keys = payload.doseKeys.filter((k) => !getData().log[k]);
      if (action === 'open') {
        router.push({ pathname: '/alarma', params: { key: payload.doseKeys.join(',') } });
      } else if (!keys.length) {
        showSnack('Esta toma ya estaba registrada');
      } else if (action === 'taken') {
        keys.forEach((k) => actions.markTaken(k));
        showSnack(keys.length > 1 ? `${keys.length} tomas registradas` : 'Toma registrada', () => keys.forEach((k) => actions.undo(k)));
      } else {
        const until = keys.map((k) => actions.snooze(k))[0];
        showSnack(`Te lo recordaré a las ${until}`);
      }
    });
  }, [loaded]);

  if (!ready) return <AppLoader />;

  return (
    <SafeAreaProvider>
      <StatusBar style={c.light ? 'dark' : 'light'} />
      {/* Sin pestañas: Inicio tiene solo lo necesario y cada cosa vive en su propia pantalla. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="medicinas" />
        <Stack.Screen name="medicamento/[id]" />
        <Stack.Screen name="calendario" />
        <Stack.Screen name="informe" />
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
