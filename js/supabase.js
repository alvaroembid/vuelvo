import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const configurado =
  SUPABASE_URL.startsWith('https://') && !SUPABASE_ANON_KEY.startsWith('PEGA_');

export const supabase = configurado
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

// Dirección a la que vuelve el usuario tras el enlace mágico o Google.
// Si hay una invitación pendiente, viaja en la dirección (?inv=...) por si el
// enlace del email se abre en otro navegador del móvil.
export function urlDeVuelta() {
  const base = window.location.origin + window.location.pathname;
  const inv = localStorage.getItem('vuelvo_invitacion_pendiente');
  return inv ? `${base}?inv=${encodeURIComponent(inv)}` : base;
}
