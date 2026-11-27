import { pintar, escapar, aviso, toast, avatar, logo } from '../ui.js';
import { verInvitacion, aceptarInvitacion, borrarInvitacionPendiente } from '../db.js';

// Pantalla que ve quien abre un enlace de invitación y ya ha entrado en la app.
export async function pantallaInvitacion(codigo) {
  // Con sesión, el código ya va en la dirección: no hace falta recordarlo más.
  borrarInvitacionPendiente();
  pintar('<p class="cargando">Cargando la invitación…</p>');
  let inv;
  try {
    inv = await verInvitacion(codigo);
  } catch (e) {
    return pintarError(e.message);
  }
  if (!inv) return pintarError('Esta invitación no existe. Revisa el enlace o pide uno nuevo.');
  if (inv.propia) {
    return pintarError('Esta es tu propia invitación. Compártela con tus amistades desde la sección Amistades.', true);
  }
  if (inv.ya_amistad) {
    return pintarError(`${inv.nombre || 'Esta persona'} y tú ya sois amistades en Vuelvo.`, true);
  }
  if (!inv.valida) return pintarError('Esta invitación ha caducado. Pide a quien te la mandó un enlace nuevo.');

  const nombre = escapar(inv.nombre || 'Alguien');
  const app = pintar(`
    <section class="pantalla centrada">
      ${avatar(inv, 88)}
      <h1>${nombre} te invita a Vuelvo</h1>
      <p class="nota">Si aceptas, podréis ver cuándo vuelve cada cual al pueblo y saber cuándo coincidís. Nadie más verá tus fechas.</p>
      <button id="aceptar" class="boton">Aceptar invitación</button>
      <a href="#/inicio" id="ahora-no" class="boton-texto">Ahora no</a>
      <p id="mensaje" class="aviso" hidden></p>
    </section>
  `);

  app.querySelector('#aceptar').addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      const quien = await aceptarInvitacion(codigo);
      toast(`Ya sois amistades con ${quien || 'tu contacto'}`);
      location.hash = '#/amistades';
    } catch (err) {
      aviso(app.querySelector('#mensaje'), err.message, 'error');
      e.target.disabled = false;
    }
  });
}

function pintarError(texto, esInfo = false) {
  pintar(`
    <section class="pantalla centrada">
      ${logo}
      <p class="aviso ${esInfo ? '' : 'aviso-error'}">${escapar(texto)}</p>
      <a href="#/inicio" class="boton">Ir a Vuelvo</a>
    </section>`);
}
