import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Image, Platform, Pressable, ScrollView, Text, type TextProps, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

import type { MedForm } from '@/lib/types';

import { FormIcon, PixelIcon, type PixelIconName } from './Pixel';
import { type Palette, useTheme } from './theme';

const tap = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

/* ---------- Texto ---------- */

/** Texto principal (Nunito gruesa en arcade, Atkinson en clara, donde nada baja de 16). */
export function T({
  size = 18,
  weight = 'bold',
  color,
  style,
  ...rest
}: TextProps & { size?: number; weight?: 'regular' | 'bold' | 'black'; color?: string }) {
  const { c, fs, font, clara } = useTheme();
  const px = fs(clara && size >= 14 ? Math.max(16, size) : size);
  return (
    <Text
      {...rest}
      style={[{ fontFamily: font[weight], fontSize: px, lineHeight: Math.round(px * 1.25), color: color ?? c.ink }, style]}
    />
  );
}

/** «MIS\nMEDICINAS» -> «Mis medicinas»: en clara los títulos no van en mayúsculas. */
const sentence = (text: string) =>
  text
    .replace(/\n/g, ' ')
    .toLowerCase()
    .replace(/^[^a-záéíóúñü\d]*[a-záéíóúñü]/, (x) => x.toUpperCase());

/**
 * Texto pixelado: solo para títulos, horas y cifras. Silkscreen dibuja las
 * letras algo más pequeñas que otras fuentes, así que se escala un 30 %.
 * En clara es un título normal, en negrita.
 */
export function P({ size = 14, color, style, children, ...rest }: TextProps & { size?: number; color?: string }) {
  const { c, fs, font, clara } = useTheme();
  const px = Math.round(fs(clara ? Math.max(12.5, size) : size) * 1.3);
  return (
    <Text {...rest} style={[{ fontFamily: font.pixel, fontSize: px, lineHeight: Math.round(px * 1.2), color: color ?? c.ink }, style]}>
      {clara && typeof children === 'string' ? sentence(children) : children}
    </Text>
  );
}

/* ---------- Pantalla ---------- */

/** Fondo azul noche con cuadrícula de píxeles. */
function GridBackground({ c }: { c: Palette }) {
  if (c.grid === 'transparent') return null;
  return (
    <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <Pattern id="grid" width={24} height={24} patternUnits="userSpaceOnUse">
          <Path d="M0 0h24v2H0zM0 0h2v24H0z" fill={c.grid} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#grid)" />
    </Svg>
  );
}

/**
 * Pantalla arcade. El contenido llena toda la altura y se reparte de arriba
 * abajo (`justify`); si no cabe (teléfonos pequeños, letra grande) se desplaza.
 */
export function Screen({
  children,
  footer,
  justify = 'space-between',
  gap = 14,
}: {
  children: ReactNode;
  footer?: ReactNode;
  justify?: ViewStyle['justifyContent'];
  gap?: number;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <GridBackground c={c} />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingHorizontal: 18, paddingBottom: footer ? 20 : insets.bottom + 22 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', gap, justifyContent: justify }}>{children}</View>
      </ScrollView>
      {footer ? (
        <View style={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: insets.bottom + 16, backgroundColor: c.deep, borderTopWidth: 4, borderColor: c.edge }}>
          <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', gap: 10 }}>{footer}</View>
        </View>
      ) : null}
    </View>
  );
}

/** Enlace "volver" con flecha pixelada. */
export function Back({ label = 'Volver', to }: { label?: string; to?: '/' }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        if (!to && router.canGoBack()) router.back();
        else router.replace(to ?? '/');
      }}
      hitSlop={8}
      style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}
    >
      <PixelIcon name="back" color={c.yellow} size={20} />
      <T weight="black" size={19} color={c.yellow}>
        {label}
      </T>
    </Pressable>
  );
}

/** Encabezado: volver a la izquierda, título pixelado a la derecha. */
export function Header({ title, back = 'Inicio', right }: { title: string; back?: string; right?: ReactNode }) {
  const { c, clara } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Back label={back} />
        {right}
      </View>
      <P size={clara ? 25 : 20} color={clara ? c.ink : c.yellow} accessibilityRole="header">
        {title}
      </P>
    </View>
  );
}

/* ---------- Superficies ---------- */

export function Panel({ children, style, borderColor }: { children: ReactNode; style?: ViewStyle; borderColor?: string }) {
  const { c } = useTheme();
  return (
    <View
      style={[
        { backgroundColor: c.panel, borderWidth: c.line(4), borderRadius: c.radius, borderColor: borderColor ?? c.edge, padding: 14, boxShadow: c.shadow(6) },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/* ---------- Botones ---------- */

type Variant = 'yellow' | 'green' | 'red' | 'blue' | 'panel' | 'dark';

export function Btn({
  label,
  onPress,
  variant = 'panel',
  icon,
  height = 56,
  pixel,
  size,
  style,
  disabled,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: PixelIconName;
  height?: number;
  /** Etiqueta en letra pixelada (para el botón principal). */
  pixel?: boolean;
  size?: number;
  style?: ViewStyle;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const { c, clara } = useTheme();
  const colors: Record<Variant, [string, string]> = {
    yellow: [c.yellow, c.onYellow],
    green: [c.green, c.onGreen],
    red: [c.red, c.onRed],
    blue: [c.blue, c.onBlue],
    panel: [c.panel, c.ink],
    dark: [c.bg, c.ink],
  };
  // En clara hay tres botones: el principal (azul), el que borra (rojo) y los demás (contorno).
  const main = variant === 'yellow' || variant === 'green' || variant === 'blue';
  const [bg, fg] = !clara ? colors[variant] : main ? colors.yellow : variant === 'red' ? colors.red : [c.bg, c.yellow];
  const drop = height >= 70 ? 7 : 5;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        {
          height,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          paddingHorizontal: 14,
          backgroundColor: bg,
          borderWidth: c.line(height >= 70 ? 4 : 3), borderRadius: c.radius,
          borderColor: clara ? fg === c.yellow ? c.yellow : bg : c.edge,
          opacity: disabled ? 0.45 : 1,
          ...c.sink(pressed, drop),
        },
        style,
      ]}
    >
      {icon ? <PixelIcon name={icon} color={fg} size={pixel ? 22 : 20} /> : null}
      {pixel ? (
        <P size={size ?? 20} color={fg}>
          {label}
        </P>
      ) : (
        <T weight="black" size={size ?? 19} color={fg} style={{ textAlign: 'center' }}>
          {label}
        </T>
      )}
    </Pressable>
  );
}

/** Mosaico o pastilla seleccionable. */
export function Choice({
  label,
  selected,
  onPress,
  icon,
  art,
  height = 52,
  style,
  radio,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: PixelIconName;
  art?: ReactNode;
  height?: number;
  style?: ViewStyle;
  radio?: boolean;
}) {
  const { c, hc } = useTheme();
  return (
    <Pressable
      accessibilityRole={radio ? 'radio' : 'checkbox'}
      accessibilityState={radio ? { selected } : { checked: selected }}
      accessibilityLabel={label}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        {
          minHeight: height,
          paddingHorizontal: 12,
          paddingVertical: art ? 8 : 6,
          flexDirection: art ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: art ? 6 : 8,
          backgroundColor: selected ? (hc ? c.selected : c.selected) : c.panel,
          borderWidth: c.line(3), borderRadius: c.radius,
          borderColor: c.edge,
          outlineWidth: selected ? 4 : 0,
          outlineColor: c.yellow,
          outlineStyle: 'solid',
          ...c.sink(pressed, 4),
        },
        style,
      ]}
    >
      {art}
      {icon ? <PixelIcon name={icon} color={selected ? c.yellow : c.ink} size={18} /> : null}
      <T weight="black" size={art ? 15 : 17} color={selected ? c.yellow : c.ink} style={{ textAlign: 'center' }}>
        {label}
      </T>
    </Pressable>
  );
}

/** Interruptor arcade NO / SÍ, en una fila con su explicación. */
export function Toggle({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  const { c, clara } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={() => {
        tap();
        onChange(!value);
      }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        backgroundColor: c.panel,
        borderWidth: c.line(3), borderRadius: c.radius,
        borderColor: c.edge,
        ...c.sink(pressed, 4),
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <T weight="black" size={19}>
          {label}
        </T>
        <T size={15} color={c.soft}>
          {hint}
        </T>
      </View>
      <View style={{ width: 80, height: 38, overflow: 'hidden', flexDirection: 'row', borderWidth: c.line(3), borderRadius: c.radius, borderColor: c.edge, backgroundColor: c.deep }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: value ? c.deep : clara ? c.muted : c.red }}>
          <P size={10} color={value ? c.faint : clara ? c.bg : c.onRed}>
            NO
          </P>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: value ? c.green : c.deep }}>
          <P size={10} color={value ? c.onGreen : c.faint}>
            SÍ
          </P>
        </View>
      </View>
    </Pressable>
  );
}

/* ---------- Medicinas ---------- */

/** Cápsula de dos colores (el color de la medicina + blanco). */
export function Capsule({
  color,
  width = 64,
  rotate = -20,
  empty,
  dashColor,
}: {
  color: string;
  width?: number;
  rotate?: number;
  empty?: boolean;
  dashColor?: string;
}) {
  const { c } = useTheme();
  const h = Math.round(width * 0.46);
  if (empty) {
    return (
      <View
        style={{
          width,
          height: h,
          borderRadius: h / 2,
          borderWidth: c.line(3),
          borderStyle: 'dashed',
          borderColor: dashColor ?? (c.light ? c.faint : 'rgba(255,255,255,0.4)'),
          transform: [{ rotate: `${rotate}deg` }],
        }}
      />
    );
  }
  return (
    <View
      style={{
        width,
        height: h,
        borderRadius: h / 2,
        borderWidth: c.line(3),
        borderColor: c.light ? c.ink : '#000',
        overflow: 'hidden',
        flexDirection: 'row',
        transform: [{ rotate: `${rotate}deg` }],
      }}
    >
      <View style={{ flex: 1, backgroundColor: color }} />
      <View style={{ flex: 1, backgroundColor: c.capWhite }} />
    </View>
  );
}

/** La medicina: su foto si existe; si no, el ícono de su presentación. */
export function MedIcon({ form, color, photoUri, size = 56 }: { form: MedForm; color: string; photoUri?: string; size?: number }) {
  const { c } = useTheme();
  return (
    <View
      accessible={false}
      style={{ width: size, height: size, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg, borderWidth: c.line(3), borderRadius: c.radius, borderColor: c.edge }}
    >
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={{ width: size - 6, height: size - 6 }} />
      ) : (
        <FormIcon form={form} color={color} size={Math.round(size * 0.78)} />
      )}
    </View>
  );
}

/** Barra de reserva segmentada, como una barra de vida. */
export function SegBar({ value, color, label }: { value: number; color: string; label: string }) {
  const { c } = useTheme();
  const filled = Math.max(value > 0 ? 1 : 0, Math.round(Math.min(1, value) * 10));
  return (
    <View accessible accessibilityLabel={label} style={{ flex: 1, flexDirection: 'row', gap: 3, padding: 3, borderRadius: c.radius / 4, backgroundColor: c.barBg }}>
      {Array.from({ length: 10 }, (_, i) => (
        <View key={i} style={{ flex: 1, height: 14, backgroundColor: i < filled ? color : c.panel2 }} />
      ))}
    </View>
  );
}

/** Etiqueta pequeña con borde (horas, estados). */
export function Tag({ text, color, bg, pixel = true }: { text: string; color?: string; bg?: string; pixel?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 5, backgroundColor: bg ?? c.bg, borderWidth: c.line(2), borderRadius: c.radius, borderColor: color ?? c.muted }}>
      {pixel ? (
        <P size={12} color={c.ink}>
          {text}
        </P>
      ) : (
        <T weight="black" size={15} color={color ?? c.ink}>
          {text}
        </T>
      )}
    </View>
  );
}
