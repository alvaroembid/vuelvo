// Formato de fechas en español.

function aFecha(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
}

const diaMes = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' });
const diaSemana = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });

// "del 5 al 8 de diciembre", "del 30 de diciembre al 2 de enero", "el 5 de diciembre"
export function rangoTexto(desde, hasta) {
  const a = aFecha(desde);
  const b = aFecha(hasta);
  if (desde === hasta) return `el ${diaMes.format(a)}`;
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) {
    return `del ${a.getDate()} al ${diaMes.format(b)}`;
  }
  return `del ${diaMes.format(a)} al ${diaMes.format(b)}`;
}

export function diaCorto(iso) {
  return diaSemana.format(aFecha(iso));
}

export function noches(desde, hasta) {
  return Math.round((aFecha(hasta) - aFecha(desde)) / 86400000);
}

// "hoy", "mañana", "en 5 días", "en 3 semanas", "ahora mismo"
export function cuandoTexto(desde, hasta, hoy) {
  if (desde <= hoy && hasta >= hoy) return 'ahora mismo';
  const dias = Math.round((aFecha(desde) - aFecha(hoy)) / 86400000);
  if (dias === 1) return 'mañana';
  if (dias < 14) return `en ${dias} días`;
  if (dias < 60) return `en ${Math.round(dias / 7)} semanas`;
  return `en ${Math.round(dias / 30)} meses`;
}

const corto = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });

// "vie 5 – dom 7 dic", "dom 30 nov – mar 2 dic", "sáb 6 dic"
const nombreDia = new Intl.DateTimeFormat('es-ES', { weekday: 'short' });
const nombreMes = new Intl.DateTimeFormat('es-ES', { month: 'short' });
const limpio = (t) => t.replace('.', '');
function diaYNumero(f) { return `${limpio(nombreDia.format(f))} ${f.getDate()}`; }
export function rangoCorto(desde, hasta) {
  const a = aFecha(desde);
  const b = aFecha(hasta);
  const mesB = limpio(nombreMes.format(b));
  if (desde === hasta) return `${diaYNumero(a)} ${mesB}`;
  if (a.getMonth() === b.getMonth()) return `${diaYNumero(a)} – ${diaYNumero(b)} ${mesB}`;
  return `${diaYNumero(a)} ${limpio(nombreMes.format(a))} – ${diaYNumero(b)} ${mesB}`;
}

// "Semana del 7 dic"
export function semanaTexto(lunes, hoy) {
  const lunesHoy = (() => { const d = aFecha(hoy); const dd = d.getDay(); d.setDate(d.getDate() + (dd === 0 ? -6 : 1 - dd)); return d; })();
  const l = aFecha(lunes);
  const diff = Math.round((l - lunesHoy) / 86400000 / 7);
  if (diff === 0) return 'Esta semana';
  if (diff === 1) return 'La semana que viene';
  return `Semana del ${corto.format(l)}`;
}
