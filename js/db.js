// Acceso a los datos en Supabase. Cada función lanza un error en español si algo falla.
import { supabase } from './supabase.js';

function comprobar({ data, error }, mensaje) {
  if (error) {
    console.error(mensaje, error);
    throw new Error(mensaje);
  }
  return data;
}

export async function usuarioActual() {
  const { data } = await supabase.auth.getUser();
  return data.user;
}

// ---------- Perfil ----------
export async function leerPerfil() {
  const usuario = await usuarioActual();
  const r = await supabase.from('perfiles').select('*').eq('id', usuario.id).maybeSingle();
  const perfil = comprobar(r, 'No se ha podido leer tu perfil.');
  if (perfil) return perfil;
  // Por si el perfil no se creó al registrarse.
  const nuevo = await supabase.from('perfiles')
    .insert({ id: usuario.id, nombre: usuario.user_metadata?.full_name || '' })
    .select().single();
  return comprobar(nuevo, 'No se ha podido crear tu perfil.');
}

export async function guardarPerfil(cambios) {
  const usuario = await usuarioActual();
  const r = await supabase.from('perfiles')
    .update({ ...cambios, actualizado: new Date().toISOString() })
    .eq('id', usuario.id).select().single();
  return comprobar(r, 'No se ha podido guardar tu perfil.');
}

// Reduce la foto a 512 px y la sube a la carpeta del usuario.
export async function subirFoto(archivo) {
  const usuario = await usuarioActual();
  const blob = await reducirImagen(archivo, 512);
  const ruta = `${usuario.id}/foto-${Date.now()}.jpg`;
  const { error } = await supabase.storage.from('fotos').upload(ruta, blob, { contentType: 'image/jpeg', upsert: true });
  if (error) { console.error(error); throw new Error('No se ha podido subir la foto.'); }
  return supabase.storage.from('fotos').getPublicUrl(ruta).data.publicUrl;
}

function reducirImagen(archivo, lado) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, lado / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(img.height * escala);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Imagen no válida'))), 'image/jpeg', 0.85);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => reject(new Error('No se ha podido leer la imagen.'));
    img.src = URL.createObjectURL(archivo);
  });
}

// ---------- Mis pueblos ----------
export async function leerMisPueblos() {
  const r = await supabase.from('pueblos_usuario').select('*').order('creado');
  return comprobar(r, 'No se han podido leer tus pueblos.');
}

export async function anadirPueblo(m) {
  const r = await supabase.from('pueblos_usuario')
    .insert({ codigo_ine: m.codigo, nombre: m.nombre, provincia: m.provincia, lat: m.lat, lon: m.lon })
    .select().single();
  if (r.error?.code === '23505') throw new Error(`${m.nombre} ya está en tus pueblos.`);
  return comprobar(r, 'No se ha podido añadir el pueblo.');
}

export async function quitarPueblo(id) {
  comprobar(await supabase.from('pueblos_usuario').delete().eq('id', id), 'No se ha podido quitar el pueblo.');
}

// ---------- Estancias ----------
export async function leerMisEstancias({ desdeHoy = true } = {}) {
  let q = supabase.from('estancias').select('*').order('desde');
  if (desdeHoy) q = q.gte('hasta', hoyISO());
  return comprobar(await q, 'No se han podido leer tus fechas.');
}

export async function guardarEstancia(estancia, id = null) {
  const fila = {
    codigo_ine: estancia.codigo,
    nombre_pueblo: estancia.nombre,
    provincia: estancia.provincia,
    lat: estancia.lat,
    lon: estancia.lon,
    desde: estancia.desde,
    hasta: estancia.hasta,
    nota: estancia.nota || null,
  };
  const r = id
    ? await supabase.from('estancias').update(fila).eq('id', id).select().single()
    : await supabase.from('estancias').insert(fila).select().single();
  return comprobar(r, 'No se han podido guardar las fechas.');
}

export async function borrarEstancia(id) {
  comprobar(await supabase.from('estancias').delete().eq('id', id), 'No se han podido borrar las fechas.');
}

export function hoyISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
