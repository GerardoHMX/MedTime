import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { addDays, capitalize, dateKey, longDate, monthGrid, monthTitle, pad2, parseDateKey, WEEKDAY_SHORT } from '@/lib/dates';
import { type DaypartKey, daypartOf, DAYPARTS, spokenTime } from '@/lib/dayparts';
import { relativeDay } from '@/lib/appointments';

import { DateBlock } from './DateBlock';
import { PixelIcon } from './Pixel';
import { useTheme } from './theme';
import { Btn, Choice, Panel, T } from './ui';

const SHORTCUTS: [string, number][] = [
  ['Hoy', 0],
  ['Mañana', 1],
  ['+1 Semana', 7],
  ['+2 Semanas', 14],
  ['En 1 mes', 30],
];

/** Casilla grande para elegir un día, una hora o los minutos. */
function Cell({ label, sub, a11y, selected, marked, disabled, columns, onPress }: { label: string; sub?: string; a11y: string; selected: boolean; marked?: boolean; disabled?: boolean; columns: number; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ width: `${100 / columns}%`, padding: 3 }}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected, disabled }}
        accessibilityLabel={a11y}
        disabled={disabled}
        onPress={onPress}
        style={{ minHeight: 50, opacity: disabled ? 0.35 : 1, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? c.yellow : c.bg, borderWidth: c.line(3), borderRadius: c.radius, borderColor: marked && !selected ? c.yellow : c.edge }}
      >
        <T weight="black" size={20} color={selected ? c.onYellow : c.ink}>
          {label}
        </T>
        {sub ? (
          <T size={13} color={selected ? c.onYellow : c.soft}>
            {sub}
          </T>
        ) : null}
      </Pressable>
    </View>
  );
}

/** Fecha y hora de una cita en una sola tarjeta, con un botón para cambiar cada una. Solo de hoy en adelante. */
export function DateTimePicker({ date, time, onChange }: { date: string; time: string; onChange: (patch: { date?: string; time?: string }) => void }) {
  const { c } = useTheme();
  const [open, setOpen] = useState<'date' | 'time' | null>(null);
  const day = parseDateKey(date);
  const today = new Date();
  const pick = (next: string) => {
    onChange({ date: next });
    setOpen(null);
  };
  const half = { flex: 1, paddingHorizontal: 6 };

  return (
    <View style={{ gap: 12 }}>
      <Panel style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <DateBlock date={date} />
          <View style={{ flex: 1, gap: 2 }}>
            <T weight="black" size={20}>
              {`${capitalize(longDate(day))} de ${day.getFullYear()}`}
            </T>
            <T weight="black" size={17} color={c.soft}>
              {relativeDay(date, today)}
            </T>
            <T weight="black" size={22} color={c.yellow}>
              {spokenTime(time)}
            </T>
          </View>
        </View>
        {open === 'date' ? <Calendar value={date} min={dateKey(today)} onPick={pick} onClose={() => setOpen(null)} /> : null}
        {open === 'time' ? <TimeOptions value={time} onChange={(t) => onChange({ time: t })} onClose={() => setOpen(null)} /> : null}
        {open ? null : (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn variant="yellow" icon="calendar" label="Otro día" size={18} height={60} style={half} onPress={() => setOpen('date')} />
            <Btn variant="yellow" icon="clock" label="Otra hora" size={18} height={60} style={half} onPress={() => setOpen('time')} />
          </View>
        )}
      </Panel>
      {open ? null : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SHORTCUTS.map(([label, n]) => {
            const target = dateKey(addDays(today, n));
            return <Choice key={label} radio label={label} selected={date === target} onPress={() => pick(target)} />;
          })}
        </View>
      )}
    </View>
  );
}

/** Solo la fecha, p. ej. el inicio de un tratamiento. */
export function DateField({ value, onChange }: { value: string; onChange: (date: string) => void }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const day = parseDateKey(value);
  const today = new Date();
  return (
    <Panel style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <DateBlock date={value} />
        <View style={{ flex: 1, gap: 2 }}>
          <T weight="black" size={20}>
            {`${capitalize(longDate(day))} de ${day.getFullYear()}`}
          </T>
          <T weight="black" size={17} color={c.soft}>
            {relativeDay(value, today)}
          </T>
        </View>
      </View>
      {open ? (
        <Calendar
          value={value}
          onPick={(date) => {
            onChange(date);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      ) : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn variant="dark" label="Hoy" size={18} height={60} style={{ flex: 1 }} onPress={() => onChange(dateKey(today))} />
          <Btn variant="yellow" icon="calendar" label="Otro día" size={18} height={60} style={{ flex: 1, paddingHorizontal: 6 }} onPress={() => setOpen(true)} />
        </View>
      )}
    </Panel>
  );
}

/** Solo la hora, p. ej. cada toma de una medicina. */
export function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (hhmm: string) => void }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <Panel style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T weight="black" size={16} color={c.soft}>
            {label}
          </T>
          <T weight="black" size={22} color={c.yellow}>
            {spokenTime(value)}
          </T>
        </View>
        {open ? null : <Btn variant="yellow" label="Cambiar" accessibilityLabel={`Cambiar la hora: ${label}`} size={17} onPress={() => setOpen(true)} />}
      </View>
      {open ? <TimeOptions value={value} onChange={onChange} onClose={() => setOpen(false)} /> : null}
    </Panel>
  );
}

/** Calendario de un mes para tocar el día. Antes de `min` no se puede elegir. */
function Calendar({ value, min, onPick, onClose }: { value: string; min?: string; onPick: (date: string) => void; onClose: () => void }) {
  const { c } = useTheme();
  const [month, setMonth] = useState(() => {
    const d = parseDateKey(value);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const todayKey = dateKey(new Date());
  const atStart = !!min && dateKey(month) <= min;
  const arrow = (dir: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: dir < 0 && atStart }}
      disabled={dir < 0 && atStart}
      accessibilityLabel={dir > 0 ? 'Mes siguiente' : 'Mes anterior'}
      onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + dir, 1))}
      style={{ width: 54, height: 54, opacity: dir < 0 && atStart ? 0.35 : 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.yellow, borderWidth: c.line(3), borderRadius: c.radius, borderColor: c.edge }}
    >
      <PixelIcon name={dir > 0 ? 'next' : 'back'} color={c.onYellow} size={22} />
    </Pressable>
  );

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {arrow(-1)}
        <T weight="black" size={20} accessibilityLiveRegion="polite">
          {capitalize(monthTitle(month))}
        </T>
        {arrow(1)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <View key={d} style={{ width: `${100 / 7}%`, alignItems: 'center' }}>
            <T weight="black" size={16} color={c.muted}>
              {WEEKDAY_SHORT[d]}
            </T>
          </View>
        ))}
        {monthGrid(month).map((d, i) => {
          if (!d) return <View key={`vacio${i}`} style={{ width: `${100 / 7}%` }} />;
          const key = dateKey(d);
          return <Cell key={key} columns={7} label={String(d.getDate())} a11y={longDate(d)} selected={key === value} marked={key === todayKey} disabled={!!min && key < min} onPress={() => onPick(key)} />;
        })}
      </View>
      <Btn variant="dark" label="Cerrar calendario" onPress={onClose} />
    </View>
  );
}

const MINUTES = [0, 10, 15, 20, 30, 40, 45, 50];
/** Hora inicial al cambiar de momento del día. */
const FIRST_HOUR: Record<DaypartKey, number> = { madrugada: 0, manana: 9, tarde: 16, noche: 19 };

/** Hora en tres toques: momento del día, hora y minutos. */
function TimeOptions({ value, onChange, onClose }: { value: string; onChange: (hhmm: string) => void; onClose: () => void }) {
  const [hour, minute] = value.split(':').map(Number);
  const part = DAYPARTS.find((d) => d.key === daypartOf(value)) ?? DAYPARTS[0];
  const set = (h: number, m: number) => onChange(`${pad2(h)}:${pad2(m)}`);
  const hours = Array.from({ length: (part.to - part.from) / 60 }, (_, i) => part.from / 60 + i);
  // Conserva una hora guardada con otros minutos, p. ej. 10:05.
  const minutes = [...new Set([...MINUTES, minute])].sort((a, b) => a - b);

  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[DAYPARTS[1], DAYPARTS[2], DAYPARTS[3], DAYPARTS[0]].map((d) => (
          <Choice key={d.key} radio label={d.label} selected={d.key === part.key} style={{ width: '46%', flexGrow: 1 }} onPress={() => (d.key === part.key ? undefined : set(FIRST_HOUR[d.key], minute))} />
        ))}
      </View>
      <View style={{ gap: 6 }}>
        <T weight="black" size={18}>
          Hora
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {hours.map((h) => (
            <Cell key={h} columns={4} label={String(h)} sub={`${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`} a11y={spokenTime(`${pad2(h)}:00`)} selected={h === hour} onPress={() => set(h, minute)} />
          ))}
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <T weight="black" size={18}>
          Minutos
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {minutes.map((m) => (
            <Cell key={m} columns={4} label={`:${pad2(m)}`} a11y={`${m} minutos`} selected={m === minute} onPress={() => set(hour, m)} />
          ))}
        </View>
      </View>
      <Btn variant="green" icon="check" label="Listo" size={19} height={60} onPress={onClose} />
    </View>
  );
}
