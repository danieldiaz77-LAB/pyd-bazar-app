import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useApp } from '@/utilidades/store'
import {
  DeptBadge,
  Field,
  MoneyInput,
  NoAccess,
  Row,
  Screen,
  Seg,
  Tag,
} from '@/compartido/base'
import { IVA, money, nextSku, nowLabel, totalStock, uid } from '@/utilidades/datos'

export function Compras() {
  const { d, upd, isOwner, toast } = useApp()
  const [tab, setTab] = useState<'h' | 'p'>('h')
  const [chip, setChip] = useState('Este mes')
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  if (!isOwner) return <NoAccess name="Compras y proveedores" />
  const list = [...d.purchases].sort((a, b) =>
    chip === 'Por proveedor'
      ? a.supplier.localeCompare(b.supplier)
      : chip === 'Por producto'
        ? b.units - a.units
        : 0,
  )
  return (
    <Screen title="Compras y proveedores" sub="Historial y proveedores" back="/mas">
      <Link className="btn" to="/compras/nueva">
        + Nueva compra
      </Link>
      <Seg
        value={tab}
        onChange={setTab}
        options={[
          { v: 'h', l: 'Historial' },
          { v: 'p', l: 'Proveedores' },
        ]}
      />
      {tab === 'h' && (
        <>
          <div className="chips">
            {['Este mes', 'Por proveedor', 'Por producto'].map((c) => (
              <button
                key={c}
                className={'chip' + (chip === c ? ' on' : '')}
                onClick={() => setChip(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="card flush">
            {list.map((p, i) => (
              <div key={p.id}>
                {i > 0 && <div className="sep" />}
                <div className="list-item">
                  <div className="grow stack" style={{ gap: 4 }}>
                    <p className="t15 b">
                      {p.id} · {p.date}
                    </p>
                    <p className="t13 muted">
                      {p.supplier} · {p.doc} · {p.units} u
                    </p>
                  </div>
                  <p className="t16 b">{money(p.total)}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="t13 muted">
            Cada compra muestra fecha, proveedor, documento, cantidades y costos
            (RF-COM-06).
          </p>
        </>
      )}
      {tab === 'p' && (
        <>
          <p className="t16 sb">Proveedores</p>
          <div className="card flush">
            {d.suppliers.map((s, i) => (
              <div key={s.name}>
                {i > 0 && <div className="sep" />}
                <div className="list-item">
                  <div className="grow stack">
                    <p className="t15 b">{s.name}</p>
                    <p className="t13 muted">
                      {s.rubro} · {s.compras} compras
                    </p>
                  </div>
                  <p className={'t15 b ' + (s.kind === 'Ocasional' ? 'muted' : '')}>
                    {s.kind}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {adding ? (
            <div className="card">
              <Field label="Nombre del proveedor">
                <input
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </Field>
              <button
                className="btn"
                onClick={() => {
                  if (!name.trim()) return toast('Escribe el nombre')
                  upd((x) => {
                    x.suppliers.push({
                      name: name.trim(),
                      kind: 'Ocasional',
                      rubro: 'Sin rubro',
                      compras: 0,
                    })
                  })
                  setName('')
                  setAdding(false)
                  toast('Proveedor agregado')
                }}
              >
                Guardar proveedor
              </button>
            </div>
          ) : (
            <button className="btn ghost" onClick={() => setAdding(true)}>
              + Agregar proveedor
            </button>
          )}
        </>
      )}
    </Screen>
  )
}

interface Line {
  sku: string
  name: string
  dept: string
  sub: string
  isNew: boolean
  qty: number
  unit: number
  price: number
}

export function NuevaCompra() {
  const { d, upd, isOwner, toast } = useApp()
  const nv = useNavigate()
  const [supplier, setSupplier] = useState(d.suppliers[0]?.name ?? '')
  const [fecha, setFecha] = useState('01-11-2026')
  const [medio, setMedio] = useState('Transferencia')
  const [doc, setDoc] = useState<'Boleta' | 'Factura'>('Factura')
  const [lines, setLines] = useState<Line[]>([])
  const [mode, setMode] = useState<'' | 'existente' | 'nuevo'>('')
  const [sel, setSel] = useState(d.products[0]?.sku ?? '')
  const [qty, setQty] = useState(1)
  const [unit, setUnit] = useState(0)
  const [nName, setNName] = useState('')
  const [nDept, setNDept] = useState(d.depts[0]?.code ?? '')
  const [nPrice, setNPrice] = useState(0)
  if (!isOwner) return <NoAccess name="Compras y proveedores" />

  const cost = (l: Line) => (doc === 'Factura' ? Math.round(l.unit / IVA) : l.unit)
  const totalIva = lines.reduce((a, l) => a + l.qty * l.unit, 0)
  const iva = doc === 'Factura' ? totalIva - Math.round(totalIva / IVA) : 0
  const used = (code: string) => lines.filter((l) => l.isNew && l.dept === code).length
  const addExisting = () => {
    const p = d.products.find((x) => x.sku === sel)!
    if (!qty || !unit) return toast('Indica cantidad y valor unitario')
    setLines([
      ...lines,
      {
        sku: p.sku,
        name: p.name,
        dept: p.dept,
        sub: p.sub,
        isNew: false,
        qty,
        unit,
        price: p.price,
      },
    ])
    setMode('')
    setQty(1)
    setUnit(0)
  }
  const addNew = () => {
    if (!nName.trim() || !qty || !unit || !nPrice)
      return toast('Completa descripción, cantidad, valor unitario y precio de venta')
    const dp = d.depts.find((x) => x.code === nDept)!
    const base = parseInt(nextSku(d, nDept).slice(3), 10) + used(nDept)
    setLines([
      ...lines,
      {
        sku: nDept + String(base).padStart(5, '0'),
        name: nName.trim(),
        dept: nDept,
        sub: dp.subs[0]?.id ?? '',
        isNew: true,
        qty,
        unit,
        price: nPrice,
      },
    ])
    setMode('')
    setNName('')
    setQty(1)
    setUnit(0)
    setNPrice(0)
  }
  const confirm = () => {
    if (!lines.length) return toast('Agrega al menos un producto')
    const num = Math.max(...d.purchases.map((p) => parseInt(p.id.slice(2), 10))) + 1
    const id = 'C-' + String(num).padStart(4, '0')
    upd((x) => {
      lines.forEach((l) => {
        const c = cost(l)
        let p = x.products.find((y) => y.sku === l.sku)
        if (!p) {
          p = {
            sku: l.sku,
            name: l.name,
            dept: l.dept,
            sub: l.sub,
            price: l.price,
            cost: c,
            min: 2,
            costing: 'Costo promedio',
            stock: { tienda: 0, bodega: 0, movil: 0 },
          }
          x.products.push(p)
        } else if (p.costing === 'FIFO') p.cost = c
        else {
          const st = totalStock(p)
          p.cost = Math.round((st * p.cost + l.qty * c) / (st + l.qty))
        }
        p.stock.bodega += l.qty
        x.movs.unshift({
          id: uid(),
          text: 'Compra ' + id,
          sku: l.sku,
          loc: 'bodega',
          delta: l.qty,
          meta: nowLabel() + ' · Dueño',
        })
      })
      x.purchases.unshift({
        id,
        date: fecha,
        supplier,
        doc,
        units: lines.reduce((a, l) => a + l.qty, 0),
        total: totalIva,
      })
      const sp = x.suppliers.find((s) => s.name === supplier)
      if (sp) sp.compras++
      x.log.unshift({
        id: uid(),
        tone: 'ok',
        kind: 'Compra',
        text: 'Registró la compra ' + id,
        meta: `Dueño · ${nowLabel()} · ${money(totalIva)}`,
      })
    })
    toast('Compra ' + id + ' registrada')
    nv('/compras')
  }
  return (
    <Screen title="Nueva compra" sub="RF-COM-02 a 05" back="/compras">
      <Field label="Proveedor">
        <select
          className="input"
          value={supplier}
          onChange={(e) => setSupplier(e.target.value)}
        >
          {d.suppliers.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name} ({s.kind.toLowerCase()})
            </option>
          ))}
        </select>
      </Field>
      <div className="two">
        <Field label="Fecha">
          <input
            className="input"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            placeholder="dd-mm-aaaa"
          />
        </Field>
        <Field label="Medio de pago">
          <select
            className="input"
            value={medio}
            onChange={(e) => setMedio(e.target.value)}
          >
            {['Transferencia', 'Efectivo', 'Débito', 'Crédito'].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
      </div>
      <p className="t18 b">Documento</p>
      <Seg
        value={doc}
        onChange={setDoc}
        options={[
          { v: 'Boleta', l: 'Boleta' },
          { v: 'Factura', l: 'Factura' },
        ]}
      />
      <p className="t12 muted">
        Con factura se digita el total con IVA y el sistema guarda el costo neto. Con
        boleta el costo queda bruto (RF-COM-03).
      </p>

      <div className="card flush">
        {lines.length === 0 && (
          <p className="empty">Aún no hay productos en la compra.</p>
        )}
        {lines.map((l, i) => (
          <div key={l.sku}>
            {i > 0 && <div className="sep" />}
            <div
              style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}
            >
              <div className="thumb">
                <DeptBadge code={l.dept} small />
                <div className="grow stack">
                  <p className="t15 sb">{l.name}</p>
                  <p className="t12 muted">
                    {l.sku} · {l.qty} u × {money(l.unit)} con IVA
                  </p>
                </div>
                <p className="t16 b">{money(l.qty * l.unit)}</p>
              </div>
              <div
                className="row"
                style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}
              >
                <Tag tone="ok">
                  Costo {doc === 'Factura' ? 'neto' : 'bruto'} {money(cost(l))} c/u
                </Tag>
                {l.isNew && <Tag tone="info">Producto nuevo · SKU {l.sku}</Tag>}
                <button
                  className="t12 danger"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => setLines(lines.filter((x) => x !== l))}
                >
                  Quitar
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {mode === '' && (
        <div className="two">
          <button className="btn ghost sm" onClick={() => setMode('existente')}>
            + Producto existente
          </button>
          <button className="btn ghost sm" onClick={() => setMode('nuevo')}>
            + Crear producto
          </button>
        </div>
      )}
      {mode !== '' && (
        <div className="card">
          <p className="t16 sb">
            {mode === 'existente' ? 'Producto existente' : 'Crear producto en la compra'}
          </p>
          {mode === 'existente' ? (
            <Field label="Producto">
              <select
                className="input"
                value={sel}
                onChange={(e) => setSel(e.target.value)}
              >
                {d.products.map((p) => (
                  <option key={p.sku} value={p.sku}>
                    {p.sku} · {p.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <>
              <Field label="Descripción">
                <input
                  className="input"
                  value={nName}
                  onChange={(e) => setNName(e.target.value)}
                  placeholder="Ej. Juguete sensorial pop"
                />
              </Field>
              <div className="two">
                <Field label="Departamento">
                  <select
                    className="input"
                    value={nDept}
                    onChange={(e) => setNDept(e.target.value)}
                  >
                    {d.depts
                      .filter((x) => x.active)
                      .map((x) => (
                        <option key={x.code} value={x.code}>
                          {x.code} · {x.name}
                        </option>
                      ))}
                  </select>
                </Field>
                <Field label="Precio de venta">
                  <MoneyInput value={nPrice} onChange={setNPrice} placeholder="$0" />
                </Field>
              </div>
            </>
          )}
          <div className="two">
            <Field label="Cantidad">
              <input
                className="input"
                inputMode="numeric"
                value={qty || ''}
                onChange={(e) =>
                  setQty(parseInt(e.target.value.replace(/\D/g, '') || '0', 10))
                }
              />
            </Field>
            <Field
              label={doc === 'Factura' ? 'Valor unitario con IVA' : 'Valor unitario'}
            >
              <MoneyInput value={unit} onChange={setUnit} placeholder="$0" />
            </Field>
          </div>
          <div className="two">
            <button className="btn ghost sm" onClick={() => setMode('')}>
              Cancelar
            </button>
            <button
              className="btn sm"
              onClick={mode === 'existente' ? addExisting : addNew}
            >
              Agregar a la compra
            </button>
          </div>
        </div>
      )}
      <p className="t12 muted">
        Crear producto abre un formulario dentro de la compra, sin salir de esta pantalla
        (RF-COM-04).
      </p>

      <div className="card">
        <p className="t18 b">Totales de la compra</p>
        <Row
          label={doc === 'Factura' ? 'Total con IVA' : 'Total'}
          value={money(totalIva)}
          strong
        />
        <Row
          label="IVA 19 %"
          value={doc === 'Factura' ? money(iva) : 'No aplica (costo bruto)'}
          strong
        />
        <Row
          label={doc === 'Factura' ? 'Neto' : 'Costo bruto'}
          value={money(totalIva - iva)}
          strong
        />
        <p className="t12 muted">
          Pago: {medio} · {supplier}
        </p>
      </div>
      <button className="btn" onClick={confirm} disabled={!lines.length}>
        Registrar compra · {money(totalIva)}
      </button>
    </Screen>
  )
}
