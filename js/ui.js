// Utilidades pequeñas para pintar pantallas sin frameworks.

export function escapar(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

export function pintar(html) {
  const app = document.getElementById('app');
  app.innerHTML = html;
  window.scrollTo(0, 0);
  return app;
}

export function aviso(elemento, texto, tipo = 'info') {
  elemento.textContent = texto;
  elemento.className = `aviso aviso-${tipo}`;
  elemento.hidden = !texto;
}

// Mensaje flotante breve ("Guardado").
export function toast(texto) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
  }
  t.textContent = texto;
  t.classList.add('visible');
  clearTimeout(t._temporizador);
  t._temporizador = setTimeout(() => t.classList.remove('visible'), 2200);
}

export const logo = `<img class="logo" src="icons/icono-192.png" alt="" width="72" height="72" />`;

export function avatar(perfil, tamano = 44) {
  const inicial = escapar((perfil?.nombre || '?').trim().charAt(0).toUpperCase() || '?');
  return perfil?.foto_url
    ? `<img class="avatar" src="${escapar(perfil.foto_url)}" alt="" width="${tamano}" height="${tamano}" style="width:${tamano}px;height:${tamano}px" referrerpolicy="no-referrer" />`
    : `<span class="avatar avatar-inicial" style="width:${tamano}px;height:${tamano}px;font-size:${Math.round(tamano / 2.4)}px">${inicial}</span>`;
}

// Barra de navegación inferior.
export function navegacion(activa) {
  const item = (ruta, texto, icono) => `
    <a href="#/${ruta}" class="nav-item ${activa === ruta ? 'activo' : ''}" ${activa === ruta ? 'aria-current="page"' : ''}>
      ${icono}<span>${texto}</span>
    </a>`;
  return `
    <nav class="nav-inferior" aria-label="Secciones">
      ${item('inicio', 'Inicio', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/></svg>')}
      ${item('fechas', 'Mis fechas', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>')}
      ${item('amistades', 'Amistades', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M16.5 14.6c2.6.2 4.4 2 5 5"/></svg>')}
      ${item('perfil', 'Perfil', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>')}
    </nav>`;
}
