import { render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { App } from '@/app'
import { ingresar, irA } from './ayudas'

beforeEach(() => {
  window.location.hash = '#/'
})
afterEach(() => {
  window.location.hash = '#/'
})

describe('acceso', () => {
  test('sin sesión cualquier ruta lleva al ingreso', async () => {
    window.location.hash = '#/ventas'
    render(<App />)
    expect(await screen.findByText('Iniciar sesión')).toBeInTheDocument()
  })

  test('rechaza un usuario inexistente', async () => {
    render(<App />)
    await ingresar('nadie')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Usuario o contraseña incorrectos',
    )
  })

  test('el dueño entra a Inicio y puede cerrar sesión', async () => {
    render(<App />)
    const u = await ingresar()
    expect(await screen.findByText('Hola, Dueño')).toBeInTheDocument()
    await u.click(screen.getByRole('link', { name: /Más/ }))
    await u.click(await screen.findByRole('button', { name: 'Cerrar sesión' }))
    expect(await screen.findByText('Iniciar sesión')).toBeInTheDocument()
  })
})

describe('roles', () => {
  test('el vendedor no ve el resultado del día ni entra a reportes', async () => {
    render(<App />)
    await ingresar('vendedor')
    expect(await screen.findByText('Hola, Vendedor tienda')).toBeInTheDocument()
    expect(screen.queryByText('¿Rentó el día?')).not.toBeInTheDocument()
    await irA('#/reportes')
    expect(await screen.findByText('Tu rol no tiene acceso')).toBeInTheDocument()
  })
})

describe('pantallas', () => {
  const rutas: [string, string | RegExp][] = [
    ['#/inicio', 'Hola, Dueño'],
    ['#/mas', 'Más opciones'],
    ['#/ventas', 'Historial y postventa'],
    ['#/ventas/nueva', 'Nueva venta'],
    ['#/ventas/V-0142', /V-0142/],
    ['#/ventas/V-0142/cambio', 'Registrar cambio'],
    ['#/ventas/V-0142/devolucion', 'Registrar devolución'],
    ['#/catalogo', 'Catálogo'],
    ['#/catalogo/nuevo', 'Nuevo producto'],
    ['#/catalogo/departamentos', 'Departamentos'],
    ['#/stock', 'Stock'],
    ['#/stock/traslado', 'Trasladar stock'],
    ['#/stock/ajuste', 'Ajustar stock'],
    ['#/compras', 'Compras y proveedores'],
    ['#/compras/nueva', 'Nueva compra'],
    ['#/evento', 'Feria demo de juegos'],
    ['#/reportes', 'Reportes'],
    ['#/gastos', 'Gastos y meta'],
    ['#/usuarios', 'Usuarios y bitácora'],
    ['#/importar', 'Importar y exportar'],
  ]

  test.each(rutas)('%s se muestra con sesión iniciada', async (ruta, titulo) => {
    render(<App />)
    await ingresar()
    await screen.findByText('Hola, Dueño')
    await irA(ruta)
    await waitFor(() => {
      const cabecera = screen.getByRole('banner')
      expect(within(cabecera).getAllByText(titulo).length).toBeGreaterThan(0)
    })
  })

  test('una ruta desconocida vuelve a Inicio', async () => {
    render(<App />)
    await ingresar()
    await screen.findByText('Hola, Dueño')
    window.location.hash = '#/no-existe'
    await waitFor(() => expect(window.location.hash).toBe('#/inicio'))
    expect(screen.getByText('Hola, Dueño')).toBeInTheDocument()
  })
})
