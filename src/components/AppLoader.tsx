import { useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from './motion';


/** Pantalla de carga animada: una cápsula que flota y tres puntos que laten. */
export function AppLoader({ visible = true }: { visible?: boolean }) {
  const reduced = useReducedMotion();
  const bg = '#12103A';
  const ink = '#FFFFFF';
  const bob = useState(() => new Animated.Value(0))[0];
  const dots = useState(() => [0, 1, 2].map(() => new Animated.Value(0)))[0];
  const fade = useState(() => new Animated.Value(1))[0];

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(bob, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    const pulse = Animated.loop(
      Animated.stagger(
        150,
        dots.map((d) =>
          Animated.sequence([
            Animated.timing(d, { toValue: 1, duration: 300, useNativeDriver: NATIVE_DRIVER }),
            Animated.timing(d, { toValue: 0, duration: 300, useNativeDriver: NATIVE_DRIVER }),
          ]),
        ),
      ),
    );
    loop.start();
    pulse.start();
    return () => {
      loop.stop();
      pulse.stop();
    };
  }, [bob, dots, reduced]);

  useEffect(() => {
    if (!visible) Animated.timing(fade, { toValue: 0, duration: 280, useNativeDriver: NATIVE_DRIVER }).start();
  }, [visible, fade]);

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityRole="progressbar"
      accessibilityLabel="Cargando Mis medicinas"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 28,
        opacity: fade,
      }}
    >
      <Animated.View
        style={{
          width: 120,
          height: 48,
          borderRadius: 24,
          overflow: 'hidden',
          flexDirection: 'row',
          borderWidth: 4,
          borderColor: '#000000',
          transform: [
            { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) },
            { rotate: bob.interpolate({ inputRange: [0, 1], outputRange: ['-35deg', '-25deg'] }) },
          ],
        }}
      >
        <View style={{ flex: 1, backgroundColor: '#FF3B4E' }} />
        <View style={{ flex: 1, backgroundColor: '#F4F4F8' }} />
      </Animated.View>
      <Text style={{ color: '#FFD23F', fontSize: 16, fontWeight: '900', letterSpacing: 3 }}>MIS MEDICINAS</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {dots.map((d, i) => (
          <Animated.View
            key={i}
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: ink,
              opacity: d.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
              transform: [{ scale: d.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }],
            }}
          />
        ))}
      </View>
    </Animated.View>
  );
}
