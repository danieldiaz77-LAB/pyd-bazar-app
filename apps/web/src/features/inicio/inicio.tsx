import { Link } from 'react-router'
import { MenuLink, Screen, Tag } from '@/compartido/base'
import { diaSemanaCL, fechaCL } from '@/utilidades/formato'
import { money, neg, signed } from '@/utilidades/datos'
import { useApp } from '@/utilidades/store'
import { useCerrarSesion, useVentasRecientes } from './use-inicio'

export function Inicio() {
  const { isOwner, usuario } = useApp()
  const hoy = new Date()
  const {
    cargando,
    error,
    totalHoy,
    cantidadHoy,
    semana,
    meta,
    metaCumplida,
    porcentajeMeta,
    resultado,
    hayFinanzas,
  } = useVentasRecientes(hoy)
  const accesos = [
    {
      to: '/ventas/nueva',
      b: 'NV',
      c: '#f4b942',
      t: 'Nueva venta',
      s: 'Registrar una venta',
      on: true,
      ink: true,
    },
    {
      to: '/compras/nueva',
      b: 'CP',
      c: '#2f855a',
      t: 'Nueva compra',
      s: 'Proveedor, costo y stock',
      on: isOwner,
    },
    {
      to: '/evento',
      b: 'EV',
      c: '#c0487a',
      t: 'Eventos y ferias',
      s: 'Caja, mercadería y resultado',
      on: true,
    },
    {
      to: '/reportes',
      b: 'RP',
      c: '#2f6f9f',
      t: 'Reportes',
      s: 'Rentabilidad y ventas',
      on: isOwner,
    },
  ].filter((q) => q.on)
  return (
    <Screen
      title={`Hola, ${usuario?.nombre ?? ''}`}
      sub={`${diaSemanaCL(hoy)} ${fechaCL(hoy)} · Tienda`}
      avatar
      nav
    >
      <div className="hero">
        <p className="t12 mut">Ventas de hoy (con IVA)</p>
        <p className="t30 b">{cargando ? '…' : money(totalHoy)}</p>
        <p className="t12 mut">
          {cantidadHoy} {cantidadHoy === 1 ? 'venta' : 'ventas'}
        </p>
        {hayFinanzas && meta > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="row t12">
              <span className="md">Meta diaria {money(meta)}</span>
              <span className="b" style={{ color: 'var(--accent)' }}>
                {porcentajeMeta} %
              </span>
            </div>
            <div className="bar">
              <i style={{ width: porcentajeMeta + '%' }} />
            </div>
            <p className="t12 mut">
              {metaCumplida
                ? '¡Meta cumplida!'
                : `Faltan ${money(meta - totalHoy)} para la meta`}
            </p>
          </div>
        )}
      </div>
      {isOwner && hayFinanzas && (
        <div className="card">
          <p className="t16 sb">¿Rentó el día?</p>
          <div className="row t14">
            <span className="muted">Ventas sin IVA</span>
            <span className="sb">{money(resultado.neto)}</span>
          </div>
          <div className="row t14">
            <span className="muted">Costo de lo vendido</span>
            <span className="sb">{neg(resultado.costo)}</span>
          </div>
          <div className="row t14">
            <span className="muted">Costo diario del local</span>
            <span className="sb">{neg(resultado.costoDia)}</span>
          </div>
          <div className="sep" />
          <div className="row t14">
            <span>Resultado</span>
            <span className={'b ' + (resultado.resultado >= 0 ? 'ok' : 'danger')}>
              {signed(resultado.resultado)}
            </span>
          </div>
          <div>
            <Tag tone={resultado.resultado >= 0 ? 'ok' : 'danger'}>
              {resultado.resultado >= 0 ? 'Día rentable' : 'Día con pérdida'}
            </Tag>
          </div>
          <p className="t12 muted">
            Costo diario = gastos fijos del mes ÷ días de atención.
          </p>
        </div>
      )}
      {error && (
        <p className="notice danger" role="alert">
          {error}
        </p>
      )}

      <p className="t16 sb">Acciones rápidas</p>
      <div className="card tight">
        {accesos.map((q, i) => (
          <div key={q.to}>
            {i > 0 && <div className="sep" />}
            <Link to={q.to} className="list-item">
              <div
                className="badge"
                style={{ background: q.c, color: q.ink ? 'var(--on-accent)' : '#fff' }}
              >
                {q.b}
              </div>
              <div className="grow stack">
                <p className="t15 sb">{q.t}</p>
                <p className="t12 muted">{q.s}</p>
              </div>
              <span className="chev">›</span>
            </Link>
          </div>
        ))}
      </div>

      <div className="card">
        <p className="t16 sb">Ventas de la semana</p>
        <div className="weekbars">
          {semana.map((s, i) => (
            <div key={i} className={s.hoy ? 'today' : ''} title={money(s.total)}>
              <b style={{ height: s.altura }} />
              {s.inicial}
            </div>
          ))}
        </div>
      </div>
    </Screen>
  )
}

export function Mas() {
  const { isOwner } = useApp()
  const cerrarSesion = useCerrarSesion()
  return (
    <Screen title="Más opciones" sub="Módulos del sistema" avatar nav>
      <p className="sectionlabel">Operación</p>
      <div className="card tight">
        <MenuLink
          to="/compras"
          badge="CP"
          color="#2f855a"
          title="Compras y proveedores"
          desc="Historial, proveedores y nueva compra"
          disabled={!isOwner}
        />
        <div className="sep" />
        <MenuLink
          to="/evento"
          badge="EV"
          color="#c0487a"
          title="Eventos y ferias"
          desc="Caja, mercadería y resultado"
        />
      </div>
      <p className="sectionlabel">Finanzas</p>
      <div className="card tight">
        <MenuLink
          to="/gastos"
          badge="GA"
          color="#b7791f"
          title="Gastos y meta"
          desc="Gastos fijos, costo diario y meta"
          disabled={!isOwner}
        />
        <div className="sep" />
        <MenuLink
          to="/reportes"
          badge="RP"
          color="#2f6f9f"
          title="Reportes"
          desc="Más vendidos, margen y rentabilidad"
          disabled={!isOwner}
        />
      </div>
      <p className="sectionlabel">Administración</p>
      <div className="card tight">
        <MenuLink
          to="/usuarios"
          badge="US"
          color="#7c5cbf"
          title="Usuarios y bitácora"
          desc="Roles, accesos y auditoría"
          disabled={!isOwner}
        />
        <div className="sep" />
        <MenuLink
          to="/importar"
          badge="IE"
          color="#a0622d"
          title="Importar y exportar"
          desc="Planilla de productos y archivo para el contador"
          disabled={!isOwner}
        />
      </div>
      <button className="btn ghost" onClick={cerrarSesion}>
        Cerrar sesión
      </button>
      <p className="t13 muted center">Versión 0.3 · datos de prueba</p>
    </Screen>
  )
}
