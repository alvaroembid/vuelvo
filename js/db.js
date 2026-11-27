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
  const usuario = await usuarioActual();
  // Filtrar por mí: desde la fase 3 también se pueden leer los pueblos de mis amistades.
  const r = await supabase.from('pueblos_usuario').select('*').eq('usuario_id', usuario.id).order('creado');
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
  const usuario = await usuarioActual();
  // Filtrar por mí: desde la fase 3 también se pueden leer las fechas de mis amistades.
  let q = supabase.from('estancias').select('*').eq('usuario_id', usuario.id).order('desde');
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

// ---------- Amistades e invitaciones (fase 3) ----------
const CLAVE_INVITACION = 'vuelvo_invitacion_pendiente';

export function guardarInvitacionPendiente(codigo) { localStorage.setItem(CLAVE_INVITACION, codigo); }
export function leerInvitacionPendiente() { return localStorage.getItem(CLAVE_INVITACION); }
export function borrarInvitacionPendiente() { localStorage.removeItem(CLAVE_INVITACION); }

// Devuelve mi invitación vigente (le quedan más de 7 días) o crea una nueva.
export async function miInvitacion() {
  const usuario = await usuarioActual();
  const enUnaSemana = new Date(Date.now() + 7 * 86400000).toISOString();
  const r = await supabase.from('invitaciones').select('*')
    .eq('creador', usuario.id).gt('caduca', enUnaSemana)
    .order('creada', { ascending: false }).limit(1);
  const existentes = comprobar(r, 'No se ha podido preparar tu invitación.');
  if (existentes.length) return existentes[0];
  const nueva = await supabase.from('invitaciones').insert({}).select().single();
  return comprobar(nueva, 'No se ha podido crear tu invitación.');
}

export function enlaceInvitacion(codigo) {
  return `${location.origin}${location.pathname}#/invitacion/${codigo}`;
}

export async function verInvitacion(codigo) {
  const r = await supabase.rpc('ver_invitacion', { p_codigo: codigo });
  const filas = comprobar(r, 'No se ha podido leer la invitación.');
  return filas[0] || null;
}

export async function aceptarInvitacion(codigo) {
  const { data, error } = await supabase.rpc('aceptar_invitacion', { p_codigo: codigo });
  if (error) {
    const m = error.message || '';
    if (m.includes('PROPIA')) throw new Error('Esta invitación es tuya. Compártela con tus amistades.');
    if (m.includes('CADUCADA')) throw new Error('Esta invitación ha caducado. Pide un enlace nuevo.');
    if (m.includes('NO_EXISTE')) throw new Error('Esta invitación no existe. Revisa el enlace.');
    console.error(error);
    throw new Error('No se ha podido aceptar la invitación.');
  }
  return data; // nombre de quien invitó
}

export async function misAmistades() {
  return comprobar(await supabase.rpc('mis_amistades'), 'No se han podido leer tus amistades.');
}

export async function quitarAmistad(otroId) {
  const usuario = await usuarioActual();
  const [a, b] = [usuario.id, otroId].sort();
  const r = await supabase.from('amistades').delete().eq('usuario_a', a).eq('usuario_b', b);
  comprobar(r, 'No se ha podido quitar la amistad.');
}

// ---------- Zona (fase 4) ----------
// Fechas y pueblos de mis amistades (la seguridad de Supabase solo deja ver los de amistades mutuas).
export async function leerDatosAmistades(ids) {
  if (!ids.length) return { estancias: [], pueblos: [] };
  const [e, p] = await Promise.all([
    supabase.from('estancias').select('*').in('usuario_id', ids).gte('hasta', hoyISO()).order('desde'),
    supabase.from('pueblos_usuario').select('*').in('usuario_id', ids),
  ]);
  return {
    estancias: comprobar(e, 'No se han podido leer las fechas de tus amistades.'),
    pueblos: comprobar(p, 'No se han podido leer los pueblos de tus amistades.'),
  };
}

// ---------- Borrar cuenta (fase 5, RGPD) ----------
// Borra las fotos de la persona y después su usuario (lo demás se borra en cascada).
export async function borrarMiCuenta() {
  const usuario = await usuarioActual();
  const { data: fotos } = await supabase.storage.from('fotos').list(usuario.id, { limit: 100 });
  if (fotos?.length) {
    await supabase.storage.from('fotos').remove(fotos.map((f) => `${usuario.id}/${f.name}`));
  }
  const { error } = await supabase.rpc('borrar_mi_cuenta');
  if (error) { console.error(error); throw new Error('No se ha podido borrar la cuenta. Inténtalo de nuevo.'); }
  borrarInvitacionPendiente();
  await supabase.auth.signOut();
}
