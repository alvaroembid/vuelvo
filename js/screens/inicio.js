import { pintar, escapar, avatar, navegacion, logo } from '../ui.js';
import { leerPerfil, leerMisPueblos, leerMisEstancias, misAmistades, leerDatosAmistades, hoyISO } from '../db.js';
import { rangoTexto, rangoCorto, cuandoTexto, semanaTexto } from '../fechas.js';
import { calcularZona, porSemanas, finDeSemana, solapan, textoDistancia } from '../zona.js';

// Pantalla de inicio: "Este finde por la zona", coincidencias y próximas semanas.
export async function pantallaInicio() {
  pintar(`<p class="cargando">Cargando…</p>${navegacion('inicio')}`);
  let datos;
  try {
    const [perfil, misPueblos, misEstancias, amistades] = await Promise.all([
      leerPerfil(), leerMisPueblos(), leerMisEstancias(), misAmistades(),
    ]);
    // Si aún no ha completado el perfil, lo llevamos allí primero.
    if (!perfil.nombre.trim() || !misPueblos.length) {
      location.hash = '#/bienvenida';
      return;
    }
    const { estancias: estanciasAmistades } = await leerDatosAmistades(amistades.map((a) => a.id));
    datos = { perfil, misPueblos, misEstancias, amistades, estanciasAmistades, hoy: hoyISO() };
  } catch (e) {
    pintar(`<section class="pantalla"><p class="aviso aviso-error">${escapar(e.message)}</p></section>${navegacion('inicio')}`);
    return;
  }
  pintar(vistaInicio(datos));
}

// Construye el HTML a partir de los datos (se puede probar con datos inventados).
export function vistaInicio({ perfil, misPueblos, misEstancias, amistades, estanciasAmistades, hoy }) {
  const radioKm = perfil.radio_km || 20;
  const zona = calcularZona({ misPueblos, misEstancias, amistades, estanciasAmistades, radioKm, hoy });
  const finde = finDeSemana(hoy);
  const esteFinde = zona.filter((z) => solapan(z.estancia.desde, z.estancia.hasta, finde.desde, finde.hasta));
  const yoEsteFinde = misEstancias.filter((e) => solapan(e.desde, e.hasta, finde.desde, finde.hasta));
  const coincidencias = zona.flatMap((z) => z.coincidencias.map((c) => ({ ...c, persona: z.persona, estancia: z.estancia })))
    .sort((a, b) => (a.desde < b.desde ? -1 : 1));
  const semanas = porSemanas({ zona, misEstancias, hoy });
  const nombreCorto = escapar(perfil.nombre.split(' ')[0]);
  const pueblosTexto = escapar(misPueblos.map((p) => p.nombre).join(', '));

  const filaAmistad = (z, conFechas = true) => `
    <li class="fila-zona ${z.coincidencias.length ? 'coincide' : ''}">
      ${avatar(z.persona, 40)}
      <div class="fila-zona-texto">
        <span class="fila-zona-nombre">${escapar(z.persona.nombre || 'Sin nombre')}</span>
        <span class="fila-zona-detalle">${escapar(z.estancia.nombre_pueblo)}${z.cercano.distancia >= 1 ? ` · ${textoDistancia(z.cercano.distancia)} de ${escapar(z.cercano.pueblo)}` : ''}</span>
        ${conFechas ? `<span class="fila-zona-fechas">${rangoCorto(z.estancia.desde, z.estancia.hasta)}</span>` : ''}
      </div>
      ${z.coincidencias.length ? '<span class="sello">Coincidís</span>' : ''}
    </li>`;

  return `
    <section class="pantalla">
      <header class="cabecera cabecera-inicio">
        <div>
          <p class="nota">Hola, ${nombreCorto}</p>
          <h1>Este finde por la zona</h1>
        </div>
        <a href="#/perfil" aria-label="Tu perfil">${avatar(perfil, 44)}</a>
      </header>

      ${coincidencias.length ? `
        <section class="tarjeta tarjeta-coincidencias">
          <h2>🎉 ${coincidencias.length === 1 ? 'Coincidís' : `${coincidencias.length} coincidencias`}</h2>
          <ul class="lista-coincidencias">
            ${coincidencias.slice(0, 5).map((c) => `
              <li>
                ${avatar(c.persona, 36)}
                <div>
                  <strong>${escapar(c.persona.nombre)}</strong> estará en ${escapar(c.estancia.nombre_pueblo)}
                  ${c.estancia.codigo_ine === c.miEstancia.codigo_ine ? '' : `y tú en ${escapar(c.miEstancia.nombre_pueblo)} (${textoDistancia(c.distancia)})`}
                  <span class="fila-zona-fechas">${rangoTexto(c.desde, c.hasta)} · ${cuandoTexto(c.desde, c.hasta, hoy)}</span>
                </div>
              </li>`).join('')}
          </ul>
        </section>` : ''}

      <section class="tarjeta">
        <h2>${rangoCorto(finde.desde, finde.hasta)}</h2>
        ${yoEsteFinde.length
          ? `<p class="nota">Tú estarás en ${escapar([...new Set(yoEsteFinde.map((e) => e.nombre_pueblo))].join(' y '))}.</p>`
          : `<p class="nota">No has apuntado que vuelvas este finde. <a href="#/fechas/nueva">¿Vuelves?</a></p>`}
        ${esteFinde.length
          ? `<ul class="lista-zona">${esteFinde.map((z) => filaAmistad(z, true)).join('')}</ul>`
          : `<p class="vacio-texto">${amistades.length ? `Nadie de tus amistades ha apuntado que vaya por ${pueblosTexto} este finde.` : 'Cuando tengas amistades en Vuelvo, aquí verás quién va por la zona.'}</p>`}
      </section>

      <section class="tarjeta">
        <h2>Próximas semanas</h2>
        <p class="nota">Tus amistades a ${radioKm} km o menos de ${pueblosTexto}. <a href="#/perfil">Cambiar distancia</a></p>
        ${semanas.length ? `
          <ol class="lista-semanas">
            ${semanas.map((s) => `
              <li>
                <span class="semana-titulo">${semanaTexto(s.lunes, hoy)}</span>
                ${s.mias.map((e) => `<span class="chip-yo">Tú · ${escapar(e.nombre_pueblo)} · ${rangoCorto(e.desde, e.hasta)}</span>`).join('')}
                ${s.amistades.length ? `<ul class="lista-zona">${s.amistades.map((z) => filaAmistad(z, true)).join('')}</ul>` : ''}
              </li>`).join('')}
          </ol>` : '<p class="vacio-texto">Aún no hay fechas apuntadas para las próximas semanas.</p>'}
      </section>

      ${amistades.length < 3 ? `
        <div class="tarjeta proximamente">
          ${logo}
          <div>
            <h2>${amistades.length ? 'Invita a más gente' : 'Invita a tus amistades'}</h2>
            <p class="nota">Cuanta más gente de tu cuadrilla esté en Vuelvo, más fácil será coincidir.</p>
            <a href="#/amistades" class="boton boton-pequeno">Invitar</a>
          </div>
        </div>` : ''}
    </section>
    ${navegacion('inicio')}
  `;
}
