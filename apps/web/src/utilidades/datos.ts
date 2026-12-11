// Tipos, datos semilla y reglas de cálculo (contexto PyD Bazar, 22-10-2026).
// Los datos semilla son provisorios: se reemplazan por las APIs de los grupos (MSW mientras tanto).

export type Loc = 'tienda' | 'bodega' | 'movil'
export const LOCS: { id: Loc; label: string }[] = [
  { id: 'tienda', label: 'Tienda' },
  { id: 'bodega', label: 'Bodega' },
  { id: 'movil', label: 'Tienda móvil' },
]
export const locLabel = (l: Loc) => LOCS.find((x) => x.id === l)!.label

export type Method = 'Efectivo' | 'Transferencia' | 'Débito' | 'Crédito'
export const METHODS: Method[] = ['Efectivo', 'Transferencia', 'Débito', 'Crédito']

export interface Sub {
  id: string
  name: string
  active: boolean
}
export interface Dept {
  code: string
  name: string
  color: string
  active: boolean
  subs: Sub[]
}
export interface Product {
  sku: string
  name: string
  dept: string
  sub: string
  price: number
  eventPrice?: number
  cost: number
  ean?: string
  min: number
  costing: 'Costo promedio' | 'FIFO'
  stock: Record<Loc, number>
}
export interface SaleItem {
  sku: string
  name: string
  qty: number
  price: number
  listPrice: number
  cost: number
}
export type SaleStatus = 'pagada' | 'anulada' | 'cambio' | 'devolucion'
export interface Sale {
  id: string
  day: 'hoy' | 'ayer'
  time: string
  channel: 'Local' | 'Evento'
  doc: 'Boleta' | 'Factura'
  items: SaleItem[]
  pays: { method: Method; amount: number }[]
  voucher?: string
  seller: string
  status: SaleStatus
  note?: string
}
export interface CartItem {
  sku: string
  qty: number
  price: number
}
export interface LogEntry {
  id: string
  tone: 'ok' | 'warn' | 'danger'
  text: string
  meta: string
  kind: string
}
export interface Mov {
  id: string
  text: string
  sku: string
  loc: Loc
  delta: number
  meta: string
}
export interface Purchase {
  id: string
  date: string
  supplier: string
  doc: 'Boleta' | 'Factura'
  units: number
  total: number
}
export interface Supplier {
  name: string
  kind: 'Fijo' | 'Ocasional'
  rubro: string
  compras: number
}
export interface Expense {
  id: string
  name: string
  amount: number
}
export interface EventData {
  name: string
  date: string
  days: number
  place: string
  ventasIva: number
  costo: number
  units: number
  efectivoVentas: number
  electronico: number
  comisionPct: number
  fondo: number
  gastos: Expense[]
  cargada: number
  devuelta: number
  regularizada: boolean
  cerrado: boolean
}
export interface User {
  id: string
  name: string
  initials: string
  role: string
  desc: string
  active: boolean
  color: string
}

export interface Data {
  depts: Dept[]
  products: Product[]
  sales: Sale[]
  cart: { channel: 'Local' | 'Evento'; items: CartItem[] }
  log: LogEntry[]
  movs: Mov[]
  purchases: Purchase[]
  suppliers: Supplier[]
  fixed: Expense[]
  days: number
  goal: number
  event: EventData
  users: User[]
  lastImport: { ok: number; err: number; errors: string[] }
}

// ───────── Reglas de cálculo ─────────
export const IVA = 1.19
export const money = (n: number) => '$' + Math.round(Math.abs(n)).toLocaleString('es-CL')
export const signed = (n: number) => (n < 0 ? '−' : '+') + money(n)
export const neg = (n: number) => '−' + money(n)
export const sinIva = (n: number) => Math.round(n / IVA)
export const margin = (p: Product) => {
  const net = p.price / IVA
  return (net - p.cost) / net
}
export const totalStock = (p: Product) => p.stock.tienda + p.stock.bodega + p.stock.movil
export const isLow = (p: Product) => totalStock(p) < p.min
export const saleTotal = (s: Sale) => s.items.reduce((a, i) => a + i.qty * i.price, 0)
export const saleCost = (s: Sale) => s.items.reduce((a, i) => a + i.qty * i.cost, 0)
export const fixedTotal = (d: Data) => d.fixed.reduce((a, e) => a + e.amount, 0)
export const dailyCost = (d: Data) => Math.round(fixedTotal(d) / Math.max(1, d.days))
export const eventExpenses = (e: EventData) => e.gastos.reduce((a, g) => a + g.amount, 0)
export const eventCommission = (e: EventData) =>
  Math.round((e.electronico * e.comisionPct) / 100)
export const eventResult = (e: EventData) =>
  sinIva(e.ventasIva) - e.costo - eventExpenses(e) - eventCommission(e)

// Ventas del día anteriores al registro itemizado (para que Inicio cuadre con el prototipo)
const BASE = { count: 10, local: 52010, evento: 18010, costo: 35000 }
export function todayStats(d: Data) {
  const live = d.sales.filter((s) => s.day === 'hoy' && s.status !== 'anulada')
  const local =
    BASE.local +
    live.filter((s) => s.channel === 'Local').reduce((a, s) => a + saleTotal(s), 0)
  const evento =
    BASE.evento +
    live.filter((s) => s.channel === 'Evento').reduce((a, s) => a + saleTotal(s), 0)
  const total = local + evento
  const costo = BASE.costo + live.reduce((a, s) => a + saleCost(s), 0)
  const neto = sinIva(total)
  const dia = dailyCost(d)
  return {
    total,
    local,
    evento,
    costo,
    neto,
    dia,
    count: BASE.count + live.length,
    eventCount: 2 + live.filter((s) => s.channel === 'Evento').length,
    result: neto - costo - dia,
  }
}

// ───────── Semillas ─────────
const mk = (
  sku: string,
  name: string,
  dept: string,
  sub: string,
  price: number,
  cost: number,
  min: number,
  t: number,
  b: number,
  m: number,
): Product => ({
  sku,
  name,
  dept,
  sub,
  price,
  cost,
  min,
  costing: 'Costo promedio',
  eventPrice: Math.round((price * 0.93) / 10) * 10,
  stock: { tienda: t, bodega: b, movil: m },
})

export const seedData = (): Data => ({
  depts: [
    {
      code: 'JDM',
      name: 'Juegos',
      color: '#2f6f9f',
      active: true,
      subs: [
        { id: 'Estrategia', name: 'Estrategia', active: true },
        { id: 'Cartas', name: 'Cartas', active: true },
        { id: 'Cooperativos', name: 'Cooperativos', active: true },
      ],
    },
    {
      code: 'SEN',
      name: 'Sensorial',
      color: '#7c5cbf',
      active: true,
      subs: [{ id: 'Sensoriales', name: 'Sensoriales', active: true }],
    },
    {
      code: 'LIB',
      name: 'Libros',
      color: '#a0622d',
      active: true,
      subs: [
        { id: 'Arte', name: 'Arte', active: true },
        { id: 'Guías', name: 'Guías', active: true },
      ],
    },
    {
      code: 'COL',
      name: 'Coleccionables',
      color: '#c0487a',
      active: true,
      subs: [{ id: 'Figuras', name: 'Figuras', active: true }],
    },
    {
      code: 'JUG',
      name: 'Juguetes',
      color: '#2f9e7a',
      active: true,
      subs: [
        { id: 'Autos', name: 'Autos', active: true },
        { id: 'Bloques', name: 'Bloques', active: true },
        { id: 'Peluches', name: 'Peluches', active: true },
      ],
    },
  ],
  products: [
    mk(
      'JDM00001',
      'Juego de mesa familiar',
      'JDM',
      'Estrategia',
      24990,
      10000,
      2,
      1,
      2,
      0,
    ),
    mk(
      'SEN00003',
      'Juguete sensorial fidget',
      'SEN',
      'Sensoriales',
      5000,
      2500,
      3,
      1,
      0,
      0,
    ),
    mk('LIB00012', 'Libro de arte conceptual', 'LIB', 'Arte', 52000, 30000, 2, 0, 1, 0),
    mk('COL00002', 'Figura de colección', 'COL', 'Figuras', 18990, 9000, 2, 6, 3, 2),
    mk('JDM00003', 'Juego de cartas rápido', 'JDM', 'Cartas', 9990, 4200, 2, 0, 0, 0),
    mk(
      'JDM00007',
      'Juego cooperativo de aventura',
      'JDM',
      'Cooperativos',
      29990,
      12000,
      2,
      5,
      6,
      4,
    ),
    mk('JUG00005', 'Auto de colección', 'JUG', 'Autos', 7990, 3000, 3, 12, 8, 6),
    mk(
      'LIB00015',
      'Guía de pintura de miniaturas',
      'LIB',
      'Guías',
      14990,
      7500,
      2,
      9,
      6,
      0,
    ),
    mk('JUG00008', 'Peluche mediano', 'JUG', 'Peluches', 12990, 5500, 3, 14, 8, 6),
    mk('JUG00009', 'Set de bloques', 'JUG', 'Bloques', 15990, 6800, 3, 14, 7, 7),
  ],
  sales: [
    {
      id: 'V-0142',
      day: 'hoy',
      time: '10:42',
      channel: 'Local',
      doc: 'Boleta',
      seller: 'Dueño',
      status: 'pagada',
      voucher: '123456',
      note: 'Se vendió SEN00003 con stock insuficiente. Motivo: «producto en vitrina sin registrar».',
      items: [
        {
          sku: 'JDM00001',
          name: 'Juego de mesa familiar',
          qty: 1,
          price: 24990,
          listPrice: 24990,
          cost: 10000,
        },
        {
          sku: 'SEN00003',
          name: 'Juguete sensorial fidget',
          qty: 2,
          price: 5000,
          listPrice: 5000,
          cost: 2500,
        },
        {
          sku: 'LIB00012',
          name: 'Libro de arte conceptual',
          qty: 1,
          price: 50000,
          listPrice: 52000,
          cost: 30000,
        },
      ],
      pays: [
        { method: 'Efectivo', amount: 50000 },
        { method: 'Débito', amount: 34990 },
      ],
    },
    {
      id: 'V-0141',
      day: 'hoy',
      time: '10:05',
      channel: 'Evento',
      doc: 'Boleta',
      seller: 'Dueño',
      status: 'pagada',
      items: [
        {
          sku: 'JDM00007',
          name: 'Juego cooperativo de aventura',
          qty: 1,
          price: 29990,
          listPrice: 29990,
          cost: 12000,
        },
      ],
      pays: [{ method: 'Transferencia', amount: 29990 }],
    },
    {
      id: 'V-0139',
      day: 'hoy',
      time: '09:31',
      channel: 'Local',
      doc: 'Boleta',
      seller: 'Dueño',
      status: 'anulada',
      note: 'Anulada: error al digitar el precio.',
      items: [
        {
          sku: 'JUG00009',
          name: 'Set de bloques',
          qty: 1,
          price: 12000,
          listPrice: 15990,
          cost: 6800,
        },
      ],
      pays: [{ method: 'Efectivo', amount: 12000 }],
    },
    {
      id: 'V-0137',
      day: 'ayer',
      time: '18:20',
      channel: 'Local',
      doc: 'Factura',
      seller: 'Dueño',
      status: 'cambio',
      items: [
        {
          sku: 'JDM00001',
          name: 'Juego de mesa familiar',
          qty: 1,
          price: 24990,
          listPrice: 24990,
          cost: 10000,
        },
      ],
      pays: [{ method: 'Crédito', amount: 24990 }],
      voucher: '884412',
    },
    {
      id: 'V-0135',
      day: 'ayer',
      time: '16:02',
      channel: 'Evento',
      doc: 'Boleta',
      seller: 'Vendedor tienda',
      status: 'devolucion',
      items: [
        {
          sku: 'SEN00003',
          name: 'Juguete sensorial fidget',
          qty: 1,
          price: 5000,
          listPrice: 5000,
          cost: 2500,
        },
      ],
      pays: [{ method: 'Débito', amount: 5000 }],
      voucher: '220981',
    },
  ],
  cart: {
    channel: 'Local',
    items: [
      { sku: 'JDM00001', qty: 1, price: 24990 },
      { sku: 'SEN00003', qty: 2, price: 5000 },
      { sku: 'LIB00012', qty: 1, price: 50000 },
    ],
  },
  log: [
    {
      id: 'l1',
      tone: 'danger',
      kind: 'Anulación',
      text: 'Anuló la venta V-0139',
      meta: 'Dueño · 01-11 09:40 · «error al digitar»',
    },
    {
      id: 'l2',
      tone: 'ok',
      kind: 'Ajuste',
      text: 'Ajustó stock de LIB00012',
      meta: 'Dueño · 01-11 09:15 · conteo físico +1',
    },
    {
      id: 'l3',
      tone: 'warn',
      kind: 'Venta',
      text: 'Vendió sin stock SEN00003',
      meta: 'Dueño · 01-11 10:42 · motivo registrado',
    },
    {
      id: 'l4',
      tone: 'warn',
      kind: 'Evento',
      text: 'Regularizó stock post-evento',
      meta: 'Dueño · 31-10 20:10 · JDM00001 −2',
    },
  ],
  movs: [
    {
      id: 'm1',
      text: 'Venta V-0142',
      sku: 'JDM00001',
      loc: 'tienda',
      delta: -1,
      meta: 'hoy 10:42 · Dueño',
    },
    {
      id: 'm2',
      text: 'Ajuste por conteo físico',
      sku: 'LIB00012',
      loc: 'bodega',
      delta: 1,
      meta: 'hoy 09:15 · Dueño',
    },
    {
      id: 'm3',
      text: 'Compra C-0058',
      sku: 'JDM00001',
      loc: 'bodega',
      delta: 6,
      meta: '01-11 · Dueño',
    },
  ],
  purchases: [
    {
      id: 'C-0058',
      date: '01-11-2026',
      supplier: 'Distribuidora Juegos del Sur',
      doc: 'Factura',
      units: 10,
      total: 73304,
    },
    {
      id: 'C-0057',
      date: '28-10-2026',
      supplier: 'Editorial Arte Vivo',
      doc: 'Factura',
      units: 4,
      total: 160000,
    },
    {
      id: 'C-0056',
      date: '24-10-2026',
      supplier: 'Feria de coleccionistas',
      doc: 'Boleta',
      units: 6,
      total: 54000,
    },
  ],
  suppliers: [
    {
      name: 'Distribuidora Juegos del Sur',
      kind: 'Fijo',
      rubro: 'Juegos de mesa',
      compras: 12,
    },
    { name: 'Editorial Arte Vivo', kind: 'Fijo', rubro: 'Libros de arte', compras: 5 },
    {
      name: 'Feria de coleccionistas',
      kind: 'Ocasional',
      rubro: 'Coleccionables',
      compras: 2,
    },
  ],
  fixed: [
    { id: 'g1', name: 'Arriendo', amount: 550000 },
    { id: 'g2', name: 'Sueldos', amount: 300000 },
    { id: 'g3', name: 'Imposiciones', amount: 72000 },
    { id: 'g4', name: 'IVA (pago mensual)', amount: 65000 },
    { id: 'g5', name: 'Contabilidad', amount: 60000 },
    { id: 'g6', name: 'Electricidad', amount: 45000 },
  ],
  days: 26,
  goal: 200000,
  event: {
    name: 'Feria demo de juegos',
    date: '07-11-2026',
    days: 2,
    place: 'Parque Central',
    ventasIva: 160000,
    costo: 72000,
    units: 26,
    efectivoVentas: 88000,
    electronico: 72000,
    comisionPct: 2.9,
    fondo: 50000,
    gastos: [
      { id: 'e1', name: 'Arriendo de stand', amount: 20000 },
      { id: 'e2', name: 'Transporte', amount: 10000 },
      { id: 'e3', name: 'Colaciones', amount: 5000 },
    ],
    cargada: 40,
    devuelta: 12,
    regularizada: false,
    cerrado: false,
  },
  users: [
    {
      id: 'dueno',
      name: 'Dueño',
      initials: 'DU',
      role: 'Administrador',
      desc: 'Administrador · ve costos y reportes',
      active: true,
      color: '#1f4d5c',
    },
    {
      id: 'vendedor',
      name: 'Vendedor tienda',
      initials: 'VE',
      role: 'Vendedor',
      desc: 'Vendedor · sin acceso a costos',
      active: true,
      color: '#2f9e7a',
    },
    {
      id: 'contador',
      name: 'Contador',
      initials: 'CO',
      role: 'Por definir',
      desc: 'Rol por definir (PV8)',
      active: false,
      color: '#a0622d',
    },
  ],
  lastImport: {
    ok: 48,
    err: 2,
    errors: ['Fila 17: departamento «JGO» no existe.', 'Fila 31: precio vacío.'],
  },
})

export const nextSku = (d: Data, dept: string) => {
  const max = d.products
    .filter((p) => p.dept === dept)
    .reduce((a, p) => Math.max(a, parseInt(p.sku.slice(3), 10) || 0), 0)
  return dept + String(max + 1).padStart(5, '0')
}
export const deptOf = (d: Data, code: string) => d.depts.find((x) => x.code === code)
export const deptColor = (d: Data, code: string) => deptOf(d, code)?.color ?? '#6b6f76'
export const nowLabel = () => {
  const t = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `hoy ${p(t.getHours())}:${p(t.getMinutes())}`
}
export const uid = () => Math.random().toString(36).slice(2, 9)

const COLORES_DEPTO: Record<string, string> = {
  JDM: '#2f6f9f',
  SEN: '#7c5cbf',
  LIB: '#a0622d',
  COL: '#c0487a',
  JUG: '#2f9e7a',
}
/** Color de marca de un departamento por su código; gris si es uno nuevo. */
export const colorDepto = (code: string) => COLORES_DEPTO[code] ?? '#6b6f76'
