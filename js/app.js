import { supabase, configurado } from './supabase.js';
import { pintar } from './ui.js';
import { pantallaLogin } from './screens/login.js';
import { pantallaInicio } from './screens/inicio.js';
import { pantallaPerfil } from './screens/perfil.js';
import { pantallaFechas, pantallaEditarFecha } from './screens/fechas.js';
import { pantallaAmistades } from './screens/amistades.js';
import { pantallaInvitacion } from './screens/invitacion.js';
import { pantallaPrivacidad } from './screens/privacidad.js';
import { guardarInvitacionPendiente, leerInvitacionPendiente, verInvitacion } from './db.js';

let sesionActual = null;

// Rutas: #/inicio, #/perfil, #/bienvenida, #/fechas, #/fechas/nueva, #/fechas/<id>,
//        #/amistades, #/invitacion/<codigo>
async function enrutar() {
  const partes = location.hash.replace(/^#\/?/, '').split('/');

  // Enlace de invitación: se recuerda el código aunque aún no haya sesión.
  if (partes[0] === 'invitacion' && partes[1]) guardarInvitacionPendiente(partes[1]);

  if (partes[0] === 'privacidad') return pantallaPrivacidad({ conSesion: !!sesionActual });

  if (!sesionActual) {
    const codigo = leerInvitacionPendiente();
    let invitacion = null;
    if (codigo) { try { invitacion = await verInvitacion(codigo); } catch { /* sin datos: login normal */ } }
    return pantallaLogin({ invitacion: invitacion?.valida ? invitacion : null });
  }

  // Con sesión y una invitación pendiente (p. ej. al volver del email o de Google).
  const pendiente = leerInvitacionPendiente();
  if (pendiente && partes[0] !== 'invitacion') {
    location.hash = `#/invitacion/${pendiente}`;
    return;
  }

  switch (partes[0]) {
    case 'invitacion': return pantallaInvitacion(partes[1] || pendiente);
    case 'perfil': return pantallaPerfil();
    case 'bienvenida': return pantallaPerfil({ bienvenida: true });
    case 'amistades': return pantallaAmistades();
    case 'fechas':
      if (partes[1] === 'nueva') return pantallaEditarFecha(null);
      if (partes[1]) return pantallaEditarFecha(partes[1]);
      return pantallaFechas();
    default: return pantallaInicio();
  }
}

// Android/Chrome: guardamos el aviso de "Instalar" para ofrecerlo desde el perfil.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__avisoInstalar = e;
});

async function arrancar() {
  if (!configurado) {
    pintar(`
      <section class="pantalla centrada">
        <h1>Falta conectar Supabase</h1>
        <p>Pega la Project URL y la clave anon en <code>js/config.js</code>.</p>
      </section>`);
    return;
  }

  // Errores que Supabase devuelve en la URL (enlace caducado, etc.).
  const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search);
  const errorUrl = params.get('error_description');

  // Invitación que llega en la dirección tras volver del email o de Google.
  const invEnUrl = new URLSearchParams(location.search).get('inv');
  if (invEnUrl) guardarInvitacionPendiente(invEnUrl);

  const { data } = await supabase.auth.getSession();
  sesionActual = data.session;
  if (location.hash.includes('access_token') || errorUrl || invEnUrl) history.replaceState(null, '', location.pathname + '#/inicio');
  await enrutar();
  if (errorUrl && !sesionActual) {
    const m = document.getElementById('mensaje');
    if (m) { m.textContent = 'El enlace no ha funcionado: ' + errorUrl; m.className = 'aviso aviso-error'; m.hidden = false; }
  }

  supabase.auth.onAuthStateChange((evento, sesion) => {
    const antes = sesionActual;
    sesionActual = sesion;
    if (evento === 'SIGNED_OUT' || (evento === 'SIGNED_IN' && !antes)) {
      // Limpia el token de la barra de direcciones tras volver del enlace.
      history.replaceState(null, '', location.pathname + '#/inicio');
      enrutar();
    }
  });

  window.addEventListener('hashchange', enrutar);
}

arrancar();
