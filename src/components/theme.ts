import { useData } from '@/state/store';

/*
 * Diseño "arcade de cápsulas": fondo azul noche con cuadrícula de píxeles,
 * paneles con borde negro grueso y sombra dura, colores primarios vivos y
 * botones que se hunden al tocarlos. Letra pixelada solo para títulos, horas
 * y cifras; todo lo demás en letra redonda y gruesa, fácil de leer.
 * "Alto contraste" cambia a negro, blanco y amarillo para baja visión.
 */

export interface Palette {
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
}

const arcade: Palette = {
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
};

const contrast: Palette = {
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
};

export const FONT = {
  /** Silkscreen: pixelada y con todas las letras con acento (Á É Í Ó Ú Ñ). */
  pixel: 'Silkscreen_700Bold',
  regular: 'Nunito_700Bold',
  bold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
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

export function useTheme() {
  const { settings } = useData();
  const hc = !!settings.highContrast;
  const scale = settings.largeText ? 1.2 : 1;
  return {
    c: hc ? contrast : arcade,
    hc,
    scale,
    fs: (size: number) => Math.round(size * scale),
  };
}
