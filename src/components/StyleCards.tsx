import { Pressable, View } from 'react-native';

import { actions } from '@/state/store';

import { type StyleName, useTheme } from './theme';
import { T } from './ui';

const OPTIONS: { style: StyleName; name: string; hint: string }[] = [
  { style: 'clara', name: 'Clara', hint: 'Fondo blanco, sencilla y fácil de leer' },
  { style: 'arcade', name: 'Arcade', hint: 'Como un videojuego, con puntos y racha' },
];

/** Las dos plantillas, cada una con una muestra de cómo se ve. */
export function StyleCards({ selected }: { selected?: StyleName }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 14 }}>
      {OPTIONS.map((o) => {
        const on = selected === o.style;
        return (
          <Pressable
            key={o.style}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${o.name}. ${o.hint}`}
            onPress={() => actions.updateSettings({ style: o.style })}
            style={({ pressed }) => ({
              padding: 14,
              gap: 12,
              backgroundColor: on ? c.selected : c.panel,
              borderWidth: c.line(3),
              borderRadius: c.radius,
              borderColor: on ? c.yellow : c.edge,
              ...c.sink(pressed, 4),
            })}
          >
            {o.style === 'clara' ? <ClaraSample /> : <ArcadeSample />}
            <View>
              <T weight="black" size={22} color={on ? c.yellow : c.ink}>
                {on ? `${o.name} (elegida)` : o.name}
              </T>
              <T size={17} color={c.soft}>
                {o.hint}
              </T>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

// Las muestras usan colores fijos: enseñan cada diseño sin importar cuál esté puesto.

function ClaraSample() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 14, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C3D0E2' }}>
      <T style={{ fontFamily: 'AtkinsonHyperlegible_700Bold', color: '#0C1B33' }} size={24}>
        08:00
      </T>
      <View style={{ paddingVertical: 10, paddingHorizontal: 18, borderRadius: 12, backgroundColor: '#0B4AA2' }}>
        <T style={{ fontFamily: 'AtkinsonHyperlegible_700Bold', color: '#FFFFFF' }} size={18}>
          Ya la tomé
        </T>
      </View>
    </View>
  );
}

function ArcadeSample() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 14, backgroundColor: '#12103A', borderWidth: 3, borderColor: '#000000' }}>
      <T style={{ fontFamily: 'Silkscreen_700Bold', color: '#FFD23F' }} size={24}>
        08:00
      </T>
      <View style={{ paddingVertical: 10, paddingHorizontal: 14, backgroundColor: '#2BD96B', borderWidth: 3, borderColor: '#000000' }}>
        <T style={{ fontFamily: 'Silkscreen_700Bold', color: '#06240F' }} size={18}>
          ¡TOMAR!
        </T>
      </View>
    </View>
  );
}
