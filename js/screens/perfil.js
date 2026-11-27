import { supabase } from '../supabase.js';
import { pintar, escapar, aviso, toast, avatar, navegacion } from '../ui.js';
import { leerPerfil, guardarPerfil, subirFoto, leerMisPueblos, anadirPueblo, quitarPueblo, borrarMiCuenta } from '../db.js';
import { montarBuscador } from '../buscador.js';

export async function pantallaPerfil({ bienvenida = false } = {}) {
  pintar(`<p class="cargando">Cargando tu perfil…</p>${navegacion('perfil')}`);
  let perfil, pueblos;
  try {
    [perfil, pueblos] = await Promise.all([leerPerfil(), leerMisPueblos()]);
  } catch (e) {
    pintar(`<section class="pantalla"><p class="aviso aviso-error">${escapar(e.message)}</p></section>${navegacion('perfil')}`);
    return;
  }

  const app = pintar(`
    <section class="pantalla">
      <header class="cabecera">
        <h1>${bienvenida ? 'Te damos la bienvenida a Vuelvo' : 'Tu perfil'}</h1>
        ${bienvenida ? '<p class="nota">Dinos cómo te llamas y a qué pueblo vuelves. Solo lo verán tus amistades.</p>' : ''}
      </header>

      <form id="form-perfil" class="tarjeta">
        <div class="fila-foto">
          <div id="foto-actual">${avatar(perfil, 72)}</div>
          <label class="boton boton-secundario boton-pequeno">
            ${perfil.foto_url ? 'Cambiar foto' : 'Añadir foto'}
            <input id="foto" type="file" accept="image/*" hidden />
          </label>
          ${perfil.foto_url ? '<button type="button" id="quitar-foto" class="boton-texto">Quitar</button>' : ''}
        </div>
        <label for="nombre">Tu nombre</label>
        <input id="nombre" maxlength="60" required value="${escapar(perfil.nombre)}" placeholder="Cómo te conocen en el pueblo" autocomplete="name" />
        <label for="radio">Tu zona: amistades a <output id="radio-valor">${perfil.radio_km || 20}</output> km o menos de tus pueblos</label>
        <input id="radio" type="range" min="5" max="100" step="5" value="${perfil.radio_km || 20}" />
        <button type="submit" class="boton">Guardar</button>
      </form>

      <section class="tarjeta">
        <h2>Mis pueblos</h2>
        <p class="nota">Los pueblos a los que vuelves. Puedes tener varios.</p>
        <ul id="lista-pueblos" class="lista-pueblos"></ul>
        <div id="buscador"></div>
      </section>

      <p id="mensaje" class="aviso" hidden></p>

      ${bienvenida ? '<a href="#/fechas" id="siguiente" class="boton" hidden>Siguiente: añadir mis fechas</a>' : ''}

      ${bienvenida ? '' : `${tarjetaInstalar()}
      <section class="tarjeta">
        <h2>Tu cuenta</h2>
        <a href="#/privacidad" class="boton-texto">Aviso de privacidad</a>
        <button id="salir" class="boton boton-secundario">Cerrar sesión</button>
        <button id="borrar-cuenta" class="boton boton-peligro">Borrar mi cuenta y todos mis datos</button>
      </section>`}
      ${bienvenida ? '<button id="salir" class="boton boton-secundario">Cerrar sesión</button>' : ''}
    </section>
    ${navegacion('perfil')}
  `);

  const mensaje = app.querySelector('#mensaje');
  app.querySelector('#radio').addEventListener('input', (e) => {
    app.querySelector('#radio-valor').textContent = e.target.value;
  });

  function pintarPueblos() {
    const ul = app.querySelector('#lista-pueblos');
    ul.innerHTML = pueblos.length
      ? pueblos.map((p) => `
          <li>
            <span><strong>${escapar(p.nombre)}</strong> <span class="nota">${escapar(p.provincia)}</span></span>
            <button type="button" class="boton-texto" data-quitar="${p.id}" aria-label="Quitar ${escapar(p.nombre)}">Quitar</button>
          </li>`).join('')
      : '<li class="vacio">Todavía no has añadido ningún pueblo.</li>';
    const siguiente = app.querySelector('#siguiente');
    if (siguiente) siguiente.hidden = !(pueblos.length && app.querySelector('#nombre').value.trim());
  }
  pintarPueblos();

  montarBuscador(app.querySelector('#buscador'), {
    placeholder: pueblos.length ? 'Añadir otro pueblo' : 'Busca tu pueblo (ej. Ribaforada)',
    alElegir: async (m) => {
      try {
        pueblos.push(await anadirPueblo(m));
        pintarPueblos();
        toast(`${m.nombre} añadido`);
      } catch (e) { aviso(mensaje, e.message, 'error'); }
    },
  });

  app.querySelector('#lista-pueblos').addEventListener('click', async (e) => {
    const id = e.target.dataset.quitar;
    if (!id) return;
    const p = pueblos.find((x) => x.id === id);
    if (!confirm(`¿Quitar ${p.nombre} de tus pueblos? Tus fechas guardadas no se borran.`)) return;
    try {
      await quitarPueblo(id);
      pueblos = pueblos.filter((x) => x.id !== id);
      pintarPueblos();
    } catch (err) { aviso(mensaje, err.message, 'error'); }
  });

  app.querySelector('#form-perfil').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      perfil = await guardarPerfil({
        nombre: app.querySelector('#nombre').value.trim(),
        radio_km: Number(app.querySelector('#radio').value),
      });
      aviso(mensaje, '');
      toast('Perfil guardado');
      pintarPueblos();
    } catch (err) { aviso(mensaje, err.message, 'error'); }
  });

  app.querySelector('#foto').addEventListener('change', async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;
    aviso(mensaje, 'Subiendo foto…');
    try {
      const url = await subirFoto(archivo);
      perfil = await guardarPerfil({ foto_url: url });
      app.querySelector('#foto-actual').innerHTML = avatar(perfil, 72);
      aviso(mensaje, '');
      toast('Foto actualizada');
    } catch (err) { aviso(mensaje, err.message, 'error'); }
  });

  app.querySelector('#quitar-foto')?.addEventListener('click', async () => {
    try {
      perfil = await guardarPerfil({ foto_url: null });
      pantallaPerfil({ bienvenida });
    } catch (err) { aviso(mensaje, err.message, 'error'); }
  });

  app.querySelector('#salir').addEventListener('click', () => supabase.auth.signOut());

  app.querySelector('#instalar')?.addEventListener('click', async () => {
    const aviso = window.__avisoInstalar;
    if (!aviso) return;
    aviso.prompt();
    await aviso.userChoice;
    window.__avisoInstalar = null;
    app.querySelector('#instalar').hidden = true;
  });

  app.querySelector('#borrar-cuenta')?.addEventListener('click', async () => {
    if (!confirm('¿Seguro que quieres borrar tu cuenta? Se borrarán tu perfil, tus pueblos, tus fechas y tus amistades. No se puede deshacer.')) return;
    const escrito = prompt('Para confirmarlo, escribe BORRAR');
    if ((escrito || '').trim().toUpperCase() !== 'BORRAR') { aviso(mensaje, 'No se ha borrado nada.'); return; }
    aviso(mensaje, 'Borrando tu cuenta…');
    try {
      await borrarMiCuenta();
      alert('Tu cuenta y todos tus datos se han borrado. ¡Gracias por haber usado Vuelvo!');
    } catch (err) { aviso(mensaje, err.message, 'error'); }
  });
}

// Instrucciones para instalar Vuelvo en la pantalla de inicio (no sale si ya está instalada).
function tarjetaInstalar() {
  const instalada = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (instalada) return '';
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  return `
    <section class="tarjeta">
      <h2>Instala Vuelvo en tu móvil</h2>
      ${ios ? `
        <ol class="pasos">
          <li>Abre Vuelvo en <strong>Safari</strong>.</li>
          <li>Pulsa el botón <strong>Compartir</strong> (el cuadrado con la flecha hacia arriba).</li>
          <li>Elige <strong>Añadir a pantalla de inicio</strong> y pulsa <strong>Añadir</strong>.</li>
        </ol>` : `
        <button id="instalar" class="boton" ${window.__avisoInstalar ? '' : 'hidden'}>Instalar Vuelvo</button>
        <ol class="pasos">
          <li>En <strong>Chrome</strong>, pulsa el menú <strong>⋮</strong> (arriba a la derecha).</li>
          <li>Elige <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.</li>
        </ol>`}
      <p class="nota">Tendrás el icono de Vuelvo como una app más.</p>
    </section>`;
}
