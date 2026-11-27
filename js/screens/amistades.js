import { pintar, escapar, aviso, toast, avatar, navegacion } from '../ui.js';
import { misAmistades, miInvitacion, enlaceInvitacion, quitarAmistad, leerPerfil } from '../db.js';

const QR_LIB = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm';

export async function pantallaAmistades() {
  pintar(`<p class="cargando">Cargando tus amistades…</p>${navegacion('amistades')}`);
  let amistades, perfil;
  try {
    [amistades, perfil] = await Promise.all([misAmistades(), leerPerfil()]);
  } catch (e) {
    pintar(`<section class="pantalla"><p class="aviso aviso-error">${escapar(e.message)}</p></section>${navegacion('amistades')}`);
    return;
  }

  const app = pintar(`
    <section class="pantalla">
      <header class="cabecera">
        <h1>Amistades</h1>
        <p class="nota">Solo las personas que aceptan tu invitación ven tus fechas, y tú las suyas.</p>
      </header>

      <section class="tarjeta invitar">
        <h2>Invita a tu gente</h2>
        <p class="nota">Manda tu enlace por WhatsApp a quien quieras, o a un grupo como el de la cuadrilla.</p>
        <button id="whatsapp" class="boton boton-whatsapp">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>
          Invitar por WhatsApp
        </button>
        <div class="fila-botones">
          <button id="compartir" class="boton boton-secundario" hidden>Otras apps</button>
          <button id="copiar" class="boton boton-secundario">Copiar enlace</button>
          <button id="ver-qr" class="boton boton-secundario">Código QR</button>
        </div>
        <div id="qr" class="qr" hidden>
          <div id="qr-imagen" class="qr-imagen" role="img" aria-label="Código QR de tu invitación"></div>
          <p class="nota">Que lo escaneen con la cámara del móvil cuando estéis en persona.</p>
        </div>
        <p id="mensaje" class="aviso" hidden></p>
      </section>

      <section class="tarjeta">
        <h2>Tus amistades ${amistades.length ? `<span class="contador">${amistades.length}</span>` : ''}</h2>
        <ul id="lista-amistades" class="lista-amistades"></ul>
      </section>
    </section>
    ${navegacion('amistades')}
  `);

  const mensaje = app.querySelector('#mensaje');
  let enlace = null;

  async function obtenerEnlace() {
    if (enlace) return enlace;
    const inv = await miInvitacion();
    enlace = enlaceInvitacion(inv.codigo);
    return enlace;
  }

  function textoInvitacion(url) {
    const nombre = perfil.nombre.trim().split(' ')[0];
    const saludo = nombre ? `¡Hola! Soy ${nombre} y te invito` : '¡Hola! Te invito';
    return `${saludo} a Vuelvo, para saber cuándo coincidimos en el pueblo. Entra aquí: ${url}`;
  }

  function pintarLista() {
    const ul = app.querySelector('#lista-amistades');
    ul.innerHTML = amistades.length
      ? amistades.map((a) => `
          <li>
            ${avatar(a, 44)}
            <span class="amistad-nombre">${escapar(a.nombre || 'Sin nombre')}</span>
            <button type="button" class="boton-texto" data-quitar="${a.id}">Quitar</button>
          </li>`).join('')
      : '<li class="vacio">Aún no tienes amistades en Vuelvo. ¡Invita a alguien!</li>';
  }
  pintarLista();

  app.querySelector('#whatsapp').addEventListener('click', async () => {
    try {
      const url = await obtenerEnlace();
      window.open(`https://wa.me/?text=${encodeURIComponent(textoInvitacion(url))}`, '_blank', 'noopener');
    } catch (e) { aviso(mensaje, e.message, 'error'); }
  });

  if (navigator.share) {
    const b = app.querySelector('#compartir');
    b.hidden = false;
    b.addEventListener('click', async () => {
      try {
        const url = await obtenerEnlace();
        await navigator.share({ title: 'Vuelvo', text: textoInvitacion(url).replace(` Entra aquí: ${url}`, ''), url });
      } catch (e) { if (e.name !== 'AbortError') aviso(mensaje, e.message, 'error'); }
    });
  }

  app.querySelector('#copiar').addEventListener('click', async () => {
    try {
      const url = await obtenerEnlace();
      await navigator.clipboard.writeText(url);
      toast('Enlace copiado');
    } catch (e) {
      aviso(mensaje, enlace ? `Copia este enlace: ${enlace}` : e.message, enlace ? 'info' : 'error');
    }
  });

  app.querySelector('#ver-qr').addEventListener('click', async () => {
    const caja = app.querySelector('#qr');
    if (!caja.hidden) { caja.hidden = true; return; }
    try {
      const [url, { default: qrcode }] = await Promise.all([obtenerEnlace(), import(QR_LIB)]);
      const qr = qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      app.querySelector('#qr-imagen').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
      caja.hidden = false;
    } catch (e) { aviso(mensaje, 'No se ha podido crear el código QR.', 'error'); }
  });

  app.querySelector('#lista-amistades').addEventListener('click', async (e) => {
    const id = e.target.dataset.quitar;
    if (!id) return;
    const a = amistades.find((x) => x.id === id);
    if (!confirm(`¿Quitar a ${a.nombre || 'esta persona'} de tus amistades? Dejaréis de ver vuestras fechas.`)) return;
    try {
      await quitarAmistad(id);
      amistades = amistades.filter((x) => x.id !== id);
      pintarLista();
      toast('Amistad quitada');
    } catch (err) { aviso(mensaje, err.message, 'error'); }
  });
}
