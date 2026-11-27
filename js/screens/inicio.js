import { pintar, escapar, avatar, navegacion, logo } from '../ui.js';
import { leerPerfil, leerMisPueblos, leerMisEstancias, hoyISO } from '../db.js';
import { rangoTexto, cuandoTexto } from '../fechas.js';

// Pantalla de inicio. En la fase 4 mostrará "Este finde por la zona" con tus amistades.
export async function pantallaInicio() {
  pintar(`<p class="cargando">Cargando…</p>${navegacion('inicio')}`);
  let perfil, pueblos, estancias;
  try {
    [perfil, pueblos, estancias] = await Promise.all([leerPerfil(), leerMisPueblos(), leerMisEstancias()]);
  } catch (e) {
    pintar(`<section class="pantalla"><p class="aviso aviso-error">${escapar(e.message)}</p></section>${navegacion('inicio')}`);
    return;
  }

  // Si aún no ha completado el perfil, lo llevamos allí primero.
  if (!perfil.nombre.trim() || !pueblos.length) {
    location.hash = '#/bienvenida';
    return;
  }

  const hoy = hoyISO();
  const proxima = estancias[0];
  const nombreCorto = escapar(perfil.nombre.split(' ')[0]);

  pintar(`
    <section class="pantalla">
      <header class="cabecera cabecera-inicio">
        <div>
          <p class="nota">Hola, ${nombreCorto}</p>
          <h1>Este finde por la zona</h1>
        </div>
        <a href="#/perfil" aria-label="Tu perfil">${avatar(perfil, 44)}</a>
      </header>

      <div class="tarjeta">
        <h2>Tu próxima vuelta</h2>
        ${proxima ? `
          <a href="#/fechas/${proxima.id}" class="estancia estancia-destacada">
            <span class="estancia-pueblo">${escapar(proxima.nombre_pueblo)}</span>
            <span class="estancia-rango">${rangoTexto(proxima.desde, proxima.hasta)}</span>
            <span class="estancia-meta">${cuandoTexto(proxima.desde, proxima.hasta, hoy)}</span>
          </a>
          ${estancias.length > 1 ? `<a href="#/fechas" class="boton-texto">Ver todas tus fechas (${estancias.length})</a>` : ''}
        ` : `
          <p class="nota">No tienes fechas apuntadas.</p>
          <a href="#/fechas/nueva" class="boton">¿Cuándo vuelves al pueblo?</a>
        `}
      </div>

      <div class="tarjeta proximamente">
        ${logo}
        <div>
          <h2>Invita a tus amistades</h2>
          <p class="nota">Pronto verás aquí quién vuelve a ${escapar(pueblos.map((p) => p.nombre).join(', '))} y alrededores, y cuándo coincidís.</p>
          <a href="#/amistades" class="boton boton-pequeno">Invitar</a>
        </div>
      </div>
    </section>
    ${navegacion('inicio')}
  `);
}
