import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { planNotifications } from './plan';
import { doseDescription } from './schedule';
import type { AppData } from './types';

/** Funciona en iPhone y Android. En web no hay alarmas programadas. */
export const ALARMS_SUPPORTED = true;

const CHANNEL_ID = 'tomas';
const CATEGORY_ID = 'toma';
export const ACTION_TAKEN = 'tomada';
export const ACTION_SNOOZE = 'posponer';

export interface DoseNotificationData {
  doseKey?: string;
  appointmentId?: string;
  kind: 'dose' | 'reopen' | 'test' | 'appointment';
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

  const plan = planNotifications(data, new Date());
  for (const { dose, at } of plan.doses) {
    const payload: DoseNotificationData = { kind: 'dose', doseKey: dose.key };
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Hora de tu medicina · ${dose.time}`,
        body: doseDescription(dose.med),
        data: { ...payload },
        categoryIdentifier: CATEGORY_ID,
        sound: 'default',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL_ID },
    });
  }

  for (const r of plan.appointments) {
    const payload: DoseNotificationData = { kind: 'appointment', appointmentId: r.appointment.id };
    await Notifications.scheduleNotificationAsync({
      content: { title: `Cita: ${r.title}`, body: r.body, data: { ...payload }, sound: 'default' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL_ID },
    });
  }

  if (plan.reopenReminderAt) {
    const payload: DoseNotificationData = { kind: 'reopen' };
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Abre Mis medicinas',
        body: 'Ábrela un momento para seguir recibiendo tus recordatorios.',
        data: { ...payload },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: plan.reopenReminderAt,
        channelId: CHANNEL_ID,
      },
    });
  }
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
