import { pintar, escapar } from '../ui.js';
import { CONTACTO_PRIVACIDAD } from '../config.js';

// Aviso de privacidad sencillo (RGPD). Se puede ver sin haber entrado.
export function pantallaPrivacidad({ conSesion = false } = {}) {
  const contacto = escapar(CONTACTO_PRIVACIDAD);
  pintar(`
    <section class="pantalla texto-legal">
      <header class="cabecera">
        <a href="${conSesion ? '#/perfil' : '#/inicio'}" class="volver">‹ Volver</a>
        <h1>Privacidad</h1>
        <p class="nota">Lo importante, en corto y sin letra pequeña.</p>
      </header>

      <div class="tarjeta">
        <h2>Quién es responsable</h2>
        <p>Vuelvo es un proyecto de Álvaro Embid. Para cualquier cosa sobre tus datos, escribe a <strong>${contacto}</strong>.</p>
      </div>

      <div class="tarjeta">
        <h2>Qué datos guardamos</h2>
        <ul>
          <li>Tu email (para que puedas entrar) y, si entras con Google, tu nombre y tu foto de Google.</li>
          <li>El nombre y la foto que pongas en tu perfil.</li>
          <li>Tus pueblos y las fechas en que vas a estar.</li>
          <li>Quiénes son tus amistades en Vuelvo y las invitaciones que creas.</li>
        </ul>
      </div>

      <div class="tarjeta">
        <h2>Para qué y quién lo ve</h2>
        <ul>
          <li>Solo para que tus amistades sepan cuándo vuelves y podáis coincidir.</li>
          <li><strong>Solo tus amistades mutuas</strong> (personas que aceptaron tu invitación o cuya invitación aceptaste) ven tu perfil, tus pueblos y tus fechas.</li>
          <li>No vendemos tus datos, no hay anuncios y no los usamos para nada más.</li>
        </ul>
      </div>

      <div class="tarjeta">
        <h2>Dónde se guardan</h2>
        <p>En Supabase, en servidores de la Unión Europea. La app se publica en GitHub Pages. Si entras con Google, Google te identifica según su propia política de privacidad.</p>
      </div>

      <div class="tarjeta">
        <h2>Tus derechos</h2>
        <p>Puedes ver y cambiar tus datos en tu perfil, quitar amistades y <strong>borrar tu cuenta con todos tus datos</strong> en cualquier momento desde Perfil → Borrar mi cuenta. También puedes pedir acceso, corrección o borrado escribiendo a ${contacto}, y reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
      </div>

      <p class="nota">Base legal: tu consentimiento al usar la app. Última actualización: noviembre de 2026.</p>
    </section>
  `);
}
