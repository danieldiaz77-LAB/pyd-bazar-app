import { useState } from 'react'
import { Field, MoneyInput, NoAccess, Row, Screen } from '@/compartido/base'
import { dailyCost, fixedTotal, money, signed, uid } from '@/utilidades/datos'
import { diaSemanaCL, fechaCL, mesCL } from '@/utilidades/formato'
import { useApp } from '@/utilidades/store'
import { useUltimosDias } from './use-finanzas'

// Gastos fijos, días de atención y meta son de pyd-eventos (RF-GAS-01 a 03). Hasta que
// publique su contrato viven en el estado local; las ventas de cada día salen de G9.
export function Gastos() {
  const { d, upd, isOwner, toast } = useApp()
  const ultimos = useUltimosDias(dailyCost(d))
  const [nombre, setNombre] = useState('')
  const [monto, setMonto] = useState(0)
  const [agregando, setAgregando] = useState(false)
  if (!isOwner) return <NoAccess name="Gastos y meta" />
  const guardarGasto = () => {
    if (!nombre.trim() || !monto) return toast('Indica concepto y monto')
    upd((x) => {
      x.fixed.push({ id: uid(), name: nombre.trim(), amount: monto })
    })
    setNombre('')
    setMonto(0)
    setAgregando(false)
  }
  return (
    <Screen
      title="Gastos y meta"
      sub={`${mesCL(new Date().toISOString().slice(0, 7))} · RF-GAS-01 a 03`}
      back="/mas"
    >
      <div className="hero" style={{ padding: 20 }}>
        <p className="t13 mut">Costo diario del local</p>
        <p className="t32 b" style={{ fontSize: 'calc(40px * var(--fs))' }}>
          {money(dailyCost(d))}
        </p>
        <p className="t14 mut">
          {money(fixedTotal(d))} de gastos fijos ÷ {d.days} días de atención
        </p>
      </div>
      <div className="card">
        <p className="t18 b">Gastos fijos del mes</p>
        {d.fixed.map((g) => (
          <div key={g.id} className="row t14">
            <span className="muted">{g.name}</span>
            <span className="row" style={{ gap: 10 }}>
              <span className="b">{money(g.amount)}</span>
              <button
                className="t12 danger"
                aria-label={'Quitar ' + g.name}
                onClick={() =>
                  upd((x) => {
                    x.fixed = x.fixed.filter((y) => y.id !== g.id)
                  })
                }
              >
                ✕
              </button>
            </span>
          </div>
        ))}
        <div className="sep" />
        <Row label="Total del mes" value={money(fixedTotal(d))} strong />
        {agregando ? (
          <>
            <div className="two" style={{ gridTemplateColumns: '3fr 2fr' }}>
              <input
                className="input"
                placeholder="Concepto"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                aria-label="Concepto"
              />
              <MoneyInput value={monto} onChange={setMonto} placeholder="$0" />
            </div>
            <div className="two">
              <button className="btn ghost sm" onClick={() => setAgregando(false)}>
                Cancelar
              </button>
              <button className="btn sm" onClick={guardarGasto}>
                Guardar
              </button>
            </div>
          </>
        ) : (
          <button className="btn ghost" onClick={() => setAgregando(true)}>
            + Agregar gasto fijo
          </button>
        )}
      </div>
      <div className="card">
        <p className="t18 b">Meta de venta diaria</p>
        <div className="two">
          <Field label="Días de atención">
            <input
              className="input"
              inputMode="numeric"
              value={d.days || ''}
              onChange={(e) =>
                upd((x) => {
                  x.days = parseInt(e.target.value.replace(/\D/g, '') || '0', 10)
                })
              }
            />
          </Field>
          <Field label="Meta diaria">
            <MoneyInput
              value={d.goal}
              onChange={(n) =>
                upd((x) => {
                  x.goal = n
                })
              }
            />
          </Field>
        </div>
        <p className="t12 muted">
          La meta se muestra en Inicio junto a las ventas del día. Cómo se calcula queda
          por validar (PV13).
        </p>
      </div>
      <div className="card flush">
        <p className="t16 sb" style={{ padding: 14 }}>
          ¿Rentaron los últimos días?
        </p>
        {ultimos.dias.map((x) => (
          <div key={x.dia.toDateString()}>
            <div className="sep" />
            <div className="list-item">
              <span className={'dot ' + (x.resultado >= 0 ? 'ok' : 'danger')} />
              <div className="grow stack">
                <p className="t15 sb">
                  {diaSemanaCL(x.dia)} {fechaCL(x.dia)}
                </p>
                <p className="t12 muted">
                  Ventas {money(x.total)} · meta{' '}
                  {d.goal ? Math.round((x.total / d.goal) * 100) : 0} %
                </p>
              </div>
              <p className={'t16 b ' + (x.resultado >= 0 ? 'ok' : 'danger')}>
                {signed(x.resultado)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Screen>
  )
}
