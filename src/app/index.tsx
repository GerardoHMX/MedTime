import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Easing, Linking, Platform, Pressable, View } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from '@/components/motion';
import { instructionPixel, PixelIcon, type PixelIconName } from '@/components/Pixel';
import { showSnack } from '@/components/Snackbar';
import { StyleCards } from '@/components/StyleCards';
import { useTheme } from '@/components/theme';
import { Btn, Capsule, MedIcon, P, Panel, Screen, T } from '@/components/ui';
import { useNow } from '@/components/useNow';
import { capitalize, fromMinutes, longDate, minutesOfDay, toMinutes } from '@/lib/dates';
import { ALARMS_SUPPORTED, canRingExactly, getPermission, requestExactAlarms, requestPermission, rescheduleAll } from '@/lib/notifications';
import { amountLine, carriedOver, doseStatus, dosesOn, effectiveAt, needsRefill, withArchived } from '@/lib/schedule';
import { points, POINTS_PER_DOSE, streak } from '@/lib/stats';
import type { Dose, DoseStatus } from '@/lib/types';
import { actions, getData, useData } from '@/state/store';

const DAYS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

/** Tiempo en que se ignora otro toque en los botones de la toma. */
const DOUBLE_TAP_MS = 1500;

export default function Index() {
  const { settings, meds } = useData();
  return !settings.style && meds.length === 0 ? <FirstTime /> : <Home />;
}

/** Al abrir la app por primera vez: elegir cómo se ve. */
function FirstTime() {
  const { c } = useTheme();
  return (
    <Screen justify="center" gap={20}>
      <View style={{ gap: 8 }}>
        <T weight="black" size={32} accessibilityRole="header">
          ¿Cómo te gusta más?
        </T>
        <T size={19} color={c.soft}>
          Toca una. Después puedes cambiarla en Ajustes.
        </T>
      </View>
      <StyleCards />
    </Screen>
  );
}

function Home() {
  const data = useData();
  const now = useNow();
  const { c, clara, scale } = useTheme();
  const [msg, setMsg] = useState<{ id: number; text: string } | null>(null);
  const [exact, setExact] = useState(true);
  const lastTap = useRef(0);
  const [permission, setPermission] = useState<'granted' | 'denied' | 'undetermined'>('granted');

  useEffect(() => {
    if (!ALARMS_SUPPORTED) return;
    const check = () => {
      getPermission().then(setPermission).catch(() => {});
      canRingExactly().then(setExact).catch(() => {});
    };
    check();
    // Al volver de los ajustes del teléfono.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2200);
    return () => clearTimeout(t);
  }, [msg]);

  const today = useMemo(() => dosesOn(withArchived(data), now).map((d) => ({ dose: d, status: doseStatus(d, data, now) })), [data, now]);
  const taken = today.filter((x) => x.status === 'taken').length;
  // Primero lo de anoche que sigue vigente (p. ej. pospuesto a las 23:55).
  const candidates = [...carriedOver(data, now).map((d) => ({ dose: d, status: doseStatus(d, data, now) })), ...today];
  const overdue = candidates.find((x) => x.status === 'due' || x.status === 'late');
  const focus = overdue ?? candidates.find((x) => x.status === 'pending' || x.status === 'snoozed');
  const focusAt = focus ? fromMinutes(minutesOfDay(effectiveAt(focus.dose, data.snoozed))) : '';
  const allDone = today.length > 0 && !today.some((x) => !['taken', 'skipped'].includes(x.status));

  const later = today.filter((x) => x.dose.key !== focus?.dose.key && !['taken', 'skipped', 'missed'].includes(x.status));
  const done = today.filter((x) => x.status === 'taken');

  const low = data.meds.filter((m) => needsRefill(m, now));

  // Solo en la web: el widget de Lienzo Web aparece en Inicio y nunca con una toma pendiente.
  const canPromote = !overdue;
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'web' || !canPromote) return;
      document.body.dataset.inicio = '';
      return () => {
        delete document.body.dataset.inicio;
      };
    }, [canPromote]),
  );

  // Al registrar una toma, los botones pasan a la siguiente: un doble toque no debe afectarla.
  const once = (fn: () => void) => {
    if (Date.now() - lastTap.current < DOUBLE_TAP_MS) return;
    lastTap.current = Date.now();
    fn();
  };

  const take = (key: string, name: string) => {
    actions.markTaken(key);
    showSnack(`${name} registrada`, () => actions.undo(key));
    if (!clara) setMsg({ id: Date.now(), text: `¡+${POINTS_PER_DOSE}! BIEN HECHO` });
  };

  return (
    <Screen gap={clara ? 20 : 16} justify={clara ? 'flex-start' : undefined}>
      {clara ? (
        <View>
          <T weight="black" size={36} accessibilityRole="header">
            Hoy
          </T>
          <T size={20} color={c.soft}>
            {capitalize(longDate(now))}
          </T>
        </View>
      ) : null}

      {/* Marcador */}
      {clara ? null : (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <View style={{ gap: 8 }}>
            <P size={13} color={c.muted}>
              {`${DAYS[now.getDay()]} ${now.getDate()} ${MONTHS[now.getMonth()]}`}
            </P>
            <P size={26} color={c.yellow} accessibilityRole="header">
              HOY
            </P>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Score label="RACHA" value={String(streak(data, now))} icon="flame" a11y={`Racha: ${streak(data, now)} días seguidos`} />
            <Score label="PUNTOS" value={String(points(data)).padStart(4, '0')} a11y={`${points(data)} puntos`} />
          </View>
        </View>
      )}

      {ALARMS_SUPPORTED && permission !== 'granted' ? (
        <Btn
          variant="red"
          icon="bell"
          label={permission === 'denied' ? 'Activa las alarmas en Ajustes del teléfono' : 'Activar las alarmas'}
          size={16}
          onPress={async () => {
            if (permission === 'denied') {
              Linking.openSettings().catch(() => {});
              return;
            }
            const ok = await requestPermission();
            setPermission(ok ? 'granted' : 'denied');
            if (ok) rescheduleAll(getData());
          }}
        />
      ) : null}
      {permission === 'granted' && !exact ? (
        <Btn
          variant="red"
          icon="bell"
          label="Permitir alarmas a la hora exacta"
          size={16}
          onPress={async () => {
            const ok = await requestExactAlarms().catch(() => {
              Linking.openSettings().catch(() => {});
              return false;
            });
            setExact(ok);
            if (ok) rescheduleAll(getData());
          }}
        />
      ) : null}

      {ALARMS_SUPPORTED ? (
        permission === 'granted' && exact && data.meds.some((m) => m.mode !== 'asNeeded') ? (
          <Notice icon="bell" color={c.okText} title="Alarmas activas" text="Puedes cerrar la app: te avisará igual." />
        ) : null
      ) : (
        <Notice icon="info" color={c.warnText} title="Aquí no suenan las alarmas" text="En el navegador solo puedes registrar tus tomas. Para recibir avisos usa la app del teléfono." />
      )}

      {/* Frasco del día */}
      {clara ? null : <Jar items={today.map((x) => ({ key: x.dose.key, color: x.dose.med.color, status: x.status }))} taken={taken} />}

      {/* Lo que toca ahora */}
      {data.meds.length === 0 ? (
        <Panel style={{ gap: 14, alignItems: 'center', paddingVertical: 24 }}>
          <P size={16} color={c.yellow} style={{ textAlign: 'center' }}>
            ¡EMPIEZA AQUÍ!
          </P>
          <T size={19} style={{ textAlign: 'center' }}>
            {ALARMS_SUPPORTED ? 'Agrega tu primera medicina y te avisaremos a la hora exacta.' : 'Agrega tu primera medicina para llevar el control de tus tomas.'}
          </T>
          <Btn variant="green" icon="plus" label="Agregar medicina" onPress={() => router.push('/medicamento/nuevo')} style={{ alignSelf: 'stretch' }} />
        </Panel>
      ) : focus ? (
        <Panel style={{ gap: 12 }} borderColor={(clara ? focus.status === 'late' : overdue) ? c.red : undefined}>
          {clara ? (
            <T weight="black" size={21} color={focus.status === 'late' ? c.badText : c.yellow}>
              {focus.status === 'late' ? `Te falta la de las ${focusAt}` : overdue ? `Te toca a las ${focusAt}` : focus.status === 'snoozed' ? `Te aviso a las ${focusAt}` : `La siguiente es a las ${focusAt}`}
            </T>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <P size={12} color={overdue ? c.badText : c.muted}>
                {overdue ? '¡TE FALTA!' : focus.status === 'snoozed' ? 'POSPUESTA' : 'SIGUIENTE'}
              </P>
              <P size={26} color={overdue ? c.red : c.yellow}>
                {focusAt}
              </P>
            </View>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            {clara || focus.dose.med.photoUri ? (
              <MedIcon form={focus.dose.med.form} color={focus.dose.med.color} photoUri={focus.dose.med.photoUri} size={64} />
            ) : (
              <Capsule color={focus.dose.med.color} width={70} />
            )}
            <View style={{ flex: 1, gap: 2 }}>
              <T weight="black" size={clara ? 34 : 28} style={clara ? undefined : { lineHeight: 32 }}>
                {focus.dose.med.name}
              </T>
              <T weight="black" size={21} color={c.soft}>
                {amountLine(focus.dose.med)}
              </T>
            </View>
          </View>
          {focus.dose.med.instructions.map((n) => (
            <Condition key={n} text={n} />
          ))}
          {!overdue && focus.status === 'pending' ? (
            <T size={16} color={c.muted}>
              {inMinutes(toMinutes(focusAt) - minutesOfDay(now))}
            </T>
          ) : null}
          {focus.status === 'pending' ? (
            <Btn variant="dark" icon="check" label="Tomar antes de la hora" height={62} accessibilityLabel={`Ya tomé ${focus.dose.med.name}, antes de la hora`} onPress={() => once(() => take(focus.dose.key, focus.dose.med.name))} />
          ) : (
            <Btn variant="green" pixel size={22} height={clara ? 84 : 74} icon={clara ? 'check' : undefined} label={clara ? 'Ya la tomé' : '¡TOMAR!'} accessibilityLabel={`Ya tomé ${focus.dose.med.name}`} onPress={() => once(() => take(focus.dose.key, focus.dose.med.name))} />
          )}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {focus.status === 'pending' ? null : (
              <Btn
                variant="dark"
                icon={clara && scale > 1 ? undefined : 'clock'}
                label="En 10 min"
                size={17}
                style={{ flex: 1 }}
                onPress={() => once(() => showSnack(`Te lo recordaré a las ${actions.snooze(focus.dose.key)}`))}
              />
            )}
            <Btn
              variant="dark"
              icon="cross"
              label="Omitir"
              size={17}
              style={{ flex: 1 }}
              onPress={() =>
                once(() => {
                  const key = focus.dose.key;
                  actions.skip(key);
                  showSnack('Toma omitida', () => actions.undo(key));
                })
              }
            />
          </View>
        </Panel>
      ) : (
        <Panel style={{ gap: 12, alignItems: 'center', paddingVertical: 28, backgroundColor: allDone ? c.green : c.panel }}>
          <P size={18} color={allDone ? c.onGreen : c.yellow} style={{ textAlign: 'center' }}>
            {allDone ? (clara ? 'LISTO POR HOY' : '¡NIVEL COMPLETO!') : 'DÍA LIBRE'}
          </P>
          <T weight="black" size={20} color={allDone ? c.onGreen : c.ink} style={{ textAlign: 'center' }}>
            {allDone ? 'Ya tomaste todo lo de hoy.' : 'Hoy no tienes tomas programadas.'}
          </T>
        </Panel>
      )}

      {clara && later.length ? <DoseList title="Más tarde" items={later} /> : null}
      {clara && done.length ? <DoseList title="Ya tomaste" items={done} /> : null}

      {low.length ? (
        <Btn
          variant="panel"
          icon="info"
          size={16}
          label={low.length === 1 ? `Hay que reponer ${low[0].name}` : `Hay que reponer ${low.length} medicinas`}
          onPress={() => router.push('/medicinas')}
        />
      ) : null}

      {/* Menú: todo lo demás vive en otras pantallas */}
      <View accessibilityRole="menu" style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <MenuButton label="Medicinas" icon="pill" bg={c.blue} fg={c.onBlue} to="/medicinas" />
          <MenuButton label="Calendario" icon="calendar" bg={c.yellow} fg={c.onYellow} to="/calendario" />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <MenuButton label="Citas" icon="user" bg={c.green} fg={c.onGreen} to="/citas" />
          <MenuButton label="Ajustes" icon="gear" bg={c.red} fg={c.onRed} to="/ajustes" />
        </View>
      </View>

      {Platform.OS === 'web' && !overdue ? (
        <View nativeID="opinar">
          <Btn label="Opinar sobre la app" size={16} height={48} onPress={() => document.dispatchEvent(new Event('lienzo-opinar'))} />
        </View>
      ) : null}

      {msg ? <Pop key={msg.id} text={msg.text} /> : null}
    </Screen>
  );
}

/** Diseño claro: las tomas del día en lista, en lugar del frasco. */
function DoseList({ title, items }: { title: string; items: { dose: Dose; status: DoseStatus }[] }) {
  const { c } = useTheme();
  return (
    <View>
      <T weight="black" size={22} accessibilityRole="header" style={{ marginBottom: 8 }}>
        {title}
      </T>
      {items.map(({ dose, status }) => (
        <View key={dose.key} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopWidth: 2, borderColor: c.edge }}>
          <T weight="black" size={24}>
            {dose.time}
          </T>
          <View style={{ flex: 1 }}>
            <T weight="black" size={21}>
              {dose.med.name}
            </T>
            <T size={18} color={c.soft}>
              {amountLine(dose.med)}
            </T>
          </View>
          {status === 'taken' ? <PixelIcon name="check" color={c.okText} size={26} /> : null}
        </View>
      ))}
    </View>
  );
}

/** Estado de las alarmas, siempre a la vista: es lo que más preocupa al cerrar la app. */
function Notice({ icon, color, title, text }: { icon: PixelIconName; color: string; title: string; text: string }) {
  const { c, clara } = useTheme();
  const box = clara ? undefined : { paddingVertical: 10, paddingHorizontal: 14, backgroundColor: c.panel, borderWidth: 3, borderColor: c.edge };
  return (
    <View accessible style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, box]}>
      <PixelIcon name={icon} color={color} size={24} />
      <View style={{ flex: 1 }}>
        <T weight="black" size={18} color={color}>
          {title}
        </T>
        <T size={16} color={c.soft}>
          {text}
        </T>
      </View>
    </View>
  );
}

const inMinutes = (mins: number) =>
  mins <= 0 ? 'Es ahora' : `Faltan ${mins >= 60 ? `${Math.floor(mins / 60)} h ` : ''}${mins % 60 ? `${mins % 60} min` : ''}`.trim();

function Score({ label, value, icon, a11y }: { label: string; value: string; icon?: PixelIconName; a11y: string }) {
  const { c } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={a11y}
      style={{ alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: c.panel, borderWidth: c.line(3), borderRadius: c.radius, borderColor: c.edge, boxShadow: c.shadow(4) }}
    >
      <P size={10} color={c.muted}>
        {label}
      </P>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {icon ? <PixelIcon name={icon} color="#FF7A1A" size={18} /> : null}
        <P size={17} color={icon ? c.ink : c.yellow}>
          {value}
        </P>
      </View>
    </View>
  );
}

/** El frasco se llena con una cápsula por cada toma registrada. */
function Jar({ items, taken }: { items: { key: string; color: string; status: DoseStatus }[]; taken: number }) {
  const { c } = useTheme();
  return (
    <View accessible accessibilityLabel={`Frasco del día: ${taken} de ${items.length} tomas`} style={{ alignItems: 'center' }}>
      <View style={{ width: '74%', height: 24, backgroundColor: c.red, borderWidth: c.line(4), borderRadius: c.radius, borderColor: c.edge }} />
      <View style={{ width: '60%', height: 10, backgroundColor: c.muted, borderLeftWidth: 4, borderRightWidth: 4, borderColor: c.edge }} />
      <View
        style={{
          width: '100%',
          minHeight: 140,
          backgroundColor: 'rgba(159,180,255,0.14)',
          borderWidth: c.line(4), borderRadius: c.radius,
          borderColor: c.edge,
          padding: 6,
        }}
      >
        <View
          style={{
            flex: 1,
            borderWidth: c.line(4), borderRadius: c.radius,
            borderColor: c.muted,
            padding: 12,
            flexDirection: 'row',
            flexWrap: 'wrap-reverse',
            alignContent: 'flex-start',
            justifyContent: 'center',
            gap: 12,
          }}
        >
          {items.map((it) => (
            <JarCapsule key={it.key} color={it.color} status={it.status} />
          ))}
        </View>
      </View>
      <View style={{ marginTop: -16, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: c.yellow, borderWidth: c.line(3), borderRadius: c.radius, borderColor: c.edge }}>
        <P size={14} color={c.onYellow}>
          {`${taken} / ${items.length}`}
        </P>
      </View>
    </View>
  );
}

/** Cápsula del frasco: cae con un pequeño rebote al registrar la toma. */
function JarCapsule({ color, status }: { color: string; status: DoseStatus }) {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const [y] = useState(() => new Animated.Value(0));
  const taken = status === 'taken';
  const prev = useRef(taken);
  useEffect(() => {
    if (taken && !prev.current && !reduced) {
      y.setValue(-110);
      Animated.timing(y, { toValue: 0, duration: 520, easing: Easing.bounce, useNativeDriver: NATIVE_DRIVER }).start();
    }
    prev.current = taken;
  }, [taken, reduced, y]);
  if (!taken) return <Capsule color={color} width={64} rotate={0} empty dashColor={status === 'skipped' || status === 'missed' ? c.red : undefined} />;
  return (
    <Animated.View style={{ transform: [{ translateY: y }] }}>
      <Capsule color={color} width={64} rotate={0} />
    </Animated.View>
  );
}

/** Condición de la toma (con alimentos, en ayunas…), grande y con borde amarillo. */
function Condition({ text }: { text: string }) {
  const { c } = useTheme();
  return (
    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: c.bg, borderWidth: c.line(3), borderRadius: c.radius, borderColor: c.yellow }}>
      <PixelIcon name={instructionPixel(text)} color={c.yellow} size={22} />
      <T weight="black" size={20}>
        {text}
      </T>
    </View>
  );
}

function MenuButton({ label, icon, bg, fg, to }: { label: string; icon: PixelIconName; bg: string; fg: string; to: Href }) {
  const { c, clara, scale, hc } = useTheme();
  // En oscuro, un botón casi blanco deslumbra: se usa un azul medio.
  const [fill, onFill] = !clara ? [bg, fg] : c.light || hc ? [c.ink, c.bg] : [c.panel2, c.ink];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push(to)}
      style={({ pressed }) => ({
        flex: 1,
        height: 64,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: fill,
        borderWidth: c.line(3), borderRadius: c.radius,
        borderColor: clara ? fill : '#000',
        ...c.sink(pressed, 5),
      })}
    >
      <PixelIcon name={icon} color={onFill} size={clara ? 22 : 26} />
      <T weight="black" size={clara && scale === 1 ? 20 : clara ? 17 : 18} color={onFill}>
        {label}
      </T>
    </Pressable>
  );
}

/** Mensaje "¡+100!" que aparece con un rebote sobre el frasco. */
function Pop({ text }: { text: string }) {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const [s] = useState(() => new Animated.Value(reduced ? 1 : 0.5));
  useEffect(() => {
    Animated.spring(s, { toValue: 1, friction: 4, tension: 160, useNativeDriver: NATIVE_DRIVER }).start();
  }, [s]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 210, left: 0, right: 0, alignItems: 'center' }}>
      <Animated.View
        accessibilityLiveRegion="polite"
        style={{ transform: [{ scale: s }], paddingVertical: 10, paddingHorizontal: 16, backgroundColor: c.yellow, borderWidth: c.line(3), borderRadius: c.radius, borderColor: c.edge, boxShadow: c.shadow(4) }}
      >
        <P size={15} color={c.onYellow}>
          {text}
        </P>
      </Animated.View>
    </View>
  );
}
