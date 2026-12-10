import { useState } from 'react'
import { useApp } from '@/utilidades/store'
import { Field, MoneyInput, Row, Screen, Tag } from '@/compartido/base'
import {
  eventCommission,
  eventExpenses,
  eventResult,
  money,
  neg,
  nowLabel,
  signed,
  sinIva,
  uid,
} from '@/utilidades/datos'

export function Evento() {
  const { d, upd, toast } = useApp()
  const e = d.event
  const [gName, setGName] = useState('')
  const [gAmt, setGAmt] = useState(0)
  const [contado, setContado] = useState(0)
  const res = eventResult(e)
  const salio = e.cargada - e.devuelta
  const diff = salio - e.units
  const gastos = eventExpenses(e)
  const esperado = e.fondo + e.efectivoVentas - gastos
  const regularizar = () => {
    upd((x) => {
      x.event.regularizada = true
      x.movs.unshift({
        id: uid(),
        text: 'Regularización post-evento',
        sku: 'JDM00001',
        loc: 'movil',
        delta: -diff,
        meta: nowLabel() + ' · Dueño',
      })
      x.log.unshift({
        id: uid(),
        tone: 'warn',
        kind: 'Evento',
        text: 'Regularizó stock post-evento',
        meta: `Dueño · ${nowLabel()} · diferencia −${diff} u`,
      })
    })
    toast('Diferencia regularizada como movimiento propio')
  }
  return (
    <Screen title={e.name} sub={`${e.date} · ${e.days} días · ${e.place}`} back="/mas">
      <div className="chips">
        <Tag tone={e.cerrado ? 'neutral' : 'ok'}>
          ● {e.cerrado ? 'Cerrado' : 'En curso'}
        </Tag>
        <Tag tone="warn">Ventas en modo evento</Tag>
      </div>
      <div className="hero" style={{ padding: 20 }}>
        <p className="t14 mut">Resultado del evento (RF-EVE-05)</p>
        <p className="t32 b" style={{ fontSize: 'calc(40px * var(--fs))' }}>
          {signed(res)}
        </p>
        <p className="t13 mut">
          Ventas sin IVA − costo de lo vendido − gastos − comisión
        </p>
      </div>
      <div className="card">
        <p className="t18 b">Cálculo del resultado</p>
        <Row label="Ventas con IVA" value={money(e.ventasIva)} />
        <Row label="Ventas sin IVA" value={money(sinIva(e.ventasIva))} />
        <Row label={`Costo de lo vendido (${e.units} u)`} value={neg(e.costo)} />
        <Row label="Gastos del evento" value={neg(gastos)} />
        <Row
          label={`Comisión ${String(e.comisionPct).replace('.', ',')} % s/ ${money(e.electronico)}`}
          value={neg(eventCommission(e))}
        />
        <div className="sep" />
        <Row
          label="Resultado"
          value={signed(res)}
          strong
          tone={res >= 0 ? 'ok' : 'danger'}
        />
        <Field
          label="Comisión sobre pagos electrónicos (%)"
          hint="Fija o variable por validar (PV12)."
        >
          <input
            className="input"
            inputMode="decimal"
            value={String(e.comisionPct).replace('.', ',')}
            onChange={(ev) => {
              const v = parseFloat(ev.target.value.replace(',', '.'))
              upd((x) => {
                x.event.comisionPct = isNaN(v) ? 0 : v
              })
            }}
          />
        </Field>
      </div>

      <p className="t18 b">Mercadería (RF-EVE-04)</p>
      <div className="two" style={{ gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
        {[
          ['Cargada', e.cargada, '#2f6f9f'],
          ['Devuelta', e.devuelta, '#b7791f'],
          ['Salió', salio, '#2f855a'],
        ].map(([l, v, c]) => (
          <div key={l as string} className="card" style={{ padding: 12, gap: 4 }}>
            <i
              style={{
                display: 'block',
                width: 24,
                height: 4,
                borderRadius: 2,
                background: c as string,
              }}
            />
            <p className="t13 muted">{l}</p>
            <p className="t22 b">{v} u</p>
          </div>
        ))}
      </div>
      {diff !== 0 && !e.regularizada && (
        <div
          className="notice warn"
          style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14 }}
        >
          <p className="t15 b" style={{ color: 'var(--ink)' }}>
            Salieron {salio} u, pero hay {e.units} u registradas en ventas.
          </p>
          <p className="t13" style={{ color: 'var(--ink)', fontWeight: 400 }}>
            La diferencia de {diff} u se regulariza como un movimiento propio, distinto de
            una venta (RF-INV-06, PV3).
          </p>
          <button className="btn ghost" onClick={regularizar}>
            Regularizar {diff} u
          </button>
        </div>
      )}
      {e.regularizada && (
        <p className="notice ok">
          ✓ Diferencia de {diff} u regularizada como movimiento propio (RF-INV-06).
        </p>
      )}

      <div className="card">
        <p className="t18 b">Caja del evento</p>
        <Row label="Fondo inicial" value={money(e.fondo)} />
        <Row label="Ventas en efectivo" value={money(e.efectivoVentas)} />
        <Row label="Gastos pagados en efectivo" value={neg(gastos)} />
        <div className="sep" />
        <Row label="Efectivo esperado" value={money(esperado)} strong />
        <Field label="Efectivo contado">
          <MoneyInput value={contado} onChange={setContado} placeholder="$0" />
        </Field>
        {contado > 0 && (
          <Row
            label="Diferencia de caja"
            value={signed(contado - esperado)}
            strong
            tone={contado === esperado ? 'ok' : 'danger'}
          />
        )}
        <p className="t12 muted">
          Los pagos electrónicos ({money(e.electronico)}) no entran al arqueo de efectivo.
        </p>
      </div>

      <div className="card">
        <p className="t18 b">Gastos del evento</p>
        {e.gastos.map((g) => (
          <div key={g.id} className="row t14">
            <span className="muted">{g.name}</span>
            <span className="row" style={{ gap: 10 }}>
              <span className="b">{money(g.amount)}</span>
              <button
                className="t12 danger"
                aria-label={'Quitar ' + g.name}
                onClick={() =>
                  upd((x) => {
                    x.event.gastos = x.event.gastos.filter((y) => y.id !== g.id)
                  })
                }
              >
                ✕
              </button>
            </span>
          </div>
        ))}
        <div className="two" style={{ gridTemplateColumns: '3fr 2fr' }}>
          <input
            className="input"
            placeholder="Concepto"
            value={gName}
            onChange={(ev) => setGName(ev.target.value)}
            aria-label="Concepto del gasto"
          />
          <MoneyInput value={gAmt} onChange={setGAmt} placeholder="$0" />
        </div>
        <button
          className="btn ghost sm"
          onClick={() => {
            if (!gName.trim() || !gAmt) return toast('Indica concepto y monto')
            upd((x) => {
              x.event.gastos.push({ id: uid(), name: gName.trim(), amount: gAmt })
            })
            setGName('')
            setGAmt(0)
          }}
        >
          + Agregar gasto
        </button>
      </div>
      <button
        className={'btn' + (e.cerrado ? ' ghost' : '')}
        onClick={() => {
          upd((x) => {
            x.event.cerrado = !x.event.cerrado
          })
          toast(e.cerrado ? 'Evento reabierto' : 'Evento cerrado')
        }}
      >
        {e.cerrado ? 'Reabrir evento' : 'Cerrar evento'}
      </button>
    </Screen>
  )
}
