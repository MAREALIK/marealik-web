import { pesos, RESIDENTE } from "./datos.js";

export const COLOR = { verde: "#2BD48A", amarillo: "#FFB547", rojo: "#FF5C7A" };
const AMENIDADES = {
  1: [["Parque", "parque"], ["Alberca", "agua"], ["Salón de eventos", "salon"], ["Asador", "salon"]],
  2: [["Jardín", "parque"], ["Salón de eventos", "salon"], ["Asador", "salon"]],
  3: [["Parque", "parque"], ["Alberca", "agua"], ["Salón de eventos", "salon"]]
};
const corto = (n) => n >= 1000 ? `$${(n / 1000).toFixed(1).replace(".0", "")}k` : pesos(n);

/* Plano del fraccionamiento: cada casa se pinta según cómo va con sus cuotas */
export default function Plano({ calc, condoId, sel, onCasa, filtro = "todas" }) {
  const c = calc.C[condoId];
  const casas = calc.casas.filter(x => x.condominio_id === condoId);
  const cols = c.por_manzana / 2, W = 50, H = 58, G = 4, CALLE = 46, M = 34;
  const anchoMz = cols * W + (cols - 1) * G, altoMz = 2 * H + G;
  const porFila = 2, filas = Math.ceil((c.manzanas.length + 1) / porFila);
  const ancho = M * 2 + porFila * anchoMz + (porFila - 1) * CALLE;
  const alto = M + 22 + filas * (altoMz + CALLE + 22) + 40;
  const pos = (i) => ({ x: M + (i % porFila) * (anchoMz + CALLE), y: M + 22 + Math.floor(i / porFila) * (altoMz + CALLE + 22) });
  const libre = pos(c.manzanas.length);
  const amen = AMENIDADES[condoId] || [];
  return (
    <svg viewBox={`0 0 ${ancho} ${alto}`} className="plano" role="img" aria-label={`Plano de ${c.nombre}: casas por estado de pago`}>
      <defs><pattern id="pasto" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="rgba(43,212,138,.18)" /></pattern></defs>
      {/* calles */}
      <rect x={M - 18} y={M + 4} width={ancho - 2 * M + 36} height={alto - M - 26} rx="22" className="calle-fondo" />
      {c.manzanas.map((mz, i) => {
        const { x, y } = pos(i);
        const lotes = casas.filter(k => k.manzana === mz);
        return <g key={mz}>
          <text x={x} y={y - 9} className="mz-t">Manzana {mz}</text>
          <rect x={x - 6} y={y - 6} width={anchoMz + 12} height={altoMz + 12} rx="8" className="banqueta" />
          {lotes.map(k => {
            const j = k.numero - 1, fila = j < cols ? 0 : 1, col = fila === 0 ? j : j - cols;
            const lx = x + col * (W + G), ly = y + fila * (H + G);
            const tenue = filtro !== "todas" && filtro !== k.estado;
            const yo = k.id === RESIDENTE.casa;
            return <g key={k.id} className={"lote" + (sel === k.id ? " sel" : "") + (tenue ? " tenue" : "") + (k.pagoHoy ? " pago-hoy" : "")} onClick={() => onCasa(k.id)}
              tabIndex={0} role="button" aria-label={`Casa ${k.clave}, ${k.propietario}: ${k.meses ? `debe ${k.meses} ${k.meses === 1 ? "mes" : "meses"}, ${pesos(k.adeudo)}` : "al corriente"}`}
              onKeyDown={e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onCasa(k.id))}>
              <title>{`${k.clave} · ${k.propietario} · ${k.meses ? `debe ${pesos(k.adeudo)}` : "al corriente"}`}</title>
              <rect x={lx} y={ly} width={W} height={H} rx="5" fill={COLOR[k.estado]} className="casa-r" />
              <path d={fila === 0 ? `M${lx + 8} ${ly + H - 6} h${W - 16}` : `M${lx + 8} ${ly + 6} h${W - 16}`} className="frente" />
              <text x={lx + W / 2} y={ly + (k.meses ? 22 : 34)} className="num">{k.numero}</text>
              {k.meses > 0 && <text x={lx + W / 2} y={ly + 40} className="debe">{corto(k.adeudo)}</text>}
              {yo && <circle cx={lx + W - 8} cy={ly + 8} r="5" className="yo" />}
            </g>;
          })}
        </g>;
      })}
      {/* áreas comunes en el espacio libre */}
      <g>
        <text x={libre.x} y={libre.y - 9} className="mz-t">Áreas comunes</text>
        {amen.map(([n, t], i) => {
          const w = (anchoMz - (amen.length - 1) * 8) / amen.length;
          return <g key={n}><rect x={libre.x + i * (w + 8)} y={libre.y} width={w} height={altoMz} rx="10" className={"amen " + t} />
            <text x={libre.x + i * (w + 8) + w / 2} y={libre.y + altoMz / 2 + 4} className="amen-t">{n}</text></g>;
        })}
      </g>
      {/* caseta de acceso */}
      <g><rect x={ancho / 2 - 46} y={alto - 38} width="92" height="26" rx="7" className="caseta" /><text x={ancho / 2} y={alto - 21} className="amen-t">Caseta · acceso</text></g>
    </svg>
  );
}
