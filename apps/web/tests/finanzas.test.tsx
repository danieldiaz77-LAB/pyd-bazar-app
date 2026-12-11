import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { App } from '@/app'
import { resultadoDia } from '@/utilidades/resultado'
import { ingresar, irA } from './ayudas'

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

describe('Inicio con meta y resultado del día', () => {
  test('muestra la meta de finanzas y que el día no rentó sin ventas', async () => {
    render(<App />)
    await ingresar()
    expect(await screen.findByText('Meta diaria $200.000')).toBeInTheDocument()
    expect(screen.getByText('Faltan $200.000 para la meta')).toBeInTheDocument()
    expect(screen.getByText('¿Rentó el día?')).toBeInTheDocument()
    expect(screen.getByText('Día con pérdida')).toBeInTheDocument()
  })

  test('el vendedor no ve el resultado del día', async () => {
    render(<App />)
    await ingresar('vendedor')
    expect(await screen.findByText('Meta diaria $200.000')).toBeInTheDocument()
    expect(screen.queryByText('¿Rentó el día?')).not.toBeInTheDocument()
  })
})

describe('resultadoDia', () => {
  test('descuenta costo y costo diario sobre ventas netas', () => {
    const hoy = new Date('2026-11-01T15:00:00Z')
    const venta = {
      id: 'v1',
      vendedor_id: 'u',
      fecha: hoy.toISOString(),
      medio_pago: 'efectivo',
      estado: 'pagada',
      total: 119000,
      detalles: [
        {
          producto_id: 'p',
          nombre: 'x',
          cantidad: 2,
          precio_unitario: 59500,
          costo_unitario: 11900,
          subtotal: 119000,
        },
      ],
    }
    const r = resultadoDia([venta], hoy, 5000)
    expect(r).toMatchObject({
      total: 119000,
      neto: 100000,
      costo: 20000,
      resultado: 75000,
    })
  })

  test('ignora las ventas anuladas', () => {
    const hoy = new Date()
    const r = resultadoDia(
      [
        {
          id: 'v',
          vendedor_id: 'u',
          fecha: hoy.toISOString(),
          medio_pago: 'efectivo',
          estado: 'anulada',
          total: 1000,
          detalles: null,
        },
      ],
      hoy,
      0,
    )
    expect(r.total).toBe(0)
  })
})

describe('pantalla Gastos y meta', () => {
  test('muestra el costo diario y agrega y quita un gasto fijo', async () => {
    const u = await abrir('#/gastos')
    expect(await screen.findByText('$42.000')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: '+ Agregar gasto fijo' }))
    await u.type(screen.getByLabelText('Concepto'), 'Internet')
    await u.type(screen.getByPlaceholderText('$0'), '30000')
    await u.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Internet')).toBeInTheDocument()
    expect(screen.getByText('$43.154')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Quitar Internet' }))
    await waitFor(() => expect(screen.queryByText('Internet')).not.toBeInTheDocument())
  })

  test('cambiar la meta se refleja en la pantalla', async () => {
    const u = await abrir('#/gastos')
    const meta = await screen.findByLabelText('Meta diaria')
    await u.clear(meta)
    await u.type(meta, '250000')
    expect(meta).toHaveValue('$250.000')
  })

  test('pide concepto y monto para agregar un gasto', async () => {
    const u = await abrir('#/gastos')
    await u.click(await screen.findByRole('button', { name: '+ Agregar gasto fijo' }))
    await u.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Indica concepto y monto')).toBeInTheDocument()
  })

  test('el vendedor no accede', async () => {
    render(<App />)
    await ingresar('vendedor')
    await screen.findByText('Hola, Vendedor tienda')
    await irA('#/gastos')
    expect(await screen.findByText('Tu rol no tiene acceso')).toBeInTheDocument()
  })
})
