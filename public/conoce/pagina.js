(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const URL_PAGINA = 'https://gerardohmx.github.io/MedTime/conoce/';
  const TEXTO = 'MedTime te recuerda tus medicinas a su hora';

  // --- Diseños: cambia la página entera y las capturas ---
  const FRASES = {
    clara: 'Fondo blanco y letra fácil de leer.',
    oscura: 'Igual que Clara, para descansar la vista.',
    arcade: 'Como un videojuego, con puntos y racha.',
  };
  function ponerEstilo(estilo) {
    root.dataset.estilo = estilo;
    $('#paraQuien').textContent = FRASES[estilo];
    $$('[data-pantalla]').forEach((img) => { img.src = `img/${estilo}-${img.dataset.pantalla}.webp`; });
    $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--fondo').trim();
  }
  $$('input[name="estilo"]').forEach((r) => {
    r.checked = r.value === root.dataset.estilo;
    r.addEventListener('change', () => ponerEstilo(r.value));
  });
  ponerEstilo(root.dataset.estilo);

  // --- Un día: cada toma deja caer su cápsula en el frasco ---
  const LUGARES = [[14, 12, 4], [98, 34, -24], [12, 82, 14], [94, 116, -8]];
  const tomas = $$('#tomas li');
  const vidrio = $('.vidrio');
  const cuenta = $('#cuenta');
  let hechas = 0;
  function contar() {
    const todas = hechas === tomas.length;
    cuenta.textContent = todas ? '¡Día completo!' : `${hechas} de ${tomas.length} tomas`;
    cuenta.classList.toggle('completa', todas);
    $('#otra').hidden = hechas === 0;
  }
  tomas.forEach((li) => {
    const b = $('button', li);
    b.setAttribute('aria-label', `Ya la tomé: ${$('b', li).textContent}, ${$('time', li).textContent}`);
    b.addEventListener('click', () => {
      if (li.classList.contains('hecha')) return;
      li.classList.add('hecha');
      b.textContent = 'Tomada ✓';
      b.setAttribute('aria-disabled', 'true');
      const [x, y, g] = LUGARES[hechas];
      const p = document.createElement('i');
      p.className = 'pastilla';
      p.style.cssText = `left:${x / 2.5}%;bottom:${y}px;--c:${li.dataset.color};--g:${g}deg;transform:rotate(${g}deg)`;
      vidrio.append(p);
      hechas += 1;
      contar();
    });
  });
  $('#otra').addEventListener('click', () => {
    hechas = 0;
    vidrio.replaceChildren();
    tomas.forEach((li) => {
      li.classList.remove('hecha');
      const b = $('button', li);
      b.textContent = 'Ya la tomé';
      b.removeAttribute('aria-disabled');
    });
    contar();
    $('button', tomas[0]).focus();
  });

  // --- Sonido real de la alarma: se descarga solo al pedirlo ---
  const oir = $('#oir');
  let audio;
  const parado = () => { oir.textContent = 'Escuchar la alarma'; oir.setAttribute('aria-pressed', 'false'); };
  oir.addEventListener('click', () => {
    if (!audio) { audio = new Audio('alarma.mp3'); audio.addEventListener('ended', parado); }
    if (!audio.paused) { audio.pause(); parado(); return; }
    audio.currentTime = 0;
    audio.play().then(() => { oir.textContent = 'Detener'; oir.setAttribute('aria-pressed', 'true'); }).catch(() => avisar('No se pudo reproducir el sonido'));
  });

  // --- Compartir ---
  let reloj;
  function avisar(texto) {
    const a = $('#aviso');
    a.textContent = texto;
    a.classList.add('ver');
    clearTimeout(reloj);
    reloj = setTimeout(() => a.classList.remove('ver'), 2600);
  }
  async function copiar() {
    try { await navigator.clipboard.writeText(URL_PAGINA); avisar('Enlace copiado'); }
    catch { avisar(URL_PAGINA); }
  }
  $('[data-copiar]').addEventListener('click', copiar);
  $('[data-compartir]').addEventListener('click', async () => {
    if (!navigator.share) return copiar();
    try { await navigator.share({ title: 'MedTime', text: TEXTO, url: URL_PAGINA }); }
    catch (e) { if (e.name !== 'AbortError') copiar(); }
  });

  // --- Widgets de Lienzo Web: promoción y opiniones ---
  // Esta página comparte dominio con la app, así que el código externo va en el mismo marco
  // aislado (../widget.html): no puede leer las medicinas guardadas. Solo avisa qué zona ocupa.
  const opinar = $('#opinar');
  window.addEventListener('load', () => {
    const marco = document.createElement('iframe');
    marco.id = 'lienzo';
    marco.title = 'Promoción y opiniones';
    marco.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
    marco.src = '../widget.html?desde=conoce';
    const enviar = (m) => marco.contentWindow?.postMessage(m, '*');
    marco.addEventListener('load', () => enviar({ type: 'inicio', value: true }));
    opinar.addEventListener('click', () => {
      marco.style.visibility = 'visible';
      marco.focus();
      enviar({ type: 'opinar' });
    });
    window.addEventListener('message', (e) => {
      if (e.source !== marco.contentWindow || e.data?.type !== 'zona') return;
      opinar.hidden = e.data.listo !== true;
      const r = e.data.rect;
      if (Array.isArray(r) && r.length === 4 && r.every(Number.isFinite)) {
        const m = 30; // Espacio para la sombra; fuera del recorte, los toques llegan a la página.
        marco.style.clipPath = `inset(${r[0] - m}px ${innerWidth - r[1] - m}px ${innerHeight - r[2] - m}px ${r[3] - m}px)`;
        marco.style.visibility = 'visible';
      } else {
        const teniaFoco = document.activeElement === marco;
        marco.style.visibility = 'hidden';
        if (teniaFoco) opinar.focus({ preventScroll: true });
      }
    });
    document.body.append(marco);
  });

  // --- Android: el botón de descarga aparece solo cuando hay un APK publicado en GitHub ---
  fetch('https://api.github.com/repos/GerardoHMX/MedTime/releases/latest')
    .then((r) => (r.ok ? r.json() : null))
    .then((v) => {
      const apk = v && v.assets.find((a) => a.name.endsWith('.apk'));
      if (!apk) return;
      $('[data-apk]').href = apk.browser_download_url;
      $('[data-con-apk]').hidden = false;
      $('[data-sin-apk]').hidden = true;
    })
    .catch(() => {});
})();
