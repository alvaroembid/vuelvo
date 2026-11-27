// Cálculos de la zona: qué amistades estarán cerca de mis pueblos y cuándo coincidimos.
// Son funciones puras (sin Supabase) para poder probarlas con datos inventados.
import { distanciaKm } from './municipios.js';

function aFecha(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
}
function aISO(fecha) {
  return new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function sumarDias(iso, n) {
  const f = aFecha(iso);
  f.setDate(f.getDate() + n);
  return aISO(f);
}

export function solapan(a1, a2, b1, b2) {
  return a1 <= b2 && b1 <= a2;
}

// El finde de esta semana (de viernes a domingo). De lunes a jueves, el próximo.
export function finDeSemana(hoy) {
  const dia = aFecha(hoy).getDay(); // 0 domingo … 6 sábado
  const hastaViernes = { 0: -2, 1: 4, 2: 3, 3: 2, 4: 1, 5: 0, 6: -1 }[dia];
  const viernes = sumarDias(hoy, hastaViernes);
  return { desde: viernes, hasta: sumarDias(viernes, 2) };
}

// Lunes de la semana de una fecha.
export function lunesDe(iso) {
  const dia = aFecha(iso).getDay();
  return sumarDias(iso, dia === 0 ? -6 : 1 - dia);
}

const punto = (x) => ({ lat: x.lat, lon: x.lon });

/**
 * Devuelve las fechas de mis amistades que caen en mi zona, con sus coincidencias conmigo.
 * - Una fecha está "en la zona" si su pueblo está a radioKm o menos de alguno de mis pueblos
 *   o del pueblo de alguna de mis fechas.
 * - "Coincidimos" si además nuestras fechas se solapan y nuestros pueblos están a radioKm o menos.
 */
export function calcularZona({ misPueblos, misEstancias, amistades, estanciasAmistades, radioKm, hoy }) {
  const porId = new Map(amistades.map((a) => [a.id, a]));
  const referencias = [
    ...misPueblos.map((p) => ({ ...punto(p), nombre: p.nombre })),
    ...misEstancias.map((e) => ({ ...punto(e), nombre: e.nombre_pueblo })),
  ];

  const resultado = [];
  for (const e of estanciasAmistades) {
    if (e.hasta < hoy) continue;
    const persona = porId.get(e.usuario_id);
    if (!persona) continue;

    let cercano = null;
    for (const r of referencias) {
      const d = distanciaKm(punto(e), r);
      if (!cercano || d < cercano.distancia) cercano = { distancia: d, pueblo: r.nombre };
    }
    if (!cercano || cercano.distancia > radioKm) continue;

    const coincidencias = [];
    for (const mia of misEstancias) {
      if (!solapan(e.desde, e.hasta, mia.desde, mia.hasta)) continue;
      const d = distanciaKm(punto(e), punto(mia));
      if (d > radioKm) continue;
      coincidencias.push({
        miEstancia: mia,
        desde: e.desde > mia.desde ? e.desde : mia.desde,
        hasta: e.hasta < mia.hasta ? e.hasta : mia.hasta,
        distancia: d,
      });
    }

    resultado.push({ estancia: e, persona, cercano, coincidencias });
  }
  resultado.sort((a, b) => (a.estancia.desde < b.estancia.desde ? -1 : 1));
  return resultado;
}

// Agrupa por semanas (de lunes a domingo) las próximas N semanas.
export function porSemanas({ zona, misEstancias, hoy, semanas = 8 }) {
  const lista = [];
  let lunes = lunesDe(hoy);
  for (let i = 0; i < semanas; i++) {
    const domingo = sumarDias(lunes, 6);
    // Cada fecha sale una sola vez: en la semana en que empieza (o en esta, si ya ha empezado).
    const empieza = (e) => (e.desde > hoy ? e.desde : hoy);
    const enSemana = (e) => empieza(e) >= lunes && empieza(e) <= domingo;
    const amistades = zona.filter((z) => enSemana(z.estancia));
    const mias = misEstancias.filter(enSemana);
    if (amistades.length || mias.length) lista.push({ lunes, domingo, amistades, mias });
    lunes = sumarDias(lunes, 7);
  }
  return lista;
}

export function textoDistancia(km) {
  if (km < 1) return 'en el mismo pueblo';
  return `a ${Math.round(km)} km`;
}
