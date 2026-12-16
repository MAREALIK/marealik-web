// Asistente de la demo: responde preguntas libres con los datos de Transportes del Valle
// y lee tickets de diesel con visión. Límite de preguntas por visitante.
import { createClient } from "npm:@supabase/supabase-js@2";

const LIMITE = 10;
const MODELO = "claude-haiku-5-5";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const TZ = "America/Mexico_City";
const hoyMX = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());

async function resumen(sb: any, uid: string) {
  const hoy = hoyMX();
  const hace30 = new Date(Date.now() - 30 * 864e5).toISOString();
  const [emp, uni, asis, cargas, rep, gas, pres, metas, hitos, caps] = await Promise.all([
    sb.from("empleados").select("id,nombre,puesto,area,sucursal"),
    sb.from("unidades").select("id,nombre,modelo,placas,chofer_id,estado,ruta,km_actual,rend_meta"),
    sb.from("asistencias").select("empleado_id,entrada,salida,retardo,falta").eq("fecha", hoy),
    sb.from("cargas_diesel").select("unidad_id,fecha,litros,precio,km").gte("fecha", hace30),
    sb.from("reparaciones").select("unidad_id,fecha,concepto,taller,costo"),
    sb.from("gastos").select("fecha,area,concepto,monto").gte("fecha", hace30.slice(0, 10)),
    sb.from("presupuestos").select("*"), sb.from("metas").select("*"), sb.from("hitos").select("*"),
    sb.from("capturas").select("tipo,creado,datos,lat,lng").eq("user_id", uid).order("creado", { ascending: false }).limit(20)
  ]);
  const nombre = Object.fromEntries((emp.data || []).map((e: any) => [e.id, e.nombre]));
  const hora = (t: string) => t ? new Date(t).toLocaleTimeString("es-MX", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }) : null;
  const asistencia = (asis.data || []).map((a: any) => ({ empleado: nombre[a.empleado_id], entrada: hora(a.entrada), retardo: a.retardo, falta: a.falta }));
  const porUnidad: Record<string, any> = {};
  for (const u of uni.data || []) {
    const c = (cargas.data || []).filter((x: any) => x.unidad_id === u.id).sort((a: any, b: any) => b.km - a.km);
    const litros = c.reduce((s: number, x: any) => s + +x.litros, 0);
    const diesel = c.reduce((s: number, x: any) => s + x.litros * x.precio, 0);
    const km = c.length > 1 ? c[0].km - c[c.length - 1].km : 0;
    const r = (rep.data || []).filter((x: any) => x.unidad_id === u.id);
    porUnidad[u.nombre] = { chofer: nombre[u.chofer_id], modelo: u.modelo, estado: u.estado, ruta: u.ruta, km_30_dias: km, litros_30_dias: Math.round(litros),
      diesel_30_dias_mxn: Math.round(diesel), rendimiento_km_l: km ? +(km / (litros - +(c[c.length - 1]?.litros || 0))).toFixed(2) : null,
      reparaciones: r.map((x: any) => `${x.concepto} ${x.fecha} $${x.costo}`), reparaciones_total_mxn: r.reduce((s: number, x: any) => s + +x.costo, 0) };
  }
  const areas: Record<string, number> = {};
  for (const g of gas.data || []) areas[g.area] = (areas[g.area] || 0) + +g.monto;
  areas["Combustible"] = Object.values(porUnidad).reduce((s: number, u: any) => s + u.diesel_30_dias_mxn, 0);
  return {
    empresa: "Transportes del Valle (empresa de ejemplo), Puebla. 50 empleados, 14 unidades.", hoy,
    asistencia_hoy: asistencia, empleados: emp.data, unidades: porUnidad,
    gastos_30_dias_por_area_mxn: areas, presupuesto_mensual_mxn: Object.fromEntries((pres.data || []).map((p: any) => [p.area, +p.mensual])),
    metas_del_mes: metas.data, hitos: hitos.data,
    capturas_del_chofer_luis_herrera_hoy: (caps.data || []).map((c: any) => ({ tipo: c.tipo, hora: hora(c.creado), datos: c.datos }))
  };
}

// ===== Motor de IA: Gemini (capa gratuita) o Claude si se configura su llave =====
let modeloGemini: string | null = null;
async function eligeGemini(llave: string) {
  if (modeloGemini) return modeloGemini;
  const fijo = Deno.env.get("GEMINI_MODEL");
  if (fijo) return (modeloGemini = fijo.startsWith("models/") ? fijo : "models/" + fijo);
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": llave } });
  if (!r.ok) throw new Error("gemini modelos " + r.status);
  const d = await r.json();
  const ver = (n: string) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || "0");
  const lista = (d.models || []).filter((m: any) => (m.supportedGenerationMethods || []).includes("generateContent")
    && /gemini-[\d.]+-flash/.test(m.name) && !/(image|tts|audio|live|embedding|exp|thinking)/.test(m.name));
  lista.sort((x: any, y: any) => (/lite/.test(x.name) ? 1 : 0) - (/lite/.test(y.name) ? 1 : 0) || (/preview/.test(x.name) ? 1 : 0) - (/preview/.test(y.name) ? 1 : 0) || ver(y.name) - ver(x.name));
  if (!lista.length) throw new Error("gemini sin modelo flash");
  return (modeloGemini = lista[0].name);
}

async function ia(sistema: string | null, partes: any[], maxTokens: number) {
  const gem = Deno.env.get("GEMINI_API_KEY"), ant = Deno.env.get("ANTHROPIC_API_KEY");
  if (gem) {
    const modelo = await eligeGemini(gem);
    const cuerpo: any = { contents: [{ role: "user", parts: partes.map(p => p.imagen ? { inline_data: { mime_type: "image/jpeg", data: p.imagen } } : { text: p.texto }) }],
      generationConfig: { maxOutputTokens: Math.max(maxTokens, 1024), temperature: 0.3 } };
    if (sistema) cuerpo.systemInstruction = { parts: [{ text: sistema }] };
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/${modelo}:generateContent`, { method: "POST", headers: { "x-goog-api-key": gem, "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
    if (!r.ok) { if (r.status === 404) modeloGemini = null; throw new Error("gemini " + r.status + " " + (await r.text()).slice(0, 200)); }
    const d = await r.json();
    return (d.candidates?.[0]?.content?.parts || []).filter((x: any) => x.text && !x.thought).map((x: any) => x.text).join("").trim();
  }
  if (ant) {
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": ant, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODELO, max_tokens: maxTokens, ...(sistema ? { system: sistema } : {}), messages: [{ role: "user", content: partes.map(p => p.imagen ? { type: "image", source: { type: "base64", media_type: "image/jpeg", data: p.imagen } } : { type: "text", text: p.texto }) }] }) });
    if (!r.ok) throw new Error("claude " + r.status + " " + (await r.text()).slice(0, 200));
    const d = await r.json();
    return (d.content || []).filter((x: any) => x.type === "text").map((x: any) => x.text).join("").trim();
  }
  throw new Error("sin_llave");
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
  if (!Deno.env.get("GEMINI_API_KEY") && !Deno.env.get("ANTHROPIC_API_KEY")) return json({ error: "sin_llave" }, 503);

  // Límite por visitante
  const { data: uso } = await sb.from("asistente_uso").select("preguntas").eq("user_id", uid).maybeSingle();
  const usadas = uso?.preguntas || 0;
  if (usadas >= LIMITE) return json({ error: "limite" }, 429);
  await sb.from("asistente_uso").upsert({ user_id: uid, preguntas: usadas + 1, actualizado: new Date().toISOString() });

  try {
    if (b.modo === "ticket") {
      const img = String(b.imagen || "");
      if (!img || img.length > 1_500_000) return json({ error: "imagen" }, 400);
      const t = await ia(null, [{ imagen: img }, { texto: "Si la foto muestra un ticket de combustible, extrae los datos. Responde SOLO con JSON sin texto extra: {\"litros\": número|null, \"precio_litro\": número|null, \"total\": número|null, \"estacion\": texto|null}. Si no es un ticket o no se lee, pon todo en null." }], 300);
      const m = t.match(/\{[\s\S]*\}/);
      let ticket = { litros: null, precio_litro: null, total: null, estacion: null };
      try { if (m) ticket = { ...ticket, ...JSON.parse(m[0]) }; } catch { /* sin datos */ }
      return json({ ticket, usadas: usadas + 1 });
    }

    const pregunta = String(b.pregunta || "").slice(0, 300).trim();
    if (!pregunta) return json({ error: "pregunta" }, 400);
    const datos = await resumen(sb, uid);
    const sistema = `Eres el asistente de la app de Transportes del Valle, una empresa de transporte de Puebla. Le hablas al dueño.
Responde en español de México, directo y breve: 2 a 4 líneas, con cifras concretas en pesos y unidades.
Usa SOLO los datos de abajo. Si la pregunta no se puede contestar con ellos, dilo en una línea y sugiere qué sí puedes responder.
Marca las cifras clave con **negritas**. No uses tablas ni listas largas. No inventes datos.
Al final agrega una línea que empiece con "Fuente:" diciendo de qué datos salió la respuesta.
DATOS (JSON):
${JSON.stringify(datos)}`;
    const respuesta = await ia(sistema, [{ texto: pregunta }], 500);
    return json({ respuesta, usadas: usadas + 1 });
  } catch (e) {
    await sb.from("asistente_uso").upsert({ user_id: uid, preguntas: usadas, actualizado: new Date().toISOString() });
    return json({ error: "falla", detalle: String(e).slice(0, 200) }, 502);
  }
});

