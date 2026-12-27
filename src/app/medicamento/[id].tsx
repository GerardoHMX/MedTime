import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useMemo, useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';

import { DateField, TimeField } from '@/components/DateTimePicker';
import { FadeIn } from '@/components/FadeIn';
import { FORM_COLORS, FormIcon, instructionPixel, PixelIcon } from '@/components/Pixel';
import { showSnack } from '@/components/Snackbar';
import { NumberStepper } from '@/components/Stepper';
import { MED_COLORS, useTheme } from '@/components/theme';
import { Back, Btn, Choice, MedIcon, P, Panel, Screen, T, Tag } from '@/components/ui';
import { addDays, capitalize, dateKey, parseDateKey, shortDate, WEEKDAY_NAMES, WEEKDAY_SHORT } from '@/lib/dates';
import { deletePhoto, pickPhoto } from '@/lib/files';
import { ALARMS_SUPPORTED } from '@/lib/notifications';
import { normalizePerDose, ruleFor } from '@/lib/quantity';
import { amountLine, INTERVAL_OPTIONS, SUGGESTED_TIMES, timesInOrder, unitWord } from '@/lib/schedule';
import type { FrequencyMode, MedForm, Medication } from '@/lib/types';
import { actions, useData } from '@/state/store';

const FORMS: MedForm[] = ['Tableta', 'Cápsula', 'Jarabe', 'Gotas', 'Inyección', 'Inhalador', 'Crema'];
const MODES: { mode: FrequencyMode; label: string; hint: string }[] = [
  { mode: 'interval', label: 'Cada cierto número de horas', hint: 'Ej. «cada 8 horas»' },
  { mode: 'times', label: 'Ciertas veces al día', hint: 'Ej. «en el desayuno y la cena»' },
  { mode: 'asNeeded', label: 'Solo si lo necesito', hint: 'Sin alarmas, por ejemplo para el dolor' },
];
const INSTRUCTIONS = ['Con alimentos', 'En ayunas', 'Antes de dormir', 'Con mucha agua', 'No conducir', 'No tomar alcohol'];
const DURATIONS = [3, 5, 7, 10, 14, 30];
const COMMON = [
  'Paracetamol', 'Ibuprofeno', 'Amoxicilina', 'Omeprazol', 'Metformina', 'Losartán', 'Atorvastatina',
  'Levotiroxina', 'Loratadina', 'Naproxeno', 'Salbutamol', 'Insulina', 'Enalapril', 'Ácido fólico',
];
const ORDERED_WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];
const STEPS = ['¿QUÉ MEDICINA ES?', '¿CUÁNDO LA TOMAS?', '¿POR CUÁNTO TIEMPO?', 'ÚLTIMOS DETALLES'];
const stockUnit = (form: MedForm) =>
  ({ Tableta: 'tabletas', Cápsula: 'cápsulas', Jarabe: 'ml', Gotas: 'gotas', Inyección: 'inyecciones', Inhalador: 'inhalaciones', Crema: 'aplicaciones' })[form];
const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const newMed = (): Medication => ({
  id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
  name: '',
  dose: '',
  perDose: 1,
  form: 'Cápsula',
  color: FORM_COLORS.Cápsula,
  mode: 'interval',
  everyHours: 8,
  firstTime: '08:00',
  times: SUGGESTED_TIMES[2],
  weekdays: [],
  startDate: dateKey(new Date()),
  durationDays: 7,
  instructions: [],
  stock: 20,
  doctor: '',
});

export default function MedicineWizard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const existing = data.meds.find((m) => m.id === id);
  const [m, setM] = useState<Medication>(() => existing ?? newMed());
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [extraNote, setExtraNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { c, fs, font, clara } = useTheme();
  const set = (patch: Partial<Medication>) => {
    setError('');
    setM((prev) => ({ ...prev, ...patch }));
  };
  const rule = ruleFor(m.form);
  const start = parseDateKey(m.startDate);
  const last = step === STEPS.length - 1;

  const suggestions = useMemo(() => {
    const q = normalize(m.name.trim());
    if (q.length < 2) return [];
    return COMMON.filter((n) => normalize(n).startsWith(q) && normalize(n) !== q).slice(0, 3);
  }, [m.name]);

  const input = {
    height: 60,
    paddingHorizontal: 16,
    fontFamily: font.black,
    fontSize: fs(21),
    color: c.onField,
    backgroundColor: c.field,
    borderWidth: c.line(4), borderRadius: c.radius,
    borderColor: c.fieldEdge,
  };

  const go = (to: number) => {
    if (to > step && step === 0 && !m.name.trim()) return setError('Escribe el nombre de la medicina para continuar.');
    if (to > step && step === 1 && m.mode === 'times' && m.times.length === 0) return setError('Elige al menos una hora.');
    setError('');
    setStep(to);
  };

  const save = () => {
    const name = m.name.trim();
    if (!name) {
      setStep(0);
      return setError('Escribe el nombre de la medicina.');
    }
    const note = extraNote.trim();
    const med: Medication = {
      ...m,
      name: capitalize(name),
      dose: m.dose.trim(),
      doctor: m.doctor.trim(),
      perDose: normalizePerDose(m.form, m.perDose),
      instructions: note && !m.instructions.includes(note) ? [...m.instructions, note] : m.instructions,
    };
    if (existing?.photoUri && existing.photoUri !== med.photoUri) deletePhoto(existing.photoUri);
    actions.saveMed(med);
    showSnack(ALARMS_SUPPORTED && med.mode !== 'asNeeded' ? `${med.name} guardada. ¡Te avisaremos a tiempo!` : `${med.name} guardada`);
    if (router.canGoBack()) router.back();
    else router.replace('/medicinas');
  };

  const footer = (
    <View style={{ gap: 12 }}>
      {existing && !last ? <Btn variant="green" icon="check" label="Guardar cambios" onPress={save} /> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {step > 0 ? <Btn label="Atrás" icon="back" height={62} onPress={() => go(step - 1)} /> : null}
        <Btn
          variant={last ? 'green' : clara && existing ? 'panel' : 'yellow'}
          pixel
          size={16}
          height={62}
          label={last ? 'GUARDAR' : 'SIGUIENTE'}
          icon={last ? 'check' : step === 0 ? 'next' : undefined}
          style={{ flex: 1 }}
          onPress={() => (last ? save() : go(step + 1))}
        />
      </View>
    </View>
  );

  return (
    <Screen justify="flex-start" gap={18} footer={footer}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Back label="Cancelar" />
        <View accessible accessibilityLabel={`Paso ${step + 1} de ${STEPS.length}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <P size={10} color={c.muted}>{`PASO ${step + 1}/${STEPS.length}`}</P>
          {STEPS.map((s, i) => (
            <Pressable
              key={s}
              accessibilityLabel={`Ir al paso ${i + 1}`}
              onPress={() => (existing || i < step ? go(i) : undefined)}
              hitSlop={6}
              style={{ width: 18, height: 14, backgroundColor: i <= step ? c.yellow : c.panel2, borderWidth: c.line(2), borderRadius: c.radius, borderColor: c.edge }}
            />
          ))}
        </View>
      </View>

      {/* Vista previa de la medicina */}
      <Panel style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <MedIcon form={m.form} color={m.color} photoUri={m.photoUri} size={76} />
        <View style={{ flex: 1, gap: 2 }}>
          <P size={10} color={c.muted}>
            TU MEDICINA
          </P>
          <T weight="black" size={25} style={{ lineHeight: 29 }}>
            {m.name.trim() ? capitalize(m.name.trim()) : 'Tu medicina'}
          </T>
          <T weight="black" size={18} color={c.soft}>
            {amountLine(m)}
          </T>
        </View>
      </Panel>

      <FadeIn key={step} style={{ gap: 22 }}>
        <P size={17} color={c.yellow} accessibilityRole="header">
          {STEPS[step]}
        </P>

        {step === 0 ? (
          <>
            <Field label="Nombre">
              <TextInput value={m.name} onChangeText={(name) => set({ name })} placeholder="Ej. Amoxicilina" placeholderTextColor={c.placeholder} accessibilityLabel="Nombre de la medicina" autoCapitalize="words" style={input} />
              {suggestions.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {suggestions.map((s) => (
                    <Choice key={s} label={s} icon="plus" selected={false} onPress={() => set({ name: s })} />
                  ))}
                </View>
              ) : null}
            </Field>
            <Field label="Dosis" hint="Como dice la caja o la receta">
              <TextInput value={m.dose} onChangeText={(dose) => set({ dose })} placeholder="Ej. 500 mg" placeholderTextColor={c.placeholder} accessibilityLabel="Dosis" style={input} />
            </Field>
            <Field label="¿Cómo es?">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {FORMS.map((f) => (
                  <Choice
                    key={f}
                    radio
                    label={f}
                    selected={m.form === f}
                    height={92}
                    style={{ width: '22.5%', minWidth: 76, flexGrow: 1, paddingHorizontal: 2 }}
                    art={<FormIcon form={f} color={FORM_COLORS[f]} size={42} />}
                    onPress={() => set({ form: f, color: FORM_COLORS[f], perDose: normalizePerDose(f, m.perDose) })}
                  />
                ))}
              </View>
            </Field>
            <Field label="Color" hint="Para reconocerla de un vistazo">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {MED_COLORS.map((col) => (
                  <Pressable
                    key={col.hex}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: m.color === col.hex }}
                    accessibilityLabel={col.name}
                    onPress={() => set({ color: col.hex })}
                    style={{ width: 44, height: 44, backgroundColor: col.hex, borderWidth: c.line(3), borderRadius: c.radius, borderColor: '#000', outlineWidth: m.color === col.hex ? 4 : 0, outlineColor: c.yellow, outlineStyle: 'solid', outlineOffset: 3 }}
                  />
                ))}
              </View>
            </Field>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <View style={{ gap: 10 }}>
              {MODES.map((x) => (
                <Pressable
                  key={x.mode}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: m.mode === x.mode }}
                  accessibilityLabel={`${x.label}. ${x.hint}`}
                  onPress={() => set({ mode: x.mode })}
                  style={({ pressed }) => ({
                    padding: 14,
                    gap: 2,
                    backgroundColor: m.mode === x.mode ? c.selected : c.panel,
                    borderWidth: c.line(3), borderRadius: c.radius,
                    borderColor: c.edge,
                    outlineWidth: m.mode === x.mode ? 4 : 0,
                    outlineColor: c.yellow,
                    outlineStyle: 'solid',
                    ...c.sink(pressed, 4),
                  })}
                >
                  <T weight="black" size={19} color={m.mode === x.mode ? c.yellow : c.ink}>
                    {x.label}
                  </T>
                  <T size={15} color={c.soft}>
                    {x.hint}
                  </T>
                </Pressable>
              ))}
            </View>
            {m.mode === 'interval' ? (
              <>
                <Field label="¿Cada cuántas horas?">
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {INTERVAL_OPTIONS.map((h) => (
                      <Choice key={h} radio label={`${h} horas`} selected={m.everyHours === h} onPress={() => set({ everyHours: h })} />
                    ))}
                  </View>
                </Field>
                <Field label="Primera toma del día">
                  <TimeField label="Empieza a las" value={m.firstTime} onChange={(firstTime) => set({ firstTime })} />
                </Field>
              </>
            ) : null}
            {m.mode === 'times' ? (
              <Field label="¿Cuántas veces al día?">
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <Choice key={n} radio label={n === 1 ? '1 vez' : `${n} veces`} selected={m.times.length === n} onPress={() => set({ times: SUGGESTED_TIMES[n] })} />
                  ))}
                </View>
                {m.times.map((t, i) => (
                  <TimeField key={i} label={`Toma ${i + 1}`} value={t} onChange={(v) => set({ times: m.times.map((x, j) => (j === i ? v : x)) })} />
                ))}
              </Field>
            ) : null}
            {m.mode !== 'asNeeded' ? (
              <Field label="¿Qué días?" hint="Sin marcar = todos los días">
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {ORDERED_WEEKDAYS.map((d) => (
                    <Choice
                      key={d}
                      label={WEEKDAY_SHORT[d]}
                      selected={m.weekdays.includes(d)}
                      style={{ width: 48 }}
                      onPress={() => set({ weekdays: m.weekdays.includes(d) ? m.weekdays.filter((x) => x !== d) : [...m.weekdays, d] })}
                    />
                  ))}
                </View>
              </Field>
            ) : null}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Field label="Empieza">
              <DateField value={m.startDate} onChange={(startDate) => set({ startDate })} />
            </Field>
            <Field label="Duración">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {DURATIONS.map((d) => (
                  <Choice key={d} radio label={`${d} días`} selected={m.durationDays === d} onPress={() => set({ durationDays: d })} />
                ))}
                <Choice radio label="Continuo" selected={m.durationDays === 0} onPress={() => set({ durationDays: m.durationDays === 0 ? 7 : 0 })} />
              </View>
              {m.durationDays > 0 ? (
                <NumberStepper label="Días de tratamiento" value={m.durationDays} min={1} max={365} unit="días" onChange={(durationDays) => set({ durationDays })} />
              ) : (
                <T color={c.soft}>Sin fecha de fin, por ejemplo para la presión o la diabetes.</T>
              )}
            </Field>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Field label="¿Cuánto tomas cada vez?" hint={rule.hint}>
              <NumberStepper label="Cantidad por toma" value={m.perDose} min={rule.min} max={100} step={rule.step} halves={rule.halves} unit={unitWord(m)} onChange={(perDose) => set({ perDose })} />
            </Field>
            <Field label="Indicaciones del médico">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {INSTRUCTIONS.map((n) => (
                  <Choice
                    key={n}
                    label={n}
                    icon={instructionPixel(n)}
                    selected={m.instructions.includes(n)}
                    onPress={() => set({ instructions: m.instructions.includes(n) ? m.instructions.filter((x) => x !== n) : [...m.instructions, n] })}
                  />
                ))}
                {m.instructions
                  .filter((n) => !INSTRUCTIONS.includes(n))
                  .map((n) => (
                    <Choice key={n} label={n} icon="cross" selected onPress={() => set({ instructions: m.instructions.filter((x) => x !== n) })} />
                  ))}
              </View>
              <TextInput value={extraNote} onChangeText={setExtraNote} placeholder="Otra indicación (opcional)" placeholderTextColor={c.placeholder} accessibilityLabel="Otra indicación" style={input} />
            </Field>
            <Field label="Foto de la caja" hint="Opcional. Ayuda a no confundir medicinas parecidas.">
              <PhotoPicker medId={m.id} uri={m.photoUri} onChange={(photoUri) => set({ photoUri })} />
            </Field>
            <Field label="¿Cuántas tienes en casa?" hint="Te avisamos cuando queden pocas">
              <NumberStepper label="Reserva" value={m.stock} max={9999} step={m.form === 'Jarabe' ? 5 : 1} halves={rule.halves} unit={stockUnit(m.form)} onChange={(stock) => set({ stock })} />
            </Field>
            <Field label="Médico que la recetó" hint="Opcional">
              <TextInput value={m.doctor} onChangeText={(doctor) => set({ doctor })} placeholder="Ej. Dra. Pérez" placeholderTextColor={c.placeholder} accessibilityLabel="Médico que la recetó" style={input} />
            </Field>
            <Summary med={m} start={start} />
            {existing ? (
              confirmDelete ? (
                <Panel style={{ gap: 10 }} borderColor={c.red}>
                  <T weight="black" size={19}>
                    ¿Eliminar {existing.name}? Sus alarmas dejarán de sonar.
                  </T>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Btn
                      variant="red"
                      icon="trash"
                      label="Sí, eliminar"
                      style={{ flex: 1 }}
                      onPress={() => {
                        actions.deleteMed(existing.id);
                        showSnack(`${existing.name} eliminada`, () => actions.restoreMed(existing));
                        if (router.canGoBack()) router.back();
                        else router.replace('/medicinas');
                      }}
                    />
                    <Btn label="No" style={{ flex: 1 }} onPress={() => setConfirmDelete(false)} />
                  </View>
                </Panel>
              ) : (
                <Btn variant="dark" icon="trash" label="Eliminar medicina" onPress={() => setConfirmDelete(true)} />
              )
            ) : null}
          </>
        ) : null}

        {error ? (
          <View accessibilityLiveRegion="assertive" style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, backgroundColor: c.red, borderWidth: c.line(3), borderRadius: c.radius, borderColor: c.edge }}>
            <PixelIcon name="info" color={c.onRed} size={22} />
            <T weight="black" color={c.onRed} style={{ flex: 1 }}>
              {error}
            </T>
          </View>
        ) : null}
      </FadeIn>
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

/** Resumen final: así sonarán las alarmas. */
function Summary({ med, start }: { med: Medication; start: Date }) {
  const { c } = useTheme();
  const times = timesInOrder(med);
  return (
    <Panel style={{ gap: 10 }} borderColor={c.yellow}>
      <P size={12} color={c.yellow}>
        ASÍ QUEDARÁ
      </P>
      {med.mode === 'asNeeded' ? (
        <T size={18}>Sin alarmas: registrarás cada toma cuando la necesites.</T>
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {times.map((t) => (
              <Tag key={t} text={t} color={c.yellow} />
            ))}
          </View>
          <T size={18}>
            {med.weekdays.length ? `Solo ${[...med.weekdays].sort().map((d) => WEEKDAY_NAMES[d]).join(', ')}` : 'Todos los días'}
            {med.durationDays > 0
              ? `, durante ${med.durationDays} ${med.durationDays === 1 ? 'día' : 'días'} (del ${shortDate(start)} al ${shortDate(addDays(start, med.durationDays - 1))}).`
              : ', de forma continua.'}
          </T>
        </>
      )}
    </Panel>
  );
}

/** Tomar o elegir la foto de la caja, con vista previa. */
function PhotoPicker({ medId, uri, onChange }: { medId: string; uri?: string; onChange: (uri: string | undefined) => void }) {
  const { c } = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pick = async (source: 'camera' | 'library') => {
    setError('');
    setBusy(true);
    try {
      const res = await pickPhoto(source, medId);
      if (res && 'uri' in res) onChange(res.uri);
      else if (res && 'error' in res) setError(res.error);
    } catch {
      setError('No se pudo obtener la foto.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: 10 }}>
      {uri ? (
        <Image source={{ uri }} accessibilityLabel="Foto de la caja" style={{ width: '100%', maxWidth: 360, aspectRatio: 4 / 3, borderWidth: c.line(4), borderRadius: c.radius, borderColor: c.edge, backgroundColor: c.panel }} />
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn icon="camera" label={uri ? 'Otra foto' : 'Tomar foto'} style={{ flex: 1 }} onPress={() => pick('camera')} disabled={busy} />
        <Btn icon="image" label="Galería" style={{ flex: 1 }} onPress={() => pick('library')} disabled={busy} />
      </View>
      {uri ? <Btn variant="dark" icon="trash" label="Quitar foto" onPress={() => onChange(undefined)} /> : null}
      {error ? (
        <T size={15} color={c.badText}>
          {error}
        </T>
      ) : null}
    </View>
  );
}
