import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import type { MedForm } from '@/lib/types';

import { useTheme } from './theme';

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

/** Los mismos íconos en línea redondeada (24×24) para el diseño claro. */
const LINE_ICONS: Record<PixelIconName, string> = {
  back: 'M20 12H4M11 5l-7 7 7 7',
  next: 'M4 12h16M13 5l7 7-7 7',
  pencil: 'M4 20l1-5L16 4l4 4L9 19zM13 7l4 4',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  check: 'M4 12.5l5.5 5.5L20 7',
  cross: 'M5 5l14 14M19 5L5 19',
  pill: 'M8 3h8v4H8zM6 7h12v14H6zM12 11v6M9 14h6',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  gear: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM8 14a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  flame: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 1 2 2 2 3 1-2 2-5 1-8z',
  speaker: 'M4 9h4l5-4v14l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12',
  clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7v5l3.5 2',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zM12 9.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z',
  image: 'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M15.5 8.5h.01',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  user: 'M12 3a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9zM4 21c0-4 3-6 8-6s8 2 8 6',
  pin: 'M12 21c5-5 7-8 7-11a7 7 0 0 0-14 0c0 3 2 6 7 11zM12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 11v6M12 7.5h.01',
  food: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 4-4 7v3h4',
  moon: 'M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z',
  drop: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
  upload: 'M12 15V4M7 9l5-5 5 5M4 15v5h16v-5',
  download: 'M12 4v11M7 10l5 5 5-5M4 15v5h16v-5',
  share: 'M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2',
  eye: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
  textSize: 'M2 20L8 5l6 15M4.5 14h7M15 20l3.5-9 3.5 9M16 17h5',
};

export function PixelIcon({ name, color, size = 22 }: { name: PixelIconName; color: string; size?: number }) {
  const { clara } = useTheme();
  if (clara) {
    const px = Math.round(size * 1.2);
    return (
      <Svg width={px} height={px} viewBox="0 0 24 24">
        <Path d={LINE_ICONS[name]} fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 9 9">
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

/** Dibujo liso de cada presentación (32×32) para el diseño claro. */
function smoothForm(form: MedForm, color: string): ReactNode {
  switch (form) {
    case 'Tableta':
      return (
        <>
          <Circle cx={16} cy={16} r={12} fill={color} />
          <Path d="M8 16h16" />
        </>
      );
    case 'Jarabe':
      return (
        <>
          <Rect x={11} y={2.5} width={10} height={5} rx={1.5} fill="#FFFFFF" />
          <Path d="M12 7.5h8v3l4 3.5v13.5a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V14l4-3.5z" fill={color} />
          <Rect x={11} y={17} width={10} height={7} fill="#FFFFFF" />
        </>
      );
    case 'Gotas':
      return <Path d="M16 3c6.5 8 9.5 12.5 9.5 17a9.5 9.5 0 0 1-19 0C6.5 15.5 9.5 11 16 3z" fill={color} />;
    case 'Inyección':
      return (
        <G transform="rotate(45 16 16)">
          <Path d="M16 24v7M16 1v7M12 1h8" fill="none" />
          <Rect x={11.5} y={7} width={9} height={17} rx={1.5} fill="#FFFFFF" />
          <Rect x={11.5} y={14} width={9} height={10} rx={1.5} fill={color} />
        </G>
      );
    case 'Inhalador':
      return (
        <>
          <Rect x={9} y={2.5} width={9} height={11} rx={2} fill="#FFFFFF" />
          <Path d="M7 11h13l1.5 9H28v8.5H7z" fill={color} />
        </>
      );
    case 'Crema':
      return (
        <>
          <Rect x={11} y={24} width={10} height={5.5} rx={1.5} fill="#FFFFFF" />
          <Path d="M7 3h18l-3 21H10z" fill={color} />
          <Path d="M7 6.5h18" />
        </>
      );
    default:
      return (
        <G transform="rotate(-35 16 16)">
          <Rect x={3} y={10} width={26} height={12} rx={6} fill="#FFFFFF" />
          <Path d="M9 10h7v12H9a6 6 0 0 1 0-12z" fill={color} />
        </G>
      );
  }
}

export function FormIcon({ form, color, size = 40 }: { form: MedForm; color: string; size?: number }) {
  const { c, clara } = useTheme();
  if (clara) {
    return (
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <G stroke={c.light ? c.ink : '#000000'} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round">
          {smoothForm(form, color)}
        </G>
      </Svg>
    );
  }
  const layers = FORM_LAYERS[form] ?? FORM_LAYERS.Cápsula;
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      {layers.map(([d, fill], i) => (
        <Path key={i} d={d} fill={fill === 'M' ? color : fill} />
      ))}
    </Svg>
  );
}
