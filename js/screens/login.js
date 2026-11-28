import { supabase, urlDeVuelta } from '../supabase.js';
import { pintar, aviso, logo, avatar, escapar } from '../ui.js';
import { GOOGLE_ACTIVADO, CODIGO_ACTIVADO, EMAIL_ACTIVADO } from '../config.js';

// invitacion: { nombre, foto_url } si se llega desde un enlace de invitación.
export function pantallaLogin({ invitacion = null } = {}) {
  const app = pintar(`
    <section class="pantalla centrada">
      ${invitacion ? `
        ${avatar(invitacion, 80)}
        <h1>${escapar(invitacion.nombre || 'Alguien')} te invita a Vuelvo</h1>
        <p class="lema">Entra para aceptar la invitación y ver cuándo coincidís en el pueblo.</p>
      ` : `
        ${logo}
        <h1>Vuelvo</h1>
        <p class="lema">Entérate de quién vuelve al pueblo y coincidid.</p>
      `}

      <button id="google" class="boton ${EMAIL_ACTIVADO ? 'boton-secundario' : 'boton-google'}" ${GOOGLE_ACTIVADO ? '' : 'hidden'}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.7-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.3 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>
        Entrar con Google
      </button>

      <div class="separador" ${GOOGLE_ACTIVADO && EMAIL_ACTIVADO ? '' : 'hidden'}><span>o</span></div>

      <form id="form-email" class="tarjeta" ${EMAIL_ACTIVADO ? '' : 'hidden'}>
        <label for="email">Tu email</label>
        <input id="email" type="email" autocomplete="email" inputmode="email" required placeholder="tu@email.com" />
        <button type="submit" class="boton boton-secundario">Enviarme el acceso</button>
      </form>

      <form id="form-codigo" class="tarjeta" hidden>
        <p><strong>Revisa tu correo.</strong> Te hemos enviado un email de Vuelvo (puede llegar como "Supabase Auth"). Ábrelo y pulsa el enlace para entrar. Si no lo ves, mira en Spam.</p>
        <div class="campo-codigo" ${CODIGO_ACTIVADO ? '' : 'hidden'}>
          <label for="codigo">Código de 6 cifras</label>
          <input id="codigo" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" ${CODIGO_ACTIVADO ? 'required' : ''} placeholder="123456" />
          <button type="submit" class="boton">Entrar</button>
        </div>
        <button type="button" id="otro-email" class="boton-texto">Usar otro email</button>
      </form>

      ${EMAIL_ACTIVADO ? '' : '<p class="nota">Se entra con tu cuenta de Google: no hace falta contraseña nueva.</p>'}
      <p id="mensaje" class="aviso" hidden></p>
      <p class="nota pie-legal">Al entrar aceptas el <a href="#/privacidad">aviso de privacidad</a>. Solo tus amistades verán tus fechas.</p>
    </section>
  `);

  const mensaje = app.querySelector('#mensaje');
  const formEmail = app.querySelector('#form-email');
  const formCodigo = app.querySelector('#form-codigo');
  let email = '';

  formEmail.addEventListener('submit', async (e) => {
    e.preventDefault();
    email = formEmail.email.value.trim();
    const boton = formEmail.querySelector('button');
    boton.disabled = true;
    aviso(mensaje, 'Enviando…');
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: urlDeVuelta() },
    });
    boton.disabled = false;
    if (error) return aviso(mensaje, traducirError(error), 'error');
    aviso(mensaje, '');
    formEmail.hidden = true;
    formCodigo.hidden = false;
    if (CODIGO_ACTIVADO) formCodigo.codigo.focus();
  });

  formCodigo.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: formCodigo.codigo.value.trim(),
      type: 'email',
    });
    if (error) aviso(mensaje, traducirError(error), 'error');
  });

  app.querySelector('#otro-email').addEventListener('click', () => {
    formCodigo.hidden = true;
    formEmail.hidden = false;
    aviso(mensaje, '');
  });

  app.querySelector('#google').addEventListener('click', async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: urlDeVuelta() },
    });
    if (error) aviso(mensaje, traducirError(error), 'error');
  });
}

function traducirError(error) {
  const m = error.message || '';
  if (/rate limit|security purposes/i.test(m)) return 'Has pedido varios accesos seguidos. Espera un minuto y vuelve a probar.';
  if (/expired|invalid/i.test(m)) return 'El código no es válido o ha caducado. Pide uno nuevo.';
  if (/not authorized|not allowed|signups not allowed/i.test(m) || error.status === 500) return 'Por ahora el acceso por email no está disponible para todo el mundo. Entra con el botón «Entrar con Google».';
  if (/provider is not enabled/i.test(m)) return 'El acceso con Google aún no está activado.';
  return 'Algo ha fallado: ' + m;
}
