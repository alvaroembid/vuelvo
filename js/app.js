import { supabase, configurado } from './supabase.js';
import { pintar } from './ui.js';
import { pantallaLogin } from './screens/login.js';
import { pantallaInicio } from './screens/inicio.js';
import { pantallaPerfil } from './screens/perfil.js';
import { pantallaFechas, pantallaEditarFecha } from './screens/fechas.js';

let sesionActual = null;

// Rutas: #/inicio, #/perfil, #/bienvenida, #/fechas, #/fechas/nueva, #/fechas/<id>
function enrutar() {
  if (!sesionActual) return pantallaLogin();
  const partes = location.hash.replace(/^#\/?/, '').split('/');
  switch (partes[0]) {
    case 'perfil': return pantallaPerfil();
    case 'bienvenida': return pantallaPerfil({ bienvenida: true });
    case 'fechas':
      if (partes[1] === 'nueva') return pantallaEditarFecha(null);
      if (partes[1]) return pantallaEditarFecha(partes[1]);
      return pantallaFechas();
    default: return pantallaInicio();
  }
}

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

  const { data } = await supabase.auth.getSession();
  sesionActual = data.session;
  if (location.hash.includes('access_token') || errorUrl) history.replaceState(null, '', location.pathname + '#/inicio');
  enrutar();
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
