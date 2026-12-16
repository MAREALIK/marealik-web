import { createClient } from "@supabase/supabase-js";

// Proyecto de la demo (datos de ejemplo). Llave pública: las reglas de la base limitan lo que puede hacer.
export const DEMO_URL = "https://vzspnkntzawndzfmqurs.supabase.co";
export const sb = createClient(DEMO_URL, "sb_publishable_Zz60oTllhbPe1bss3iLBYg_Oz1YQ-K3", {
  auth: { persistSession: true, storageKey: "marealik-demo" }
});

// Proyecto de la página: aquí se registra el prospecto que entra a la demo (solo puede insertar)
export const WEB_URL = "https://cchaxwveuvjnhsovmfhp.supabase.co";
export const WEB_KEY = "sb_publishable_S-oA6Mukg2XdEfgP9JqpdQ_8xBe7Ujw";

export const CHOFER = { id: 2, nombre: "Luis Herrera", unidad: 14 };
