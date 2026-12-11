import type { components as CVen } from '@/api/ventas'
import { mismoDia } from './formato'
import { sinIva } from './datos'

type Venta = CVen['schemas']['Venta']

export interface ResultadoDia {
  total: number
  cantidad: number
  neto: number
  costo: number
  costoDia: number
  resultado: number
}

/** Ventas vigentes de un día (G9) y lo que dejaron después del costo diario del local. */
export function resultadoDia(ventas: Venta[], dia: Date, costoDia: number): ResultadoDia {
  const delDia = ventas.filter(
    (v) => v.estado !== 'anulada' && mismoDia(new Date(v.fecha), dia),
  )
  const total = delDia.reduce((a, v) => a + v.total, 0)
  // El costo de G3 incluye IVA; el resultado se calcula sobre neto.
  const costo = sinIva(
    delDia.reduce(
      (a, v) =>
        a + (v.detalles ?? []).reduce((b, d) => b + d.costo_unitario * d.cantidad, 0),
      0,
    ),
  )
  const neto = sinIva(total)
  return {
    total,
    cantidad: delDia.length,
    neto,
    costo,
    costoDia,
    resultado: neto - costo - costoDia,
  }
}
