import type { components as CPro } from '@/api/productos'
import type { components as CVen } from '@/api/ventas'

// Base en memoria de los servicios simulados. Los datos siguen las formas de
// contracts/externos/; no inventan campos que el contrato no tenga.
type Producto = CPro['schemas']['Producto']
type Departamento = CPro['schemas']['Departamento']
type Venta = CVen['schemas']['Venta']

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const FECHA = '2026-11-01T12:00:00Z'

export const DEPARTAMENTOS: Departamento[] = [
  { id: uuid(101), codigo: 'JDM', nombre: 'Juegos' },
  { id: uuid(102), codigo: 'SEN', nombre: 'Sensorial' },
  { id: uuid(103), codigo: 'LIB', nombre: 'Libros' },
  { id: uuid(104), codigo: 'COL', nombre: 'Coleccionables' },
  { id: uuid(105), codigo: 'JUG', nombre: 'Juguetes' },
]

const CATEGORIA_ID = uuid(201)

interface Semilla {
  sku: string
  nombre: string
  depto: string
  costo: number
  precio: number
  stock: number
}
const SEMILLAS: Semilla[] = [
  {
    sku: 'JDM-000001',
    nombre: 'Juego de mesa familiar',
    depto: 'JDM',
    costo: 10000,
    precio: 24990,
    stock: 3,
  },
  {
    sku: 'SEN-000003',
    nombre: 'Juguete sensorial fidget',
    depto: 'SEN',
    costo: 2500,
    precio: 5000,
    stock: 1,
  },
  {
    sku: 'LIB-000012',
    nombre: 'Libro de arte conceptual',
    depto: 'LIB',
    costo: 30000,
    precio: 52000,
    stock: 1,
  },
  {
    sku: 'COL-000002',
    nombre: 'Figura de colección',
    depto: 'COL',
    costo: 9000,
    precio: 18990,
    stock: 11,
  },
  {
    sku: 'JDM-000003',
    nombre: 'Juego de cartas rápido',
    depto: 'JDM',
    costo: 4200,
    precio: 9990,
    stock: 0,
  },
  {
    sku: 'JDM-000007',
    nombre: 'Juego cooperativo de aventura',
    depto: 'JDM',
    costo: 12000,
    precio: 29990,
    stock: 15,
  },
  {
    sku: 'JUG-000005',
    nombre: 'Auto de colección',
    depto: 'JUG',
    costo: 3000,
    precio: 7990,
    stock: 26,
  },
  {
    sku: 'LIB-000015',
    nombre: 'Guía de pintura de miniaturas',
    depto: 'LIB',
    costo: 7500,
    precio: 14990,
    stock: 15,
  },
  {
    sku: 'JUG-000008',
    nombre: 'Peluche mediano',
    depto: 'JUG',
    costo: 5500,
    precio: 12990,
    stock: 28,
  },
  {
    sku: 'JUG-000009',
    nombre: 'Set de bloques',
    depto: 'JUG',
    costo: 6800,
    precio: 15990,
    stock: 28,
  },
]

export interface Base {
  productos: Producto[]
  precios: Map<string, number>
  existencias: Map<string, number>
  ventas: Venta[]
  idempotencia: Map<string, Venta>
  secuencia: number
}

function semilla(): Base {
  const productos: Producto[] = []
  const precios = new Map<string, number>()
  const existencias = new Map<string, number>()
  SEMILLAS.forEach((s, i) => {
    const id = uuid(300 + i)
    productos.push({
      id,
      sku: s.sku,
      departamento_id: DEPARTAMENTOS.find((d) => d.codigo === s.depto)!.id,
      nombre: s.nombre,
      categoria_ids: [CATEGORIA_ID],
      costo_unitario: s.costo,
      tipo_impuesto: 'IVA',
      permite_venta: true,
      activo: true,
      creado_en: FECHA,
      actualizado_en: FECHA,
    })
    precios.set(id, s.precio)
    existencias.set(id, s.stock)
  })
  return {
    productos,
    precios,
    existencias,
    ventas: [],
    idempotencia: new Map(),
    secuencia: 0,
  }
}

export let base: Base = semilla()

/** Devuelve la base a su estado inicial (pruebas y botón de reinicio de dev). */
export function reiniciarBase() {
  base = semilla()
}

/** Vendedor con el que quedan registradas las ventas simuladas. */
export const VENDEDOR_ID = uuid(2)
export const idProducto = (indice: number) => uuid(300 + indice)
