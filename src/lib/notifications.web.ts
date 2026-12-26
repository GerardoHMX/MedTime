// En el navegador no se pueden programar alarmas confiables con la página cerrada.
// La versión web sirve para consultar y registrar; las alarmas viven en la app del teléfono.
import type { AppData } from './types';

export const ALARMS_SUPPORTED = false;
export const ACTION_TAKEN = 'tomada';
export const ACTION_SNOOZE = 'posponer';

export interface DoseNotificationData {
  doseKeys?: string[];
  appointmentId?: string;
  kind: 'dose' | 'reopen' | 'test' | 'appointment' | 'refill';
}

export type ResponseHandler = (action: 'taken' | 'snooze' | 'open', data: DoseNotificationData) => void;

export async function setupNotifications() {}
export async function getPermission(): Promise<'granted' | 'denied' | 'undetermined'> {
  return 'denied';
}
export async function requestPermission() {
  return false;
}
export async function canRingExactly() {
  return true;
}
export async function requestExactAlarms() {
  return true;
}
export async function rescheduleAll(_data: AppData) {}
export async function scheduleTest() {}
export function listenToResponses(_handler: ResponseHandler) {
  return () => {};
}
