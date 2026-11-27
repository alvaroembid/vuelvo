# Vuelvo: lo que tienes que hacer tú

Vamos de uno en uno. Primero Supabase. Google lo haremos cuando esto funcione.

## ¿Qué es Supabase?
Es el "almacén" de la app, en internet. Guarda quién se ha registrado y, más adelante, los pueblos y las fechas. Es gratis.
Tú creas el almacén y me dices su dirección. Yo conecto la app a él.

## Paso 1. Crear la cuenta (2 minutos)
1. Abre **supabase.com**.
2. Pulsa el botón verde **Start your project**.
3. Pulsa **Continue with GitHub** y entra con tu cuenta de GitHub.

## Paso 2. Crear el proyecto (3 minutos)
1. Pulsa **New project**.
2. Rellena solo esto:
   - **Project name:** `vuelvo`
   - **Database Password:** pulsa **Generate a password** y guárdala en algún sitio seguro. No me la pases. Seguramente no la necesites nunca.
   - **Region:** elige una que diga **EU** (Europa).
3. Pulsa **Create new project** y espera 1 o 2 minutos a que termine.

## Paso 3. Copiar dos datos y pegármelos en el chat (2 minutos)
1. Arriba, pulsa el botón **Connect**. Si no lo ves, ve a ⚙️ **Project Settings → API Keys**.
2. Busca y copia estos dos datos:
   - **Project URL**: una dirección del estilo `https://abcdefgh.supabase.co`
   - **anon public** (puede llamarse *publishable*): un texto muy largo
3. Pégamelos en el chat, así:
   > URL: https://abcdefgh.supabase.co
   > Clave: eyJhbGciOi... (o sb_publishable_...)

Estos dos datos son como la dirección y el timbre de una casa. Son públicos, no pasa nada por compartirlos.
⚠️ Hay otra clave que se llama **service_role** o **secret**. Esa es la llave maestra: no la copies ni me la pases nunca.

---
Con esto ya puedo conectar la app. Después te pediré dos ajustes pequeños dentro de Supabase y te diré exactamente dónde hacer clic.
