import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import {
  crearVentaApi,
  listarVendiblesApi,
  type MedioPago,
  type VentaRegistrada,
} from './nueva-venta.api'

export const MEDIOS: { v: MedioPago; l: string }[] = [
  { v: 'efectivo', l: 'Efectivo' },
  { v: 'transferencia', l: 'Transferencia' },
  { v: 'debito', l: 'Débito' },
  { v: 'credito', l: 'Crédito' },
]

export function useNuevaVenta() {
  const cliente = useQueryClient()
  const vendibles = useQuery({
    queryKey: ['catalogo', 'vendibles'],
    queryFn: listarVendiblesApi,
  })
  const [cantidades, setCantidades] = useState<Record<string, number>>({})
  const [medio, setMedio] = useState<MedioPago>('efectivo')
  const [registrada, setRegistrada] = useState<VentaRegistrada | null>(null)
  // Un intento de venta, una clave: si se reintenta tras un fallo, no se registra dos veces.
  const clave = useRef(crypto.randomUUID())

  const catalogo = vendibles.data ?? []
  const lineas = catalogo
    .filter((i) => (cantidades[i.id] ?? 0) > 0)
    .map((i) => ({ item: i, cantidad: cantidades[i.id] }))
  const total = lineas.reduce((a, l) => a + l.cantidad * l.item.precio, 0)

  const confirmar = useMutation({
    mutationFn: () =>
      crearVentaApi(
        lineas.map((l) => ({ producto_id: l.item.id, cantidad: l.cantidad })),
        medio,
        clave.current,
      ),
    onSuccess: (venta) => {
      setRegistrada(venta)
      setCantidades({})
      clave.current = crypto.randomUUID()
      void cliente.invalidateQueries({ queryKey: ['catalogo'] })
      void cliente.invalidateQueries({ queryKey: ['existencias'] })
      void cliente.invalidateQueries({ queryKey: ['ventas'] })
    },
  })

  const cambiar = (id: string, cantidad: number) => {
    const tope = catalogo.find((i) => i.id === id)?.stock ?? 0
    setCantidades((previo) => ({
      ...previo,
      [id]: Math.max(0, Math.min(cantidad, tope)),
    }))
    confirmar.reset()
  }

  return {
    cargando: vendibles.isPending,
    errorCatalogo: vendibles.isError ? vendibles.error.message : '',
    catalogo,
    lineas,
    total,
    medio,
    elegirMedio: setMedio,
    agregar: (id: string) => cambiar(id, (cantidades[id] ?? 0) + 1),
    cambiar,
    confirmar: () => confirmar.mutate(),
    registrando: confirmar.isPending,
    errorVenta: confirmar.isError ? confirmar.error.message : '',
    registrada,
    nuevaVenta: () => setRegistrada(null),
  }
}
