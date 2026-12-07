import { type ReactNode, useEffect, useState } from 'react';
import { Animated, type ViewStyle } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from './motion';

/** Aparece suavemente desde abajo. `index` escalona listas. */
export function FadeIn({ children, index = 0, style }: { children: ReactNode; index?: number; style?: ViewStyle }) {
  const reduced = useReducedMotion();
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: reduced ? 0 : 320,
      delay: reduced ? 0 : Math.min(index, 8) * 45,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [v, index, reduced]);
  return (
    <Animated.View
      style={[
        style,
        { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}
