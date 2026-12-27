/** Formas en que un médico suele indicar la frecuencia. */
export type FrequencyMode =
  /** "Cada 8 horas": se calcula a partir de la primera toma. */
  | 'interval'
  /** "3 veces al día": horas específicas que elige la persona. */
  | 'times'
  /** "Solo si lo necesito": sin alarmas, se registra cada toma. */
  | 'asNeeded';

export type MedForm =
  | 'Tableta'
  | 'Cápsula'
  | 'Jarabe'
  | 'Gotas'
  | 'Inyección'
  | 'Inhalador'
  | 'Crema';

/** Lo que define a qué horas y qué días toca una medicina. */
export type ScheduleFields = Pick<
  Medication,
  'mode' | 'everyHours' | 'firstTime' | 'times' | 'weekdays' | 'startDate' | 'durationDays'
>;

/** Horario anterior, vigente hasta el día `until` (YYYY-MM-DD, sin incluirlo). */
export interface ScheduleRevision extends ScheduleFields {
  until: string;
}

export interface Medication {
  id: string;
  name: string;
  /** Texto libre, p. ej. "500 mg". */
  dose: string;
  /** Unidades por toma (tabletas, ml, gotas…). */
  perDose: number;
  form: MedForm;
  color: string;
  mode: FrequencyMode;
  /** Solo para mode = 'interval'. */
  everyHours: number;
  /** Solo para mode = 'interval'. Formato HH:MM. */
  firstTime: string;
  /** Solo para mode = 'times'. Formato HH:MM. */
  times: string[];
  /** Días de la semana (0 = domingo). Vacío = todos los días. */
  weekdays: number[];
  /** Fecha de inicio, YYYY-MM-DD en hora local. */
  startDate: string;
  /** Duración en días. 0 = tratamiento continuo. */
  durationDays: number;
  instructions: string[];
  /** Unidades disponibles. */
  stock: number;
  doctor: string;
  /** Foto de la caja o la pastilla (archivo en el teléfono o imagen en web). */
  photoUri?: string;
  /** Cuándo se agregó, YYYY-MM-DDTHH:MM. Las tomas anteriores no se piden ni cuentan. */
  createdAt?: string;
  /** Horarios anteriores, del más antiguo al más reciente. */
  history?: ScheduleRevision[];
}

/** Tipos de cita o estudio. */
export type AppointmentKind =
  | 'consulta'
  | 'revision'
  | 'laboratorio'
  | 'resonancia'
  | 'tomografia'
  | 'rayosx'
  | 'ultrasonido'
  | 'dental'
  | 'vacuna'
  | 'otro';

export interface Appointment {
  id: string;
  kind: AppointmentKind;
  /** Ej. "Resonancia de rodilla". Si está vacío se usa el nombre del tipo. */
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM */
  time: string;
  doctor: string;
  place: string;
  /** Preparación o notas (ayuno, llevar estudios previos…). */
  notes: string;
  /** Minutos antes para avisar (1440 = un día antes, 0 = a la hora). */
  reminders: number[];
}

/** Una toma concreta en un día concreto. */
export interface Dose {
  med: Medication;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM */
  time: string;
  key: string;
}

export type DoseLog = 'taken' | 'skipped';

export type DoseStatus =
  | 'taken'
  | 'skipped'
  /** Día anterior y no se registró. */
  | 'missed'
  /** Hoy, pasó más de una hora. */
  | 'late'
  /** Hoy, ya es la hora. */
  | 'due'
  | 'snoozed'
  | 'pending'
  | 'future';

export interface Settings {
  /** Diseño de la app. Sin elegir todavía: se pregunta al abrirla por primera vez. */
  style?: 'arcade' | 'clara' | 'oscura';
  largeText: boolean;
  /** Negro, blanco y amarillo para baja visión. */
  highContrast: boolean;
  /** Leer en voz alta al abrir una alarma. */
  autoVoice: boolean;
  /** Velocidad de la voz: 1 normal, 0.8 lenta. */
  voiceRate: number;
  /** Quién toma las medicinas, para el informe. */
  patientName?: string;
}

export interface AppData {
  version: 1;
  meds: Medication[];
  /** Medicinas eliminadas: solo para conservar su historial en el calendario. */
  archived?: Medication[];
  appointments: Appointment[];
  /** clave de toma -> registro */
  log: Record<string, DoseLog>;
  /** clave de toma -> cuándo se registró como tomada, YYYY-MM-DDTHH:MM */
  takenAt?: Record<string, string>;
  /** clave de toma -> cuándo vuelve a sonar, YYYY-MM-DDTHH:MM (antes solo HH:MM) */
  snoozed: Record<string, string>;
  /** Tomas "según necesidad": clave `${fecha}|${medId}` -> horas HH:MM */
  asNeeded: Record<string, string[]>;
  settings: Settings;
}
