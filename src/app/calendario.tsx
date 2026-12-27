import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { PixelIcon } from '@/components/Pixel';
import { type Palette, useTheme } from '@/components/theme';
import { Btn, Capsule, Header, P, Panel, Screen, T } from '@/components/ui';
import { useNow } from '@/components/useNow';
import { addDays, dateKey, startOfDay } from '@/lib/dates';
import { dayProgress, type DayProgress, type DayState } from '@/lib/stats';
import { useData } from '@/state/store';

const DOW = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MONTHS_SHORT = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

function look(state: DayState, c: Palette) {
  switch (state) {
    case 'full':
      return { bg: c.green, fg: c.onGreen, mark: '✓', label: 'Completo', text: c.okText };
    case 'partial':
      return { bg: c.partial, fg: c.onPartial, mark: '½', label: 'Parcial', text: c.warnText };
    case 'none':
      return { bg: c.red, fg: c.onRed, mark: '✗', label: 'Sin tomar', text: c.badText };
    case 'today':
      return { bg: c.panel2, fg: c.ink, mark: '…', label: 'En curso', text: c.warnText };
    case 'empty':
      return { bg: c.panel, fg: c.faint, mark: '', label: 'Sin tomas', text: c.faint };
    default:
      return { bg: c.panel, fg: c.faint, mark: '', label: '', text: c.faint };
  }
}

const mondayOf = (d: Date) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));

export default function CalendarScreen() {
  const data = useData();
  const now = useNow();
  const { c } = useTheme();
  const [view, setView] = useState<'week' | 'month'>('week');
  const [weekStart, setWeekStart] = useState(() => mondayOf(now));
  const [month, setMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [selected, setSelected] = useState(() => startOfDay(now));

  const week = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).map((d) => ({ day: d, p: dayProgress(data, d, now) })),
    [data, now, weekStart],
  );
  const monthDays = useMemo(() => {
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return Array.from({ length: count }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)).map((d) => ({ day: d, p: dayProgress(data, d, now) }));
  }, [data, now, month]);
  const offset = (month.getDay() + 6) % 7;
  const past = monthDays.filter((x) => ['full', 'partial', 'none'].includes(x.p.state));
  const count = (s: DayState) => past.filter((x) => x.p.state === s).length;
  const sel = dayProgress(data, selected, now);
  const todayKey = dateKey(now);

  return (
    <Screen justify="flex-start" gap={14}>
      <Header title="MI CALENDARIO" />
      <Btn icon="share" label="Informe para el médico" onPress={() => router.push('/informe')} />

      <View accessibilityRole="tablist" style={{ flexDirection: 'row', overflow: 'hidden', borderWidth: c.line(4), borderRadius: c.radius, borderColor: c.edge, boxShadow: c.shadow(4) }}>
        {(['week', 'month'] as const).map((v, i) => (
          <Pressable
            key={v}
            accessibilityRole="tab"
            accessibilityState={{ selected: view === v }}
            onPress={() => setView(v)}
            style={{ flex: 1, height: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: view === v ? c.yellow : c.panel, borderLeftWidth: i ? c.line(4) : 0, borderColor: c.edge }}
          >
            <P size={13} color={view === v ? c.onYellow : c.ink}>
              {v === 'week' ? 'SEMANA' : 'MES'}
            </P>
          </Pressable>
        ))}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
        {(['full', 'partial', 'none'] as const).map((s) => {
          const l = look(s, c);
          return (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: l.bg, borderWidth: c.line(2), borderRadius: c.radius, borderColor: c.edge }}>
                <T weight="black" size={13} color={l.fg}>
                  {l.mark}
                </T>
              </View>
              <T weight="black" size={16}>
                {l.label}
              </T>
            </View>
          );
        })}
      </View>

      {view === 'week' ? (
        <>
          <Nav
            title={`${weekStart.getDate()} ${MONTHS_SHORT[weekStart.getMonth()]} – ${addDays(weekStart, 6).getDate()} ${MONTHS_SHORT[addDays(weekStart, 6).getMonth()]}`}
            onPrev={() => setWeekStart(addDays(weekStart, -7))}
            onNext={() => setWeekStart(addDays(weekStart, 7))}
            prevLabel="Semana anterior"
            nextLabel="Semana siguiente"
          />
          {week.map(({ day, p }) => (
            <WeekRow key={dateKey(day)} day={day} p={p} isToday={dateKey(day) === todayKey} />
          ))}
        </>
      ) : (
        <>
          <Nav
            title={`${MONTHS[month.getMonth()].toUpperCase()} ${month.getFullYear()}`}
            onPrev={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            onNext={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            prevLabel="Mes anterior"
            nextLabel="Mes siguiente"
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
              <View key={i} style={{ width: `${100 / 7}%`, alignItems: 'center', paddingBottom: 6 }}>
                <P size={11} color={c.muted}>
                  {d}
                </P>
              </View>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <View key={`e${i}`} style={{ width: `${100 / 7}%` }} />
            ))}
            {monthDays.map(({ day, p }) => {
              const l = look(p.state, c);
              const isToday = dateKey(day) === todayKey;
              const isSel = dateKey(day) === dateKey(selected);
              return (
                <View key={dateKey(day)} style={{ width: `${100 / 7}%`, padding: 3 }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSel }}
                    accessibilityLabel={`${day.getDate()} de ${MONTHS[day.getMonth()]}: ${p.total ? `${p.taken} de ${p.total} tomas` : 'sin tomas'}`}
                    onPress={() => setSelected(day)}
                    style={{
                      height: 48,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: l.bg,
                      borderWidth: c.line(3), borderRadius: c.radius,
                      borderColor: isToday ? c.ink : c.edge,
                      outlineWidth: isSel ? 3 : 0,
                      outlineColor: c.yellow,
                      outlineStyle: 'solid',
                    }}
                  >
                    <T weight="black" size={17} color={l.fg} style={{ lineHeight: 19 }}>
                      {day.getDate()}
                    </T>
                    <T weight="black" size={11} color={l.fg} style={{ lineHeight: 14 }}>
                      {isToday ? 'HOY' : l.mark}
                    </T>
                  </Pressable>
                </View>
              );
            })}
          </View>
          <T weight="black" size={17} color={c.soft}>
            {`${count('full')} días completos · ${count('partial')} parciales · ${count('none')} sin tomar`}
          </T>
          <DayDetail day={selected} p={sel} takenAt={data.takenAt} />
        </>
      )}
    </Screen>
  );
}

function Nav({ title, onPrev, onNext, prevLabel, nextLabel }: { title: string; onPrev: () => void; onNext: () => void; prevLabel: string; nextLabel: string }) {
  const { c } = useTheme();
  const arrow = (dir: 'back' | 'next', label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 50,
        height: 50,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.panel,
        borderWidth: c.line(3), borderRadius: c.radius,
        borderColor: c.edge,
        ...c.sink(pressed, 4),
      })}
    >
      <PixelIcon name={dir} color={c.yellow} size={20} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      {arrow('back', prevLabel, onPrev)}
      <P size={13} style={{ flex: 1, textAlign: 'center' }}>
        {title}
      </P>
      {arrow('next', nextLabel, onNext)}
    </View>
  );
}

function WeekRow({ day, p, isToday }: { day: Date; p: DayProgress; isToday: boolean }) {
  const { c } = useTheme();
  const l = look(p.state, c);
  return (
    <View
      accessible
      accessibilityLabel={`${isToday ? 'Hoy, ' : ''}${DOW[day.getDay()]} ${day.getDate()}: ${p.total ? `${l.label}, ${p.taken} de ${p.total} tomas` : 'sin tomas'}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, backgroundColor: c.panel, borderWidth: c.line(3), borderRadius: c.radius, borderColor: isToday ? c.yellow : c.edge, boxShadow: c.shadow(4) }}
    >
      <View style={{ width: 54, alignItems: 'center' }}>
        <P size={10} color={c.muted}>
          {isToday ? 'HOY' : DOW[day.getDay()]}
        </P>
        <T weight="black" size={25}>
          {day.getDate()}
        </T>
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        {p.total ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
            {p.doses.map(({ dose, status }) => (
              <Capsule
                key={dose.key}
                color={dose.med.color}
                width={30}
                rotate={0}
                empty={status !== 'taken'}
                dashColor={status === 'missed' || status === 'skipped' ? c.red : undefined}
              />
            ))}
          </View>
        ) : null}
        <T weight="black" size={16} color={l.text}>
          {p.state === 'future' ? (p.total ? `${p.total} tomas programadas` : 'Sin tomas') : p.total ? `${l.label} · ${p.taken} de ${p.total}` : 'Sin tomas'}
        </T>
      </View>
      {l.mark && p.state !== 'today' ? (
        <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: l.bg, borderWidth: c.line(3), borderRadius: c.radius, borderColor: c.edge }}>
          <T weight="black" size={22} color={l.fg}>
            {l.mark}
          </T>
        </View>
      ) : null}
    </View>
  );
}

function DayDetail({ day, p, takenAt }: { day: Date; p: DayProgress; takenAt?: Record<string, string> }) {
  const { c } = useTheme();
  const l = look(p.state, c);
  return (
    <Panel style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T weight="black" size={19}>{`${day.getDate()} de ${MONTHS[day.getMonth()]}`}</T>
        <P size={12} color={l.text}>
          {p.state === 'future' ? 'PRÓXIMO' : `${p.taken} / ${p.total}`}
        </P>
      </View>
      {p.total === 0 ? (
        <T color={c.soft}>Sin tomas programadas este día.</T>
      ) : (
        p.doses.map(({ dose, status }) => {
          const ok = status === 'taken';
          const bad = status === 'missed' || status === 'skipped' || status === 'late';
          return (
            <View key={dose.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <P size={12} style={{ width: 64 }}>
                {dose.time}
              </P>
              <View style={{ flex: 1 }}>
                <T weight="black" size={17}>
                  {dose.med.name}
                </T>
                {ok && takenAt?.[dose.key] ? (
                  <T size={15} color={c.soft}>
                    {`Registrada a las ${takenAt[dose.key].split('T')[1]}`}
                  </T>
                ) : null}
              </View>
              <T weight="black" size={18} color={ok ? c.green : bad ? c.red : c.faint}>
                {ok ? '✓' : bad ? '✗' : '·'}
              </T>
            </View>
          );
        })
      )}
    </Panel>
  );
}
