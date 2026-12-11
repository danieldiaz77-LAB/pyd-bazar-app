import { useState } from 'react'
import { Link } from 'react-router'
import { DeptBadge, Screen } from '@/compartido/base'
import { money } from '@/utilidades/datos'
import { useApp } from '@/utilidades/store'
import { MEDIOS, useNuevaVenta } from './use-nueva-venta'

export function NuevaVenta() {
  const { usuario } = useApp()
  const v = useNuevaVenta()
  const [q, setQ] = useState('')
  const t = q.trim().toLowerCase()
  const resultados = t
    ? v.catalogo.filter((i) => (i.sku + i.nombre).toLowerCase().includes(t)).slice(0, 5)
    : []

  if (v.registrada) {
    const r = v.registrada
    return (
      <Screen title="Nueva venta" sub="Comprobante" back="/ventas">
        <div className="banner ok">
          <div className="tick">✓</div>
          <div className="grow stack">
            <p className="t16 b">Venta registrada</p>
            <p className="t13 muted">
              N° {r.id.slice(-8)} · {money(r.total)} · {r.medio_pago}
            </p>
          </div>
        </div>
        <div className="card flush">
          {r.detalles?.map((d, i) => (
            <div key={d.producto_id}>
              {i > 0 && <div className="sep" />}
              <div className="list-item">
                <div className="grow stack">
                  <p className="t14 sb">{d.nombre}</p>
                  <p className="t12 muted">
                    {d.cantidad} × {money(d.precio_unitario)}
                  </p>
                </div>
                <p className="t15 b">{money(d.subtotal)}</p>
              </div>
            </div>
          ))}
        </div>
        <button className="btn" onClick={v.nuevaVenta}>
          Registrar otra venta
        </button>
        <Link to="/ventas" className="btn ghost">
          Volver a Ventas
        </Link>
      </Screen>
    )
  }

  return (
    <Screen
      title="Nueva venta"
      sub={`Caja 1 · ${usuario?.nombre ?? ''}`}
      back="/ventas"
      ancho
    >
      <div className="dos-columnas">
        <div className="principal">
          <div style={{ position: 'relative' }}>
            <input
              className="input"
              placeholder="Buscar SKU o descripción"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Buscar producto"
            />
            {resultados.length > 0 && (
              <div className="card flush" style={{ marginTop: 6 }}>
                {resultados.map((p, i) => (
                  <div key={p.id}>
                    {i > 0 && <div className="sep" />}
                    <button
                      className="list-item"
                      onClick={() => {
                        v.agregar(p.id)
                        setQ('')
                      }}
                    >
                      <DeptBadge code={p.sku.slice(0, 3)} small />
                      <div className="grow stack">
                        <p className="t14 sb">{p.nombre}</p>
                        <p className="t12 muted">
                          {p.sku} · {money(p.precio)} · {p.stock} u
                        </p>
                      </div>
                      <span className="t22 link">+</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
            {t && resultados.length === 0 && !v.cargando && (
              <p className="hint t12 muted" style={{ marginTop: 6 }}>
                Sin resultados para «{q}».
              </p>
            )}
          </div>
          {v.errorCatalogo && (
            <p className="notice danger" role="alert">
              {v.errorCatalogo}
            </p>
          )}

          <div className="card flush">
            {v.lineas.length === 0 && (
              <p className="empty">
                El carrito está vacío. Busca un producto para agregarlo.
              </p>
            )}
            {v.lineas.map((l, i) => (
              <div key={l.item.id}>
                {i > 0 && <div className="sep" />}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    padding: 12,
                  }}
                >
                  <div className="thumb">
                    <DeptBadge code={l.item.sku.slice(0, 3)} small />
                    <div className="grow stack" style={{ gap: 3 }}>
                      <p className="t14 sb">{l.item.nombre}</p>
                      <p className="t12 muted">
                        {l.item.sku} · {money(l.item.precio)} c/u
                      </p>
                    </div>
                    <p className="t15 b">{money(l.cantidad * l.item.precio)}</p>
                  </div>
                  <div className="row" style={{ justifyContent: 'flex-start', gap: 8 }}>
                    <div className="qty">
                      <button
                        aria-label={`Quitar uno de ${l.item.nombre}`}
                        onClick={() => v.cambiar(l.item.id, l.cantidad - 1)}
                      >
                        −
                      </button>
                      <span>{l.cantidad}</span>
                      <button
                        aria-label={`Agregar uno de ${l.item.nombre}`}
                        disabled={l.cantidad >= l.item.stock}
                        onClick={() => v.cambiar(l.item.id, l.cantidad + 1)}
                      >
                        +
                      </button>
                    </div>
                    <span className="t12 muted">Stock: {l.item.stock} u</span>
                    <button
                      className="t12 danger"
                      style={{ marginLeft: 'auto' }}
                      onClick={() => v.cambiar(l.item.id, 0)}
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="lateral">
          <div className="card" style={{ gap: 4 }}>
            <p className="t13 muted">Total de la venta</p>
            <p className="t32 b">{money(v.total)}</p>
            <p className="t12 md ok">
              ✓ Coincide con la suma de los {v.lineas.length} ítems (RF-VEN-02)
            </p>
          </div>

          <div className="card" style={{ gap: 12 }}>
            <p className="t16 sb">Medio de pago</p>
            <div className="chips">
              {MEDIOS.map((m) => (
                <button
                  key={m.v}
                  className={'pay' + (v.medio === m.v ? ' on' : '')}
                  aria-pressed={v.medio === m.v}
                  onClick={() => v.elegirMedio(m.v)}
                >
                  {v.medio === m.v ? '✓ ' : ''}
                  {m.l}
                </button>
              ))}
            </div>
          </div>

          {v.errorVenta && (
            <p className="notice danger" role="alert">
              {v.errorVenta}
            </p>
          )}
          <button
            className="btn"
            onClick={v.confirmar}
            disabled={v.lineas.length === 0 || v.registrando}
          >
            {v.registrando ? 'Registrando…' : `Confirmar venta · ${money(v.total)}`}
          </button>
        </div>
      </div>
    </Screen>
  )
}
