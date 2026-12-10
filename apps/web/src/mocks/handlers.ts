import { HttpResponse, http, type HttpHandler } from 'msw'
import type { components as CVen } from '@/api/ventas'
import { base, DEPARTAMENTOS, VENDEDOR_ID } from './base'

// Mocks MSW sacados de contracts/externos/. Cada grupo reemplaza su mock por el
// servicio real cuando publica su imagen; el contrato no cambia.
type Venta = CVen['schemas']['Venta']

const problema = (status: number, title: string, detail: string) =>
  HttpResponse.json(
    { status, title, detail },
    {
      status,
      headers: { 'Content-Type': 'application/problem+json' },
    },
  )

const productos: HttpHandler[] = [
  http.get('*/api/departamentos', () =>
    HttpResponse.json({ departamentos: DEPARTAMENTOS, total: DEPARTAMENTOS.length }),
  ),
  http.get('*/api/productos', ({ request }) => {
    const q = new URL(request.url).searchParams
    const depto = q.get('departamento_id')
    const venta = q.get('permite_venta')
    const lista = base.productos.filter(
      (p) =>
        p.activo &&
        (!depto || p.departamento_id === depto) &&
        (venta === null || String(p.permite_venta) === venta),
    )
    return HttpResponse.json({ productos: lista, total: lista.length })
  }),
  http.get('*/api/productos/:id', ({ params }) => {
    const p = base.productos.find((x) => x.id === params.id && x.activo)
    return p
      ? HttpResponse.json(p)
      : problema(404, 'Not Found', 'Producto no encontrado.')
  }),
]

const itemCatalogo = (id: string) => {
  const p = base.productos.find((x) => x.id === id)!
  const stock = base.existencias.get(id) ?? 0
  return {
    id,
    sku: p.sku,
    nombre: p.nombre,
    descripcion: p.descripcion ?? '',
    categoria_ids: p.categoria_ids,
    precio: base.precios.get(id) ?? 0,
    moneda: 'CLP',
    stock,
    disponible: stock > 0,
    actualizado_en: p.actualizado_en,
  }
}
const vendibles = () =>
  base.productos.filter(
    (p) => p.activo && p.permite_venta && (base.existencias.get(p.id) ?? 0) > 0,
  )

const catalogo: HttpHandler[] = [
  http.get('*/api/catalogo', ({ request }) => {
    const q = new URL(request.url).searchParams
    const pagina = Number(q.get('pagina') ?? 1)
    const tamano = Number(q.get('tamano') ?? 20)
    const todos = vendibles()
    const items = todos
      .slice((pagina - 1) * tamano, pagina * tamano)
      .map((p) => itemCatalogo(p.id))
    return HttpResponse.json(items, {
      headers: { 'X-Total-Count': String(todos.length) },
    })
  }),
  http.get('*/api/catalogo/:id', ({ params }) => {
    const ok = vendibles().some((p) => p.id === params.id)
    return ok
      ? HttpResponse.json(itemCatalogo(params.id as string))
      : problema(404, 'Not Found', 'Producto no encontrado en el catálogo.')
  }),
]

const stock: HttpHandler[] = [
  http.get('*/api/v1/existencias', () => {
    const datos = base.productos.map((p) => ({
      producto_id: p.id,
      cantidad: base.existencias.get(p.id) ?? 0,
      version: 1,
      actualizado_en: p.actualizado_en,
    }))
    return HttpResponse.json({ datos, total: datos.length })
  }),
  http.get('*/api/v1/existencias/:producto_id', ({ params }) => {
    const id = params.producto_id as string
    return base.existencias.has(id)
      ? HttpResponse.json({
          producto_id: id,
          cantidad: base.existencias.get(id),
          version: 1,
          actualizado_en: new Date().toISOString(),
        })
      : problema(404, 'Not Found', 'Producto sin existencias registradas.')
  }),
]

const ventas: HttpHandler[] = [
  http.get('*/api/ventas', ({ request }) => {
    const q = new URL(request.url).searchParams
    const limite = Number(q.get('limite') ?? 50)
    const desde = Number(q.get('desplazamiento') ?? 0)
    return HttpResponse.json(base.ventas.slice(desde, desde + limite))
  }),
  http.get('*/api/ventas/:id', ({ params }) => {
    const v = base.ventas.find((x) => x.id === params.id)
    return v ? HttpResponse.json(v) : problema(404, 'Not Found', 'Venta no encontrada.')
  }),
  http.post('*/api/ventas', async ({ request }) => {
    const clave = request.headers.get('Idempotency-Key')
    if (!clave) return problema(422, 'Unprocessable Entity', 'Falta Idempotency-Key.')
    const previa = base.idempotencia.get(clave)
    if (previa) return HttpResponse.json(previa, { status: 201 })
    const cuerpo = (await request.json()) as CVen['schemas']['Solicitud']
    const items = cuerpo.productos ?? []
    if (items.length === 0)
      return problema(422, 'Unprocessable Entity', 'La venta no tiene productos.')
    for (const it of items) {
      const p = base.productos.find((x) => x.id === it.producto_id && x.activo)
      if (!p)
        return problema(404, 'Not Found', `Producto ${it.producto_id} no encontrado.`)
      if ((base.existencias.get(p.id) ?? 0) < it.cantidad)
        return problema(409, 'Conflict', `Sin stock suficiente de ${p.sku}.`)
    }
    const detalles = items.map((it) => {
      const p = base.productos.find((x) => x.id === it.producto_id)!
      const precio = base.precios.get(p.id) ?? 0
      base.existencias.set(p.id, (base.existencias.get(p.id) ?? 0) - it.cantidad)
      return {
        producto_id: p.id,
        nombre: p.nombre,
        cantidad: it.cantidad,
        precio_unitario: precio,
        costo_unitario: p.costo_unitario,
        subtotal: precio * it.cantidad,
      }
    })
    base.secuencia += 1
    const venta: Venta = {
      id: `00000000-0000-4000-9000-${String(base.secuencia).padStart(12, '0')}`,
      vendedor_id: VENDEDOR_ID,
      fecha: new Date().toISOString(),
      medio_pago: cuerpo.medio_pago,
      estado: 'pagada',
      total: detalles.reduce((a, d) => a + d.subtotal, 0),
      detalles,
    }
    base.ventas.unshift(venta)
    base.idempotencia.set(clave, venta)
    return HttpResponse.json(venta, { status: 201 })
  }),
]

export const handlers: HttpHandler[] = [...productos, ...catalogo, ...stock, ...ventas]
