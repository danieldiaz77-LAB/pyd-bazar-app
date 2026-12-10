import { catalogo, mensajeError, productos, stock } from '@/api/clientes.api'

export async function listarProductosApi() {
  const { data, error } = await productos.GET('/api/productos')
  if (!data) throw new Error(mensajeError(error, 'No se pudieron cargar los productos.'))
  return data.productos
}

export async function listarDepartamentosApi() {
  const { data, error } = await productos.GET('/api/departamentos')
  if (!data)
    throw new Error(mensajeError(error, 'No se pudieron cargar los departamentos.'))
  return data.departamentos
}

export async function listarExistenciasApi() {
  const { data, error } = await stock.GET('/api/v1/existencias')
  if (!data) throw new Error(mensajeError(error, 'No se pudo cargar el stock.'))
  return data.datos
}

/** Precios de venta: solo los entrega el catálogo (G2), y solo de lo que tiene stock. */
export async function listarPreciosApi() {
  const { data, error } = await catalogo.GET('/api/catalogo', {
    params: { query: { tamano: 100 } },
  })
  if (!data) throw new Error(mensajeError(error, 'No se pudieron cargar los precios.'))
  return data
}
