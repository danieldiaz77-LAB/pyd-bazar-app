import { catalogo, mensajeError, ventas } from '@/api/clientes.api'
import type { components } from '@/api/ventas'

export type MedioPago = components['schemas']['Solicitud']['medio_pago']
export type VentaRegistrada = components['schemas']['Venta']

/** Productos que se pueden vender ahora: el catálogo (G2) solo lista los que tienen stock. */
export async function listarVendiblesApi() {
  const { data, error } = await catalogo.GET('/api/catalogo', {
    params: { query: { tamano: 100 } },
  })
  if (!data) throw new Error(mensajeError(error, 'No se pudo cargar el catálogo.'))
  return data
}

export async function crearVentaApi(
  productos: { producto_id: string; cantidad: number }[],
  medioPago: MedioPago,
  claveIdempotencia: string,
) {
  const { data, error } = await ventas.POST('/api/ventas', {
    params: { header: { 'Idempotency-Key': claveIdempotencia } },
    body: { medio_pago: medioPago, productos },
  })
  if (!data) throw new Error(mensajeError(error, 'No se pudo registrar la venta.'))
  return data
}
