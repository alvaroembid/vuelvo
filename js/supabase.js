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
export function urlDeVuelta() {
  return window.location.origin + window.location.pathname;
}
