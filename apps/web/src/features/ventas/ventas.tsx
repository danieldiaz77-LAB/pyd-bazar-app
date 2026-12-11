import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useApp } from '@/utilidades/store'
import { DeptBadge, Field, Screen, Sheet, Tag } from '@/compartido/base'
import {
  METHODS,
  locLabel,
  money,
  neg,
  nowLabel,
  saleCost,
  saleTotal,
  todayStats,
  uid,
  type Loc,
  type Method,
  type Sale,
  type SaleStatus,
} from '@/utilidades/datos'

const locFor = (channel: 'Local' | 'Evento'): Loc =>
  channel === 'Local' ? 'tienda' : 'movil'
const statusTag: Record<
  SaleStatus,
  { tone: 'ok' | 'neutral' | 'warn' | 'danger'; label: string }
> = {
  pagada: { tone: 'ok', label: 'Pagada' },
  anulada: { tone: 'neutral', label: 'Anulada' },
  cambio: { tone: 'warn', label: 'Con cambio' },
  devolucion: { tone: 'danger', label: 'Con devolución' },
}
const methodsText = (s: Sale) =>
  [...new Set(s.pays.filter((p) => p.amount > 0).map((p) => p.method))].join(' + ')

export function Ventas() {
  const { d } = useApp()
  const [f, setF] = useState<'Hoy' | 'Semana' | 'Mes' | 'Eventos'>('Hoy')
  const [q, setQ] = useState('')
  const list = useMemo(
    () =>
      d.sales.filter((s) => {
        if (f === 'Hoy' && s.day !== 'hoy') return false
        if (f === 'Eventos' && s.channel !== 'Evento') return false
        const t = q.trim().toLowerCase()
        return (
          !t ||
          s.id.toLowerCase().includes(t) ||
          s.items.some((i) => (i.name + i.sku).toLowerCase().includes(t))
        )
      }),
    [d.sales, f, q],
  )
  const st = todayStats(d)
  const live = list.filter((s) => s.status !== 'anulada')
  const local =
    f === 'Hoy'
      ? st.local
      : live.filter((s) => s.channel === 'Local').reduce((a, s) => a + saleTotal(s), 0)
  const evento =
    f === 'Hoy'
      ? st.evento
      : live.filter((s) => s.channel === 'Evento').reduce((a, s) => a + saleTotal(s), 0)
  return (
    <Screen title="Ventas" sub="Historial y postventa" avatar nav>
      <Link className="btn" to="/ventas/nueva">
        + Nueva venta
      </Link>
      <input
        className="input"
        placeholder="Buscar por N° de venta o producto"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Buscar venta"
      />
      <div className="chips">
        {(['Hoy', 'Semana', 'Mes', 'Eventos'] as const).map((x) => (
          <button
            key={x}
            className={'chip' + (f === x ? ' on' : '')}
            onClick={() => setF(x)}
          >
            {x}
          </button>
        ))}
      </div>
      <div className="two" style={{ gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
        {[
          ['Local', money(local)],
          ['Evento', money(evento)],
          ['Anuladas', String(list.filter((s) => s.status === 'anulada').length)],
        ].map(([a, b]) => (
          <div key={a} className="card" style={{ padding: 12, gap: 2 }}>
            <p className="t12 muted">{a}</p>
            <p className="t18 b">{b}</p>
          </div>
        ))}
      </div>
      <div className="card flush">
        {list.length === 0 && <p className="empty">No hay ventas para este filtro.</p>}
        {list.map((s, i) => (
          <div key={s.id}>
            {i > 0 && <div className="sep" />}
            <Link
              to={'/ventas/' + s.id}
              className="list-item"
              style={{ alignItems: 'flex-start' }}
            >
              <div
                className="grow stack"
                style={{ gap: 4, opacity: s.status === 'anulada' ? 0.6 : 1 }}
              >
                <p className="t15 b">
                  {s.id} · {s.day === 'hoy' ? s.time : 'ayer'}
                </p>
                <p className="t13 muted">
                  {s.channel} · {s.doc} · {methodsText(s)}
                </p>
              </div>
              <div className="stack" style={{ alignItems: 'flex-end', gap: 6 }}>
                <p
                  className="t15 b"
                  style={{ opacity: s.status === 'anulada' ? 0.6 : 1 }}
                >
                  {money(saleTotal(s))}
                </p>
                <Tag tone={statusTag[s.status].tone}>{statusTag[s.status].label}</Tag>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </Screen>
  )
}

export function DetalleVenta() {
  const { id } = useParams()
  const { d, upd, toast, isOwner } = useApp()
  const nv = useNavigate()
  const [anular, setAnular] = useState(false)
  const [motivo, setMotivo] = useState('')
  const sale = d.sales.find((x) => x.id === id)
  if (!sale)
    return (
      <Screen title="Venta" back="/ventas">
        <p className="empty">No se encontró la venta.</p>
      </Screen>
    )
  const total = saleTotal(sale)
  const loc = locFor(sale.channel)
  const void_ = sale.status === 'anulada'
  const doAnular = () => {
    upd((x) => {
      const sl = x.sales.find((y) => y.id === sale.id)!
      sl.status = 'anulada'
      sl.note = `Anulada: ${motivo.trim()}.`
      sl.items.forEach((i) => {
        const p = x.products.find((y) => y.sku === i.sku)
        if (p) p.stock[loc] += i.qty
        x.movs.unshift({
          id: uid(),
          text: 'Anulación ' + sale.id,
          sku: i.sku,
          loc,
          delta: i.qty,
          meta: `${nowLabel()} · ${isOwner ? 'Dueño' : 'Vendedor'}`,
        })
      })
      x.log.unshift({
        id: uid(),
        tone: 'danger',
        kind: 'Anulación',
        text: 'Anuló la venta ' + sale.id,
        meta: `${isOwner ? 'Dueño' : 'Vendedor'} · ${nowLabel()} · «${motivo.trim()}»`,
      })
    })
    setAnular(false)
    setMotivo('')
    toast('Venta anulada: el stock volvió a ' + locLabel(loc))
  }
  const tag = statusTag[sale.status]
  return (
    <Screen
      title={'Venta ' + sale.id}
      sub={`01-11-2026 · ${sale.time} · ${sale.channel}`}
      back="/ventas"
    >
      <div className={'banner ' + (void_ ? 'danger' : 'ok')}>
        <div className="tick">{void_ ? '×' : '✓'}</div>
        <div className="stack">
          <p className={'t16 b ' + (void_ ? 'danger' : 'ok')}>
            {void_
              ? 'Venta anulada'
              : sale.status === 'pagada'
                ? 'Venta registrada'
                : tag.label}
          </p>
          <p className="t12 muted">
            {void_
              ? 'El stock volvió a ' + locLabel(loc)
              : `Stock descontado en ${locLabel(loc)}`}{' '}
            · {sale.doc}
          </p>
        </div>
      </div>
      <div className="card">
        <p className="t16 sb">Ítems</p>
        {sale.items.map((i, k) => (
          <div key={k} className="row t14">
            <span>
              {i.qty} × {i.name}
            </span>
            <span className="b">{money(i.qty * i.price)}</span>
          </div>
        ))}
        <div className="sep" />
        <div className="row t14">
          <span>Total</span>
          <span className="b">{money(total)}</span>
        </div>
        {isOwner && (
          <div className="row t12">
            <span className="muted">Costo de lo vendido</span>
            <span className="muted">{neg(saleCost(sale))}</span>
          </div>
        )}
      </div>
      <div className="card">
        <p className="t16 sb">Pagos</p>
        {sale.pays.map((p, k) => (
          <div key={k} className="row t14">
            <span className="muted">
              {p.amount < 0 ? 'Devolución · ' : ''}
              {p.method}
              {sale.voucher && (p.method === 'Débito' || p.method === 'Crédito')
                ? ' · voucher ' + sale.voucher
                : ''}
            </span>
            <span className="b">
              {p.amount < 0 ? '−' : ''}
              {money(p.amount)}
            </span>
          </div>
        ))}
        <div className="row t14">
          <span className="muted">Vendedor</span>
          <span className="b">{sale.seller}</span>
        </div>
      </div>
      {sale.note && <p className="notice warn">{sale.note}</p>}
      {!void_ && (
        <>
          <p className="t16 sb">Postventa</p>
          <div className="card tight">
            <Link to={`/ventas/${sale.id}/cambio`} className="list-item">
              <span className="dot warn" />
              <div className="grow stack">
                <p className="t15 sb">Registrar cambio</p>
                <p className="t12 muted">Sale un producto y entra otro</p>
              </div>
              <span className="chev">›</span>
            </Link>
            <div className="sep" />
            <Link to={`/ventas/${sale.id}/devolucion`} className="list-item">
              <span className="dot" style={{ background: 'var(--col)' }} />
              <div className="grow stack">
                <p className="t15 sb">Registrar devolución</p>
                <p className="t12 muted">Con motivo y destino del producto</p>
              </div>
              <span className="chev">›</span>
            </Link>
            <div className="sep" />
            <button className="list-item" onClick={() => setAnular(true)}>
              <span className="dot danger" />
              <div className="grow stack">
                <p className="t15 sb">Anular venta</p>
                <p className="t12 muted">Reintegra el stock y queda en la bitácora</p>
              </div>
              <span className="chev">›</span>
            </button>
          </div>
        </>
      )}
      <Link to="/ventas/nueva" className="btn ghost">
        Nueva venta
      </Link>
      {anular && (
        <Sheet onClose={() => setAnular(false)}>
          <p className="t20 b">¿Anular la venta {sale.id}?</p>
          <p className="t14 muted">
            La venta queda marcada como anulada, el stock de sus {sale.items.length}{' '}
            productos vuelve a {locLabel(loc)} y la acción se guarda en la bitácora con tu
            usuario.
          </p>
          <Field label="Motivo (obligatorio)">
            <input
              className="input"
              autoFocus
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ej. Error al digitar el precio"
            />
          </Field>
          <button className="btn danger" disabled={!motivo.trim()} onClick={doAnular}>
            Sí, anular venta
          </button>
          <button
            className="btn ghost"
            onClick={() => {
              setAnular(false)
              nv(`/ventas/${sale.id}`)
            }}
          >
            Cancelar
          </button>
        </Sheet>
      )}
    </Screen>
  )
}

export function Cambio() {
  const { id } = useParams()
  const { d, upd, toast } = useApp()
  const nv = useNavigate()
  const sale = d.sales.find((x) => x.id === id)
  const [ret, setRet] = useState(0)
  const [q, setQ] = useState('')
  const [newSku, setNewSku] = useState('')
  const [medio, setMedio] = useState<Method>('Efectivo')
  if (!sale)
    return (
      <Screen title="Cambio" back="/ventas">
        <p className="empty">No se encontró la venta.</p>
      </Screen>
    )
  const item = sale.items[ret]
  const np = d.products.find((p) => p.sku === newSku)
  const results = q.trim()
    ? d.products
        .filter(
          (p) =>
            (p.sku + p.name).toLowerCase().includes(q.toLowerCase()) &&
            p.sku !== item.sku,
        )
        .slice(0, 4)
    : []
  const diff = np ? np.price - item.price : 0
  const loc = locFor(sale.channel)
  const go = () => {
    if (!np) return toast('Elige el producto que se lleva el cliente')
    upd((x) => {
      const sl = x.sales.find((y) => y.id === sale.id)!
      const it = sl.items[ret]
      if (it.qty > 1) it.qty--
      else sl.items.splice(ret, 1)
      sl.items.push({
        sku: np.sku,
        name: np.name,
        qty: 1,
        price: np.price,
        listPrice: np.price,
        cost: np.cost,
      })
      if (diff !== 0) sl.pays.push({ method: medio, amount: diff })
      sl.status = 'cambio'
      sl.note = `Cambio: ${item.sku} por ${np.sku}.`
      const a = x.products.find((p) => p.sku === item.sku)
      if (a) a.stock[loc]++
      const b = x.products.find((p) => p.sku === np.sku)!
      b.stock[loc] = Math.max(0, b.stock[loc] - 1)
      x.movs.unshift({
        id: uid(),
        text: 'Cambio ' + sale.id + ' (entra)',
        sku: item.sku,
        loc,
        delta: 1,
        meta: nowLabel(),
      })
      x.movs.unshift({
        id: uid(),
        text: 'Cambio ' + sale.id + ' (sale)',
        sku: np.sku,
        loc,
        delta: -1,
        meta: nowLabel(),
      })
      x.log.unshift({
        id: uid(),
        tone: 'warn',
        kind: 'Cambio',
        text: `Registró cambio en ${sale.id}`,
        meta: `Dueño · ${nowLabel()} · ${item.sku} → ${np.sku}`,
      })
    })
    toast('Cambio registrado')
    nv('/ventas/' + sale.id)
  }
  return (
    <Screen title="Registrar cambio" sub={'Venta original ' + sale.id} back>
      <p className="t16 sb">Producto que devuelve el cliente</p>
      <div className="card flush">
        {sale.items.map((i, k) => (
          <div key={k}>
            {k > 0 && <div className="sep" />}
            <button
              className={'list-item'}
              style={{ background: ret === k ? 'var(--primary-soft)' : undefined }}
              onClick={() => setRet(k)}
            >
              <DeptBadge code={i.sku.slice(0, 3)} small />
              <div className="grow stack">
                <p className="t14 sb">{i.name}</p>
                <p className="t12 muted">
                  {i.sku} · 1 u · {money(i.price)}
                </p>
              </div>
              {ret === k && <span className="ok b">✓</span>}
            </button>
          </div>
        ))}
      </div>
      <p className="t16 sb">Producto que se lleva</p>
      <input
        className="input"
        placeholder="Buscar SKU, EAN o descripción"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {results.length > 0 && (
        <div className="card flush">
          {results.map((p, k) => (
            <div key={p.sku}>
              {k > 0 && <div className="sep" />}
              <button
                className="list-item"
                onClick={() => {
                  setNewSku(p.sku)
                  setQ('')
                }}
              >
                <DeptBadge code={p.dept} small />
                <div className="grow stack">
                  <p className="t14 sb">{p.name}</p>
                  <p className="t12 muted">
                    {p.sku} · {money(p.price)}
                  </p>
                </div>
              </button>
            </div>
          ))}
        </div>
      )}
      {np && (
        <div className="card">
          <div className="thumb">
            <DeptBadge code={np.dept} small />
            <div className="grow stack">
              <p className="t14 sb">{np.name}</p>
              <p className="t12 muted">
                {np.sku} · 1 u · {money(np.price)}
              </p>
            </div>
          </div>
        </div>
      )}
      {np && (
        <>
          <div className="card">
            <div className="row t14">
              <span className="muted">Precio nuevo</span>
              <span className="b">{money(np.price)}</span>
            </div>
            <div className="row t14">
              <span className="muted">Precio devuelto</span>
              <span className="b">{neg(item.price)}</span>
            </div>
            <div className="sep" />
            <div className="row t14">
              <span>{diff >= 0 ? 'El cliente paga' : 'Se devuelve al cliente'}</span>
              <span className="b">{money(diff)}</span>
            </div>
          </div>
          {diff !== 0 && (
            <Field label="Medio de pago de la diferencia">
              <select
                className="input"
                value={medio}
                onChange={(e) => setMedio(e.target.value as Method)}
              >
                {METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
          )}
          {diff !== 0 && (
            <p className="notice warn">
              Cambio por un producto de otro precio: regla por validar (PV16).
            </p>
          )}
        </>
      )}
      <p className="t12 muted">
        Se registran dos movimientos de stock: entra {item.sku}
        {np ? ' y sale ' + np.sku : ''} (RF-VEN-10).
      </p>
      <button className="btn" onClick={go} disabled={!np}>
        Confirmar cambio
      </button>
    </Screen>
  )
}

export function Devolucion() {
  const { id } = useParams()
  const { d, upd, toast } = useApp()
  const nv = useNavigate()
  const sale = d.sales.find((x) => x.id === id)
  const [k, setK] = useState(0)
  const [qty, setQty] = useState(1)
  const [motivo, setMotivo] = useState('Falla de fábrica')
  const [dest, setDest] = useState<'stock' | 'merma' | 'proveedor'>('merma')
  const [tried, setTried] = useState(false)
  if (!sale)
    return (
      <Screen title="Devolución" back="/ventas">
        <p className="empty">No se encontró la venta.</p>
      </Screen>
    )
  const item = sale.items[k]
  const q = Math.min(qty, item.qty)
  const monto = q * item.price
  const medio = sale.pays[0]?.method ?? 'Efectivo'
  const loc = locFor(sale.channel)
  const go = () => {
    setTried(true)
    if (!motivo.trim()) return toast('El motivo es obligatorio')
    upd((x) => {
      const sl = x.sales.find((y) => y.id === sale.id)!
      const it = sl.items[k]
      if (it.qty > q) it.qty -= q
      else sl.items.splice(k, 1)
      sl.pays.push({ method: medio, amount: -monto })
      sl.status = 'devolucion'
      sl.note = `Devolución de ${q} × ${item.name}. Motivo: «${motivo.trim()}». Destino: ${dest === 'stock' ? 'vuelve al stock' : dest === 'merma' ? 'merma' : 'devolver al proveedor'}.`
      if (dest === 'stock') {
        const p = x.products.find((y) => y.sku === item.sku)
        if (p) p.stock[loc] += q
        x.movs.unshift({
          id: uid(),
          text: 'Devolución ' + sale.id,
          sku: item.sku,
          loc,
          delta: q,
          meta: nowLabel(),
        })
      }
      x.log.unshift({
        id: uid(),
        tone: 'warn',
        kind: 'Devolución',
        text: `Registró devolución en ${sale.id}`,
        meta: `Dueño · ${nowLabel()} · ${item.sku} · ${dest}`,
      })
    })
    toast('Devolución registrada')
    nv('/ventas/' + sale.id)
  }
  const opts: { v: typeof dest; t: string; s: string }[] = [
    { v: 'stock', t: 'Vuelve al stock', s: 'Se suma a ' + locLabel(loc) },
    { v: 'merma', t: 'Merma', s: 'No vuelve a la venta' },
    { v: 'proveedor', t: 'Devolver al proveedor', s: 'Queda pendiente de envío' },
  ]
  return (
    <Screen title="Registrar devolución" sub={'Venta original ' + sale.id} back>
      <p className="t16 sb">Producto devuelto</p>
      <select
        className="input"
        value={k}
        onChange={(e) => {
          setK(Number(e.target.value))
          setQty(1)
        }}
      >
        {sale.items.map((i, n) => (
          <option key={n} value={n}>
            {i.name} ({i.sku}) · {i.qty} u
          </option>
        ))}
      </select>
      {item.qty > 1 && (
        <Field label="Cantidad a devolver">
          <div className="qty">
            <button onClick={() => setQty(Math.max(1, q - 1))}>−</button>
            <span>{q}</span>
            <button onClick={() => setQty(Math.min(item.qty, q + 1))}>+</button>
          </div>
        </Field>
      )}
      <Field label="Motivo (obligatorio)">
        <input
          className={'input' + (tried && !motivo.trim() ? ' err' : '')}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
        />
      </Field>
      <p className="t16 sb">Destino del producto</p>
      {opts.map((o) => (
        <button
          key={o.v}
          className={'radio' + (dest === o.v ? ' on' : '')}
          onClick={() => setDest(o.v)}
        >
          <i />
          <div className="stack">
            <p className="t14 sb">{o.t}</p>
            <p className="t12 muted">{o.s}</p>
          </div>
        </button>
      ))}
      <p className="notice warn">
        El destino de los productos con falla está por validar (PV2).
      </p>
      <div className="card">
        <div className="row t14">
          <span>Monto a devolver</span>
          <span className="b">{money(monto)}</span>
        </div>
        <div className="row t14">
          <span className="muted">Medio</span>
          <span className="b">{medio}</span>
        </div>
      </div>
      <button className="btn" onClick={go}>
        Confirmar devolución
      </button>
    </Screen>
  )
}
