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
  // El visitante puede tener su celular enlazado: se leen las capturas de todo su grupo
  const { data: v } = await sb.from("vinculos").select("grupo").eq("user_id", uid).maybeSingle();
  const grupo = v?.grupo || uid;
  const { data: miembrosData } = await sb.from("vinculos").select("user_id").eq("grupo", grupo);
  const miembros = [...new Set([uid, grupo, ...(miembrosData || []).map((m: any) => m.user_id)])];
  const [cli, fac, pag] = await Promise.all([
    sb.from("clientes").select("id,nombre,contacto,dias_credito"), sb.from("facturas_cobrar").select("id,cliente_id,folio,vence,concepto,monto,pagado"),
    sb.from("pagos_visita").select("monto,factura_id").in("user_id", miembros)
  ]);
  const hace30 = new Date(Date.now() - 30 * 864e5).toISOString();
  const [emp, uni, asis, cargas, rep, gas, pres, metas, hitos, caps, ofi] = await Promise.all([
    sb.from("empleados").select("id,nombre,puesto,area,sucursal"),
    sb.from("unidades").select("id,nombre,modelo,placas,chofer_id,estado,ruta,km_actual,rend_meta"),
    sb.from("asistencias").select("empleado_id,entrada,salida,retardo,falta").eq("fecha", hoy),
    sb.from("cargas_diesel").select("unidad_id,fecha,litros,precio,km").gte("fecha", hace30),
    sb.from("reparaciones").select("unidad_id,fecha,concepto,taller,costo"),
    sb.from("gastos").select("fecha,area,concepto,proveedor,monto").gte("fecha", hace30.slice(0, 10)),
    sb.from("presupuestos").select("*"), sb.from("metas").select("*"), sb.from("hitos").select("*"),
    sb.from("capturas").select("tipo,creado,datos,lat,lng").in("user_id", miembros).order("creado", { ascending: false }).limit(20),
    sb.from("gastos_oficina").select("fecha,area,concepto,proveedor,monto,metodo,factura").in("user_id", miembros).order("creado", { ascending: false }).limit(50)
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
  for (const g of [...(gas.data || []), ...(ofi.data || [])]) areas[g.area] = (areas[g.area] || 0) + +g.monto;
  const admin = (gas.data || []).filter((g: any) => g.area === "Administración").map((g: any) => ({ fecha: g.fecha, concepto: g.concepto, proveedor: g.proveedor, monto: +g.monto }));
  areas["Combustible"] = Object.values(porUnidad).reduce((s: number, u: any) => s + u.diesel_30_dias_mxn, 0);
  const pagadoVisita: Record<number, number> = {};
  for (const p of pag.data || []) pagadoVisita[p.factura_id] = (pagadoVisita[p.factura_id] || 0) + +p.monto;
  const hoyMs = new Date(hoy + "T12:00:00").getTime();
  const cobranza = (cli.data || []).map((c: any) => {
    const fs = (fac.data || []).filter((f: any) => f.cliente_id === c.id).map((f: any) => ({ ...f, saldo: Math.max(0, +f.monto - +f.pagado - (pagadoVisita[f.id] || 0)), dias_vencida: Math.round((hoyMs - new Date(f.vence + "T12:00:00").getTime()) / 864e5) })).filter((f: any) => f.saldo > 0.5);
    return { cliente: c.nombre, contacto: c.contacto, dias_credito: c.dias_credito, saldo: Math.round(fs.reduce((s: number, f: any) => s + f.saldo, 0)), vencido: Math.round(fs.filter((f: any) => f.dias_vencida > 0).reduce((s: number, f: any) => s + f.saldo, 0)), factura_mas_vieja_dias: Math.max(0, ...fs.map((f: any) => f.dias_vencida)), facturas_abiertas: fs.length };
  }).sort((a: any, b: any) => b.vencido - a.vencido);
  return {
    cobranza_por_cliente: cobranza,
    cobranza_totales: { por_cobrar: cobranza.reduce((s: number, c: any) => s + c.saldo, 0), vencido: cobranza.reduce((s: number, c: any) => s + c.vencido, 0) },
    empresa: "Transportes del Valle (empresa de ejemplo), Puebla. 50 empleados, 14 unidades.", hoy,
    conteos: {
      empleados_total: (emp.data || []).length,
      por_puesto: (emp.data || []).reduce((a: any, e: any) => (a[e.puesto] = (a[e.puesto] || 0) + 1, a), {}),
      por_area: (emp.data || []).reduce((a: any, e: any) => (a[e.area] = (a[e.area] || 0) + 1, a), {}),
      presentes_hoy: asistencia.filter((a: any) => !a.falta).length, faltas_hoy: asistencia.filter((a: any) => a.falta).length,
      retardos_hoy: asistencia.filter((a: any) => a.retardo).length,
      unidades_por_estado: (uni.data || []).reduce((a: any, u: any) => (a[u.estado] = (a[u.estado] || 0) + 1, a), {})
    },
    nota: "Usa 'conteos' para cualquier total; no cuentes a mano. Luis Herrera (chofer de la unidad 14) aparece en asistencia solo si ya registró su entrada en capturas.",
    asistencia_hoy: asistencia, empleados: emp.data, unidades: porUnidad,
    gastos_30_dias_por_area_mxn: areas, presupuesto_mensual_mxn: Object.fromEntries((pres.data || []).map((p: any) => [p.area, +p.mensual])),
    metas_del_mes: metas.data, hitos: hitos.data,
    gastos_administracion_30_dias: admin,
    gastos_capturados_hoy_por_la_oficina_sofia_mendez: ofi.data,
    capturas_del_chofer_luis_herrera_hoy: (caps.data || []).map((c: any) => ({ tipo: c.tipo, hora: hora(c.creado), datos: c.datos }))
  };
}

// ===== Motor de IA: Gemini (capa gratuita) o Claude si se configura su llave =====
let modelosGemini: string[] | null = null;
async function listaGemini(llave: string) {
  if (modelosGemini) return modelosGemini;
  const fijo = Deno.env.get("GEMINI_MODEL");
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": llave }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("gemini modelos " + r.status);
  const d = await r.json();
  const ver = (n: string) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || "0");
  const lista = (d.models || []).filter((m: any) => (m.supportedGenerationMethods || []).includes("generateContent")
    && /gemini-[\d.]+-flash/.test(m.name) && !/(image|tts|audio|live|embedding|exp|thinking)/.test(m.name)).map((m: any) => m.name);
  // Flash-Lite más nuevo primero (rápido en la capa gratuita; los totales ya van precalculados),
  // luego el Flash más nuevo y otro Lite de respaldo. Los preview quedan fuera.
  const estables = lista.filter((n: string) => !/preview/.test(n)).sort((x: string, y: string) => ver(y) - ver(x));
  const lites = estables.filter((n: string) => /lite/.test(n)), flashes = estables.filter((n: string) => !/lite/.test(n));
  const orden = [lites[0], flashes[0], lites[1], flashes[1]].filter(Boolean) as string[];
  if (fijo) orden.unshift(fijo.startsWith("models/") ? fijo : "models/" + fijo);
  if (!orden.length) throw new Error("gemini sin modelo flash");
  return (modelosGemini = [...new Set(orden)].slice(0, 4));
}

async function ia(sistema: string | null, partes: any[], maxTokens: number) {
  const gem = Deno.env.get("GEMINI_API_KEY"), ant = Deno.env.get("ANTHROPIC_API_KEY");
  if (gem) {
    const modelos = await listaGemini(gem);
    const cuerpo: any = { contents: [{ role: "user", parts: partes.map(p => p.imagen ? { inline_data: { mime_type: "image/jpeg", data: p.imagen } } : { text: p.texto }) }],
      generationConfig: { maxOutputTokens: Math.max(maxTokens, 1024), temperature: 0.3 } };
    console.log("modelos gemini", modelos.join(","));
    if (sistema) cuerpo.systemInstruction = { parts: [{ text: sistema }] };
    let ultimo = "";
    const inicio = Date.now();
    for (const modelo of modelos) {
      if (Date.now() - inicio > 32000) break;
      let r: Response;
      try {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/${modelo}:generateContent`, { method: "POST", headers: { "x-goog-api-key": gem, "Content-Type": "application/json" }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(13000) });
      } catch (_e) { ultimo = modelo + " tardó demasiado"; console.log("tardó", modelo); continue; }
      if (r.ok) {
        const d = await r.json();
        const txt = (d.candidates?.[0]?.content?.parts || []).filter((x: any) => x.text && !x.thought).map((x: any) => x.text).join("").trim();
        if (txt) { console.log("respondió", modelo, Date.now() - inicio, "ms"); return txt; }
        ultimo = modelo + " sin texto";
        continue;
      }
      ultimo = modelo + " " + r.status + " " + (await r.text()).slice(0, 120);
      console.log("falló", ultimo);
      if (![404, 429, 500, 503].includes(r.status)) break;
    }
    if (!ant) throw new Error("gemini " + ultimo);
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
    if (b.modo === "factura") {
      const img = String(b.imagen || "");
      if (!img || img.length > 1_500_000) return json({ error: "imagen" }, 400);
      const t = await ia(null, [{ imagen: img }, { texto: "Si la foto muestra una factura, nota o recibo de compra, extrae los datos. Responde SOLO con JSON sin texto extra: {\"proveedor\": texto|null, \"concepto\": texto corto|null, \"total\": número|null, \"fecha\": \"AAAA-MM-DD\"|null, \"es_factura\": true|false}. Si no se lee, pon todo en null." }], 300);
      const m = t.match(/\{[\s\S]*\}/);
      let factura = { proveedor: null, concepto: null, total: null, fecha: null, es_factura: false };
      try { if (m) factura = { ...factura, ...JSON.parse(m[0]) }; } catch { /* sin datos */ }
      return json({ factura, usadas: usadas + 1 });
    }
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
    const sistema = `Eres el asistente de la app de Transportes del Valle, una empresa de transporte de Puebla. Le hablas al ${b.rol === "oficina" ? "personal de administración (Sofía Méndez)" : "dueño"}.${b.contexto ? ` Ahora está viendo la sección "${String(b.contexto).slice(0, 30)}" de la app; si la pregunta es ambigua, interprétala en ese contexto.` : ""}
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

