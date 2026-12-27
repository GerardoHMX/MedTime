import { Pressable, Text, View } from 'react-native';

import { actions } from '@/state/store';

import { PixelIcon } from './Pixel';
import { type StyleName, styleLook, useTheme } from './theme';

const OPTIONS: { style: StyleName; name: string; hint: string; button: string }[] = [
  { style: 'clara', name: 'Clara', hint: 'Fondo blanco, sencilla y fácil de leer', button: 'Ya la tomé' },
  { style: 'oscura', name: 'Oscura', hint: 'Igual que Clara, con fondo oscuro', button: 'Ya la tomé' },
  { style: 'arcade', name: 'Arcade', hint: 'Como un videojuego, con puntos y racha', button: '¡TOMAR!' },
];

/**
 * Las plantillas. Cada tarjeta usa siempre los colores, la letra y las formas de
 * su propio diseño: elegir otra solo mueve la marca y el contorno, no su aspecto.
 */
export function StyleCards({ selected }: { selected?: StyleName }) {
  const { c, fs } = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={{ gap: 18 }}>
      {OPTIONS.map((o) => {
        const on = selected === o.style;
        const { c: own, font } = styleLook(o.style);
        const text = (size: number, color: string, family: string) => ({ fontFamily: family, fontSize: fs(size), lineHeight: Math.round(fs(size) * 1.25), color });
        const pixel = o.style === 'arcade';
        return (
          <Pressable
            key={o.style}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${o.name}. ${o.hint}`}
            onPress={() => actions.updateSettings({ style: o.style })}
            style={{
              padding: 14,
              gap: 12,
              backgroundColor: own.bg,
              borderWidth: own.line(3),
              borderRadius: own.radius,
              borderColor: own.edge,
              outlineWidth: on ? 4 : 0,
              outlineColor: c.yellow,
              outlineStyle: 'solid',
              outlineOffset: 3,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={text(23, own.ink, font.black)}>{o.name}</Text>
                <Text style={text(17, own.soft, font.bold)}>{o.hint}</Text>
              </View>
              <View
                style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: pixel ? 0 : 17, borderWidth: 3, borderColor: own.yellow, backgroundColor: on ? own.yellow : own.bg }}
              >
                {on ? <PixelIcon name="check" color={own.onYellow} size={16} /> : null}
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 12, backgroundColor: own.panel, borderWidth: own.line(3), borderRadius: own.radius * 0.75, borderColor: own.edge }}>
              <Text style={text(24, pixel ? own.yellow : own.ink, font.pixel)}>08:00</Text>
              <View style={{ paddingVertical: 10, paddingHorizontal: 16, backgroundColor: pixel ? own.green : own.yellow, borderRadius: own.radius * 0.75, borderWidth: pixel ? 3 : 0, borderColor: own.edge }}>
                <Text style={text(18, pixel ? own.onGreen : own.onYellow, font.pixel)}>{o.button}</Text>
              </View>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
