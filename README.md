# MedTime

![MedTime: app para recordar tomar tus medicinas a tiempo, con diseño arcade](docs/portada.png)

**MedTime** te recuerda tomar tus medicamentos a tiempo. Tiene tres diseños: **Clara**, con fondo blanco y letra fácil de leer; **Oscura**, igual que Clara con fondo oscuro; y **Arcade**, un videojuego retro de cápsulas con puntos y racha. Se elige al abrirla por primera vez y se cambia en Ajustes. Funciona en **iPhone, Android y web** con un solo código.

**▶ Úsala ahora desde el navegador:** https://gerardohmx.github.io/MedTime/

**Página de presentación:** https://gerardohmx.github.io/MedTime/conoce/ (código en `public/conoce/`)

> Esta app no sustituye las indicaciones de un médico.

---

## Objetivo

Que cualquier persona, sin importar su edad o su experiencia con el celular, tome sus medicinas **a la hora correcta, en la cantidad correcta y de la forma indicada** (con alimentos, en ayunas…). Para lograrlo:

- **Solo lo necesario en pantalla.** Al abrir la app ves qué toca y un botón enorme para registrarlo. Todo lo demás está en pantallas aparte.
- **Avisos que no se pasan por alto.** Las alarmas suenan aunque la app esté cerrada y no haya internet, **se repiten a los 10 y 20 minutos** si no registras la toma, usan el **volumen de «Alarma»** en Android y pueden **leerse en voz alta**.
- **Motivación, como en un juego.** Puntos por cada toma, racha de días seguidos y un frasco que se llena durante el día.
- **Accesible.** Letra grande, modo de alto contraste, botones grandes y compatibilidad con lectores de pantalla.
- **Gratis y privada.** Tus datos se guardan solo en tu dispositivo; no hay cuentas ni servidores.

---

## Cómo funciona

### 1. Agrega tus medicinas
Un asistente de 4 pasos te guía. Puedes escribir la receta tal como te la dio el médico:

| Paso | Qué eliges |
|---|---|
| **¿Qué medicina es?** | Nombre, dosis (500 mg), presentación (tableta, cápsula, jarabe, gotas, inyección, inhalador, crema) y color |
| **¿Cuándo la tomas?** | «Cada 8 horas», «3 veces al día» o «solo si lo necesito», y qué días de la semana |
| **¿Por cuánto tiempo?** | Fecha de inicio y duración («7 días») o tratamiento continuo |
| **Últimos detalles** | Cantidad por toma, indicaciones, **foto de la caja**, cuántas tienes en casa y médico |

Las cantidades siguen la presentación:
- **Tabletas:** se pueden partir a la mitad («½ tableta»).
- **Jarabe:** se mide en ml («2.5 ml»).
- **Cápsulas, gotas e inhalaciones:** solo números enteros.

### 2. Recibe la alarma
A la hora exacta suena una notificación con los botones **«Ya la tomé»** y **«En 10 minutos»**. Al tocarla se abre la **alarma a pantalla completa**: hora, medicina, dosis, indicación, foto de la caja y lectura en voz alta.

Si varias medicinas tocan a la misma hora, llega un solo aviso y la alarma te las muestra una por una.

> **Android 14 o posterior:** toca **«Permitir alarmas a la hora exacta»** en Inicio; sin ese permiso pueden llegar tarde.
>
> **Abre la app de vez en cuando:** el teléfono guarda un número limitado de alarmas. MedTime te avisa antes de que se terminen.

### 3. Registra la toma
En **Inicio** tocas **¡TOMAR!**: la cápsula cae al frasco y ganas +100 puntos. Si se te pasó, la toma aparece en rojo como **«¡TE FALTA!»**.

### 4. Revisa cómo vas
**Mi calendario** muestra cada día de la semana o del mes con un color:
- **Verde ✓:** completo.
- **Amarillo ½:** parcial.
- **Rojo ✗:** sin tomar.

En la vista de mes, al tocar un día ves qué tomas se cumplieron y a qué hora las registraste.

### Además
- **Informe para el médico:** en el calendario, un PDF de 7 días, 30 días o 3 meses con tus medicinas, el cumplimiento y las tomas que faltaron. También puedes enviar el resumen de hoy a un familiar por WhatsApp. Nada se envía solo.
- **Citas y estudios:** consultas, análisis, resonancias…, con preparación («ayuno de 8 horas») y avisos 1 día o 2 horas antes.
- **Reserva:** la app descuenta cada toma y avisa cuando hay que **reponer** (al quedar 5, 2 y 1 días).
- **Respaldo:** guarda todo (incluidas las fotos) en un archivo para recuperarlo en otro teléfono.
- **Instalable desde un enlace** (versión web), con botón «Instalar en este dispositivo».

---

## Pantallas

| Inicio | Alarma | Mis medicinas | Agregar |
|---|---|---|---|
| ![Inicio](docs/capturas/inicio.png) | ![Alarma](docs/capturas/alarma.png) | ![Mis medicinas](docs/capturas/medicinas.png) | ![Agregar medicina](docs/capturas/agregar.png) |

| Calendario | Citas | Ajustes | Alto contraste |
|---|---|---|---|
| ![Calendario](docs/capturas/calendario.png) | ![Citas](docs/capturas/citas.png) | ![Ajustes](docs/capturas/ajustes.png) | ![Alto contraste](docs/capturas/alto-contraste.png) |

<sub>Capturas de la versión web con datos de ejemplo.</sub>

---

## Instalarla en tu teléfono desde la web

Abre **https://gerardohmx.github.io/MedTime/** en el teléfono:

- **Android (Chrome):** entra a **Ajustes → Instalar y compartir → Instalar en este dispositivo**, o abre el menú ⋮ y elige **«Instalar app»**.
- **iPhone (Safari):** toca **Compartir** (el cuadro con la flecha hacia arriba), luego **«Agregar a pantalla de inicio»** y **«Agregar»**.

Queda como una app más, con su ícono, y abre aunque no haya internet.

> **Importante:** desde el navegador **las alarmas no suenan con la app cerrada**; ningún navegador lo garantiza. Para recibir alarmas usa la app de teléfono (opciones A o C de la siguiente sección).

---

## Cómo probarla

### Requisitos
- **Node 22.13 o más nuevo.** El proyecto incluye `.nvmrc`, así que basta con `nvm use`.
- Para el teléfono: la app gratuita **Expo Go** ([App Store](https://apps.apple.com/app/expo-go/id982107779) / [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)).

### Instalar
```bash
git clone https://github.com/GerardoHMX/MedTime.git
cd MedTime
nvm use
npm install
```

### Opción A · En tu teléfono (recomendada: alarmas, voz y cámara reales)
1. Conecta el teléfono a la **misma red Wi-Fi** que tu computadora.
2. Ejecuta `npm start`.
3. Escanea el código QR: en iPhone con la **cámara** y en Android desde **Expo Go**.
4. Si no conecta (redes distintas o de oficina), usa `npx expo start --tunnel`.

### Opción B · En la computadora (diseño y flujo; aquí no suenan las alarmas)
```bash
npm run web
```
Se abre en el navegador. Para verla como en un celular, abre las herramientas de desarrollador (`Cmd + Option + I`) y activa la vista de dispositivo (`Cmd + Shift + M`).

### Opción C · APK de Android (alarmas reales, sin Expo Go)
```bash
npx eas-cli@latest build -p android --profile preview
```
EAS te da un enlace para descargar e instalar el APK. Su plan gratuito tiene un número limitado de compilaciones al mes.

### Qué probar
1. **Ajustes → Probar alarma en 5 segundos** y bloquea el teléfono: debe sonar.
2. **Medicinas → Agregar:** escribe «Amo» (sugiere Amoxicilina), elige **Cápsula**, «Cada 8 horas» y **7 días**. Revisa el resumen y guarda.
3. Agrega una medicina con una hora **2 o 3 minutos después de la actual** y espera la alarma. Al tocarla se abre la pantalla grande con voz.
4. En **Inicio**, toca **¡TOMAR!**: la cápsula cae al frasco y suben los puntos.
5. Abre **Calendario** (semana y mes) y toca un día.
6. **Citas → Agregar cita**, con aviso «2 horas antes».
7. **Ajustes → Letra grande** y **Alto contraste**.
8. **Ajustes → Guardar un respaldo** y luego **Recuperar un respaldo**.

> En iPhone, si la voz no suena, quita el **modo silencio** (el interruptor lateral).

### Verificaciones automáticas
```bash
npm test           # pruebas de la lógica (horarios, cantidades, citas, racha…)
npm run typecheck  # tipos de TypeScript
npm run lint       # estilo y errores comunes
```

---

## Tecnología

Todo es gratuito:

| Parte | Herramienta |
|---|---|
| App para iPhone, Android y web | [Expo](https://expo.dev) SDK 58 · React Native · TypeScript · Expo Router |
| Alarmas sin internet | `expo-notifications` (notificaciones locales) |
| Voz | `expo-speech` |
| Datos en el dispositivo | `expo-sqlite` (teléfono) / `localStorage` (web) |
| Fotos y respaldo | `expo-image-picker`, `expo-file-system`, `expo-sharing`, `expo-document-picker` |
| Gráficos e íconos pixel art | `react-native-svg` |
| Tipografías | **Silkscreen** (pixelada, con acentos) y **Nunito** (fácil de leer) |

### Estructura
```
src/
  app/                 Pantallas (sin pestañas: Inicio + pantallas aparte)
    index.tsx            Inicio
    alarma.tsx           Alarma a pantalla completa
    medicinas.tsx        Mis medicinas
    medicamento/[id].tsx Asistente para agregar o editar
    calendario.tsx       Mi calendario
    citas.tsx · cita/[id].tsx  Citas y estudios
    ajustes.tsx          Ajustes
  components/          Diseños Clara, Oscura y Arcade: theme, ui, StyleCards, Pixel (íconos), Stepper, DateBlock…
  lib/                 Lógica con pruebas: schedule, stats, plan, appointments, quantity, backup…
  state/               Datos de la app y respaldo
design/propuesta-arcade/  Propuesta de diseño original (referencia)
docs/                  Portada y capturas del README
```

### Publicación web (GitHub Pages, gratis)
Cada push a `main` ejecuta `.github/workflows/pages.yml`, que corre las pruebas, genera la versión web (`npm run build:pages`) y la publica en **https://gerardohmx.github.io/MedTime/**.

- **Subcarpeta:** la app vive en `/MedTime/`, configurado en `experiments.baseUrl` de `app.json`. Si el repositorio cambia de nombre, actualízalo ahí y en `WEB_URL` de `src/lib/config.ts`.
- **`404.html`:** es una copia de la app, para que recargar una pantalla interna (por ejemplo `/MedTime/medicinas`) funcione.
- **`.nojekyll`:** evita que GitHub Pages ignore la carpeta `_expo`.
- **Primera vez:** en GitHub, ve a **Settings → Pages → Source** y elige **«GitHub Actions»**.

### Otras plataformas
- **APK de Android** con EAS Build: pon el enlace de descarga en `ANDROID_APK_URL` (`src/lib/config.ts`). En Android aparecerá «Descargar app para Android».
- **iPhone (app nativa):** necesita una cuenta de Apple Developer, que es de pago. Mientras tanto, en iPhone se usa la versión web instalada.

### Actualizar la portada
`docs/portada.png` se genera desde `docs/portada.html` con Chrome sin ventana:
```bash
cd docs && "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --window-size=1600,900 --virtual-time-budget=6000 --screenshot="$PWD/portada.png" "file://$PWD/portada.html"
```
