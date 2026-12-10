import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { beforeEach, describe, expect, test } from 'vitest'
import { App } from '@/app'
import { crearVentaApi } from '@/features/ventas/nueva-venta.api'
import { base, idProducto } from '@/mocks/base'
import { ingresar, irA } from './ayudas'
import { servidor } from './preparar'

beforeEach(() => {
  window.location.hash = '#/'
})

async function abrir(ruta: string) {
  render(<App />)
  const u = await ingresar()
  await screen.findByText('Hola, Dueño')
  await irA(ruta)
  return u
}

describe('catálogo', () => {
  test('muestra productos de G3 con precio de G2 y stock de G8', async () => {
    await abrir('#/catalogo')
    expect(await screen.findByText('Juego de mesa familiar')).toBeInTheDocument()
    expect(screen.getByText('$24.990')).toBeInTheDocument()
    expect(screen.getByText('Stock: 3 u.')).toBeInTheDocument()
    expect(screen.getByText('10 productos activos · 5 departamentos')).toBeInTheDocument()
  })

  test('un producto sin stock no tiene precio de catálogo', async () => {
    await abrir('#/catalogo')
    const tarjeta = (await screen.findByText('Juego de cartas rápido')).closest('.card')!
    expect(within(tarjeta as HTMLElement).getByText('Sin precio')).toBeInTheDocument()
    expect(within(tarjeta as HTMLElement).getByText('Sin stock')).toBeInTheDocument()
  })

  test('filtra por departamento y por búsqueda', async () => {
    const u = await abrir('#/catalogo')
    await screen.findByText('Peluche mediano')
    await u.click(screen.getByRole('button', { name: /JUG Juguetes/ }))
    expect(screen.queryByText('Juego de mesa familiar')).not.toBeInTheDocument()
    expect(screen.getByText('Peluche mediano')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Todos' }))
    await u.type(screen.getByLabelText('Buscar producto'), 'fidget')
    expect(screen.getByText('Juguete sensorial fidget')).toBeInTheDocument()
    expect(screen.queryByText('Peluche mediano')).not.toBeInTheDocument()
    await u.clear(screen.getByLabelText('Buscar producto'))
    await u.type(screen.getByLabelText('Buscar producto'), 'zzz')
    expect(
      await screen.findByText('Ningún producto coincide con la búsqueda.'),
    ).toBeInTheDocument()
  })

  test('informa si un servicio falla', async () => {
    servidor.use(
      http.get('*/api/departamentos', () =>
        HttpResponse.json({ detail: 'Servicio caído' }, { status: 500 }),
      ),
    )
    await abrir('#/catalogo')
    // La consulta reintenta una vez antes de informar el error.
    expect(await screen.findByRole('alert', {}, { timeout: 4000 })).toHaveTextContent(
      'Servicio caído',
    )
  })
})

describe('nueva venta', () => {
  async function agregar(u: ReturnType<typeof userEvent.setup>, texto: string) {
    await screen.findByLabelText('Buscar producto')
    await u.type(screen.getByLabelText('Buscar producto'), texto)
    await u.click(await screen.findByRole('button', { name: new RegExp(texto, 'i') }))
  }

  test('registra la venta, muestra el comprobante y actualiza Inicio', async () => {
    const u = await abrir('#/ventas/nueva')
    await agregar(u, 'cooperativo')
    expect(screen.getByText('Confirmar venta · $29.990')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Transferencia' }))
    await u.click(screen.getByRole('button', { name: /Confirmar venta/ }))
    expect(await screen.findByText('Venta registrada')).toBeInTheDocument()
    expect(base.ventas).toHaveLength(1)
    expect(base.ventas[0].medio_pago).toBe('transferencia')
    expect(base.existencias.get(idProducto(5))).toBe(14)
    await u.click(screen.getByRole('link', { name: 'Volver a Ventas' }))
    await irA('#/inicio')
    expect(await screen.findByText('1 venta')).toBeInTheDocument()
    expect(screen.getByText('$29.990')).toBeInTheDocument()
  })

  test('no deja pasar del stock disponible', async () => {
    const u = await abrir('#/ventas/nueva')
    await agregar(u, 'fidget')
    const mas = screen.getByRole('button', {
      name: /Agregar uno de Juguete sensorial fidget/,
    })
    expect(mas).toBeDisabled()
    await u.click(screen.getByRole('button', { name: 'Quitar' }))
    expect(screen.getByText(/El carrito está vacío/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Confirmar venta/ })).toBeDisabled()
  })

  test('muestra el rechazo del servicio de ventas', async () => {
    servidor.use(
      http.post('*/api/ventas', () =>
        HttpResponse.json(
          { detail: 'Sin stock suficiente de JDM-000007.' },
          { status: 409 },
        ),
      ),
    )
    const u = await abrir('#/ventas/nueva')
    await agregar(u, 'cooperativo')
    await u.click(screen.getByRole('button', { name: /Confirmar venta/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sin stock suficiente de JDM-000007.',
    )
    expect(screen.getByText('Confirmar venta · $29.990')).toBeInTheDocument()
  })

  test('sin resultados avisa al buscar algo que no existe', async () => {
    const u = await abrir('#/ventas/nueva')
    await screen.findByLabelText('Buscar producto')
    await u.type(screen.getByLabelText('Buscar producto'), 'inexistente')
    expect(
      await screen.findByText('Sin resultados para «inexistente».'),
    ).toBeInTheDocument()
  })

  test('puede registrar otra venta después de la primera', async () => {
    const u = await abrir('#/ventas/nueva')
    await agregar(u, 'cooperativo')
    await u.click(screen.getByRole('button', { name: /Confirmar venta/ }))
    await u.click(await screen.findByRole('button', { name: 'Registrar otra venta' }))
    expect(await screen.findByText(/El carrito está vacío/)).toBeInTheDocument()
  })
})

describe('servicio de ventas (contrato)', () => {
  test('un reintento con la misma clave no registra la venta dos veces', async () => {
    const items = [{ producto_id: idProducto(5), cantidad: 2 }]
    const a = await crearVentaApi(items, 'efectivo', 'clave-1')
    const b = await crearVentaApi(items, 'efectivo', 'clave-1')
    expect(b.id).toBe(a.id)
    expect(base.ventas).toHaveLength(1)
    expect(base.existencias.get(idProducto(5))).toBe(13)
  })

  test('rechaza la venta con más unidades que el stock', async () => {
    await expect(
      crearVentaApi([{ producto_id: idProducto(5), cantidad: 999 }], 'efectivo', 'k2'),
    ).rejects.toThrow('Sin stock suficiente')
  })
})

describe('inicio', () => {
  test('sin ventas muestra cero y la semana vacía', async () => {
    render(<App />)
    await ingresar()
    expect(await screen.findByText('Hola, Dueño')).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByText('$0').length).toBeGreaterThan(0))
    expect(screen.getByText('0 ventas')).toBeInTheDocument()
  })

  test('informa si no se pueden cargar las ventas', async () => {
    servidor.use(
      http.get('*/api/ventas', () =>
        HttpResponse.json({ detail: 'Ventas no responde' }, { status: 503 }),
      ),
    )
    render(<App />)
    await ingresar()
    expect(await screen.findByRole('alert', {}, { timeout: 4000 })).toHaveTextContent(
      'Ventas no responde',
    )
  })
})
