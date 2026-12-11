import { mensajeError, ventas } from '@/api/clientes.api'

export async function listarVentasApi() {
  const { data, error } = await ventas.GET('/api/ventas', {
    params: { query: { limite: 100 } },
  })
  if (!data) throw new Error(mensajeError(error, 'No se pudieron cargar las ventas.'))
  return data
}
