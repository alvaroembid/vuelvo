import { pintar, escapar, aviso, toast, navegacion } from '../ui.js';
import { leerMisPueblos, leerMisEstancias, guardarEstancia, borrarEstancia, hoyISO } from '../db.js';
import { rangoTexto, noches, cuandoTexto } from '../fechas.js';
import { montarBuscador } from '../buscador.js';

// Lista de mis próximas fechas.
export async function pantallaFechas() {
  pintar(`<p class="cargando">Cargando tus fechas…</p>${navegacion('fechas')}`);
  let estancias;
  try {
    estancias = await leerMisEstancias();
  } catch (e) {
    pintar(`<section class="pantalla"><p class="aviso aviso-error">${escapar(e.message)}</p></section>${navegacion('fechas')}`);
    return;
  }
  const hoy = hoyISO();

  pintar(`
    <section class="pantalla">
      <header class="cabecera cabecera-con-boton">
        <h1>Mis fechas</h1>
        <a href="#/fechas/nueva" class="boton boton-pequeno">+ Añadir</a>
      </header>
      ${estancias.length ? `
        <ul class="lista-estancias">
          ${estancias.map((e) => `
            <li>
              <a href="#/fechas/${e.id}" class="estancia">
                <span class="estancia-pueblo">${escapar(e.nombre_pueblo)}</span>
                <span class="estancia-rango">${rangoTexto(e.desde, e.hasta)}</span>
                <span class="estancia-meta">${cuandoTexto(e.desde, e.hasta, hoy)} · ${noches(e.desde, e.hasta) || 1} ${noches(e.desde, e.hasta) === 1 ? 'noche' : (noches(e.desde, e.hasta) ? 'noches' : 'día')}</span>
                ${e.nota ? `<span class="estancia-nota">${escapar(e.nota)}</span>` : ''}
              </a>
            </li>`).join('')}
        </ul>` : `
        <div class="tarjeta vacio-grande">
          <p><strong>¿Cuándo vuelves al pueblo?</strong></p>
          <p class="nota">Añade los días que vas a estar y tus amistades podrán verlo.</p>
          <a href="#/fechas/nueva" class="boton">Añadir mis primeras fechas</a>
        </div>`}
    </section>
    ${navegacion('fechas')}
  `);
}

// Formulario para añadir o editar unas fechas.
export async function pantallaEditarFecha(id) {
  pintar(`<p class="cargando">Cargando…</p>${navegacion('fechas')}`);
  let pueblos, estancia = null;
  try {
    const [p, todas] = await Promise.all([leerMisPueblos(), id ? leerMisEstancias({ desdeHoy: false }) : []]);
    pueblos = p;
    if (id) {
      estancia = todas.find((e) => e.id === id);
      if (!estancia) { location.hash = '#/fechas'; return; }
    }
  } catch (e) {
    pintar(`<section class="pantalla"><p class="aviso aviso-error">${escapar(e.message)}</p></section>${navegacion('fechas')}`);
    return;
  }

  const hoy = hoyISO();
  // Pueblo elegido: el de la estancia, o el primero de mis pueblos.
  let elegido = estancia
    ? { codigo: estancia.codigo_ine, nombre: estancia.nombre_pueblo, provincia: estancia.provincia, lat: estancia.lat, lon: estancia.lon }
    : pueblos[0] ? { codigo: pueblos[0].codigo_ine, nombre: pueblos[0].nombre, provincia: pueblos[0].provincia, lat: pueblos[0].lat, lon: pueblos[0].lon } : null;

  const app = pintar(`
    <section class="pantalla">
      <header class="cabecera">
        <a href="#/fechas" class="volver">‹ Mis fechas</a>
        <h1>${estancia ? 'Editar fechas' : '¿Cuándo vuelves?'}</h1>
      </header>
      <form id="form-fecha" class="tarjeta">
        <fieldset>
          <legend>¿A qué pueblo?</legend>
          <div id="opciones-pueblo" class="chips"></div>
          <div id="buscador"></div>
        </fieldset>

        <div class="fila-fechas">
          <div>
            <label for="desde">Llego el</label>
            <input id="desde" type="date" required min="${estancia ? '' : hoy}" value="${estancia?.desde || ''}" />
          </div>
          <div>
            <label for="hasta">Me voy el</label>
            <input id="hasta" type="date" required value="${estancia?.hasta || ''}" />
          </div>
        </div>

        <label for="nota">Nota <span class="nota">(opcional)</span></label>
        <input id="nota" maxlength="200" value="${escapar(estancia?.nota || '')}" placeholder="Ej. Fiestas, voy con la familia…" />

        <p id="mensaje" class="aviso" hidden></p>
        <button type="submit" class="boton">${estancia ? 'Guardar cambios' : 'Guardar fechas'}</button>
        ${estancia ? '<button type="button" id="borrar" class="boton boton-peligro">Borrar estas fechas</button>' : ''}
      </form>
    </section>
    ${navegacion('fechas')}
  `);

  const mensaje = app.querySelector('#mensaje');
  const desde = app.querySelector('#desde');
  const hasta = app.querySelector('#hasta');

  function pintarOpciones() {
    const opciones = pueblos.map((p) => ({ codigo: p.codigo_ine, nombre: p.nombre, provincia: p.provincia, lat: p.lat, lon: p.lon }));
    if (elegido && !opciones.some((o) => o.codigo === elegido.codigo)) opciones.push(elegido);
    app.querySelector('#opciones-pueblo').innerHTML = opciones.map((o, i) => `
      <button type="button" class="chip ${elegido?.codigo === o.codigo ? 'activo' : ''}" data-i="${i}" aria-pressed="${elegido?.codigo === o.codigo}">${escapar(o.nombre)}</button>`).join('')
      || '<p class="nota">Busca el pueblo:</p>';
    app.querySelector('#opciones-pueblo').onclick = (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      elegido = opciones[Number(b.dataset.i)];
      pintarOpciones();
    };
  }
  pintarOpciones();

  montarBuscador(app.querySelector('#buscador'), {
    placeholder: pueblos.length ? 'Otro pueblo…' : 'Busca el pueblo (ej. Ribaforada)',
    alElegir: (m) => { elegido = m; pintarOpciones(); },
  });

  // Al elegir la llegada, la salida no puede ser antes.
  desde.addEventListener('change', () => {
    hasta.min = desde.value;
    if (!hasta.value || hasta.value < desde.value) hasta.value = desde.value;
  });

  app.querySelector('#form-fecha').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!elegido) return aviso(mensaje, 'Elige a qué pueblo vas.', 'error');
    if (hasta.value < desde.value) return aviso(mensaje, 'El día que te vas no puede ser antes del día que llegas.', 'error');
    const boton = e.submitter;
    boton.disabled = true;
    try {
      await guardarEstancia({ ...elegido, desde: desde.value, hasta: hasta.value, nota: app.querySelector('#nota').value.trim() }, estancia?.id);
      toast('Fechas guardadas');
      location.hash = '#/fechas';
    } catch (err) {
      aviso(mensaje, err.message, 'error');
      boton.disabled = false;
    }
  });

  app.querySelector('#borrar')?.addEventListener('click', async () => {
    if (!confirm(`¿Borrar tus fechas en ${estancia.nombre_pueblo} (${rangoTexto(estancia.desde, estancia.hasta)})?`)) return;
    try {
      await borrarEstancia(estancia.id);
      toast('Fechas borradas');
      location.hash = '#/fechas';
    } catch (err) { aviso(mensaje, err.message, 'error'); }
  });
}
