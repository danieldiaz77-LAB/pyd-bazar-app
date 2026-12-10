import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useApp } from '@/utilidades/store'
import { DeptBadge, Field, MoneyInput, Screen, Tag } from '@/compartido/base'
import { colorDepto, money, nextSku, nowLabel, uid } from '@/utilidades/datos'
import { useCatalogo } from './use-catalogo'

export function Catalogo() {
  const { isOwner } = useApp()
  const { cargando, error, productos, departamentos } = useCatalogo()
  const [dept, setDept] = useState('Todos')
  const [q, setQ] = useState('')
  const t = q.trim().toLowerCase()
  const lista = productos.filter(
    (p) =>
      (dept === 'Todos' || p.dept === dept) &&
      (!t || (p.sku + p.nombre).toLowerCase().includes(t)),
  )
  return (
    <Screen
      title="Catálogo"
      sub={
        cargando
          ? 'Cargando…'
          : `${productos.length} productos activos · ${departamentos.length} departamentos`
      }
      avatar
      nav
      ancho
    >
      <div className="two">
        <Link className="btn" to="/catalogo/nuevo">
          + Producto
        </Link>
        {isOwner ? (
          <Link className="btn ghost" to="/importar">
            Importar
          </Link>
        ) : (
          <span className="btn ghost opacity-45">Importar</span>
        )}
      </div>
      <input
        className="input"
        placeholder="Buscar SKU o descripción"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Buscar producto"
      />
      <div className="chips">
        <button
          className={'chip' + (dept === 'Todos' ? ' on' : '')}
          onClick={() => setDept('Todos')}
        >
          Todos
        </button>
        {departamentos.map((x) => {
          const color = colorDepto(x.codigo)
          return (
            <button
              key={x.id}
              className="chip"
              style={
                dept === x.codigo
                  ? { background: color, color: '#fff', borderColor: color }
                  : { color }
              }
              onClick={() => setDept(x.codigo)}
            >
              {x.codigo} {x.nombre}
            </button>
          )
        })}
      </div>
      {isOwner && (
        <Link to="/catalogo/departamentos" className="t13 sb link">
          Administrar departamentos ›
        </Link>
      )}
      {error && (
        <p className="notice danger" role="alert">
          {error}
        </p>
      )}
      {!cargando && !error && lista.length === 0 && (
        <p className="empty">Ningún producto coincide con la búsqueda.</p>
      )}
      <div className="grilla-tarjetas">
        {lista.map((p) => (
          <div key={p.id} className="card" style={{ gap: 12 }}>
            <div className="thumb">
              <DeptBadge code={p.dept} small />
              <div className="grow stack" style={{ gap: 4 }}>
                <p className="t16 b">{p.nombre}</p>
                <p className="t13 muted">{p.sku}</p>
              </div>
              <p className="t14 b">
                {p.precio === null ? 'Sin precio' : money(p.precio)}
              </p>
            </div>
            <div className="row t13 muted">
              <span>Stock: {p.stock} u.</span>
              {p.stock === 0 && <span className="tag danger">Sin stock</span>}
            </div>
          </div>
        ))}
      </div>
    </Screen>
  )
}

export function NuevoProducto() {
  const { d, upd, toast } = useApp()
  const nv = useNavigate()
  const act = d.depts.filter((x) => x.active)
  const [name, setName] = useState('')
  const [dept, setDept] = useState(act[0]?.code ?? '')
  const subs = d.depts.find((x) => x.code === dept)?.subs.filter((s) => s.active) ?? []
  const [sub, setSub] = useState('')
  const [ean, setEan] = useState('')
  const [price, setPrice] = useState(0)
  const [evPrice, setEvPrice] = useState(0)
  const [min, setMin] = useState('2')
  const [costing, setCosting] = useState<'Costo promedio' | 'FIFO'>('Costo promedio')
  const [tried, setTried] = useState(false)
  const sku = dept ? nextSku(d, dept) : '—'
  const subVal = subs.find((s) => s.id === sub) ? sub : (subs[0]?.id ?? '')
  const save = () => {
    setTried(true)
    if (!name.trim() || !price || !dept)
      return toast('Completa descripción y precio de tienda')
    upd((x) => {
      x.products.push({
        sku,
        name: name.trim(),
        dept,
        sub: subVal,
        price,
        eventPrice: evPrice || undefined,
        cost: 0,
        ean: ean || undefined,
        min: parseInt(min || '0', 10),
        costing,
        stock: { tienda: 0, bodega: 0, movil: 0 },
      })
      x.log.unshift({
        id: uid(),
        tone: 'ok',
        kind: 'Catálogo',
        text: 'Creó el producto ' + sku,
        meta: `Dueño · ${nowLabel()} · ${name.trim()}`,
      })
    })
    toast('Producto ' + sku + ' creado')
    nv('/catalogo')
  }
  return (
    <Screen title="Nuevo producto" sub="Catálogo · RF-CAT-01 y 02" back="/catalogo">
      <Field label="Descripción">
        <input
          className={'input' + (tried && !name.trim() ? ' err' : '')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej. Juego de cartas para dos jugadores"
        />
      </Field>
      <div className="two">
        <Field label="Departamento">
          <select
            className="input"
            value={dept}
            onChange={(e) => {
              setDept(e.target.value)
              setSub('')
            }}
          >
            {act.map((x) => (
              <option key={x.code} value={x.code}>
                {x.code} · {x.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Subcategoría">
          <select
            className="input"
            value={subVal}
            onChange={(e) => setSub(e.target.value)}
          >
            {subs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div
        className="card"
        style={{
          background: 'var(--primary-soft)',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          border: 0,
        }}
      >
        <div className="stack">
          <p className="t12 muted">SKU que se asignará</p>
          <p className="t22 b link">{sku}</p>
        </div>
        <Tag tone="white">Automático</Tag>
      </div>
      <p className="t12 muted">
        El SKU se genera con el código del departamento y un correlativo, y no cambia al
        editar (RF-CAT-02).
      </p>
      <Field label="Código EAN (opcional)">
        <input
          className="input"
          inputMode="numeric"
          value={ean}
          onChange={(e) => setEan(e.target.value)}
          placeholder="7801234567890"
        />
      </Field>
      <div className="two">
        <Field label="Precio de tienda">
          <MoneyInput
            value={price}
            onChange={setPrice}
            className={tried && !price ? 'err' : ''}
            placeholder="$0"
          />
        </Field>
        <Field label="Precio de evento">
          <MoneyInput value={evPrice} onChange={setEvPrice} placeholder="$0" />
        </Field>
      </div>
      <p className="t12 warn">Precio de evento opcional: por validar (PV1).</p>
      <div className="two">
        <Field label="Stock mínimo">
          <input
            className="input"
            inputMode="numeric"
            value={min}
            onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))}
          />
        </Field>
        <Field label="Costeo">
          <select
            className="input"
            value={costing}
            onChange={(e) => setCosting(e.target.value as 'Costo promedio' | 'FIFO')}
          >
            <option>Costo promedio</option>
            <option>FIFO</option>
          </select>
        </Field>
      </div>
      <p className="t12 muted">
        El stock inicial se carga con una compra o un ajuste; así queda su costo y su
        movimiento.
      </p>
      <button className="btn" onClick={save}>
        Guardar producto
      </button>
    </Screen>
  )
}

// Mantenimiento de departamentos y subcategorías (propuesta pendiente al cliente)
export function Departamentos() {
  const { d, upd, toast } = useApp()
  const [open, setOpen] = useState<string | null>(null)
  const [nCode, setNCode] = useState('')
  const [nName, setNName] = useState('')
  const [nSub, setNSub] = useState('')
  const count = (code: string) => d.products.filter((p) => p.dept === code).length

  const addDept = () => {
    const code = nCode.trim().toUpperCase()
    if (!/^[A-Z]{3}$/.test(code)) return toast('El código son 3 letras (ej. ACC)')
    if (d.depts.some((x) => x.code === code)) return toast('Ese código ya existe')
    if (!nName.trim()) return toast('Escribe el nombre del departamento')
    const colors = ['#d97706', '#0e7490', '#be123c', '#4d7c0f', '#6d28d9']
    upd((x) => {
      x.depts.push({
        code,
        name: nName.trim(),
        color: colors[x.depts.length % colors.length],
        active: true,
        subs: [],
      })
      x.log.unshift({
        id: uid(),
        tone: 'ok',
        kind: 'Catálogo',
        text: 'Creó el departamento ' + code,
        meta: `Dueño · ${nowLabel()}`,
      })
    })
    setNCode('')
    setNName('')
    toast('Departamento creado')
  }
  const rename = (code: string) => {
    const v = window.prompt(
      'Nuevo nombre del departamento',
      d.depts.find((x) => x.code === code)?.name,
    )
    if (v?.trim())
      upd((x) => {
        x.depts.find((y) => y.code === code)!.name = v.trim()
      })
  }
  const toggle = (code: string) =>
    upd((x) => {
      const dp = x.depts.find((y) => y.code === code)!
      dp.active = !dp.active
      x.log.unshift({
        id: uid(),
        tone: 'warn',
        kind: 'Catálogo',
        text: (dp.active ? 'Reactivó' : 'Desactivó') + ' el departamento ' + code,
        meta: `Dueño · ${nowLabel()}`,
      })
    })
  const remove = (code: string) => {
    if (count(code) > 0) return toast('Tiene productos: solo se puede desactivar')
    upd((x) => {
      x.depts = x.depts.filter((y) => y.code !== code)
    })
  }
  const addSub = (code: string) => {
    const n = nSub.trim()
    if (!n) return
    upd((x) => {
      x.depts.find((y) => y.code === code)!.subs.push({ id: n, name: n, active: true })
    })
    setNSub('')
  }
  const subOp = (code: string, id: string, op: 'rename' | 'toggle') => {
    if (op === 'rename') {
      const v = window.prompt('Nuevo nombre de la subcategoría', id)
      if (v?.trim())
        upd((x) => {
          const dp = x.depts.find((y) => y.code === code)!
          const sb = dp.subs.find((s) => s.id === id)!
          sb.name = v.trim()
          x.products.forEach((p) => {
            if (p.dept === code && p.sub === id) p.sub = id
          })
        })
    } else
      upd((x) => {
        const sb = x.depts.find((y) => y.code === code)!.subs.find((s) => s.id === id)!
        sb.active = !sb.active
      })
  }
  return (
    <Screen
      title="Departamentos"
      sub="Solo administrador · códigos y subcategorías"
      back="/catalogo"
    >
      {d.depts.map((x) => (
        <div key={x.code} className="card" style={{ opacity: x.active ? 1 : 0.65 }}>
          <button
            className="thumb"
            onClick={() => setOpen(open === x.code ? null : x.code)}
          >
            <div className="badge" style={{ background: x.color }}>
              {x.code}
            </div>
            <div className="grow stack">
              <p className="t15 b">{x.name}</p>
              <p className="t12 muted">
                {x.subs.length} subcategorías · {count(x.code)} productos
              </p>
            </div>
            {!x.active && <Tag>Inactivo</Tag>}
            <span className="chev">{open === x.code ? '⌃' : '›'}</span>
          </button>
          {open === x.code && (
            <>
              <div className="sep" />
              {x.subs.map((s) => (
                <div
                  key={s.id}
                  className="row t14"
                  style={{ opacity: s.active ? 1 : 0.55 }}
                >
                  <span>
                    {s.name}
                    {!s.active && ' (inactiva)'}
                  </span>
                  <span className="row" style={{ gap: 12 }}>
                    <button
                      className="t12 sb link"
                      onClick={() => subOp(x.code, s.id, 'rename')}
                    >
                      Renombrar
                    </button>
                    <button
                      className="t12 sb link"
                      onClick={() => subOp(x.code, s.id, 'toggle')}
                    >
                      {s.active ? 'Desactivar' : 'Activar'}
                    </button>
                  </span>
                </div>
              ))}
              <div className="row">
                <input
                  className="input"
                  placeholder="Nueva subcategoría"
                  value={nSub}
                  onChange={(e) => setNSub(e.target.value)}
                />
                <button
                  className="btn sm"
                  style={{ width: 'auto' }}
                  onClick={() => addSub(x.code)}
                >
                  Agregar
                </button>
              </div>
              <div className="row" style={{ justifyContent: 'flex-start', gap: 12 }}>
                <button className="t13 sb link" onClick={() => rename(x.code)}>
                  Renombrar departamento
                </button>
                <button className="t13 sb link" onClick={() => toggle(x.code)}>
                  {x.active ? 'Desactivar' : 'Activar'}
                </button>
                <button className="t13 sb danger" onClick={() => remove(x.code)}>
                  Eliminar
                </button>
              </div>
              <p className="t12 muted">
                El código «{x.code}» queda fijo: forma parte del SKU. Se desactiva en vez
                de borrar si hay productos o ventas.
              </p>
            </>
          )}
        </div>
      ))}
      <div className="card">
        <p className="t16 sb">Crear departamento</p>
        <div className="two" style={{ gridTemplateColumns: '1fr 2fr' }}>
          <Field label="Código">
            <input
              className="input"
              maxLength={3}
              value={nCode}
              onChange={(e) => setNCode(e.target.value.toUpperCase())}
              placeholder="ACC"
            />
          </Field>
          <Field label="Nombre">
            <input
              className="input"
              value={nName}
              onChange={(e) => setNName(e.target.value)}
              placeholder="Accesorios"
            />
          </Field>
        </div>
        <button className="btn" onClick={addDept}>
          Crear departamento
        </button>
      </div>
      <p className="notice info">
        Preguntas abiertas con el cliente: ¿dos niveles o tres?, ¿quién puede editar?,
        ¿bloquear o avisar al desactivar un departamento con stock?
      </p>
    </Screen>
  )
}
