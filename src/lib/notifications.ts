import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { MAX_SCHEDULED, type PlannedGroup, planNotifications } from './plan';
import { daysOfStock, doseDescription } from './schedule';
import type { AppData } from './types';

/** Funciona en iPhone y Android. En web no hay alarmas programadas. */
export const ALARMS_SUPPORTED = true;

const CHANNEL_ID = 'tomas';
const CATEGORY_ID = 'toma';
const GROUP_CATEGORY_ID = 'tomas-juntas';
/** Android no tiene el límite de 64 de iOS, así que cubre más días. */
const MAX_NOTIFICATIONS = Platform.OS === 'android' ? 150 : MAX_SCHEDULED;
export const ACTION_TAKEN = 'tomada';
export const ACTION_SNOOZE = 'posponer';

export interface DoseNotificationData {
  /** Tomas que avisa: una o varias a la misma hora. */
  doseKeys?: string[];
  appointmentId?: string;
  kind: 'dose' | 'reopen' | 'test' | 'appointment' | 'refill';
}

let configured = false;

/** Configuración única: cómo se muestran, canal de Android y botones. */
export async function setupNotifications() {
  if (configured) return;
  configured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Tomas de medicamentos',
      description: 'Alarmas para tomar tus medicamentos a tiempo',
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 500, 300, 500, 300, 500],
      sound: 'default',
    });
  }

  await Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
    { identifier: ACTION_TAKEN, buttonTitle: 'Ya la tomé', options: { opensAppToForeground: true } },
    { identifier: ACTION_SNOOZE, buttonTitle: 'En 10 minutos', options: { opensAppToForeground: true } },
  ]);
  await Notifications.setNotificationCategoryAsync(GROUP_CATEGORY_ID, [
    { identifier: ACTION_TAKEN, buttonTitle: 'Ya las tomé todas', options: { opensAppToForeground: true } },
    { identifier: ACTION_SNOOZE, buttonTitle: 'En 10 minutos', options: { opensAppToForeground: true } },
  ]);
}

/** ¿Puede sonar a la hora exacta? Android 14 o posterior lo niega hasta que la persona lo permite. */
export async function canRingExactly(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  return (await Notifications.getExactAlarmPermissionsAsync()).granted;
}

/** Abre el ajuste de Android para permitir alarmas exactas. */
export async function requestExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
}

export async function getPermission(): Promise<'granted' | 'denied' | 'undetermined'> {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return 'granted';
  return p.canAskAgain ? 'undetermined' : 'denied';
}

export async function requestPermission(): Promise<boolean> {
  await setupNotifications();
  const p = await Notifications.requestPermissionsAsync();
  return p.granted;
}

let running: Promise<void> = Promise.resolve();

/** Vuelve a programar todas las alarmas a partir de los datos actuales. */
export function rescheduleAll(data: AppData) {
  // Encadenado para que dos reprogramaciones nunca se mezclen.
  running = running.then(() => doReschedule(data)).catch(() => {});
  return running;
}

async function doReschedule(data: AppData) {
  await setupNotifications();
  if ((await getPermission()) !== 'granted') return;
  await Notifications.cancelAllScheduledNotificationsAsync();

  const plan = planNotifications(data, new Date(), { max: MAX_NOTIFICATIONS });
  for (const g of plan.groups) await scheduleGroup(g, false);
  for (const g of plan.repeats) await scheduleGroup(g, true);

  for (const r of plan.appointments) {
    const payload: DoseNotificationData = { kind: 'appointment', appointmentId: r.appointment.id };
    await Notifications.scheduleNotificationAsync({
      content: { title: `Cita: ${r.title}`, body: r.body, data: { ...payload }, sound: 'default' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL_ID },
    });
  }

  if (plan.refill) {
    const { at, meds } = plan.refill;
    const payload: DoseNotificationData = { kind: 'refill' };
    await Notifications.scheduleNotificationAsync({
      content: {
        title: meds.length > 1 ? 'Hay medicinas por reponer' : `Repón ${meds[0].name}`,
        body: meds.map((m) => `${m.name}: te alcanza para ${daysOfStock(m) === 1 ? '1 día' : `${daysOfStock(m)} días`}`).join('\n'),
        data: { ...payload },
        sound: 'default',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL_ID },
    });
  }

  for (const date of plan.reopenAt) {
    const payload: DoseNotificationData = { kind: 'reopen' };
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Abre MedTime para renovar tus alarmas',
        body: 'Ábrela un momento. Si no, dejarás de recibir recordatorios.',
        data: { ...payload },
        sound: 'default',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL_ID },
    });
  }
}

async function scheduleGroup({ at, doses }: PlannedGroup, repeat: boolean) {
  const payload: DoseNotificationData = { kind: 'dose', doseKeys: doses.map((d) => d.key) };
  const many = doses.length > 1;
  const what = many ? `${doses.length} medicinas` : 'tu medicina';
  await Notifications.scheduleNotificationAsync({
    content: {
      title: repeat ? `Aún no registras ${what} · ${doses[0].time}` : `Hora de ${what} · ${doses[0].time}`,
      body: doses.map((d) => doseDescription(d.med)).join('\n'),
      data: { ...payload },
      categoryIdentifier: many ? GROUP_CATEGORY_ID : CATEGORY_ID,
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: at,
      channelId: CHANNEL_ID,
      delivery: 'alarmClock',
    },
  });
}

/** Alarma de prueba en unos segundos. */
export async function scheduleTest(seconds = 5) {
  await setupNotifications();
  const payload: DoseNotificationData = { kind: 'test' };
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Prueba de alarma',
      body: 'Así sonarán tus recordatorios.',
      data: { ...payload },
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      channelId: CHANNEL_ID,
    },
  });
}

export type ResponseHandler = (action: 'taken' | 'snooze' | 'open', data: DoseNotificationData) => void;

/** Escucha cuando la persona toca la notificación o uno de sus botones. */
export function listenToResponses(handler: ResponseHandler) {
  const handle = (r: Notifications.NotificationResponse) => {
    const data = r.notification.request.content.data as unknown as DoseNotificationData;
    if (!data?.kind) return;
    const action =
      r.actionIdentifier === ACTION_TAKEN ? 'taken' : r.actionIdentifier === ACTION_SNOOZE ? 'snooze' : 'open';
    handler(action, data);
  };

  // Respuesta que abrió la app estando cerrada.
  Notifications.getLastNotificationResponseAsync()
    .then((r) => {
      if (r) {
        handle(r);
        return Notifications.clearLastNotificationResponseAsync();
      }
    })
    .catch(() => {});

  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    handle(r);
    Notifications.clearLastNotificationResponseAsync().catch(() => {});
  });
  return () => sub.remove();
}
