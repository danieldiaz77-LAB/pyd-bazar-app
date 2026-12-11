import { useQuery } from '@tanstack/react-query'
import { resultadoDia } from '@/utilidades/resultado'
import { listarVentasApi } from './finanzas.api'

const DIAS_HISTORIAL = 3

/** Resultado de los últimos días con las ventas de G9 y el costo diario del local. */
export function useUltimosDias(costoDia: number, ahora: Date = new Date()) {
  const ventas = useQuery({ queryKey: ['ventas', 'recientes'], queryFn: listarVentasApi })
  const dias = Array.from({ length: DIAS_HISTORIAL }, (_, i) => {
    const dia = new Date(ahora)
    dia.setDate(ahora.getDate() - i)
    return { dia, ...resultadoDia(ventas.data ?? [], dia, costoDia) }
  })
  return { dias, cargando: ventas.isPending }
}
