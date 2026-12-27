import { type ReactNode, useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { InstallCard, ShareAppButton } from '@/components/InstallCard';
import { PixelIcon } from '@/components/Pixel';
import { showSnack } from '@/components/Snackbar';
import { StyleCards } from '@/components/StyleCards';
import { useTheme } from '@/components/theme';
import { Btn, Header, P, Panel, Screen, T, Toggle } from '@/components/ui';
import { WEB_URL } from '@/lib/config';
import { ALARMS_SUPPORTED, requestPermission, scheduleTest } from '@/lib/notifications';
import { speak } from '@/lib/voice';
import { applyBackup, createBackup, pickBackup, type PickedBackup } from '@/state/backup';
import { actions, useData } from '@/state/store';

function Group({ title, children }: { title: string; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <P size={11} color={c.muted} accessibilityRole="header">
        {title}
      </P>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const { settings } = useData();
  const { c } = useTheme();

  return (
    <Screen justify="flex-start" gap={22}>
      <Header title="AJUSTES" />

      <Group title="DISEÑO">
        <StyleCards selected={settings.style ?? 'arcade'} />
      </Group>

      <Group title="VER MEJOR">
        <Toggle label="Letra grande" hint="Agranda todos los textos" value={settings.largeText} onChange={(v) => actions.updateSettings({ largeText: v })} />
        <Toggle label="Alto contraste" hint="Negro, blanco y amarillo" value={settings.highContrast} onChange={(v) => actions.updateSettings({ highContrast: v })} />
      </Group>

      <Group title="VOZ">
        <Toggle label="Leer en voz alta" hint="La alarma dice qué tomar" value={settings.autoVoice} onChange={(v) => actions.updateSettings({ autoVoice: v })} />
        <Toggle label="Voz más lenta" hint="Para entender mejor" value={settings.voiceRate < 1} onChange={(v) => actions.updateSettings({ voiceRate: v ? 0.8 : 1 })} />
        <Btn icon="speaker" label="Probar la voz" onPress={() => speak('Hola. Así te recordaré tus medicinas.', settings.voiceRate)} />
      </Group>

      <Group title="ALARMAS">
        {ALARMS_SUPPORTED ? (
          <>
            <Btn
              variant="yellow"
              icon="bell"
              label="Probar alarma en 5 segundos"
              onPress={async () => {
                if (!(await requestPermission())) {
                  showSnack('Activa las notificaciones en los ajustes del teléfono.');
                  return;
                }
                await scheduleTest(5);
                showSnack('Bloquea el teléfono y espera 5 segundos.');
              }}
            />
            <T size={16} color={c.soft}>
              {Platform.OS === 'android'
                ? 'Si se oye bajito, sube el volumen de «Alarma» en los ajustes de sonido. Es distinto al de llamadas y notificaciones.'
                : 'Si no se oye, quita el modo silencio y sube el volumen del timbre. En silencio el iPhone solo vibra y muestra el aviso.'}
            </T>
            <T size={16} color={c.soft}>
              Puedes cerrar la app: las alarmas suenan igual, sin internet y con el teléfono bloqueado. Además queda un aviso en la pantalla, que se repite a los 10 y 20 minutos.
            </T>
          </>
        ) : (
          <Panel style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <PixelIcon name="info" color={c.yellow} size={22} />
            <T style={{ flex: 1 }}>En el navegador no suenan las alarmas. Usa la app en tu teléfono para recibirlas.</T>
          </Panel>
        )}
      </Group>

      <Group title="TUS DATOS">
        <BackupSection />
      </Group>

      <Group title="INSTALAR Y COMPARTIR">
        <InstallCard />
        <ShareAppButton />
      </Group>

      <T size={15} color={c.soft}>
        Tus datos se guardan solo en este dispositivo. Esta app no sustituye las indicaciones de tu médico.
      </T>

      <Btn label="Aviso legal y privacidad" onPress={() => Linking.openURL(`${WEB_URL}conoce/legal/`).catch(() => {})} />
    </Screen>
  );
}

/** Guardar o recuperar un respaldo, con confirmación antes de reemplazar nada. */
function BackupSection() {
  const { c } = useTheme();
  const data = useData();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [pending, setPending] = useState<PickedBackup | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 10 }}>
      <T size={16} color={c.soft}>
        Guarda una copia de tus medicinas, citas, historial y fotos. Si cambias de teléfono, ábrela aquí para recuperar todo.
      </T>
      <Btn
        variant="yellow"
        icon="upload"
        label="Guardar un respaldo"
        disabled={busy}
        onPress={() =>
          run(async () => {
            const r = await createBackup();
            setMessage({ text: r.message, error: !r.ok });
          })
        }
      />
      <Btn
        icon="download"
        label="Recuperar un respaldo"
        disabled={busy}
        onPress={() =>
          run(async () => {
            const r = await pickBackup();
            if (!r) return;
            if (r.error) setMessage({ text: r.error, error: true });
            else if (r.picked) setPending(r.picked);
          })
        }
      />
      {pending ? (
        <Panel style={{ gap: 10 }} borderColor={c.red}>
          <T weight="black" size={19}>
            ¿Reemplazar tus datos actuales?
          </T>
          <P size={11} color={c.yellow}>
            {`${pending.meds} MEDICINAS · ${pending.appointments} CITAS`}
          </P>
          <T size={16} color={c.soft}>
            {`Respaldo${pending.date ? ` del ${pending.date}` : ''}. Ahora tienes ${data.meds.length} medicinas y ${(data.appointments ?? []).length} citas; se reemplazarán y no se puede deshacer.`}
          </T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn
              variant="red"
              icon="check"
              label="Sí, recuperar"
              style={{ flex: 1 }}
              disabled={busy}
              onPress={() =>
                run(async () => {
                  await applyBackup(pending.backup);
                  setPending(null);
                  setMessage({ text: 'Listo. Tus datos se recuperaron y las alarmas se reprogramaron.' });
                })
              }
            />
            <Btn label="Cancelar" style={{ flex: 1 }} onPress={() => setPending(null)} />
          </View>
        </Panel>
      ) : null}
      {message ? (
        <T weight="black" size={16} color={message.error ? c.badText : c.okText} accessibilityLiveRegion="polite">
          {message.text}
        </T>
      ) : null}
    </View>
  );
}
