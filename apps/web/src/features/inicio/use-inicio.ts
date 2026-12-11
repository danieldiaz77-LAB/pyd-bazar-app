import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { inicialDia, mismoDia } from '@/utilidades/formato'
import { dailyCost } from '@/utilidades/datos'
import { useApp } from '@/utilidades/store'
import { resultadoDia } from '@/utilidades/resultado'
import { listarVentasApi } from './inicio.api'

const DIAS_SEMANA = 7

export function useVentasRecientes(ahora: Date = new Date()) {
  const consulta = useQuery({
    queryKey: ['ventas', 'recientes'],
    queryFn: listarVentasApi,
  })
  const { d } = useApp()
  const vigentes = (consulta.data ?? []).filter((v) => v.estado !== 'anulada')
  const hoy = vigentes.filter((v) => mismoDia(new Date(v.fecha), ahora))
  const maximo = { valor: 1 }
  const semana = Array.from({ length: DIAS_SEMANA }, (_, i) => {
    const dia = new Date(ahora)
    dia.setDate(ahora.getDate() - (DIAS_SEMANA - 1 - i))
    const total = vigentes
      .filter((v) => mismoDia(new Date(v.fecha), dia))
      .reduce((a, v) => a + v.total, 0)
    maximo.valor = Math.max(maximo.valor, total)
    return { inicial: inicialDia(dia), total, hoy: i === DIAS_SEMANA - 1 }
  })
  // Meta y gastos fijos son de pyd-eventos: por ahora salen del estado local.
  const meta = d.goal
  const dia = resultadoDia(consulta.data ?? [], ahora, dailyCost(d))
  return {
    meta,
    metaCumplida: meta > 0 && dia.total >= meta,
    porcentajeMeta: meta > 0 ? Math.min(100, Math.round((dia.total / meta) * 100)) : 0,
    resultado: dia,
    hayFinanzas: true,
    cargando: consulta.isPending,
    error: consulta.isError ? consulta.error.message : '',
    totalHoy: hoy.reduce((a, v) => a + v.total, 0),
    cantidadHoy: hoy.length,
    semana: semana.map((s) => ({
      ...s,
      altura: Math.max(4, Math.round((s.total / maximo.valor) * 90)),
    })),
  }
}

export function useCerrarSesion() {
  const { iniciarSesion } = useApp()
  const nv = useNavigate()
  return () => {
    iniciarSesion(null)
    nv('/')
  }
}
