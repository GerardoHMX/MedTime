import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** true si la persona pidió "reducir movimiento" en su dispositivo. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduced)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

/** El driver nativo no existe en web. */
export const NATIVE_DRIVER = Platform.OS !== 'web';
