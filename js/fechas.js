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
