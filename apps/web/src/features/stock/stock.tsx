import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useApp } from '@/utilidades/store'
import { Field, Screen, Seg, Tag } from '@/compartido/base'
import {
  LOCS,
  isLow,
  locLabel,
  nowLabel,
  totalStock,
  uid,
  type Loc,
} from '@/utilidades/datos'

export function Stock() {
  const { d } = useApp()
  const sum = (l: Loc) => d.products.reduce((a, p) => a + p.stock[l], 0)
  const total = LOCS.reduce((a, l) => a + sum(l.id), 0)
  const low = d.products.filter(isLow)
  const colors: Record<Loc, string> = {
    tienda: 'var(--accent)',
    bodega: '#2f6f9f',
    movil: '#2f855a',
  }
  return (
    <Screen title="Stock" sub="Unidades por ubicación" avatar nav>
      <div className="hero" style={{ padding: 20 }}>
        <p className="t13 mut">Stock total</p>
        <p className="t32 b" style={{ fontSize: 'calc(40px * var(--fs))' }}>
          {total} unidades
        </p>
        <p className="t14 mut">Suma de las tres ubicaciones (RF-INV-02)</p>
      </div>
      <div className="two" style={{ gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
        {LOCS.map((l) => (
          <div key={l.id} className="card" style={{ padding: 12, gap: 4 }}>
            <i
              style={{
                display: 'block',
                width: 24,
                height: 4,
                borderRadius: 2,
                background: colors[l.id],
              }}
            />
            <p className="t13 muted">{l.label}</p>
            <p className="t22 b">{sum(l.id)}</p>
          </div>
        ))}
      </div>
      <div className="two">
        <Link className="btn ghost" to="/stock/traslado">
          Traslado
        </Link>
        <Link className="btn" to="/stock/ajuste">
          Ajuste
        </Link>
      </div>
      {
        <>
          <div className="card flush">
            <div className="row" style={{ padding: 14 }}>
              <p className="t16 sb">Bajo el mínimo</p>
              <Tag tone="danger">{low.length}</Tag>
            </div>
            {low.length === 0 && (
              <>
                <div className="sep" />
                <p className="empty">Todo el stock está sobre el mínimo.</p>
              </>
            )}
            {low.map((p) => (
              <div key={p.sku}>
                <div className="sep" />
                <div className="list-item">
                  <span className="dot danger" />
                  <div className="grow stack">
                    <p className="t15 sb">{p.name}</p>
                    <p className="t12 muted">
                      {p.sku} · mínimo {p.min}
                    </p>
                  </div>
                  <p className="t16 b danger">{totalStock(p)} u</p>
                </div>
              </div>
            ))}
          </div>
          <p className="t13 muted">
            El mínimo se define por producto; si será por departamento queda por validar
            (PV4).
          </p>
        </>
      }
      <div className="card flush">
        <p className="t16 sb" style={{ padding: 14 }}>
          Movimientos recientes
        </p>
        {d.movs.slice(0, 8).map((m) => (
          <div key={m.id}>
            <div className="sep" />
            <div className="list-item">
              <span className={'dot ' + (m.delta < 0 ? 'danger' : 'ok')} />
              <div className="grow stack">
                <p className="t15 sb">{m.text}</p>
                <p className="t12 muted">
                  {m.sku} · {locLabel(m.loc)} · {m.meta}
                </p>
              </div>
              <p className={'t16 b ' + (m.delta < 0 ? 'danger' : 'ok')}>
                {m.delta > 0 ? '+' : '−'}
                {Math.abs(m.delta)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Screen>
  )
}

export function Traslado() {
  const { d, upd, toast } = useApp()
  const nv = useNavigate()
  const [sku, setSku] = useState('JDM00001')
  const [from, setFrom] = useState<Loc>('bodega')
  const [to, setTo] = useState<Loc>('movil')
  const [qty, setQty] = useState('2')
  const p = d.products.find((x) => x.sku === sku)!
  const n = parseInt(qty || '0', 10)
  const avail = p.stock[from]
  const bad = n <= 0 || n > avail || from === to
  const go = () => {
    if (bad)
      return toast(
        from === to
          ? 'Origen y destino deben ser distintos'
          : `Cantidad inválida: disponible ${avail} u`,
      )
    upd((x) => {
      const pr = x.products.find((y) => y.sku === sku)!
      pr.stock[from] -= n
      pr.stock[to] += n
      x.movs.unshift({
        id: uid(),
        text: `Traslado a ${locLabel(to)}`,
        sku,
        loc: from,
        delta: -n,
        meta: nowLabel() + ' · Dueño',
      })
      x.movs.unshift({
        id: uid(),
        text: `Traslado desde ${locLabel(from)}`,
        sku,
        loc: to,
        delta: n,
        meta: nowLabel() + ' · Dueño',
      })
      x.log.unshift({
        id: uid(),
        tone: 'ok',
        kind: 'Traslado',
        text: `Trasladó ${n} u de ${sku}`,
        meta: `Dueño · ${nowLabel()} · ${locLabel(from)} → ${locLabel(to)}`,
      })
    })
    toast('Traslado registrado')
    nv('/stock')
  }
  const opts = LOCS.map((l) => ({ v: l.id, l: l.label }))
  return (
    <Screen title="Trasladar stock" sub="Entre ubicaciones · RF-INV-03" back="/stock">
      <Field label="Producto">
        <select className="input" value={sku} onChange={(e) => setSku(e.target.value)}>
          {d.products.map((x) => (
            <option key={x.sku} value={x.sku}>
              {x.sku} · {x.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="card">
        <p className="t16 sb">Desde</p>
        <Seg value={from} onChange={setFrom} options={opts} />
        <p className="t12 muted">
          Disponible en {locLabel(from)}: {avail} u
        </p>
        <p className="t16 sb">Hacia</p>
        <Seg value={to} onChange={setTo} options={opts} />
        {from === to && (
          <p className="notice danger">Origen y destino deben ser distintos.</p>
        )}
      </div>
      <Field label="Cantidad">
        <input
          className="input"
          inputMode="numeric"
          value={qty}
          onChange={(e) => setQty(e.target.value.replace(/\D/g, ''))}
        />
      </Field>
      {n > avail && (
        <p className="notice danger">
          Solo hay {avail} u disponibles en {locLabel(from)}.
        </p>
      )}
      <div className="card">
        <p className="t16 sb">Después del traslado</p>
        <div className="row t14">
          <span className="muted">{locLabel(from)}</span>
          <span className="b">
            {avail} → {from === to ? avail : avail - n}
          </span>
        </div>
        <div className="row t14">
          <span className="muted">{locLabel(to)}</span>
          <span className="b">
            {p.stock[to]} → {from === to ? p.stock[to] : p.stock[to] + n}
          </span>
        </div>
        <div className="row t14">
          <span className="muted">Stock total</span>
          <span className="b ok">{totalStock(p)} (sin cambio)</span>
        </div>
      </div>
      <button className="btn" onClick={go} disabled={bad}>
        Confirmar traslado
      </button>
    </Screen>
  )
}

export function Ajuste() {
  const { d, upd, toast } = useApp()
  const nv = useNavigate()
  const [sku, setSku] = useState('LIB00012')
  const [loc, setLoc] = useState<Loc>('bodega')
  const [count, setCount] = useState<string | null>(null)
  const [motivo, setMotivo] = useState<'Conteo físico' | 'Merma'>('Conteo físico')
  const [nota, setNota] = useState('Apareció en caja sin abrir')
  const p = d.products.find((x) => x.sku === sku)!
  const reg = p.stock[loc]
  const fis = count === null ? reg + 1 : parseInt(count || '0', 10)
  const delta = fis - reg
  const go = () => {
    if (delta === 0) return toast('El conteo es igual al stock registrado: no hay ajuste')
    upd((x) => {
      x.products.find((y) => y.sku === sku)!.stock[loc] = fis
      x.movs.unshift({
        id: uid(),
        text: 'Ajuste por ' + motivo.toLowerCase(),
        sku,
        loc,
        delta,
        meta: nowLabel() + ' · Dueño',
      })
      x.log.unshift({
        id: uid(),
        tone: delta > 0 ? 'ok' : 'warn',
        kind: 'Ajuste',
        text: 'Ajustó stock de ' + sku,
        meta: `Dueño · ${nowLabel()} · ${motivo.toLowerCase()} ${delta > 0 ? '+' : '−'}${Math.abs(delta)}`,
      })
    })
    toast('Ajuste guardado')
    nv('/stock')
  }
  return (
    <Screen title="Ajustar stock" sub="Corrección manual · RF-INV-04" back="/stock">
      <Field label="Producto">
        <select
          className="input"
          value={sku}
          onChange={(e) => {
            setSku(e.target.value)
            setCount(null)
          }}
        >
          {d.products.map((x) => (
            <option key={x.sku} value={x.sku}>
              {x.sku} · {x.name}
            </option>
          ))}
        </select>
      </Field>
      <p className="t16 sb">Ubicación</p>
      <Seg
        value={loc}
        onChange={(v) => {
          setLoc(v)
          setCount(null)
        }}
        options={LOCS.map((l) => ({ v: l.id, l: l.label }))}
      />
      <div className="card">
        <div className="row t14">
          <span className="muted">Stock registrado</span>
          <span className="b">{reg} u</span>
        </div>
        <div className="row t14">
          <span className="muted">Conteo físico</span>
          <input
            className="input"
            style={{ width: 80, padding: '6px 10px', textAlign: 'right' }}
            inputMode="numeric"
            value={count ?? String(fis)}
            onChange={(e) => setCount(e.target.value.replace(/\D/g, ''))}
            aria-label="Conteo físico"
          />
        </div>
        <div className="sep" />
        <div className="row t14">
          <span>Ajuste</span>
          <span className={'b ' + (delta >= 0 ? 'ok' : 'danger')}>
            {delta > 0 ? '+' : delta < 0 ? '−' : ''}
            {Math.abs(delta)} u
          </span>
        </div>
      </div>
      <p className="t16 sb">Motivo (obligatorio)</p>
      {(
        [
          ['Conteo físico', 'La cantidad real no coincide'],
          ['Merma', 'Producto dañado, perdido o vencido'],
        ] as const
      ).map(([t, s]) => (
        <button
          key={t}
          className={'radio' + (motivo === t ? ' on' : '')}
          onClick={() => setMotivo(t)}
        >
          <i />
          <div className="stack">
            <p className="t15 sb">{t}</p>
            <p className="t12 muted">{s}</p>
          </div>
        </button>
      ))}
      <Field label="Comentario">
        <input className="input" value={nota} onChange={(e) => setNota(e.target.value)} />
      </Field>
      <p className="notice warn">
        El ajuste queda en la bitácora con tu usuario (RF-USR-04).
      </p>
      <button className="btn" onClick={go} disabled={delta === 0}>
        Guardar ajuste
      </button>
    </Screen>
  )
}
