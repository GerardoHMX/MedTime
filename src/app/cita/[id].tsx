import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { TextInput, View } from 'react-native';

import { DateTimePicker } from '@/components/DateTimePicker';
import { showSnack } from '@/components/Snackbar';
import { useTheme } from '@/components/theme';
import { Back, Btn, Choice, P, Screen, T } from '@/components/ui';
import { APPOINTMENT_KINDS, DEFAULT_REMINDERS, kindLabel, REMINDER_OPTIONS } from '@/lib/appointments';
import { addDays, dateKey } from '@/lib/dates';
import type { Appointment } from '@/lib/types';
import { actions, useData } from '@/state/store';

/** Sugerencias de preparación que se agregan a las notas con un toque. */
const PREP = ['Ayuno de 8 horas', 'Llevar estudios anteriores', 'Llevar identificación', 'Llegar 15 min antes', 'Sin objetos de metal', 'Ir acompañado'];

const PLACEHOLDERS: Partial<Record<Appointment['kind'], string>> = {
  consulta: 'Ej. Cardiología',
  revision: 'Ej. Revisión de presión',
  laboratorio: 'Ej. Química sanguínea',
  otro: 'Ej. Dentista, vacuna o radiografía',
};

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
  const { c, fs, font, clara } = useTheme();
  const set = (patch: Partial<Appointment>) => setA((prev) => ({ ...prev, ...patch }));

  const input = {
    height: 58,
    paddingHorizontal: 14,
    fontFamily: font.black,
    fontSize: fs(19),
    color: c.onField,
    backgroundColor: c.field,
    borderWidth: c.line(4), borderRadius: c.radius,
    borderColor: c.fieldEdge,
  };

  const save = () => {
    // Por si el formulario se quedó abierto hasta el día siguiente.
    if (a.date < dateKey(new Date())) {
      showSnack('Esa fecha ya pasó. Elige hoy o un día después.');
      return;
    }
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
      <P size={clara ? 25 : 18} color={clara ? c.ink : c.yellow} accessibilityRole="header">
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
        <TextInput value={a.title} onChangeText={(title) => set({ title })} placeholder={PLACEHOLDERS[a.kind] ?? 'Ej. Control anual'} placeholderTextColor={c.placeholder} accessibilityLabel="Nombre de la cita" style={input} />
      </Field>

      <Field label="Fecha y hora">
        <DateTimePicker date={a.date} time={a.time} onChange={set} />
      </Field>

      <Field label="Médico" hint="Opcional">
        <TextInput value={a.doctor} onChangeText={(doctor) => set({ doctor })} placeholder="Ej. Dra. Pérez (cardióloga)" placeholderTextColor={c.placeholder} accessibilityLabel="Médico" style={input} />
      </Field>

      <Field label="Lugar" hint="Opcional">
        <TextInput value={a.place} onChangeText={(place) => set({ place })} placeholder="Ej. Hospital General, consultorio 204" placeholderTextColor={c.placeholder} accessibilityLabel="Lugar" style={input} />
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
          placeholderTextColor={c.placeholder}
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
