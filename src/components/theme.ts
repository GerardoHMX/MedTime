import type { ViewStyle } from 'react-native';

import { useData } from '@/state/store';

/*
 * Diseño "arcade de cápsulas": fondo azul noche con cuadrícula de píxeles,
 * paneles con borde negro grueso y sombra dura, colores primarios vivos y
 * botones que se hunden al tocarlos. Letra pixelada solo para títulos, horas
 * y cifras; todo lo demás en letra redonda y gruesa, fácil de leer.
 * "Alto contraste" cambia a negro, blanco y amarillo para baja visión.
 *
 * Diseño "clara": fondo blanco, azul, letra Atkinson Hyperlegible (hecha para
 * baja visión), esquinas redondas e íconos de línea. Sin juego: ni puntos ni
 * racha. "Oscura" es igual, con fondo azul noche. Todos los diseños usan las
 * mismas pantallas; aquí se define lo que cambia.
 */

export type StyleName = 'arcade' | 'clara' | 'oscura';

/** Bordes, esquinas y sombras de cada diseño. */
interface Shape {
  radius: number;
  line: (width: number) => number;
  shadow: (size: number) => string;
  /** Aspecto al tocar: en arcade el botón se hunde, en clara se atenúa. */
  sink: (pressed: boolean, drop: number) => ViewStyle;
}

const arcadeShape: Shape = {
  radius: 0,
  line: (width) => width,
  shadow: (size) => `${size}px ${size}px 0px #000000`,
  sink: (pressed, drop) => ({ boxShadow: pressed ? 'none' : `0px ${drop}px 0px #000000`, transform: [{ translateY: pressed ? drop : 0 }] }),
};

const claraShape: Shape = {
  radius: 16,
  line: (width) => Math.min(width, 2),
  shadow: () => 'none',
  sink: (pressed) => (pressed ? { transform: [{ scale: 0.98 }] } : {}),
};

export interface Colors {
  bg: string;
  deep: string;
  panel: string;
  panel2: string;
  selected: string;
  ink: string;
  soft: string;
  muted: string;
  faint: string;
  edge: string;
  grid: string;
  yellow: string;
  onYellow: string;
  green: string;
  onGreen: string;
  red: string;
  onRed: string;
  blue: string;
  onBlue: string;
  okText: string;
  badText: string;
  warnText: string;
  capWhite: string;
  /** Campos de texto y otras superficies blancas. */
  field: string;
  onField: string;
  fieldEdge: string;
  placeholder: string;
  /** Día con solo algunas tomas. */
  partial: string;
  onPartial: string;
  barBg: string;
  /** Fondo claro: la hora y los botones del teléfono van en oscuro. */
  light: boolean;
}

export type Palette = Colors & Shape;

const arcade: Colors = {
  bg: '#12103A',
  deep: '#0B0930',
  panel: '#1E1A5C',
  panel2: '#2A2670',
  selected: '#3A35A0',
  ink: '#FFFFFF',
  soft: '#E3E8FF',
  muted: '#9FB4FF',
  faint: '#8C93C4',
  edge: '#000000',
  grid: 'rgba(255,255,255,0.045)',
  yellow: '#FFD23F',
  onYellow: '#12103A',
  green: '#2BD96B',
  onGreen: '#06240F',
  red: '#FF3B4E',
  onRed: '#2A0008',
  blue: '#3BA7FF',
  onBlue: '#06213A',
  okText: '#B8F5CF',
  badText: '#FF9AA3',
  warnText: '#FFE58A',
  capWhite: '#F4F4F8',
  field: '#F4F4F8',
  onField: '#12103A',
  fieldEdge: '#000000',
  placeholder: '#8C93C4',
  partial: '#FFD23F',
  onPartial: '#12103A',
  barBg: '#000000',
  light: false,
};

const contrast: Colors = {
  bg: '#000000',
  deep: '#000000',
  panel: '#000000',
  panel2: '#1A1A1A',
  selected: '#333300',
  ink: '#FFFFFF',
  soft: '#FFFFFF',
  muted: '#FFFFFF',
  faint: '#DDDDDD',
  edge: '#FFFFFF',
  grid: 'transparent',
  yellow: '#FFE600',
  onYellow: '#000000',
  green: '#00FF85',
  onGreen: '#000000',
  red: '#FF5C5C',
  onRed: '#000000',
  blue: '#5CC8FF',
  onBlue: '#000000',
  okText: '#00FF85',
  badText: '#FF8080',
  warnText: '#FFE600',
  capWhite: '#FFFFFF',
  field: '#FFFFFF',
  onField: '#000000',
  fieldEdge: '#FFFFFF',
  placeholder: '#595959',
  partial: '#FFE600',
  onPartial: '#000000',
  barBg: '#000000',
  light: false,
};

/** Los nombres vienen de arcade: aquí «yellow» es el azul de los botones y títulos. */
const clara: Colors = {
  bg: '#FFFFFF',
  deep: '#FFFFFF',
  panel: '#EEF4FC',
  panel2: '#D5DFEC',
  selected: '#D3E3FA',
  ink: '#0C1B33',
  soft: '#43546B',
  muted: '#43546B',
  faint: '#56657A',
  edge: '#C3D0E2',
  grid: 'transparent',
  yellow: '#0B4AA2',
  onYellow: '#FFFFFF',
  green: '#17663A',
  onGreen: '#FFFFFF',
  red: '#B3261E',
  onRed: '#FFFFFF',
  blue: '#0B4AA2',
  onBlue: '#FFFFFF',
  okText: '#17663A',
  badText: '#B3261E',
  warnText: '#7A4B00',
  capWhite: '#FFFFFF',
  field: '#FFFFFF',
  onField: '#0C1B33',
  fieldEdge: '#43546B',
  placeholder: '#56657A',
  partial: '#F2B73A',
  onPartial: '#0C1B33',
  barBg: '#43546B',
  light: true,
};

/** Clara de noche: azules suaves sobre azul noche, sin blancos intensos en áreas grandes. */
const oscura: Colors = {
  bg: '#0F1B2D',
  deep: '#0F1B2D',
  panel: '#1A2A42',
  panel2: '#2B3E5C',
  selected: '#24406B',
  ink: '#F2F6FC',
  soft: '#C3D0E2',
  muted: '#C3D0E2',
  faint: '#A3B2C8',
  edge: '#3D5273',
  grid: 'transparent',
  yellow: '#9CC4FF',
  onYellow: '#0A1626',
  green: '#6BD699',
  onGreen: '#06240F',
  red: '#FF9A90',
  onRed: '#2A0505',
  blue: '#9CC4FF',
  onBlue: '#0A1626',
  okText: '#8FE0AE',
  badText: '#FFB0A8',
  warnText: '#F5CF7A',
  capWhite: '#FFFFFF',
  field: '#0A1424',
  onField: '#F2F6FC',
  fieldEdge: '#A3B2C8',
  placeholder: '#A3B2C8',
  partial: '#F2B73A',
  onPartial: '#0C1B33',
  barBg: '#0A1424',
  light: false,
};

const PALETTES: Record<StyleName, { normal: Palette; contrast: Palette }> = {
  arcade: { normal: { ...arcade, ...arcadeShape }, contrast: { ...contrast, ...arcadeShape } },
  clara: { normal: { ...clara, ...claraShape }, contrast: { ...contrast, ...claraShape } },
  oscura: { normal: { ...oscura, ...claraShape }, contrast: { ...contrast, ...claraShape } },
};

const FONTS = {
  arcade: {
    /** Silkscreen: pixelada y con todas las letras con acento (Á É Í Ó Ú Ñ). */
    pixel: 'Silkscreen_700Bold',
    regular: 'Nunito_700Bold',
    bold: 'Nunito_800ExtraBold',
    black: 'Nunito_900Black',
  },
  clara: {
    pixel: 'AtkinsonHyperlegible_700Bold',
    regular: 'AtkinsonHyperlegible_400Regular',
    bold: 'AtkinsonHyperlegible_400Regular',
    black: 'AtkinsonHyperlegible_700Bold',
  },
};

/** Colores para reconocer cada medicamento (como el color de la pastilla real). */
export const MED_COLORS: { name: string; hex: string }[] = [
  { name: 'Rojo', hex: '#FF3B4E' },
  { name: 'Naranja', hex: '#FF9F1C' },
  { name: 'Amarillo', hex: '#FFD23F' },
  { name: 'Verde', hex: '#2BD96B' },
  { name: 'Azul', hex: '#3BA7FF' },
  { name: 'Morado', hex: '#A66BFF' },
  { name: 'Rosa', hex: '#FF5FA2' },
];

/** Colores, formas y letra de un diseño, sin importar cuál esté puesto. */
export const styleLook = (style: StyleName) => ({ c: PALETTES[style].normal, font: style === 'arcade' ? FONTS.arcade : FONTS.clara });

export function useTheme() {
  const { settings } = useData();
  const hc = !!settings.highContrast;
  const scale = settings.largeText ? 1.2 : 1;
  const style: StyleName = settings.style && settings.style in PALETTES ? settings.style : 'arcade';
  const clear = style !== 'arcade';
  return {
    c: PALETTES[style][hc ? 'contrast' : 'normal'],
    font: clear ? FONTS.clara : FONTS.arcade,
    /** Pantallas del diseño claro, con fondo blanco u oscuro. */
    clara: clear,
    hc,
    scale,
    fs: (size: number) => Math.round(size * scale),
  };
}
