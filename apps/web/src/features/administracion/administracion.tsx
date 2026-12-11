import { useState } from 'react'
import { useApp } from '@/utilidades/store'
import { Field, NoAccess, Screen, Seg, Tag } from '@/compartido/base'
import { nowLabel, saleTotal, uid } from '@/utilidades/datos'

export function Usuarios() {
  const { d, upd, isOwner, toast } = useApp()
  const [tab, setTab] = useState<'u' | 'b'>('u')
  const [filtro, setFiltro] = useState('Hoy')
  const [adding, setAdding] = useState(false)
  const [nm, setNm] = useState('')
  const [rol, setRol] = useState('Vendedor')
  if (!isOwner) return <NoAccess name="Usuarios y bitácora" />
  const kinds = [...new Set(d.log.map((l) => l.kind))]
  const log = d.log.filter(
    (l) => filtro === 'Hoy' || filtro === 'Por usuario' || l.kind === filtro,
  )
  const tone = { ok: 'ok', warn: 'warn', danger: 'danger' } as const
  return (
    <Screen title="Usuarios y bitácora" sub="RF-USR-02 a 05" back="/mas">
      <Seg
        value={tab}
        onChange={setTab}
        options={[
          { v: 'u', l: 'Usuarios' },
          { v: 'b', l: 'Bitácora' },
        ]}
      />
      {tab === 'u' && (
        <>
          <div className="card flush">
            {d.users.map((u, i) => (
              <div key={u.id}>
                {i > 0 && <div className="sep" />}
                <div className="list-item" style={{ gap: 14 }}>
                  <div
                    className="badge"
                    style={{
                      background: u.color,
                      borderRadius: 28,
                      width: 44,
                      height: 44,
                    }}
                  >
                    {u.initials}
                  </div>
                  <div className="grow stack">
                    <p className="t15 b">{u.name}</p>
                    <p className="t12 muted">{u.desc}</p>
                  </div>
                  <button
                    aria-label={(u.active ? 'Desactivar ' : 'Activar ') + u.name}
                    onClick={() => {
                      if (u.id === 'dueno')
                        return toast('No se puede desactivar al administrador')
                      upd((x) => {
                        const y = x.users.find((z) => z.id === u.id)!
                        y.active = !y.active
                        x.log.unshift({
                          id: uid(),
                          tone: 'warn',
                          kind: 'Usuarios',
                          text: (y.active ? 'Activó' : 'Desactivó') + ' a ' + y.name,
                          meta: `Dueño · ${nowLabel()}`,
                        })
                      })
                    }}
                  >
                    <Tag tone={u.active ? 'ok' : 'neutral'}>
                      {u.active ? 'Activo' : 'Sin acceso'}
                    </Tag>
                  </button>
                </div>
              </div>
            ))}
          </div>
          {adding ? (
            <div className="card">
              <Field label="Nombre">
                <input
                  className="input"
                  value={nm}
                  onChange={(e) => setNm(e.target.value)}
                  autoFocus
                />
              </Field>
              <Field label="Rol">
                <select
                  className="input"
                  value={rol}
                  onChange={(e) => setRol(e.target.value)}
                >
                  <option>Vendedor</option>
                  <option>Administrador</option>
                  <option>Contador</option>
                </select>
              </Field>
              <div className="two">
                <button className="btn ghost sm" onClick={() => setAdding(false)}>
                  Cancelar
                </button>
                <button
                  className="btn sm"
                  onClick={() => {
                    if (!nm.trim()) return toast('Escribe el nombre')
                    upd((x) => {
                      x.users.push({
                        id: uid(),
                        name: nm.trim(),
                        initials: nm.trim().slice(0, 2).toUpperCase(),
                        role: rol,
                        desc: rol === 'Vendedor' ? 'Vendedor · sin acceso a costos' : rol,
                        active: true,
                        color: '#7c5cbf',
                      })
                      x.log.unshift({
                        id: uid(),
                        tone: 'ok',
                        kind: 'Usuarios',
                        text: 'Creó al usuario ' + nm.trim(),
                        meta: `Dueño · ${nowLabel()} · ${rol}`,
                      })
                    })
                    setNm('')
                    setAdding(false)
                  }}
                >
                  Guardar
                </button>
              </div>
            </div>
          ) : (
            <button className="btn" onClick={() => setAdding(true)}>
              + Agregar usuario
            </button>
          )}
          <p className="t13 muted">
            Un usuario desactivado no puede volver a entrar. Los costos y precios de
            proveedor solo los ven los roles autorizados (RF-USR-02, 03).
          </p>
        </>
      )}
      <p className="t18 b">Bitácora reciente</p>
      <div className="chips">
        {['Hoy', ...kinds].map((c) => (
          <button
            key={c}
            className={'chip' + (filtro === c ? ' on' : '')}
            onClick={() => setFiltro(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="card flush">
        {log.length === 0 && <p className="empty">Sin registros.</p>}
        {log.slice(0, 20).map((l, i) => (
          <div key={l.id}>
            {i > 0 && <div className="sep" />}
            <div className="list-item">
              <span className={'dot ' + tone[l.tone]} />
              <div className="grow stack">
                <p className="t15 sb">{l.text}</p>
                <p className="t12 muted">{l.meta}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      <p className="t12 muted">
        Toda anulación, ajuste y cambio queda en la bitácora (RF-USR-04).
      </p>
    </Screen>
  )
}

function download(name: string, rows: (string | number)[][]) {
  const csv =
    '﻿' +
    rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
      .join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

export function Importar() {
  const { d, upd, isOwner, toast } = useApp()
  const [sel, setSel] = useState({ v: true, c: true, g: true })
  const [fmt, setFmt] = useState<'Excel' | 'PDF'>('Excel')
  if (!isOwner) return <NoAccess name="Importar y exportar" />
  const nV = 312,
    nC = d.purchases.length + 15,
    nG = d.fixed.length + d.event.gastos.length
  const exportar = () => {
    if (!sel.v && !sel.c && !sel.g) return toast('Elige al menos un conjunto de datos')
    if (fmt === 'PDF')
      return toast('PDF: en el prototipo solo se genera el archivo Excel (CSV)')
    const rows: (string | number)[][] = [
      ['Tipo', 'Referencia', 'Fecha', 'Detalle', 'Monto'],
    ]
    if (sel.v)
      d.sales.forEach((s) =>
        rows.push([
          'Venta',
          s.id,
          s.day === 'hoy' ? '01-11-2026' : '31-10-2026',
          s.channel + ' · ' + s.doc + ' · ' + s.status,
          saleTotal(s),
        ]),
      )
    if (sel.c)
      d.purchases.forEach((p) =>
        rows.push(['Compra', p.id, p.date, p.supplier + ' · ' + p.doc, p.total]),
      )
    if (sel.g) {
      d.fixed.forEach((g) => rows.push(['Gasto fijo', g.id, '11-2026', g.name, g.amount]))
      d.event.gastos.forEach((g) =>
        rows.push(['Gasto evento', g.id, d.event.date, g.name, g.amount]),
      )
    }
    download('pyd-bazar-noviembre-2026.csv', rows)
    toast('Archivo del mes descargado')
  }
  const plantilla = () => {
    download('plantilla-productos.csv', [
      [
        'sku',
        'descripcion',
        'departamento',
        'subcategoria',
        'precio',
        'costo',
        'ean',
        'stock_minimo',
      ],
      ['', 'Producto de ejemplo', 'JDM', 'Cartas', 9990, 4500, '7801234567890', 2],
    ])
    toast('Plantilla descargada')
  }
  const importar = async (f: File) => {
    const lines = (await f.text())
      .replace(/^﻿/, '')
      .split(/\r?\n/)
      .filter((l) => l.trim())
    const sep = lines[0].includes(';') ? ';' : ','
    const rows = lines
      .slice(1)
      .map((l) => l.split(sep).map((c) => c.replace(/^"|"$/g, '').trim()))
    let ok = 0
    const errors: string[] = []
    upd((x) => {
      rows.forEach((r, i) => {
        const [, desc, dept, sub, price, cost, ean, min] = r
        const line = i + 2
        const dp = x.depts.find((y) => y.code === (dept ?? '').toUpperCase())
        if (!desc) return errors.push(`Fila ${line}: falta la descripción.`)
        if (!dp)
          return errors.push(`Fila ${line}: departamento «${dept ?? ''}» no existe.`)
        const pr = parseInt((price ?? '').replace(/\D/g, ''), 10)
        if (!pr) return errors.push(`Fila ${line}: precio vacío.`)
        const max = x.products
          .filter((p) => p.dept === dp.code)
          .reduce((a, p) => Math.max(a, parseInt(p.sku.slice(3), 10) || 0), 0)
        x.products.push({
          sku: dp.code + String(max + 1).padStart(5, '0'),
          name: desc,
          dept: dp.code,
          sub: sub || dp.subs[0]?.id || '',
          price: pr,
          cost: parseInt((cost ?? '0').replace(/\D/g, ''), 10) || 0,
          ean: ean || undefined,
          min: parseInt(min ?? '2', 10) || 2,
          costing: 'Costo promedio',
          stock: { tienda: 0, bodega: 0, movil: 0 },
        })
        ok++
      })
      x.lastImport = { ok, err: errors.length, errors }
      x.log.unshift({
        id: uid(),
        tone: errors.length ? 'warn' : 'ok',
        kind: 'Importación',
        text: `Importó ${ok} productos`,
        meta: `Dueño · ${nowLabel()} · ${errors.length} con error`,
      })
    })
    toast(`Importación: ${ok} cargadas, ${errors.length} con error`)
  }
  const Chk = ({ k, label, n }: { k: 'v' | 'c' | 'g'; label: string; n: number }) => (
    <button
      className={'check' + (sel[k] ? ' on' : '')}
      role="checkbox"
      aria-checked={sel[k]}
      onClick={() => setSel({ ...sel, [k]: !sel[k] })}
    >
      <i>{sel[k] ? '✓' : ''}</i>
      <span className="t15 md">{label}</span>
      <span className="t12 muted">{n} registros</span>
    </button>
  )
  return (
    <Screen
      title="Importar y exportar"
      sub="RF-IMP-01, RF-IMP-02 y RF-REP-06"
      back="/mas"
    >
      <p className="t18 b">Exportar para el contador</p>
      <div className="card">
        <Field label="Mes">
          <select className="input">
            <option>Noviembre 2026</option>
            <option>Octubre 2026</option>
          </select>
        </Field>
        <Chk k="v" label="Ventas" n={nV} />
        <Chk k="c" label="Compras" n={nC} />
        <Chk k="g" label="Gastos fijos y de eventos" n={nG} />
        <Seg
          value={fmt}
          onChange={setFmt}
          options={[
            { v: 'Excel', l: 'Excel' },
            { v: 'PDF', l: 'PDF' },
          ]}
        />
        <button className="btn" onClick={exportar}>
          Descargar archivo del mes
        </button>
      </div>
      <p className="t13 muted">
        El contador recibe el detalle del mes sin rearmar planillas. Su acceso directo al
        sistema queda por validar (PV8).
      </p>
      <p className="t18 b">Importar productos desde planilla</p>
      <div className="card">
        <label
          className="card"
          style={{
            background: 'var(--surface-2)',
            alignItems: 'center',
            cursor: 'pointer',
            padding: 24,
            textAlign: 'center',
          }}
        >
          <span className="t15 b">Arrastra o elige una planilla</span>
          <span className="t13 muted">
            Formato tipo Shopify · .xlsx o .csv (en el prototipo se lee .csv)
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) importar(f)
              e.target.value = ''
            }}
          />
        </label>
        <button className="btn ghost" onClick={plantilla}>
          Descargar plantilla
        </button>
      </div>
      <div className="card">
        <p className="t18 b">Resultado de la última carga</p>
        <div className="row t14">
          <span className="muted">Filas cargadas</span>
          <span className="b ok">{d.lastImport.ok}</span>
        </div>
        <div className="row t14">
          <span className="muted">Filas con error</span>
          <span className="b danger">{d.lastImport.err}</span>
        </div>
        {d.lastImport.errors.length > 0 && (
          <p className="notice danger">{d.lastImport.errors.join(' ')}</p>
        )}
      </div>
    </Screen>
  )
}
