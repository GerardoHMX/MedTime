import Svg, { Path } from 'react-native-svg';

import type { MedForm } from '@/lib/types';

/** Íconos pixel art de un solo color (cuadrícula de 9×9). Siempre van junto a un texto. */
const ICONS = {
  back: 'M4 1h1v1H4v1H3v1h6v1H3v1h1v1h1v1H4V7H3V6H2V5H1V4h1V3h1V2h1z',
  next: 'M4 1h1v1h1v1h1v1h1v1H7v1H6v1H5v1H4V7h1V6H0V4h5V3H4z',
  pencil: 'M6 0h1v1h1v1h1v1H8v1H7v1H6v1H5v1H4v1H3v1H0V6h1V5h1V4h1V3h1V2h1V1h1z',
  plus: 'M3 0h3v3h3v3H6v3H3V6H0V3h3z',
  minus: 'M0 3h9v3H0z',
  check: 'M7 1h2v2H8v1H7v1H6v1H5v1H4v1H3V7H2V6H1V5H0V3h2v1h1v1h1V4h1V3h1V2h1z',
  cross: 'M0 0h2v1h1v1h1v1h1V2h1V1h1V0h2v2H8v1H7v1H6v1h1v1h1v1h1v2H7V8H6V7H5V6H4v1H3v1H2v1H0V7h1V6h1V5h1V4H2V3H1V2H0z',
  pill: 'M4 0h3v1h1v1h1v3H8v1H7v1H6v1H5v1H2V8H1V7H0V4h1V3h1V2h1V1h1zM5 2v1H4v1H3v1h1v1h1V5h1V4h1V3H6V2z',
  calendar: 'M2 0h1v1h3V0h1v1h2v8H0V1h2zM1 3v5h7V3zM2 4h1v1H2zM4 4h1v1H4zM6 4h1v1H6zM2 6h1v1H2zM4 6h1v1H4z',
  gear: 'M3 0h3v1h1v1h1v1h1v3H8v1H7v1H6v1H3V8H2V7H1V6H0V3h1V2h1V1h1zM3 3v3h3V3z',
  bell: 'M3 0h3v1h1v1h1v4h1v1H0V6h1V2h1V1h1zM3 8h3v1H3z',
  flame: 'M3 0h1v1h1v2h1v1h1v3H6v1H2V7H1V4h1V3h1z',
  speaker: 'M0 3h2V2h1V1h1v7H3V7H2V6H0zM6 2h1v1h1v3H7v1H6V6h1V3H6z',
  clock: 'M3 0h3v1h1v1h1v5H7v1H6v1H3V8H2V7H1V2h1V1h1zM4 2v3h2V4H5V2z',
  camera: 'M3 1h3v1h3v6H0V2h3zM4 3v1H3v2h1v1h1V6h1V4H5V3z',
  image: 'M0 1h9v7H0zM1 2v4l2-2 2 2 1-1 2 2V2z',
  trash: 'M3 0h3v1h3v1H0V1h3zM1 3h7v6H1zM3 4v4h1V4zM5 4v4h1V4z',
  user: 'M3 0h3v1h1v3H6v1H3V4H2V1h1zM1 6h7v1h1v2H0V7h1z',
  pin: 'M3 0h3v1h1v1h1v3H7v1H6v1H5v1H4V7H3V6H2V5H1V2h1V1h1zM4 2v2h1V2z',
  info: 'M3 0h3v1h1v1h1v5H7v1H6v1H3V8H2V7H1V2h1V1h1zM4 2v1h1V2zM4 4v3h1V4z',
  food: 'M1 0h1v3h1V0h1v4H3v5H2V4H1zM6 0h2v9H7V5H6z',
  moon: 'M3 0h3v1H5v1H4v4h1v1h3v1H7v1H3V8H2V7H1V2h1V1h1z',
  drop: 'M4 0h1v1h1v2h1v2h1v2H7v1H6v1H3V8H2V7H1V5h1V3h1V1h1z',
  upload: 'M4 0h1v1h1v1h1v1H5v3H4V3H2V2h1V1h1zM0 6h1v2h7V6h1v3H0z',
  download: 'M4 0h1v4h2v1H6v1H5v1H4V6H3V5H2V4h2zM0 6h1v2h7V6h1v3H0z',
  share: 'M6 0h3v3H6V2H4v1H3v3h1v1h2V6h3v3H6V8H4V7H2V6H1V3h1V2h2V1h2z',
  eye: 'M2 2h5v1h1v1h1v1H8v1H7v1H2V6H1V5H0V4h1V3h1zM4 3v3h1V3z',
  textSize: 'M2 0h2v1h1v3h1v5H5V6H1v3H0V4h1V1h1zM2 2v3h2V2zM7 4h2v5H7z',
} as const;

export type PixelIconName = keyof typeof ICONS;

export function PixelIcon({ name, color, size = 22 }: { name: PixelIconName; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 9 9" accessible={false}>
      <Path d={ICONS[name]} fill={color} />
    </Svg>
  );
}

/** Ícono para cada indicación médica. */
export function instructionPixel(text: string): PixelIconName {
  const t = text.toLowerCase();
  if (t.includes('aliment') || t.includes('comida') || t.includes('desayun') || t.includes('cena')) return 'food';
  if (t.includes('ayunas')) return 'clock';
  if (t.includes('dormir') || t.includes('noche')) return 'moon';
  if (t.includes('agua')) return 'drop';
  return 'info';
}

/* ---------- Íconos detallados de cada presentación (16×16) ---------- */

const K = '#000';
const S = 'rgba(0,0,0,0.3)';
const H = 'rgba(255,255,255,0.65)';
const W = '#F4F4F8';
const METAL = '#9AA0B8';
const DARK = '#3A3F55';
const GLASS = '#DDE5FF';
type Layer = [string, string];

const FORM_LAYERS: Record<MedForm, Layer[]> = {
  Tableta: [
    ['M5 1h6v1h2v2h1v1h1v6h-1v1h-1v2h-2v1H5v-1H3v-2H2v-1H1V5h1V4h1V2h2z', K],
    ['M5 2h6v1h1v1h1v1h1v6h-1v1h-1v1h-1v1H5v-1H4v-1H3v-1H2V5h1V4h1V3h1z', 'M'],
    ['M2 9h12v2h-1v1h-1v1h-1v1H5v-1H4v-1H3v-1H2z', S],
    ['M3 7h10v1H3z', 'rgba(0,0,0,0.45)'],
    ['M5 3h3v1H6v1H5v1H4V4h1z', H],
  ],
  Cápsula: [
    ['M4 3h8v1h1v1h1v1h1v4h-1v1h-1v1h-1v1H4v-1H3v-1H2v-1H1V6h1V5h1V4h1z', K],
    ['M4 4h4v8H4v-1H3v-1H2V6h1V5h1z', 'M'],
    ['M8 4h4v1h1v1h1v4h-1v1h-1v1H8z', W],
    ['M2 9h12v1h-1v1h-1v1H4v-1H3v-1H2z', S],
    ['M8 4h1v8H8z', 'rgba(0,0,0,0.35)'],
    ['M4 5h3v1H4z', H],
  ],
  Jarabe: [
    ['M5 0h6v4h1v1h1v1h1v10H2V6h1V5h1V4h1z', K],
    ['M6 1h4v2H6z', DARK],
    ['M6 3h4v1H6z', METAL],
    ['M5 4h6v1h1v1h1v9H3V6h1V5h1z', 'M'],
    ['M4 8h8v4H4z', W],
    ['M5 9h6v1H5zM5 11h4v1H5z', 'rgba(0,0,0,0.4)'],
    ['M11 5h1v1h1v9h-2z', S],
    ['M4 6h1v2H4z', H],
  ],
  Gotas: [
    ['M6 0h3v1h1v3h1v2h1v1h1v9H2V7h1V6h1V4h1V1h1z', K],
    ['M6 1h3v3H6z', DARK],
    ['M5 4h5v2H5z', METAL],
    ['M4 6h7v1h1v8H3V7h1z', GLASS],
    ['M3 10h9v5H3z', 'M'],
    ['M10 7h1v1h1v7h-2z', S],
    ['M4 7h1v3H4z', H],
  ],
  Inyección: [
    ['M0 4h2v3h1V5h9v1h1v1h3v2h-3v1h-1v1H3V9H2v3H0z', K],
    ['M1 5h1v6H1z', METAL],
    ['M4 6h7v4H4z', GLASS],
    ['M7 6h4v4H7z', 'M'],
    ['M12 7h1v2h-1z', METAL],
    ['M5 6h1v1H5zM5 8h1v1H5z', 'rgba(0,0,0,0.45)'],
    ['M4 9h7v1H4z', S],
    ['M7 6h3v1H7z', H],
  ],
  Inhalador: [
    ['M4 0h6v6h1v4h4v6H3V6h1z', K],
    ['M5 1h4v5H5z', METAL],
    ['M4 7h6v4h4v4H4z', 'M'],
    ['M11 11h3v3h-3z', W],
    ['M4 13h10v2H4z', S],
    ['M5 8h1v4H5zM6 2h1v3H6z', H],
  ],
  Crema: [
    ['M0 3h11v1h1v1h1V4h3v8h-3v-1h-1v1h-1v1H0z', K],
    ['M1 4h9v1h1v1h1v4h-1v1h-1v1H1z', 'M'],
    ['M3 6h5v4H3z', W],
    ['M4 7h3v1H4z', 'rgba(0,0,0,0.4)'],
    ['M1 10h10v1h-1v1H1z', S],
    ['M14 5h1v6h-1z', DARK],
    ['M1 4h1v8H1z', 'rgba(0,0,0,0.35)'],
    ['M2 5h6v1H2z', H],
  ],
};

/** Color propio de cada presentación (al elegirla en el asistente). */
export const FORM_COLORS: Record<MedForm, string> = {
  Tableta: '#3BA7FF',
  Cápsula: '#FF3B4E',
  Jarabe: '#FF9F1C',
  Gotas: '#2BD96B',
  Inyección: '#FF5FA2',
  Inhalador: '#A66BFF',
  Crema: '#FFD23F',
};

export function FormIcon({ form, color, size = 40 }: { form: MedForm; color: string; size?: number }) {
  const layers = FORM_LAYERS[form] ?? FORM_LAYERS.Cápsula;
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" accessible={false}>
      {layers.map(([d, fill], i) => (
        <Path key={i} d={d} fill={fill === 'M' ? color : fill} />
      ))}
    </Svg>
  );
}
