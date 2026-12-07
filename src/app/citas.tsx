import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { DateBlock } from '@/components/DateBlock';
import { FadeIn } from '@/components/FadeIn';
import { PixelIcon, type PixelIconName } from '@/components/Pixel';
import { showSnack } from '@/components/Snackbar';
import { useTheme } from '@/components/theme';
import { Btn, Header, P, Panel, Screen, T } from '@/components/ui';
import { useNow } from '@/components/useNow';
import { appointmentTitle, kindLabel, pastAppointments, relativeDay, REMINDER_OPTIONS, upcomingAppointments } from '@/lib/appointments';
import type { Appointment } from '@/lib/types';
import { actions, useData } from '@/state/store';

export default function Appointments() {
  const data = useData();
  const now = useNow();
  const { c } = useTheme();
  const [showPast, setShowPast] = useState(false);
  const upcoming = upcomingAppointments(data.appointments ?? [], now);
  const past = pastAppointments(data.appointments ?? [], now);

  return (
    <Screen justify="flex-start">
      <Header title="MIS CITAS" />
      <Btn variant="green" pixel size={14} icon="plus" label="AGREGAR CITA" height={62} onPress={() => router.push('/cita/nueva')} />

      {upcoming.length === 0 ? (
        <Panel style={{ gap: 8 }}>
          <T weight="black" size={20}>
            No tienes citas próximas.
          </T>
          <T color={c.soft}>Agrega consultas, análisis, resonancias y otros estudios. Te avisamos antes y te recordamos la preparación.</T>
        </Panel>
      ) : (
        upcoming.map((a, i) => (
          <FadeIn key={a.id} index={i}>
            <ApptCard appt={a} now={now} />
          </FadeIn>
        ))
      )}

      {past.length ? (
        <>
          <Btn variant="dark" icon={showPast ? 'back' : 'next'} label={showPast ? 'Ocultar citas pasadas' : `Ver citas pasadas (${past.length})`} onPress={() => setShowPast((v) => !v)} />
          {showPast ? past.map((a) => <ApptCard key={a.id} appt={a} now={now} past />) : null}
        </>
      ) : null}
    </Screen>
  );
}

function Line({ icon, text }: { icon: PixelIconName; text: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
      <View style={{ paddingTop: 3 }}>
        <PixelIcon name={icon} color={c.muted} size={18} />
      </View>
      <T size={17} color={c.soft} style={{ flex: 1 }}>
        {text}
      </T>
    </View>
  );
}

function ApptCard({ appt, now, past }: { appt: Appointment; now: Date; past?: boolean }) {
  const { c } = useTheme();
  const [confirming, setConfirming] = useState(false);
  const rel = relativeDay(appt.date, now);
  const soon = !past && (rel === 'Hoy' || rel === 'Mañana');
  const reminders = REMINDER_OPTIONS.filter((r) => appt.reminders.includes(r.minutes)).map((r) => r.label);

  return (
    <Panel style={{ gap: 12 }} borderColor={soon ? c.yellow : undefined}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <DateBlock date={appt.date} past={past} />
        <View style={{ flex: 1, gap: 4 }}>
          <P size={10} color={c.muted}>
            {kindLabel(appt.kind).toUpperCase()}
          </P>
          <T weight="black" size={21} style={{ lineHeight: 25 }}>
            {appointmentTitle(appt)}
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <P size={15} color={c.yellow}>
              {appt.time}
            </P>
            <T weight="black" size={16} color={soon ? c.warnText : c.soft}>
              {rel}
            </T>
          </View>
        </View>
        {!past ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Editar ${appointmentTitle(appt)}`}
            onPress={() => router.push({ pathname: '/cita/[id]', params: { id: appt.id } })}
            style={({ pressed }) => ({
              width: 50,
              height: 50,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: c.bg,
              borderWidth: 3,
              borderColor: c.edge,
              boxShadow: pressed ? 'none' : '0px 4px 0px #000000',
              transform: [{ translateY: pressed ? 4 : 0 }],
            })}
          >
            <PixelIcon name="pencil" color={c.yellow} size={22} />
          </Pressable>
        ) : null}
      </View>
      {appt.doctor.trim() ? <Line icon="user" text={appt.doctor} /> : null}
      {appt.place.trim() ? <Line icon="pin" text={appt.place} /> : null}
      {appt.notes.trim() ? (
        <View style={{ flexDirection: 'row', gap: 10, padding: 10, backgroundColor: c.bg, borderWidth: 3, borderColor: c.yellow }}>
          <PixelIcon name="info" color={c.yellow} size={20} />
          <T weight="black" size={17} style={{ flex: 1 }}>
            {appt.notes}
          </T>
        </View>
      ) : null}
      {!past && reminders.length ? <Line icon="bell" text={`Aviso: ${reminders.join(' · ')}`} /> : null}
      {confirming ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn
            variant="red"
            icon="trash"
            label="Sí, eliminar"
            style={{ flex: 1 }}
            onPress={() => {
              actions.deleteAppointment(appt.id);
              showSnack('Cita eliminada', () => actions.saveAppointment(appt));
            }}
          />
          <Btn label="No" style={{ flex: 1 }} onPress={() => setConfirming(false)} />
        </View>
      ) : (
        <Btn variant="dark" icon="trash" label="Eliminar" height={48} onPress={() => setConfirming(true)} accessibilityLabel={`Eliminar ${appointmentTitle(appt)}`} />
      )}
    </Panel>
  );
}
