// Listado de municipios de España con coordenadas (fuente: Wikidata, CC0).
// Formato del archivo: { provincias: { "31": "Navarra", ... }, municipios: [[codigo, nombre, lat, lon], ...] }

let cache = null;

export function normalizar(texto) {
  return String(texto).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').trim();
}

export async function cargarMunicipios() {
  if (cache) return cache;
  const resp = await fetch(new URL('../data/municipios.json', import.meta.url));
  const datos = await resp.json();
  cache = datos.municipios.map(([codigo, nombre, lat, lon]) => ({
    codigo,
    nombre,
    provincia: datos.provincias[codigo.slice(0, 2)] || '',
    lat,
    lon,
    clave: normalizar(nombre),
  }));
  return cache;
}

// Devuelve los mejores resultados: primero los que empiezan por el texto.
export async function buscarMunicipios(texto, limite = 12) {
  const q = normalizar(texto);
  if (q.length < 2) return [];
  const lista = await cargarMunicipios();
  const empiezan = [];
  const contienen = [];
  for (const m of lista) {
    if (m.clave.startsWith(q)) empiezan.push(m);
    else if (m.clave.includes(q)) contienen.push(m);
  }
  empiezan.sort((a, b) => a.clave.length - b.clave.length);
  return empiezan.concat(contienen).slice(0, limite);
}

// Distancia en km entre dos puntos (fórmula del haversine).
export function distanciaKm(a, b) {
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
