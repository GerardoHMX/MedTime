import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Image, View } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from '@/components/motion';
import { FormIcon, instructionPixel, PixelIcon } from '@/components/Pixel';
import { showSnack } from '@/components/Snackbar';
import { useTheme } from '@/components/theme';
import { Back, Btn, Capsule, P, Panel, Screen, T } from '@/components/ui';
import { amountLine, doseDescription } from '@/lib/schedule';
import { POINTS_PER_DOSE } from '@/lib/stats';
import { speak, stopSpeaking } from '@/lib/voice';
import { actions, useData } from '@/state/store';

/** Pantalla completa al tocar una notificación: grande, clara y con voz. */
export default function AlarmScreen() {
  // Una o varias tomas de la misma hora, separadas por comas. Se registran de una en una.
  const { key: param } = useLocalSearchParams<{ key: string }>();
  const data = useData();
  const { c, clara } = useTheme();
  const still = useReducedMotion();
  // El diseño claro es tranquilo: sin rebotes ni parpadeos.
  const reduced = still || clara;
  const [bounce] = useState(() => new Animated.Value(0));
  const [blink] = useState(() => new Animated.Value(1));
  const [doneKey, setDoneKey] = useState('');
  const keys = (param ?? '').split(',').filter((k) => data.meds.some((m) => m.id === k.split('|')[1]));
  const pending = keys.filter((k) => !data.log[k]);
  const [index, setIndex] = useState(() => Math.max(0, keys.findIndex((k) => !data.log[k])));
  const key = keys[index];
  const done = !!key && doneKey === key;

  const [, medId, time] = (key ?? '').split('|');
  const med = data.meds.find((m) => m.id === medId);
  const already = key ? data.log[key] === 'taken' : false;
  const phrase = med ? `Es hora de tomar ${doseDescription(med).replace(/·/g, ',')}.` : '';

  useEffect(() => {
    if (med && data.settings.autoVoice && !already) speak(phrase, data.settings.voiceRate);
    return () => stopSpeaking();
    // Solo al mostrar cada medicina.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (reduced) return;
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: 1, duration: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(bounce, { toValue: 0, duration: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    const b = Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0.4, duration: 0, delay: 600, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(blink, { toValue: 1, duration: 0, delay: 600, useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
    };
  }, [reduced, bounce, blink]);

  const close = () => {
    stopSpeaking();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  if (!med || !key) {
    return (
      <Screen justify="center">
        <P size={16} color={c.yellow} style={{ textAlign: 'center' }}>
          ESTE AVISO YA NO EXISTE
        </P>
        <Btn variant="yellow" label="Ir al inicio" onPress={close} />
      </Screen>
    );
  }

  return (
    <Screen gap={12}>
      <Back label="Volver" />

      <View style={{ alignItems: 'center', gap: 14 }}>
        <Animated.View style={{ opacity: blink }}>
          <P size={19} color={c.yellow} style={{ textAlign: 'center' }} accessibilityRole="header">
            {'¡HORA DE TU\nMEDICINA!'}
          </P>
        </Animated.View>
        {keys.length > 1 ? (
          <T weight="black" size={18} color={c.soft}>
            {`Medicina ${index + 1} de ${keys.length}`}
          </T>
        ) : null}
        <P size={52} style={{ lineHeight: 64 }}>
          {time}
        </P>
      </View>

      <View style={{ alignItems: 'center', justifyContent: 'center', minHeight: 170 }}>
        {med.photoUri ? (
          <View style={{ alignItems: 'center', gap: 6 }}>
            <Image
              source={{ uri: med.photoUri }}
              accessibilityLabel={`Foto de la caja de ${med.name}`}
              style={{ width: 260, height: 180, borderWidth: c.line(4), borderRadius: c.radius, borderColor: c.yellow, backgroundColor: c.panel }}
            />
            <P size={10} color={c.muted}>
              ASÍ SE VE TU CAJA
            </P>
          </View>
        ) : (
          <Animated.View
            style={{
              transform: [
                { translateY: bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -16] }) },
                { rotate: bounce.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '8deg'] }) },
              ],
            }}
          >
            {clara ? <FormIcon form={med.form} color={med.color} size={150} /> : <Capsule color={med.color} width={160} />}
          </Animated.View>
        )}
      </View>

      <View style={{ alignItems: 'center', gap: 12 }}>
        <T weight="black" size={36} style={{ textAlign: 'center', lineHeight: 40 }}>
          {med.name}
        </T>
        <T weight="black" size={25} color={c.soft} style={{ textAlign: 'center' }}>
          {amountLine(med)}
        </T>
        {med.instructions.map((n) => (
          <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 18, backgroundColor: c.panel, borderWidth: c.line(3), borderRadius: c.radius, borderColor: c.yellow, boxShadow: c.shadow(4) }}>
            <PixelIcon name={instructionPixel(n)} color={c.yellow} size={24} />
            <T weight="black" size={23}>
              {n}
            </T>
          </View>
        ))}
      </View>

      {done || already ? (
        <View style={{ gap: 14 }}>
          <Panel style={{ backgroundColor: c.green, alignItems: 'center' }}>
            <P size={17} color={c.onGreen} style={{ textAlign: 'center' }}>
              {done ? (clara ? 'TOMA REGISTRADA' : `¡+${POINTS_PER_DOSE}!\nBIEN HECHO`) : 'YA REGISTRASTE\nESTA TOMA'}
            </P>
          </Panel>
          {pending.length ? (
            <Btn variant="yellow" icon="next" label={`Siguiente medicina (${pending.length})`} height={62} onPress={() => setIndex(keys.indexOf(pending[0]))} />
          ) : (
            <Btn variant="yellow" label="Volver al inicio" height={62} onPress={close} />
          )}
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <Btn
            variant="green"
            pixel
            size={22}
            height={86}
            label="¡YA LA TOMÉ!"
            onPress={() => {
              actions.markTaken(key);
              setDoneKey(key);
              stopSpeaking();
            }}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn
              variant="panel"
              icon="clock"
              label="En 10 min"
              height={60}
              style={{ flex: 1 }}
              onPress={() => {
                showSnack(`Te lo recordaré a las ${pending.map((k) => actions.snooze(k))[0]}`);
                close();
              }}
            />
            <Btn variant="panel" icon="speaker" label="Escuchar" height={60} style={{ flex: 1 }} onPress={() => speak(phrase, data.settings.voiceRate)} />
          </View>
        </View>
      )}
    </Screen>
  );
}
