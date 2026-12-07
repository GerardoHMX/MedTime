import type { MedForm } from './types';

/**
 * Reglas de cantidad por presentación.
 * - Tableta: se permite media (½), porque es común que el médico la indique
 *   y muchas tabletas tienen ranura para partirlas.
 * - Jarabe: en ml, se permiten medios (p. ej. 2.5 ml).
 * - Cápsulas, gotas, inhalaciones, inyecciones y aplicaciones: siempre enteras.
 */
export interface QuantityRule {
  step: number;
  min: number;
  /** ¿Admite fracciones? */
  fractional: boolean;
  /** Mostrar ½ en lugar de .5 */
  halves: boolean;
  /** Explicación breve para la persona. */
  hint: string;
}

export const QUANTITY_RULES: Record<MedForm, QuantityRule> = {
  Tableta: { step: 0.5, min: 0.5, fractional: true, halves: true, hint: 'Puedes poner media tableta (½) si así te la recetaron.' },
  Cápsula: { step: 1, min: 1, fractional: false, halves: false, hint: 'Las cápsulas no se parten: solo números enteros.' },
  Jarabe: { step: 0.5, min: 0.5, fractional: true, halves: false, hint: 'En mililitros (ml). Puedes usar medios, por ejemplo 2.5 ml.' },
  Gotas: { step: 1, min: 1, fractional: false, halves: false, hint: 'Las gotas se cuentan enteras.' },
  Inyección: { step: 1, min: 1, fractional: false, halves: false, hint: 'Número de inyecciones, siempre entero.' },
  Inhalador: { step: 1, min: 1, fractional: false, halves: false, hint: 'Número de inhalaciones (disparos), siempre entero.' },
  Crema: { step: 1, min: 1, fractional: false, halves: false, hint: 'Número de aplicaciones, siempre entero.' },
};

export const ruleFor = (form: MedForm): QuantityRule => QUANTITY_RULES[form] ?? QUANTITY_RULES.Cápsula;

/** Redondea al paso permitido (½ o 1) y respeta mínimo y máximo. */
export function snapToStep(value: number, step: number, min: number, max = Infinity): number {
  if (!Number.isFinite(value)) return min;
  const snapped = Math.round(value / step) * step;
  return Math.min(max, Math.max(min, Math.round(snapped * 100) / 100));
}

/** Cantidad por toma válida para la presentación. */
export const normalizePerDose = (form: MedForm, value: number) => {
  const r = ruleFor(form);
  return snapToStep(value, r.step, r.min, 100);
};

/** Interpreta lo que la persona escribe: "2", "2.5", "2,5", "½", "1 1/2", "1½". */
export function parseAmount(text: string): number | null {
  const t = text.trim().replace(',', '.').replace(/\s+/g, ' ');
  if (!t) return null;
  const half = t.match(/^(\d+)?\s?(½|1\/2)$/);
  if (half) return (half[1] ? Number(half[1]) : 0) + 0.5;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** 0.5 → "½", 1.5 → "1½" (si se usan medios); si no, el número tal cual. */
export function formatAmount(n: number, halves = false): string {
  const rounded = Math.round(n * 100) / 100;
  if (halves) {
    const whole = Math.floor(rounded);
    const frac = Math.round((rounded - whole) * 100) / 100;
    if (frac === 0.5) return whole === 0 ? '½' : `${whole}½`;
  }
  return String(rounded);
}
