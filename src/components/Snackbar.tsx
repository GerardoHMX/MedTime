import { useEffect, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Animated, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NATIVE_DRIVER, useReducedMotion } from './motion';
import { useTheme } from './theme';
import { T } from './ui';

type Snack = { id: number; message: string; undo?: () => void } | null;

let current: Snack = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Mensaje arcade abajo de la pantalla, con "Deshacer" opcional. */
export function showSnack(message: string, undo?: () => void) {
  current = { id: Date.now(), message, undo };
  AccessibilityInfo.announceForAccessibility(message);
  emit();
  clearTimeout(timer);
  timer = setTimeout(() => {
    current = null;
    emit();
  }, 6000);
}

const hide = () => {
  current = null;
  emit();
};

export function SnackbarHost() {
  const snack = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => () => clearTimeout(timer), []);
  useEffect(() => {
    if (!snack) return;
    v.setValue(reduced ? 1 : 0);
    Animated.spring(v, { toValue: 1, friction: 6, tension: 120, useNativeDriver: NATIVE_DRIVER }).start();
  }, [snack, v, reduced]);
  if (!snack) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 24, alignItems: 'center' }}>
      <Animated.View
        accessibilityLiveRegion="polite"
        style={{
          opacity: v,
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          backgroundColor: c.yellow,
          borderWidth: c.line(3), borderRadius: c.radius,
          borderColor: c.edge,
          boxShadow: c.shadow(4),
          paddingVertical: 8,
          paddingLeft: 14,
          paddingRight: 8,
          maxWidth: 560,
        }}
      >
        <T weight="black" size={17} color={c.onYellow} style={{ flexShrink: 1 }}>
          {snack.message}
        </T>
        {snack.undo ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              snack.undo?.();
              hide();
            }}
            style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: c.bg, borderWidth: c.line(3), borderRadius: c.radius, borderColor: c.edge }}
          >
            <T weight="black" size={16} color={c.ink}>
              Deshacer
            </T>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}
