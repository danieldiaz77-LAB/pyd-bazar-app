import { useQueries } from '@tanstack/react-query'
import {
  listarDepartamentosApi,
  listarExistenciasApi,
  listarPreciosApi,
  listarProductosApi,
} from './catalogo.api'

export interface ProductoCatalogo {
  id: string
  sku: string
  nombre: string
  dept: string
  precio: number | null
  stock: number
}

export function useCatalogo() {
  const [productos, departamentos, existencias, precios] = useQueries({
    queries: [
      { queryKey: ['productos'], queryFn: listarProductosApi },
      { queryKey: ['departamentos'], queryFn: listarDepartamentosApi },
      { queryKey: ['existencias'], queryFn: listarExistenciasApi },
      { queryKey: ['catalogo'], queryFn: listarPreciosApi },
    ],
  })
  const consultas = [productos, departamentos, existencias, precios]
  const codigos = new Map((departamentos.data ?? []).map((d) => [d.id, d.codigo]))
  const cantidades = new Map(
    (existencias.data ?? []).map((e) => [e.producto_id, e.cantidad]),
  )
  const listaPrecios = new Map((precios.data ?? []).map((i) => [i.id, i.precio]))
  const lista: ProductoCatalogo[] = (productos.data ?? []).map((p) => ({
    id: p.id,
    sku: p.sku,
    nombre: p.nombre,
    dept: codigos.get(p.departamento_id) ?? p.sku.slice(0, 3),
    precio: listaPrecios.get(p.id) ?? null,
    stock: cantidades.get(p.id) ?? 0,
  }))
  return {
    cargando: consultas.some((c) => c.isPending),
    error: consultas.find((c) => c.isError)?.error?.message ?? '',
    productos: lista,
    departamentos: departamentos.data ?? [],
  }
}
