import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { TextInput, View } from 'react-native';

import { DateBlock } from '@/components/DateBlock';
import { showSnack } from '@/components/Snackbar';
import { NumberStepper, TimeStepper } from '@/components/Stepper';
import { FONT, useTheme } from '@/components/theme';
import { Back, Btn, Choice, P, Panel, Screen, T } from '@/components/ui';
import { APPOINTMENT_KINDS, DEFAULT_REMINDERS, kindLabel, relativeDay, REMINDER_OPTIONS } from '@/lib/appointments';
import { addDays, capitalize, dateKey, longDate, parseDateKey } from '@/lib/dates';
import type { Appointment } from '@/lib/types';
import { actions, useData } from '@/state/store';

/** Sugerencias de preparación que se agregan a las notas con un toque. */
const PREP = ['Ayuno de 8 horas', 'Llevar estudios anteriores', 'Llevar identificación', 'Llegar 15 min antes', 'Sin objetos de metal', 'Ir acompañado'];

const PLACEHOLDERS: Partial<Record<Appointment['kind'], string>> = {
  consulta: 'Ej. Cardiología',
  revision: 'Ej. Revisión de presión',
  laboratorio: 'Ej. Química sanguínea',
  resonancia: 'Ej. Resonancia de rodilla',
  tomografia: 'Ej. Tomografía de tórax',
  rayosx: 'Ej. Radiografía de columna',
  ultrasonido: 'Ej. Ultrasonido abdominal',
};

const daysInMonth = (y: number, m: number) => new Date(y, m, 0).getDate();

const newAppointment = (): Appointment => ({
  id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
  kind: 'consulta',
  title: '',
  date: dateKey(addDays(new Date(), 1)),
  time: '10:00',
  doctor: '',
  place: '',
  notes: '',
  reminders: DEFAULT_REMINDERS,
});

export default function AppointmentForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const existing = (data.appointments ?? []).find((x) => x.id === id);
  const [a, setA] = useState<Appointment>(() => existing ?? newAppointment());
  const { c, fs } = useTheme();
  const set = (patch: Partial<Appointment>) => setA((prev) => ({ ...prev, ...patch }));

  const d = parseDateKey(a.date);
  const today = new Date();
  const setDate = (y: number, m: number, day: number) => set({ date: dateKey(new Date(y, m - 1, Math.min(day, daysInMonth(y, m)))) });

  const input = {
    height: 58,
    paddingHorizontal: 14,
    fontFamily: FONT.black,
    fontSize: fs(19),
    color: c.onYellow,
    backgroundColor: c.capWhite,
    borderWidth: 4,
    borderColor: c.edge,
  };

  const save = () => {
    const appt: Appointment = { ...a, title: a.title.trim(), doctor: a.doctor.trim(), place: a.place.trim(), notes: a.notes.trim() };
    actions.saveAppointment(appt);
    showSnack(appt.reminders.length ? 'Cita guardada. Te avisaremos antes.' : 'Cita guardada.');
    if (router.canGoBack()) router.back();
    else router.replace('/citas');
  };

  const notesList = a.notes.split('\n').map((x) => x.trim()).filter(Boolean);
  const togglePrep = (p: string) => set({ notes: (notesList.includes(p) ? notesList.filter((x) => x !== p) : [...notesList, p]).join('\n') });

  return (
    <Screen
      justify="flex-start"
      gap={22}
      footer={<Btn variant="green" pixel size={16} icon="check" label="GUARDAR CITA" height={62} onPress={save} />}
    >
      <Back label="Cancelar" />
      <P size={18} color={c.yellow} accessibilityRole="header">
        {existing ? 'EDITAR CITA' : 'NUEVA CITA'}
      </P>

      <Field label="¿Qué es?">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {APPOINTMENT_KINDS.map((k) => (
            <Choice key={k.kind} radio label={k.label} selected={a.kind === k.kind} onPress={() => set({ kind: k.kind })} />
          ))}
        </View>
      </Field>

      <Field label="Nombre" hint={`Opcional. Si lo dejas vacío dirá «${kindLabel(a.kind)}».`}>
        <TextInput value={a.title} onChangeText={(title) => set({ title })} placeholder={PLACEHOLDERS[a.kind] ?? 'Ej. Control anual'} placeholderTextColor="#8C93C4" accessibilityLabel="Nombre de la cita" style={input} />
      </Field>

      <Field label="Fecha">
        <Panel style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <DateBlock date={a.date} />
          <View style={{ flex: 1 }}>
            <T weight="black" size={20}>
              {capitalize(longDate(d))}
            </T>
            <T size={17} color={c.warnText}>
              {relativeDay(a.date, today)}
            </T>
          </View>
        </Panel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(
            [
              ['Hoy', 0],
              ['Mañana', 1],
              ['En 1 semana', 7],
              ['En 2 semanas', 14],
              ['En 1 mes', 30],
            ] as const
          ).map(([label, n]) => (
            <Choice key={label} radio label={label} selected={a.date === dateKey(addDays(today, n))} onPress={() => set({ date: dateKey(addDays(today, n)) })} />
          ))}
        </View>
        <Panel style={{ gap: 12 }}>
          <P size={11} color={c.muted}>
            O ESCRIBE LA FECHA
          </P>
          <NumberStepper label="Día" unit="día" value={d.getDate()} min={1} max={daysInMonth(d.getFullYear(), d.getMonth() + 1)} onChange={(v) => setDate(d.getFullYear(), d.getMonth() + 1, v)} />
          <NumberStepper label="Mes" unit="mes" value={d.getMonth() + 1} min={1} max={12} onChange={(v) => setDate(d.getFullYear(), v, d.getDate())} />
          <NumberStepper label="Año" unit="año" value={d.getFullYear()} min={today.getFullYear() - 1} max={today.getFullYear() + 5} onChange={(v) => setDate(v, d.getMonth() + 1, d.getDate())} />
        </Panel>
      </Field>

      <Field label="Hora">
        <TimeStepper label="Hora de la cita" value={a.time} onChange={(time) => set({ time })} />
      </Field>

      <Field label="Médico" hint="Opcional">
        <TextInput value={a.doctor} onChangeText={(doctor) => set({ doctor })} placeholder="Ej. Dra. Pérez (cardióloga)" placeholderTextColor="#8C93C4" accessibilityLabel="Médico" style={input} />
      </Field>

      <Field label="Lugar" hint="Opcional">
        <TextInput value={a.place} onChangeText={(place) => set({ place })} placeholder="Ej. Hospital General, consultorio 204" placeholderTextColor="#8C93C4" accessibilityLabel="Lugar" style={input} />
      </Field>

      <Field label="Preparación y notas" hint="Toca para agregar, o escribe lo que te indicaron">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {PREP.map((p) => (
            <Choice key={p} label={p} selected={notesList.includes(p)} onPress={() => togglePrep(p)} />
          ))}
        </View>
        <TextInput
          value={a.notes}
          onChangeText={(notes) => set({ notes })}
          placeholder="Ej. Llevar la orden del médico"
          placeholderTextColor="#8C93C4"
          accessibilityLabel="Preparación y notas"
          multiline
          style={[input, { height: undefined, minHeight: 100, paddingTop: 12, textAlignVertical: 'top' }]}
        />
      </Field>

      <Field label="Avisarme" hint="Puedes elegir varios">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {REMINDER_OPTIONS.map((r) => (
            <Choice
              key={r.minutes}
              label={r.label}
              icon="bell"
              selected={a.reminders.includes(r.minutes)}
              onPress={() => set({ reminders: a.reminders.includes(r.minutes) ? a.reminders.filter((x) => x !== r.minutes) : [...a.reminders, r.minutes] })}
            />
          ))}
        </View>
      </Field>
    </Screen>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <View>
        <T weight="black" size={20}>
          {label}
        </T>
        {hint ? (
          <T size={15} color={c.soft}>
            {hint}
          </T>
        ) : null}
      </View>
      {children}
    </View>
  );
}
