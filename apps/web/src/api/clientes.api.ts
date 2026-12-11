import createClient from 'openapi-fetch'
import type { paths as RutasCatalogo } from './catalogo'
import type { paths as RutasProductos } from './productos'
import type { paths as RutasStock } from './stock'
import type { paths as RutasVentas } from './ventas'

// Un cliente tipado por servicio, generado desde contracts/externos/. Cada servicio
// puede vivir en otra URL (<SERVICIO>_URL); por defecto es el mismo origen, donde el
// punto de entrada envía /api/<servicio> a cada API y la cookie de sesión viaja sola.
const origen = typeof window === 'undefined' ? 'http://localhost' : window.location.origin

function cliente<T extends object>(url: string | undefined) {
  return createClient<T>({
    baseUrl: url || origen,
    credentials: 'include',
    // Se resuelve en cada llamada para que MSW pueda interceptar en pruebas y en dev.
    fetch: (peticion) => globalThis.fetch(peticion),
  })
}

export const productos = cliente<RutasProductos>(import.meta.env.VITE_PRODUCTOS_URL)
export const catalogo = cliente<RutasCatalogo>(import.meta.env.VITE_CATALOGO_URL)
export const stock = cliente<RutasStock>(import.meta.env.VITE_STOCK_URL)
export const ventas = cliente<RutasVentas>(import.meta.env.VITE_VENTAS_URL)

/** Mensaje legible de un error RFC 9457 devuelto por un servicio. */
export function mensajeError(error: unknown, porDefecto: string): string {
  if (error && typeof error === 'object' && 'detail' in error) {
    const detalle = (error as { detail?: unknown }).detail
    if (typeof detalle === 'string' && detalle) return detalle
  }
  return porDefecto
}
