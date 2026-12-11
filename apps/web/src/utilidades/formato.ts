// Formato chileno (RNF-10): fechas dd-mm-aaaa, pesos sin decimales.
const p2 = (n: number) => String(n).padStart(2, '0')

export const fechaCL = (f: Date) =>
  `${p2(f.getDate())}-${p2(f.getMonth() + 1)}-${f.getFullYear()}`

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
export const diaSemanaCL = (f: Date) => DIAS[f.getDay()]

/** Inicial del día de la semana, con M para martes y X para miércoles. */
export const inicialDia = (f: Date) => 'DLMXJVS'[f.getDay()]

export const mismoDia = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate()

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]
/** «2026-11» (mes de un servicio) como «noviembre 2026». */
export function mesCL(aaaaMm: string) {
  const [anio, mes] = aaaaMm.split('-')
  return `${MESES[Number(mes) - 1] ?? aaaaMm} ${anio}`
}
