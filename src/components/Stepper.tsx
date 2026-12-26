import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { formatAmount, parseAmount, snapToStep } from '@/lib/quantity';

import { PixelIcon } from './Pixel';
import { FONT, useTheme } from './theme';
import { T } from './ui';

/** Botón cuadrado de − o + que se hunde al tocarlo. */
function StepButton({ plus, a11y, onPress }: { plus: boolean; a11y: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 54,
        height: 54,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.yellow,
        borderWidth: 3,
        borderColor: c.edge,
        boxShadow: pressed ? 'none' : '0px 4px 0px #000000',
        transform: [{ translateY: pressed ? 4 : 0 }],
      })}
    >
      <PixelIcon name={plus ? 'plus' : 'minus'} color={c.onYellow} size={20} />
    </Pressable>
  );
}

/**
 * Contador con − y + y un número que también se puede escribir. Al terminar
 * se ajusta al valor válido más cercano y se avisa si cambió (p. ej. "1.5"
 * en cápsulas pasa a 2, nunca a 15).
 */
export function NumberStepper({
  value,
  onChange,
  min = 0,
  max = 9999,
  step = 1,
  unit,
  label,
  halves = false,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  label: string;
  halves?: boolean;
}) {
  const { c, fs } = useTheme();
  const [text, setText] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const fractional = step % 1 !== 0;
  const snap = (n: number) => snapToStep(n, step, min, max);

  const commit = () => {
    if (text === null) return;
    const parsed = parseAmount(text);
    setText(null);
    if (parsed === null) {
      setNote(`Escribe un número. Se mantiene ${formatAmount(value, halves)}.`);
      return;
    }
    const next = snap(parsed);
    const shown = formatAmount(next, halves);
    setNote(
      next === parsed
        ? ''
        : parsed < min
          ? `Se ajustó a ${shown}: es lo mínimo.`
          : parsed > max
            ? `Se ajustó a ${shown}: es lo máximo.`
            : fractional
              ? `Se ajustó a ${shown}: se usan números enteros o medios.`
              : `Se ajustó a ${shown}: aquí solo se usan números enteros.`,
    );
    onChange(next);
  };

  const bump = (dir: 1 | -1) => {
    setText(null);
    setNote('');
    onChange(snap(value + dir * step));
  };

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <StepButton plus={false} a11y={`Menos ${label}`} onPress={() => bump(-1)} />
        <TextInput
          value={text ?? formatAmount(value, halves)}
          onFocus={() => {
            setNote('');
            setText(formatAmount(value, false));
          }}
          onChangeText={(t) => setText(t.replace(/[^0-9.,½/ ]/g, ''))}
          onBlur={commit}
          onSubmitEditing={commit}
          keyboardType={fractional ? 'decimal-pad' : 'number-pad'}
          returnKeyType="done"
          selectTextOnFocus
          maxLength={6}
          accessibilityLabel={`${label}${unit ? `, en ${unit}` : ''}. Escribe el número o usa los botones más y menos.`}
          style={{
            width: 90,
            height: 54,
            textAlign: 'center',
            fontFamily: FONT.pixel,
            fontSize: fs(23),
            color: c.onYellow,
            backgroundColor: c.capWhite,
            borderWidth: 3,
            borderColor: text !== null ? c.yellow : c.edge,
          }}
        />
        <StepButton plus a11y={`Más ${label}`} onPress={() => bump(1)} />
        {unit ? (
          <T weight="black" size={18} color={c.soft} style={{ flexShrink: 1 }}>
            {unit}
          </T>
        ) : null}
      </View>
      {note ? (
        <T size={15} color={c.warnText} accessibilityLiveRegion="polite">
          {note}
        </T>
      ) : null}
    </View>
  );
}
