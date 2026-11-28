// Datos de conexión con Supabase (proyecto "vuelvo", región Europa).
// La clave "publishable" es pública por diseño: la seguridad real
// la ponen las reglas Row Level Security de la base de datos.
// NUNCA pongas aquí la clave "secret" / "service_role".
export const SUPABASE_URL = 'https://ddabtlsfhbzqmyvzzboh.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_5Bz2e693xbi4jT6cmD66ow_TByEGau3';

// Se pone a true cuando "Entrar con Google" esté configurado en Supabase.
export const GOOGLE_ACTIVADO = true;

// Se pone a true cuando el email de acceso incluya el código de 6 cifras
// (requiere configurar un servicio de correo propio en Supabase).
export const CODIGO_ACTIVADO = false;

// Acceso por email: apagado hasta tener un dominio propio y un correo (Resend),
// porque el correo gratuito de Supabase solo envía emails a la persona dueña del proyecto.
export const EMAIL_ACTIVADO = false;

// Email de contacto para temas de privacidad (aparece en el aviso de privacidad).
// PENDIENTE: confirmar con Álvaro qué email quiere mostrar.
export const CONTACTO_PRIVACIDAD = 'alvaroembid@gmail.com';
