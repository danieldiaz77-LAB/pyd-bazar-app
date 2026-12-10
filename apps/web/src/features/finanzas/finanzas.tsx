import { useState } from 'react'
import { Link } from 'react-router'
import { useApp } from '@/utilidades/store'
import { Field, NoAccess, Screen, Seg } from '@/compartido/base'
import { IVA, fixedTotal, margin, money, signed } from '@/utilidades/datos'

const PERIODS = { Día: 1, Semana: 6, Mes: 26 } as const
const TOP = [
  { sku: 'JDM00001', name: 'Juego de mesa familiar', units: 48, price: 24990 },
  { sku: 'SEN00003', name: 'Juguete sensorial fidget', units: 60, price: 5000 },
  { sku: 'JUG00005', name: 'Auto de colección', units: 40, price: 7990 },
  { sku: 'COL00002', name: 'Figura de colección', units: 35, price: 18990 },
  { sku: 'LIB00012', name: 'Libro de arte conceptual', units: 14, price: 52000 },
]

export function Reportes() {
  const { d, isOwner } = useApp()
  const [per, setPer] = useState<'Día' | 'Semana' | 'Mes' | 'Rango'>('Mes')
  const [from, setFrom] = useState('2026-11-01')
  const [to, setTo] = useState('2026-11-15')
  const [by, setBy] = useState<'Unidades' | 'Monto'>('Unidades')
  if (!isOwner) return <NoAccess name="Reportes" />
  const rangeDays = Math.max(
    1,
    Math.round((new Date(to).getTime() - new Date(from).getTime()) / 864e5) + 1,
  )
  const days = per === 'Rango' ? Math.min(rangeDays, 30) : PERIODS[per]
  const k = days / 26
  const neto = Math.round(3120000 * k),
    costo = Math.round(1870000 * k)
  const gastos = Math.round(fixedTotal(d) * (days / Math.max(1, d.days)))
  const res = neto - costo - gastos
  const canal = [
    ['Local', Math.round(2640000 * k), 'var(--primary)'],
    ['Eventos', Math.round(480000 * k), 'var(--accent)'],
  ] as const
  const deptos = [
    ['JDM', 'Juegos', 1420000],
    ['LIB', 'Libros', 760000],
    ['SEN', 'Sensorial', 380000],
    ['COL', 'Coleccionables', 340000],
    ['JUG', 'Juguetes', 220000],
  ] as const
  const top = TOP.map((t) => ({ ...t, u: Math.max(1, Math.round(t.units * k)) }))
    .map((t) => ({ ...t, m: t.u * t.price }))
    .sort((a, b) => (by === 'Unidades' ? b.u - a.u : b.m - a.m))
  const margins = [...d.products]
    .filter((p) => p.cost > 0)
    .sort((a, b) => margin(b) - margin(a))
    .slice(0, 5)
  const dcolor = (c: string) => d.depts.find((x) => x.code === c)?.color ?? '#999'
  return (
    <Screen title="Reportes" sub="Noviembre 2026 · RF-REP-01 a 06" back="/mas">
      <Seg
        value={per}
        onChange={setPer}
        options={(['Día', 'Semana', 'Mes', 'Rango'] as const).map((v) => ({ v, l: v }))}
      />
      {per === 'Rango' && (
        <div className="two">
          <Field label="Desde">
            <input
              className="input"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </Field>
          <Field label="Hasta">
            <input
              className="input"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </Field>
        </div>
      )}
      <div className="hero" style={{ padding: 20 }}>
        <p className="t14 mut">
          Resultado{' '}
          {per === 'Mes'
            ? 'del mes'
            : per === 'Día'
              ? 'del día'
              : per === 'Semana'
                ? 'de la semana'
                : 'del rango'}{' '}
          (RF-REP-03)
        </p>
        <p className="t32 b" style={{ fontSize: 'calc(40px * var(--fs))' }}>
          {signed(res)}
        </p>
        <p className="t13 mut">
          Ventas sin IVA {money(neto)} − costo {money(costo)} − gastos fijos{' '}
          {money(gastos)}
        </p>
      </div>
      <div className="card" style={{ gap: 12 }}>
        <p className="t18 b">Ventas por canal</p>
        {canal.map(([n, v, c]) => (
          <div key={n} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="row t14">
              <span className="b">{n}</span>
              <span className="muted">
                {money(v)} · {Math.round((v / neto) * 100)} %
              </span>
            </div>
            <div className="meter">
              <i style={{ width: (v / neto) * 100 + '%', background: c }} />
            </div>
          </div>
        ))}
      </div>
      <div className="card" style={{ gap: 12 }}>
        <p className="t18 b">Ventas por departamento</p>
        {deptos.map(([c, n, v]) => (
          <div key={c} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="row t14">
              <span className="b">
                {c} · {n}
              </span>
              <span className="muted">{money(v * k)}</span>
            </div>
            <div className="meter">
              <i style={{ width: (v / 1420000) * 100 + '%', background: dcolor(c) }} />
            </div>
          </div>
        ))}
        <p className="t13 muted">
          Los totales por canal y por departamento suman {money(neto)} (RF-REP-05).
        </p>
      </div>
      <div className="card">
        <div className="row">
          <p className="t18 b">Más vendidos</p>
          <div className="chips" style={{ gap: 6 }}>
            {(['Unidades', 'Monto'] as const).map((x) => (
              <button
                key={x}
                className={'chip' + (by === x ? ' on' : '')}
                style={{ padding: '6px 12px' }}
                onClick={() => setBy(x)}
              >
                {x}
              </button>
            ))}
          </div>
        </div>
        {top.map((t, i) => (
          <div key={t.sku} className="row t14">
            <span className="b">
              {i + 1}. {t.name}
            </span>
            <span className="muted">
              {t.u} u · {money(t.m)}
            </span>
          </div>
        ))}
      </div>
      <div className="card">
        <p className="t18 b">Margen por producto</p>
        {margins.map((p) => (
          <div key={p.sku} className="row t14">
            <span>{p.name}</span>
            <span className="b ok">{Math.round(margin(p) * 100)} %</span>
          </div>
        ))}
        <p className="t12 muted">
          Margen = (precio sin IVA − costo) ÷ precio sin IVA. Precio sin IVA = precio ÷{' '}
          {IVA}.
        </p>
      </div>
      <Link className="btn" to="/importar">
        Exportar para el contador
      </Link>
    </Screen>
  )
}
