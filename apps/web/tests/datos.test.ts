import { describe, expect, test } from 'vitest'
import {
  dailyCost,
  eventCommission,
  eventResult,
  isLow,
  margin,
  money,
  nextSku,
  seedData,
  signed,
  sinIva,
  todayStats,
  totalStock,
} from '@/utilidades/datos'

describe('reglas de cálculo', () => {
  test('el costo neto sale del total con IVA ÷ 1,19', () => {
    expect(sinIva(11900)).toBe(10000)
  })

  test('el costo diario es gastos fijos del mes ÷ días de atención', () => {
    const d = seedData()
    expect(d.fixed.reduce((a, g) => a + g.amount, 0)).toBe(1092000)
    expect(dailyCost(d)).toBe(42000)
  })

  test('el resultado del evento descuenta costo, gastos y comisión', () => {
    const e = seedData().event
    expect(eventCommission(e)).toBe(Math.round((e.electronico * e.comisionPct) / 100))
    expect(eventResult(e)).toBe(
      sinIva(e.ventasIva) - e.costo - 35000 - eventCommission(e),
    )
  })

  test('el margen usa el precio sin IVA', () => {
    const p = seedData().products[0]
    expect(margin(p)).toBeCloseTo((p.price / 1.19 - p.cost) / (p.price / 1.19))
  })

  test('el stock total suma las tres ubicaciones y marca el stock bajo', () => {
    const d = seedData()
    const fidget = d.products.find((p) => p.sku === 'SEN00003')!
    expect(totalStock(fidget)).toBe(1)
    expect(isLow(fidget)).toBe(true)
  })

  test('el SKU nuevo sigue la secuencia del departamento', () => {
    expect(nextSku(seedData(), 'JDM')).toBe('JDM00008')
    expect(nextSku(seedData(), 'COL')).toBe('COL00003')
  })

  test('los pesos van sin decimales y con separador chileno', () => {
    expect(money(1234567)).toBe('$1.234.567')
    expect(signed(-5000)).toBe('−$5.000')
    expect(signed(5000)).toBe('+$5.000')
  })

  test('las ventas del día incluyen las ventas registradas y excluyen las anuladas', () => {
    const d = seedData()
    const antes = todayStats(d)
    d.sales.find((s) => s.id === 'V-0142')!.status = 'anulada'
    expect(todayStats(d).total).toBeLessThan(antes.total)
  })
})

describe('formato chileno', () => {
  test('mesCL escribe el mes en español', async () => {
    const { mesCL, fechaCL } = await import('@/utilidades/formato')
    expect(mesCL('2026-11')).toBe('noviembre 2026')
    expect(fechaCL(new Date(2026, 10, 1))).toBe('01-11-2026')
  })
})
