import { View } from 'react-native';

import { parseDateKey, WEEKDAY_NAMES } from '@/lib/dates';

import { useTheme } from './theme';
import { P, T } from './ui';

const MONTHS_SHORT = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

/** Bloque de fecha estilo calendario. */
export function DateBlock({ date, past }: { date: string; past?: boolean }) {
  const { c, clara } = useTheme();
  const d = parseDateKey(date);
  return (
    <View style={{ width: 66, overflow: 'hidden', borderWidth: c.line(3), borderRadius: c.radius, borderColor: c.edge, backgroundColor: c.field, opacity: past ? 0.55 : 1 }}>
      <View style={{ backgroundColor: past ? c.faint : c.red, alignItems: 'center', paddingVertical: 3 }}>
        <P size={10} color={clara ? c.onRed : '#FFFFFF'}>
          {MONTHS_SHORT[d.getMonth()]}
        </P>
      </View>
      <View style={{ alignItems: 'center', paddingVertical: 4 }}>
        <P size={20} color={c.onField}>
          {String(d.getDate())}
        </P>
        <T weight="black" size={13} color={c.onField}>
          {WEEKDAY_NAMES[d.getDay()].slice(0, 3)}
        </T>
      </View>
    </View>
  );
}

