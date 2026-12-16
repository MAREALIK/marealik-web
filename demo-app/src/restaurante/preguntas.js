import { pesos, num, cant, hora } from "./datos.js";

/* Respuestas preparadas: salen de los datos de la demo en este momento */
export function preguntasR(calc, base, contexto = "inicio") {
  const S = calc.S, s1 = S[1], s2 = S[2];
  const top = [...calc.menu].sort((a, b) => b.margen * b.mes - a.margen * a.mes);
  const perros = calc.menu.filter(p => p.cuadrante === "perro");
  const acaban = calc.inventario.filter(x => x.seAcaba || x.agotado || x.bajo).sort((a, b) => (a.seAcaba || "99") < (b.seAcaba || "99") ? -1 : 1);
  const dias = base.ventasDia;
  const ult5 = dias.slice(-10), ant = dias.slice(0, -10);
  const pct = (arr) => arr.reduce((s, d) => s + +d.costo, 0) / Math.max(1, arr.reduce((s, d) => s + +d.ventas, 0)) * 100;
  const mermaConteo = calc.conteo.filter(c => c.pesos < 0).reduce((s, c) => s - c.pesos, 0);
  const peor = [...calc.conteo].sort((a, b) => a.pesos - b.pesos)[0];
  const tarde = calc.asistencia.filter(a => a.estado === "retardo"), faltan = calc.asistencia.filter(a => a.estado === "falta");
  const P = {
    ventas: { q: "¿Cuánto llevo vendido hoy?", r: calc.tot.tickets ? `Llevas **${pesos(calc.tot.ventas)}** en **${calc.tot.tickets} cuentas**, con ticket promedio de **${pesos(calc.tot.ventas / calc.tot.tickets)}**. Angelópolis va con ${pesos(s1.ventas)} y Juárez con ${pesos(s2.ventas)}.` : "Todavía no hay ventas hoy: el restaurante abre a las 11:00. Mientras, puedes tomar un pedido como **Mesero** y verlo entrar aquí.",
      barras: calc.tot.tickets ? [["Angelópolis", s1.ventas], ["Juárez", s2.ventas]] : null, f: "pedidos de hoy" },
    deja: { q: "¿Qué platillo me deja más?", r: `El que más dinero te deja en el mes es **${top[0].nombre}**: cada uno deja **${pesos(top[0].margen)}** (${num(top[0].margenPct, 0)}%) y se vendieron ${top[0].mes}. Le siguen ${top[1].nombre} y ${top[2].nombre}.`,
      barras: top.slice(0, 4).map(p => [p.nombre.replace(/\s*\(.*\)/, ""), p.margen * p.mes]), f: "recetas, costos y ventas del mes" },
    acaba: { q: "¿Qué se está acabando?", r: acaban.length ? acaban.slice(0, 3).map(x => `**${x.insumo.nombre}** en ${S[x.sucursal_id].nombre}: quedan ${cant(x.stock, x.insumo.unidad)}${x.seAcaba ? `, al ritmo de hoy se acaba a las **${x.seAcaba}**` : x.agotado ? " (agotado)" : " (bajo el mínimo)"}`).join(". ") + "." + (calc.pendientes.length ? ` Tienes ${calc.pendientes.length} ${calc.pendientes.length === 1 ? "pedido pendiente" : "pedidos pendientes"} de proveedor.` : "") : "Todo el inventario está arriba del mínimo.", f: "inventario en tiempo real" },
    merma: { q: "¿Cuánto se perdió en merma?", r: `Hoy van **${pesos(calc.tot.merma)}** en merma registrada (${calc.mermas.length} registros). Además, en el conteo de anoche faltaron **${pesos(mermaConteo)}** que nadie registró: lo más fuerte fue ${peor.insumo.nombre.toLowerCase()} en ${S[peor.sucursal_id].nombre}.`, f: "mermas de hoy y conteo de anoche" },
    quitar: { q: "¿Qué platillo debería cambiar?", r: perros.length ? `${perros.slice(0, 2).map(p => `**${p.nombre}**`).join(" y ")} ${perros.length > 1 ? "se venden poco y dejan" : "se vende poco y deja"} menos margen que el resto del menú. Puedes subirles el precio, cambiar la receta o sacarlos del menú.` : "Ningún platillo está en la zona de poco vendido y poco margen.", f: "rentabilidad del menú" },
    costo: { q: "¿Cómo va el costo de alimentos?", r: `Hoy el costo de alimentos va en **${num(calc.costoPct, 1)}%** de las ventas. En los últimos 5 días subió a **${num(pct(ult5), 1)}%**, contra ${num(pct(ant), 1)}% de antes. La causa principal es el salmón: subió de precio y es el insumo que más se usa.`, f: "ventas diarias y costos de receta" },
    tarde: { q: "¿Quién llegó tarde hoy?", r: tarde.length || faltan.length ? `${tarde.length ? `Llegaron tarde ${tarde.map(a => `**${a.nombre}** (${hora(a.llegada)})`).join(", ")}.` : ""} ${faltan.length ? `No vino ${faltan.map(a => `**${a.nombre}**`).join(" ni ")}.` : ""}` : "Nadie ha llegado tarde por ahora.", f: "registros de entrada con selfie" }
  };
  const por = {
    inicio: ["ventas", "acaba", "costo", "merma"], inventario: ["acaba", "merma", "costo"], menu: ["deja", "quitar", "costo"],
    sucursales: ["ventas", "costo", "tarde"], personal: ["tarde", "ventas"], asistente: ["ventas", "deja", "acaba", "merma", "quitar", "tarde"]
  };
  return (por[contexto] || por.inicio).map(k => P[k]);
}
