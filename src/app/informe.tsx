import { useMemo, useState } from 'react';
import { Platform, TextInput, View } from 'react-native';

import { showSnack } from '@/components/Snackbar';
import { useTheme } from '@/components/theme';
import { Btn, Choice, Header, Panel, Screen, T } from '@/components/ui';
import { useNow } from '@/components/useNow';
import { dateKey } from '@/lib/dates';
import { buildReport, percent, REPORT_PERIODS, reportHtml, todayText } from '@/lib/report';
import { sharePdf, shareText } from '@/lib/share';
import { actions, useData } from '@/state/store';

/** Informe en PDF para el médico y resumen de hoy para un familiar. */
export default function ReportScreen() {
  const data = useData();
  const now = useNow();
  const { c, fs, font } = useTheme();
  const [days, setDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const patient = data.settings.patientName ?? '';
  const report = useMemo(() => buildReport(data, days, now), [data, days, now]);
  const today = todayText(data, patient, now);
  const pct = percent(report);

  const sendPdf = async () => {
    setBusy(true);
    const date = new Date();
    const res = await sharePdf(reportHtml(buildReport(data, days, date), patient, date), `Informe-MedTime-${dateKey(date)}.pdf`);
    setBusy(false);
    if (res === 'failed') showSnack(Platform.OS === 'web' ? 'Permite las ventanas emergentes para ver el informe.' : 'No se pudo crear el informe. Inténtalo de nuevo.');
  };
  const sendToday = async () => {
    const res = await shareText(today);
    if (res === 'copied') showSnack('Resumen copiado. Pégalo en WhatsApp o en un mensaje.');
    if (res === 'failed') showSnack('No se pudo compartir el resumen.');
  };

  return (
    <Screen justify="flex-start" gap={22}>
      <Header title="INFORME" back="Volver" />

      <View style={{ gap: 10 }}>
        <T weight="black" size={20}>
          Nombre
        </T>
        <TextInput
          value={patient}
          onChangeText={(patientName) => actions.updateSettings({ patientName })}
          placeholder="Opcional. Ej. Rosa Pérez"
          placeholderTextColor={c.placeholder}
          accessibilityLabel="Nombre de quien toma las medicinas"
          autoCapitalize="words"
          style={{ height: 58, paddingHorizontal: 14, fontFamily: font.black, fontSize: fs(19), color: c.onField, backgroundColor: c.field, borderWidth: c.line(4), borderRadius: c.radius, borderColor: c.fieldEdge }}
        />
      </View>

      <View style={{ gap: 12 }}>
        <T weight="black" size={20}>
          Para el médico
        </T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {REPORT_PERIODS.map((p) => (
            <Choice key={p.days} radio label={p.label} selected={days === p.days} style={{ flex: 1 }} onPress={() => setDays(p.days)} />
          ))}
        </View>
        <Panel style={{ gap: 6 }}>
          <T weight="black" size={40} color={c.yellow}>
            {pct === null ? '—' : `${pct}%`}
          </T>
          <T weight="black" size={19}>
            {report.total ? `${report.taken} de ${report.total} tomas registradas` : 'Todavía no hay tomas en este periodo.'}
          </T>
          {report.total ? (
            <T size={17} color={c.soft}>
              {`${report.late} con retraso · ${report.skipped} omitidas · ${report.unlogged} sin registro`}
            </T>
          ) : null}
        </Panel>
        <Btn
          variant="yellow"
          icon="share"
          label={Platform.OS === 'web' ? 'Guardar o imprimir PDF' : 'Compartir PDF'}
          height={64}
          disabled={busy || !report.rows.length}
          onPress={sendPdf}
        />
      </View>

      <View style={{ gap: 12 }}>
        <T weight="black" size={20}>
          Para un familiar
        </T>
        <Panel>
          <T size={17}>{today}</T>
        </Panel>
        <Btn variant="green" icon="share" label="Enviar resumen de hoy" height={64} onPress={sendToday} />
      </View>

      <T size={15} color={c.soft}>
        Nada se envía solo: tú eliges a quién y cuándo compartirlo.
      </T>
    </Screen>
  );
}
