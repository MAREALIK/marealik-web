/* Documentos y exportaciones: PDFs con formato de la empresa y tablas a Excel.
   Las librerías se cargan solo cuando se usan para que la demo abra rápido. */

let EMPRESA = { nombre: "Transportes del Valle", rfc: "TVA100101AB1", dir: "Blvd. Atlixcáyotl 5200, Puebla, Pue.", tel: "222 555 0140", banco: "BBVA · CLABE 0126 5000 1234 5678 90" };
const MARINO = [10, 31, 68], TURQ = [0, 168, 155], GRIS = [90, 105, 130];
const pesos = (n) => "$" + Number(n || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fecha = (d) => { const v = d || new Date().toISOString(); return new Date(v.length === 10 ? v + "T12:00:00" : v).toLocaleDateString("es-MX", { timeZone: "America/Mexico_City", day: "2-digit", month: "long", year: "numeric" }); };
const limpio = (s) => String(s ?? "").replace(/[→·–—]/g, m => ({ "→": "-", "·": "|", "–": "-", "—": "-" }[m]));
const archivo = (s) => limpio(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-");

export function ponEmpresa(e) { EMPRESA = { ...EMPRESA, ...e }; }
export { tabla, total, pesos as pesosPDF, fecha as fechaPDF, limpio, archivo };
export async function nuevoPDF() {
  const [{ jsPDF }, mod] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const autoTable = typeof mod.default === "function" ? mod.default : typeof mod.autoTable === "function" ? mod.autoTable : mod.default?.default;
  const doc = new jsPDF({ unit: "mm", format: "letter" });
  return { doc, autoTable };
}

export function encabezado(doc, titulo, folio, extra = []) {
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(...MARINO); doc.rect(0, 0, W, 30, "F");
  doc.setFillColor(...TURQ); doc.rect(0, 30, W, 1.2, "F");
  doc.setTextColor(255); doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.text(EMPRESA.nombre, 15, 13);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5);
  doc.text(`RFC ${EMPRESA.rfc}  |  ${EMPRESA.dir}  |  Tel. ${EMPRESA.tel}`, 15, 20);
  doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.text(limpio(titulo).toUpperCase(), W - 15, 13, { align: "right" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5);
  doc.text(`Folio ${folio}  |  ${fecha()}`, W - 15, 20, { align: "right" });
  doc.setTextColor(...MARINO);
  let y = 42;
  extra.forEach(([k, v]) => { doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); doc.text(limpio(k), 15, y); doc.setFont("helvetica", "normal"); doc.text(limpio(v), 52, y); y += 6; });
  return y + 2;
}

export function pie(doc) {
  const n = doc.getNumberOfPages(), W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setDrawColor(220); doc.line(15, H - 16, W - 15, H - 16);
    doc.setFontSize(7.5); doc.setTextColor(...GRIS);
    doc.text("Generado automáticamente por el sistema de " + EMPRESA.nombre + "  |  Hecho por MAREALIK Systems  |  Documento de ejemplo", 15, H - 10);
    doc.text(`Página ${i} de ${n}`, W - 15, H - 10, { align: "right" });
  }
}

const tabla = (autoTable, doc, y, head, body, opciones = {}) => autoTable(doc, {
  startY: y, head: [head.map(limpio)], body: body.map(r => r.map(limpio)), theme: "grid",
  styles: { font: "helvetica", fontSize: 8.5, cellPadding: 2.2, textColor: [30, 40, 60], lineColor: [225, 230, 238] },
  headStyles: { fillColor: MARINO, textColor: 255, fontStyle: "bold" }, alternateRowStyles: { fillColor: [245, 248, 252] },
  margin: { left: 15, right: 15 }, ...opciones
});

const total = (doc, y, etiqueta, valor) => {
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(232, 250, 248); doc.roundedRect(W - 95, y, 80, 14, 2, 2, "F");
  doc.setTextColor(...MARINO); doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.text(limpio(etiqueta), W - 90, y + 6);
  doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.text(valor, W - 20, y + 9.5, { align: "right" });
  return y + 20;
};

/* Estado de cuenta de un cliente */
export async function pdfEstadoCuenta(cliente, facturas) {
  const { doc, autoTable } = await nuevoPDF();
  const pend = facturas.filter(f => f.saldo > 0.5);
  let y = encabezado(doc, "Estado de cuenta", `EC-${String(cliente.id).padStart(3, "0")}-${Date.now().toString().slice(-5)}`, [
    ["Cliente:", cliente.nombre], ["RFC:", cliente.rfc], ["Atención:", `${cliente.contacto} (${cliente.correo})`], ["Crédito:", `${cliente.dias_credito} días`]]);
  tabla(autoTable, doc, y, ["Folio", "Fecha", "Vence", "Concepto", "Importe", "Pagado", "Saldo", "Días vencida"],
    pend.map(f => [f.folio, fecha(f.fecha), fecha(f.vence), f.concepto, pesos(f.monto), pesos(f.monto - f.saldo), pesos(f.saldo), f.diasVencida > 0 ? String(f.diasVencida) : "al corriente"]),
    { columnStyles: { 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "right", fontStyle: "bold" }, 7: { halign: "center" } } });
  y = doc.lastAutoTable.finalY + 8;
  y = total(doc, y, "Saldo total a pagar", pesos(pend.reduce((s, f) => s + f.saldo, 0)));
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...MARINO);
  doc.text(`Datos para pago: ${EMPRESA.banco}. Referencia: ${cliente.rfc}.`, 15, y);
  doc.text("Si ya realizó su pago, por favor envíe su comprobante para aplicarlo. Gracias por su preferencia.", 15, y + 6);
  pie(doc); doc.save(`Estado-de-cuenta-${archivo(cliente.nombre)}.pdf`);
}

/* Carta de recordatorio de pago */
export async function pdfRecordatorio(cliente, facturas) {
  const { doc, autoTable } = await nuevoPDF();
  const venc = facturas.filter(f => f.saldo > 0.5 && f.diasVencida > 0);
  const lista = venc.length ? venc : facturas.filter(f => f.saldo > 0.5);
  let y = encabezado(doc, "Recordatorio de pago", `RP-${String(cliente.id).padStart(3, "0")}-${Date.now().toString().slice(-5)}`, []);
  const W = doc.internal.pageSize.getWidth();
  doc.setFont("helvetica", "normal"); doc.setFontSize(10.5); doc.setTextColor(30, 40, 60);
  const parrafos = [
    `${cliente.contacto}\n${cliente.nombre}\nPresente`,
    `Por medio de la presente le recordamos que a la fecha tiene ${lista.length} ${lista.length === 1 ? "factura pendiente" : "facturas pendientes"} de pago con ${EMPRESA.nombre}, por un total de ${pesos(lista.reduce((s, f) => s + f.saldo, 0))}, de acuerdo con el siguiente detalle:`
  ];
  parrafos.forEach(p => { const l = doc.splitTextToSize(p, W - 30); doc.text(l, 15, y); y += l.length * 5.2 + 4; });
  tabla(autoTable, doc, y, ["Folio", "Concepto", "Venció", "Días vencida", "Saldo"], lista.map(f => [f.folio, f.concepto, fecha(f.vence), f.diasVencida > 0 ? String(f.diasVencida) : "por vencer", pesos(f.saldo)]),
    { columnStyles: { 3: { halign: "center" }, 4: { halign: "right", fontStyle: "bold" } } });
  y = doc.lastAutoTable.finalY + 10;
  const cierre = [`Le agradeceremos realizar su pago a la brevedad a la cuenta ${EMPRESA.banco}, usando como referencia su RFC. Si su pago ya fue realizado, le pedimos hacer caso omiso de este aviso y enviarnos su comprobante.`, "Quedamos a sus órdenes para cualquier aclaración.", "Atentamente,\n\nSofía Méndez\nAdministración y cobranza\n" + EMPRESA.nombre];
  doc.setFontSize(10.5); doc.setTextColor(30, 40, 60);
  cierre.forEach(p => { const l = doc.splitTextToSize(p, W - 30); doc.text(l, 15, y); y += l.length * 5.2 + 4; });
  pie(doc); doc.save(`Recordatorio-${archivo(cliente.nombre)}.pdf`);
}

/* Orden de compra */
export async function pdfOrdenCompra(o) {
  const { doc, autoTable } = await nuevoPDF();
  const folio = `OC-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
  let y = encabezado(doc, "Orden de compra", folio, [["Proveedor:", o.proveedor || "Sin proveedor"], ["Área:", o.area], ["Entregar en:", o.entregar || "Patio Puebla, " + EMPRESA.dir], ["Condiciones:", o.condiciones || "Crédito 15 días"]]);
  const sub = o.partidas.reduce((s, p) => s + p.cantidad * p.precio, 0), iva = sub * 0.16;
  tabla(autoTable, doc, y, ["#", "Descripción", "Cantidad", "Precio unitario", "Importe"], o.partidas.map((p, i) => [String(i + 1), p.descripcion, String(p.cantidad), pesos(p.precio), pesos(p.cantidad * p.precio)]),
    { columnStyles: { 0: { halign: "center", cellWidth: 10 }, 2: { halign: "center" }, 3: { halign: "right" }, 4: { halign: "right" } } });
  y = doc.lastAutoTable.finalY + 6;
  const W = doc.internal.pageSize.getWidth();
  doc.setFontSize(9.5); doc.setTextColor(...MARINO);
  [["Subtotal", sub], ["IVA 16%", iva]].forEach(([k, v]) => { doc.text(k, W - 90, y); doc.text(pesos(v), W - 20, y, { align: "right" }); y += 6; });
  y = total(doc, y, "Total", pesos(sub + iva)) + 6;
  doc.setDrawColor(...GRIS);
  [["Solicitó", o.solicito || "Sofía Méndez · Administración"], ["Autorizó", "Dirección General"]].forEach(([k, v], i) => {
    const x = 15 + i * 95; doc.line(x, y + 14, x + 75, y + 14); doc.setFontSize(8.5); doc.setTextColor(...GRIS); doc.text(limpio(`${k}: ${v}`), x, y + 19);
  });
  pie(doc); doc.save(`Orden-de-compra-${folio}.pdf`);
}

/* Reporte semanal para el dueño */
export async function pdfReporteSemanal(calc, base, cobranza) {
  const { doc, autoTable } = await nuevoPDF();
  let y = encabezado(doc, "Reporte semanal", `RS-${Date.now().toString().slice(-6)}`, [["Para:", "Dirección General"], ["Periodo:", "Últimos 7 días"]]);
  const sem = base.asisDia.slice(-6);
  const asis = sem.reduce((s, d) => s + d.presentes, 0) / Math.max(sem.reduce((s, d) => s + d.presentes + d.faltas, 0), 1) * 100;
  const W = doc.internal.pageSize.getWidth(), ancho = (W - 30 - 9) / 4;
  [["Asistencia", `${asis.toFixed(1)}%`], ["Unidades en ruta", `${calc.enRuta} de ${calc.unidades.length}`], ["Avance vs. plan", `+${calc.sobrePlan.toFixed(0)}%`], ["Por cobrar", pesos(cobranza.porCobrar).replace(/\.\d+$/, "")]].forEach(([k, v], i) => {
    const x = 15 + i * (ancho + 3);
    doc.setFillColor(240, 245, 251); doc.roundedRect(x, y, ancho, 20, 2, 2, "F");
    doc.setFontSize(8); doc.setTextColor(...GRIS); doc.setFont("helvetica", "normal"); doc.text(k, x + 4, y + 7);
    doc.setFontSize(13); doc.setTextColor(...MARINO); doc.setFont("helvetica", "bold"); doc.text(v, x + 4, y + 15);
  });
  y += 28;
  doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.text("Lo que necesita tu atención", 15, y); y += 3;
  tabla(autoTable, doc, y, ["Tema", "Detalle"], calc.alertas.map(a => [a.t, a.d]));
  y = doc.lastAutoTable.finalY + 8;
  doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.text("Gasto por área (30 días)", 15, y); y += 3;
  tabla(autoTable, doc, y, ["Área", "Gastado", "Presupuesto", "%"], Object.entries(calc.areas).sort((a, b) => b[1] - a[1]).map(([a, v]) => [a, pesos(v), pesos(calc.presup[a]), `${Math.round(v / calc.presup[a] * 100)}%`]),
    { columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "center" } } });
  y = doc.lastAutoTable.finalY + 8;
  doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.text("Clientes con más saldo vencido", 15, y); y += 3;
  tabla(autoTable, doc, y, ["Cliente", "Saldo", "Vencido", "Más antigua"], cobranza.porCliente.filter(c => c.vencido > 0).slice(0, 5).map(c => [c.nombre, pesos(c.saldo), pesos(c.vencido), `${c.maxDias} días`]),
    { columnStyles: { 1: { halign: "right" }, 2: { halign: "right", fontStyle: "bold" }, 3: { halign: "center" } } });
  pie(doc); doc.save(`Reporte-semanal-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/* Cualquier tabla de la demo a Excel o PDF */
export async function exportar(nombre, columnas, filas, formato) {
  const datos = filas.map(f => columnas.map(c => (c.v ? c.v(f) : f[c.k]) ?? ""));
  if (formato === "xlsx") {
    const XLSX = await import("xlsx");
    const hoja = XLSX.utils.aoa_to_sheet([columnas.map(c => c.t), ...datos]);
    hoja["!cols"] = columnas.map(c => ({ wch: Math.max(c.t.length + 2, c.ancho || 14) }));
    const libro = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(libro, hoja, nombre.slice(0, 30));
    XLSX.writeFile(libro, `${archivo(nombre)}-${new Date().toISOString().slice(0, 10)}.xlsx`);
    return;
  }
  const { doc, autoTable } = await nuevoPDF();
  const y = encabezado(doc, nombre, `EX-${Date.now().toString().slice(-6)}`, [["Registros:", String(datos.length)]]);
  tabla(autoTable, doc, y, columnas.map(c => c.t), datos.map(r => r.map(v => typeof v === "number" ? v.toLocaleString("es-MX") : String(v))));
  pie(doc); doc.save(`${archivo(nombre)}-${new Date().toISOString().slice(0, 10)}.pdf`);
}
