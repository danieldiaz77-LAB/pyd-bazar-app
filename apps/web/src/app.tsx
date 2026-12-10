import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { AppProvider, useApp } from '@/utilidades/store'
import { Ingreso } from '@/features/acceso/acceso'
import { Inicio, Mas } from '@/features/inicio/inicio'
import { Cambio, DetalleVenta, Devolucion, Ventas } from '@/features/ventas/ventas'
import { NuevaVenta } from '@/features/ventas/nueva-venta'
import { Catalogo, Departamentos, NuevoProducto } from '@/features/catalogo/catalogo'
import { Ajuste, Stock, Traslado } from '@/features/stock/stock'
import { Compras, NuevaCompra } from '@/features/compras/compras'
import { Evento } from '@/features/eventos/eventos'
import { Gastos } from '@/features/finanzas/gastos'
import { Reportes } from '@/features/finanzas/finanzas'
import { Importar, Usuarios } from '@/features/administracion/administracion'

function Marco() {
  const { usuario, toastMsg } = useApp()
  const { pathname } = useLocation()
  if (!usuario && pathname !== '/') return <Navigate to="/" replace />
  return (
    <div className="stage">
      <div className="phone">
        <Routes>
          <Route
            path="/"
            element={usuario ? <Navigate to="/inicio" replace /> : <Ingreso />}
          />
          <Route path="/inicio" element={<Inicio />} />
          <Route path="/mas" element={<Mas />} />
          <Route path="/ventas" element={<Ventas />} />
          <Route path="/ventas/nueva" element={<NuevaVenta />} />
          <Route path="/ventas/:id" element={<DetalleVenta />} />
          <Route path="/ventas/:id/cambio" element={<Cambio />} />
          <Route path="/ventas/:id/devolucion" element={<Devolucion />} />
          <Route path="/catalogo" element={<Catalogo />} />
          <Route path="/catalogo/nuevo" element={<NuevoProducto />} />
          <Route path="/catalogo/departamentos" element={<Departamentos />} />
          <Route path="/stock" element={<Stock />} />
          <Route path="/stock/traslado" element={<Traslado />} />
          <Route path="/stock/ajuste" element={<Ajuste />} />
          <Route path="/compras" element={<Compras />} />
          <Route path="/compras/nueva" element={<NuevaCompra />} />
          <Route path="/evento" element={<Evento />} />
          <Route path="/reportes" element={<Reportes />} />
          <Route path="/gastos" element={<Gastos />} />
          <Route path="/usuarios" element={<Usuarios />} />
          <Route path="/importar" element={<Importar />} />
          <Route path="*" element={<Navigate to="/inicio" replace />} />
        </Routes>
        {toastMsg && (
          <div className="toast" role="status">
            {toastMsg}
          </div>
        )}
      </div>
    </div>
  )
}

export function App() {
  const [cliente] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
      }),
  )
  return (
    <QueryClientProvider client={cliente}>
      <AppProvider>
        <HashRouter>
          <Marco />
        </HashRouter>
      </AppProvider>
    </QueryClientProvider>
  )
}
