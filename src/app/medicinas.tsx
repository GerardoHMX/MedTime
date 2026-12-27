import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { FadeIn } from '@/components/FadeIn';
import { PixelIcon } from '@/components/Pixel';
import { showSnack } from '@/components/Snackbar';
import { useTheme } from '@/components/theme';
import { Back, Btn, MedIcon, P, Panel, Screen, SegBar, T, Tag } from '@/components/ui';
import { useNow } from '@/components/useNow';
import { dateKey, daysBetween, parseDateKey } from '@/lib/dates';
import { amountLine, daysLeft, daysOfStock, needsRefill, stockText, timesInOrder } from '@/lib/schedule';
import type { Medication } from '@/lib/types';
import { actions, useData } from '@/state/store';

export default function Medicines() {
  const data = useData();
  const now = useNow();
  const { c, clara } = useTheme();

  return (
    <Screen justify="flex-start">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Back label="Inicio" />
        <P size={11} color={c.muted}>
          {`${data.meds.length} ${data.meds.length === 1 ? 'MEDICINA' : 'MEDICINAS'}`}
        </P>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <P size={clara ? 23 : 19} color={clara ? c.ink : c.yellow} accessibilityRole="header" style={{ flexShrink: 1 }}>
          {'MIS\nMEDICINAS'}
        </P>
        <Btn variant="yellow" pixel size={13} icon="plus" label="AGREGAR" onPress={() => router.push('/medicamento/nuevo')} />
      </View>

      {data.meds.length === 0 ? (
        <Panel style={{ gap: 8 }}>
          <T weight="black" size={20}>
            Aún no tienes medicinas.
          </T>
          <T color={c.soft}>Toca «Agregar» y sigue los pasos: nombre, horario y cuánto tiempo.</T>
        </Panel>
      ) : (
        data.meds.map((m, i) => (
          <FadeIn key={m.id} index={i}>
            <MedCard med={m} now={now} takenToday={(data.asNeeded[`${dateKey(now)}|${m.id}`] ?? []).length} />
          </FadeIn>
        ))
      )}
    </Screen>
  );
}

function MedCard({ med, now, takenToday }: { med: Medication; now: Date; takenToday: number }) {
  const { c } = useTheme();
  const low = needsRefill(med, now);
  const days = daysOfStock(med);
  const left = daysLeft(med, now);
  const dayNum = Math.max(1, Math.min(med.durationDays, daysBetween(parseDateKey(med.startDate), now) + 1));
  const level =
    med.mode === 'asNeeded' ? 'SI LO NECESITO' : left === null ? 'CONTINUO' : left > 0 ? `DÍA ${dayNum}/${med.durationDays}` : 'TERMINADO';
  const reserve = days === null ? `${stockText(med)} disponibles` : low ? `¡Quedan ${days} días! Hay que reponer.` : `Alcanza para ${days} días`;

  return (
    <Panel style={{ gap: 12, minHeight: 200, justifyContent: 'space-between' }} borderColor={low ? c.red : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <MedIcon form={med.form} color={med.color} photoUri={med.photoUri} size={58} />
        <View style={{ flex: 1, gap: 2 }}>
          <T weight="black" size={24} style={{ lineHeight: 28 }}>
            {med.name}
          </T>
          <T weight="black" size={18} color={c.soft}>
            {amountLine(med)}
          </T>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Editar ${med.name}`}
          onPress={() => router.push({ pathname: '/medicamento/[id]', params: { id: med.id } })}
          style={({ pressed }) => ({
            width: 50,
            height: 50,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: c.bg,
            borderWidth: c.line(3), borderRadius: c.radius,
            borderColor: c.edge,
            ...c.sink(pressed, 4),
          })}
        >
          <PixelIcon name="pencil" color={c.yellow} size={22} />
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        {med.mode === 'interval' ? (
          <P size={11} color={c.muted}>
            {`C/${med.everyHours}H`}
          </P>
        ) : null}
        {timesInOrder(med).map((t) => (
          <Tag key={t} text={t} />
        ))}
        <P size={11} color={c.muted}>
          {level}
        </P>
      </View>

      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <P size={10} color={c.muted}>
            RESERVA
          </P>
          <SegBar value={days === null ? 1 : days / 30} color={low ? c.red : c.green} label={`Reserva: ${reserve}`} />
        </View>
        <T weight="black" size={17} color={low ? c.badText : c.okText}>
          {reserve}
        </T>
      </View>

      {med.mode === 'asNeeded' ? (
        <Btn
          variant="green"
          icon="check"
          label={takenToday ? `Tomé una (${takenToday} hoy)` : 'Tomé una'}
          onPress={() => {
            actions.logAsNeeded(med.id);
            showSnack(`${med.name} registrada`, () => actions.undoAsNeeded(med.id));
          }}
        />
      ) : null}
    </Panel>
  );
}
