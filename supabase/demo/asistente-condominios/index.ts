// Asistente de la demo de condominios (Altavista Administración). Comparte el límite de preguntas con el resto de las demos.
import { createClient } from "npm:@supabase/supabase-js@2";

const LIMITE = 10;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const TZ = "America/Mexico_City";
const hoyMX = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());

async function resumenC(sb: any, uid: string) {
  const hoy = hoyMX(), mes = hoy.slice(0, 7);
  const { data: v } = await sb.from("vinculos").select("grupo").eq("user_id", uid).maybeSingle();
  const grupo = v?.grupo || uid;
  const { data: mm } = await sb.from("vinculos").select("user_id").eq("grupo", grupo);
  const miembros = [...new Set([uid, grupo, ...(mm || []).map((m: any) => m.user_id)])];
  const [con, cas, pag, rep, vis, gas, res, vot, ev] = await Promise.all([
    sb.from("c_condominios").select("*"), sb.from("c_casas").select("*"), sb.from("c_pagos").select("casa_id,mes,monto").eq("mes", mes),
    sb.from("c_reportes").select("*"), sb.from("c_visitas_base").select("condominio_id,tipo,hora").lte("hora", new Date().toISOString()),
    sb.from("c_gastos").select("*"), sb.from("c_reservas").select("*"), sb.from("c_votaciones").select("*"),
    sb.from("c_eventos").select("tipo,casa_id,condominio_id,datos,creado").in("user_id", miembros).gte("creado", hoy + "T06:00:00Z")
  ]);
  const evs = ev.data || [];
  const C: any = Object.fromEntries((con.data || []).map((c: any) => [c.id, c]));
  const pagado: any = {}; evs.filter((e: any) => e.tipo === "pago").forEach((e: any) => { pagado[e.casa_id] = (pagado[e.casa_id] || 0) + (+e.datos.meses || 1); });
  const casas = (cas.data || []).map((k: any) => { const meses = Math.max(0, k.meses_debe - (pagado[k.id] || 0)); const cuota = +C[k.condominio_id].cuota;
    return { condominio: C[k.condominio_id].nombre, casa: k.clave, propietario: k.propietario, meses_debe: meses, adeudo: Math.round(meses * cuota + (meses >= 2 ? (meses - 1) * cuota * 0.05 : 0)), ultimo_pago: k.ultimo_pago }; });
  const cambios: any = {}; evs.filter((e: any) => e.tipo === "reporte_estado").forEach((e: any) => { cambios[e.datos.reporte] = e.datos.estado; });
  const clave: any = Object.fromEntries((cas.data || []).map((k: any) => [k.id, k.clave]));
  const reportes = [...(rep.data || []).map((r: any) => ({ condominio: C[r.condominio_id].nombre, casa: clave[r.casa_id], tipo: r.categoria, descripcion: r.descripcion, prioridad: r.prioridad, estado: cambios["b" + r.id] || r.estado, creado: r.creado.slice(0, 10) })),
    ...evs.filter((e: any) => e.tipo === "reporte").map((e: any) => ({ condominio: C[e.condominio_id].nombre, casa: clave[e.casa_id], tipo: e.datos.categoria, descripcion: e.datos.descripcion, estado: "abierto", creado: hoy }))];
  const porCondo = (con.data || []).map((c: any) => {
    const cs = casas.filter((k: any) => k.condominio === c.nombre);
    const cobrado = (pag.data || []).filter((p: any) => (cas.data || []).find((k: any) => k.id === p.casa_id)?.condominio_id === c.id).reduce((s: number, p: any) => s + +p.monto, 0)
      + evs.filter((e: any) => e.tipo === "pago" && e.condominio_id === c.id).reduce((s: number, e: any) => s + +e.datos.monto, 0);
    const gastos = (gas.data || []).filter((g: any) => g.condominio_id === c.id);
    return { condominio: c.nombre, casas: cs.length, cuota: +c.cuota, al_corriente: cs.filter((k: any) => !k.meses_debe).length, deben_1_mes: cs.filter((k: any) => k.meses_debe === 1).length,
      deben_2_o_mas: cs.filter((k: any) => k.meses_debe >= 2).length, deben_mas_de_3_meses: cs.filter((k: any) => k.meses_debe > 3).length, adeudo_de_los_que_deben_mas_de_3_meses: cs.filter((k: any) => k.meses_debe > 3).reduce((s: number, k: any) => s + k.adeudo, 0), adeudo_de_los_que_deben_2_o_mas: cs.filter((k: any) => k.meses_debe >= 2).reduce((s: number, k: any) => s + k.adeudo, 0), adeudo_total: cs.reduce((s: number, k: any) => s + k.adeudo, 0), esperado_mes: cs.length * +c.cuota, cobrado_mes: cobrado,
      gastos_mes: gastos.reduce((s: number, g: any) => s + +g.monto, 0), fondo_reserva: +c.fondo_reserva, visitas_hoy: (vis.data || []).filter((x: any) => x.condominio_id === c.id).length };
  });
  return {
    empresa: "Altavista Administración (administradora de ejemplo) con 3 condominios en Puebla.", hoy, mes,
    totales: { casas: casas.length, al_corriente: casas.filter((k: any) => !k.meses_debe).length, adeudo_total: casas.reduce((s: number, k: any) => s + k.adeudo, 0),
      cobrado_mes: porCondo.reduce((s: number, c: any) => s + c.cobrado_mes, 0), esperado_mes: porCondo.reduce((s: number, c: any) => s + c.esperado_mes, 0), reportes_sin_resolver: reportes.filter((r: any) => r.estado !== "resuelto").length },
    por_condominio: porCondo,
    casas_con_adeudo: casas.filter((k: any) => k.meses_debe > 0).sort((a: any, b: any) => b.adeudo - a.adeudo),
    reportes, gastos_del_mes: (gas.data || []).map((g: any) => ({ condominio: C[g.condominio_id].nombre, concepto: g.concepto, proveedor: g.proveedor, monto: +g.monto, categoria: g.categoria })),
    reservas: (res.data || []).map((r: any) => ({ condominio: C[r.condominio_id].nombre, area: r.area, fecha: r.fecha, hora: r.hora, casa: clave[r.casa_id] })),
    votaciones: (vot.data || []).map((x: any) => ({ condominio: C[x.condominio_id].nombre, pregunta: x.pregunta, opciones: x.opciones, votos: x.votos })),
    nota: "Rojo = debe 2 meses o más, amarillo = 1 mes, verde = al corriente. Usa 'totales' y 'por_condominio' para totales y conteos (ya vienen calculados por rango de meses); no sumes a mano. Responde exactamente el rango que pregunten."
  };
}

let modelos: string[] | null = null;
async function listaGemini(llave: string) {
  if (modelos) return modelos;
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": llave }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("gemini modelos " + r.status);
  const d = await r.json();
  const ver = (n: string) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || "0");
  const lista = (d.models || []).filter((m: any) => (m.supportedGenerationMethods || []).includes("generateContent") && /gemini-[\d.]+-flash/.test(m.name)
    && !/(image|tts|audio|live|embedding|exp|thinking|preview)/.test(m.name)).map((m: any) => m.name).sort((x: string, y: string) => ver(y) - ver(x));
  const lites = lista.filter((n: string) => /lite/.test(n)), flashes = lista.filter((n: string) => !/lite/.test(n));
  return (modelos = [lites[0], flashes[0], lites[1], flashes[1]].filter(Boolean) as string[]);
}

async function ia(sistema: string, pregunta: string) {
  const gem = Deno.env.get("GEMINI_API_KEY");
  if (!gem) throw new Error("sin_llave");
  const cuerpo = { systemInstruction: { parts: [{ text: sistema }] }, contents: [{ role: "user", parts: [{ text: pregunta }] }], generationConfig: { maxOutputTokens: 1024, temperature: 0.3 } };
  const inicio = Date.now(); let ultimo = "";
  for (const modelo of await listaGemini(gem)) {
    if (Date.now() - inicio > 32000) break;
    let r: Response;
    try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/${modelo}:generateContent`, { method: "POST", headers: { "x-goog-api-key": gem, "Content-Type": "application/json" }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(13000) }); }
    catch (_e) { ultimo = modelo + " tardó"; continue; }
    if (r.ok) { const d = await r.json(); const t = (d.candidates?.[0]?.content?.parts || []).filter((x: any) => x.text && !x.thought).map((x: any) => x.text).join("").trim(); if (t) return t; continue; }
    ultimo = modelo + " " + r.status;
    if (![404, 429, 500, 503].includes(r.status)) break;
  }
  throw new Error("gemini " + ultimo);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "metodo" }, 405);
  const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: u } = await sb.auth.getUser(token);
  if (!u?.user) return json({ error: "sesion" }, 401);
  const uid = u.user.id;
  let b: any = {};
  try { b = await req.json(); } catch { return json({ error: "json" }, 400); }
  if (!Deno.env.get("GEMINI_API_KEY")) return json({ error: "sin_llave" }, 503);
  const pregunta = String(b.pregunta || "").slice(0, 300).trim();
  if (!pregunta) return json({ error: "pregunta" }, 400);
  const { data: uso } = await sb.from("asistente_uso").select("preguntas").eq("user_id", uid).maybeSingle();
  const usadas = uso?.preguntas || 0;
  if (usadas >= LIMITE) return json({ error: "limite" }, 429);
  await sb.from("asistente_uso").upsert({ user_id: uid, preguntas: usadas + 1, actualizado: new Date().toISOString() });
  try {
    const datos = await resumenC(sb, uid);
    const ctx = b.contexto ? ` Ahora está viendo la sección "${String(b.contexto).slice(0, 30)}" de la app; si la pregunta es ambigua, interprétala en ese contexto.` : "";
    const sistema = `Eres el asistente de la app de Altavista Administración, una administradora de condominios de Puebla. Le hablas a la administradora (Claudia Ferrer).${ctx}
Responde en español de México, directo y breve: 2 a 4 líneas, con cifras concretas en pesos.
Usa SOLO los datos de abajo. Si la pregunta no se puede contestar con ellos, dilo en una línea y sugiere qué sí puedes responder.
Marca las cifras clave con **negritas**. No uses tablas ni listas largas. No inventes datos.
Al final agrega una línea que empiece con "Fuente:" diciendo de qué datos salió la respuesta.
DATOS (JSON):
${JSON.stringify(datos)}`;
    const respuesta = await ia(sistema, pregunta);
    return json({ respuesta, usadas: usadas + 1 });
  } catch (e) {
    await sb.from("asistente_uso").upsert({ user_id: uid, preguntas: usadas, actualizado: new Date().toISOString() });
    return json({ error: "falla", detalle: String(e).slice(0, 200) }, 502);
  }
});

