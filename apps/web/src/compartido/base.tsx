import {
  cloneElement,
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode,
} from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger } from '@/componentes/ui/tabs'
import { cn } from '@/utilidades/utils'
import { deptColor, money } from '@/utilidades/datos'
import { useApp } from '@/utilidades/store'

export function Screen({
  title,
  sub,
  back,
  avatar,
  nav,
  children,
  right,
  ancho,
}: {
  ancho?: boolean
  title: string
  sub?: string
  back?: boolean | string
  avatar?: boolean
  nav?: boolean
  children: ReactNode
  right?: ReactNode
}) {
  const nv = useNavigate()
  const { rol } = useApp()
  return (
    <div className="screen">
      <header className="header">
        {back && (
          <button
            className="round back"
            aria-label="Volver"
            onClick={() => (typeof back === 'string' ? nv(back) : nv(-1))}
          >
            <ChevronLeft aria-hidden className="size-6" />
          </button>
        )}
        <div className="titles">
          <p className="t18 b">{title}</p>
          {sub && <p className="t12 sub">{sub}</p>}
        </div>
        {right}
        {avatar && (
          <div
            className="round avatar"
            title={rol === 'duenio' ? 'Dueño' : 'Vendedor tienda'}
          >
            {rol === 'duenio' ? 'DU' : 'VE'}
          </div>
        )}
      </header>
      <main className={cn('content', ancho && 'ancho')}>{children}</main>
      <BottomNav movil={Boolean(nav)} />
    </div>
  )
}

const ITEMS_NAV = [
  ['/inicio', 'Inicio'],
  ['/ventas', 'Ventas'],
  ['/catalogo', 'Catálogo'],
  ['/stock', 'Stock'],
  ['/mas', 'Más'],
] as const

/** Abajo en el teléfono (solo en las pantallas principales); lateral desde tablet. */
export function BottomNav({ movil = true }: { movil?: boolean }) {
  const { pathname } = useLocation()
  const enSecciones = ITEMS_NAV.slice(0, -1).some(([to]) => pathname.startsWith(to))
  return (
    <nav
      className={cn('nav', !movil && 'solo-escritorio')}
      aria-label="Navegación principal"
    >
      <p className="marca">PyD Bazar</p>
      {ITEMS_NAV.map(([to, label]) => {
        const activo = to === '/mas' ? !enSecciones : pathname.startsWith(to)
        return (
          <NavLink key={to} to={to} className={activo ? 'on' : ''}>
            <i /> {label}
          </NavLink>
        )
      })}
    </nav>
  )
}

export function Field({
  label,
  hint,
  warn,
  children,
  className,
}: {
  label?: string
  hint?: ReactNode
  warn?: boolean
  children: ReactNode
  className?: string
}) {
  const id = useId()
  // Asocia la etiqueta con el control para lectores de pantalla y pruebas.
  const control =
    isValidElement<{ id?: string }>(children) && typeof children.type === 'string'
      ? cloneElement(children as ReactElement<{ id?: string }>, {
          id: children.props.id ?? id,
        })
      : isValidElement<{ id?: string }>(children) && children.type === MoneyInput
        ? cloneElement(children as ReactElement<{ id?: string }>, {
            id: children.props.id ?? id,
          })
        : children
  return (
    <div className={cn('field', className)}>
      {label && <label htmlFor={id}>{label}</label>}
      {control}
      {hint && <p className={cn('hint', warn && 'warn')}>{hint}</p>}
    </div>
  )
}

export function Seg<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { v: T; l: string; disabled?: boolean }[]
  onChange: (v: T) => void
}) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as T)}>
      <TabsList className="h-auto w-full gap-1 rounded-md bg-track p-1">
        {options.map((o) => (
          <TabsTrigger
            key={o.v}
            value={o.v}
            disabled={o.disabled}
            className="rounded-[9px] px-1 py-2 text-[13px] font-normal text-muted-foreground data-active:bg-card data-active:font-semibold data-active:text-foreground"
          >
            {o.l}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

export type TonoEtiqueta = 'ok' | 'warn' | 'danger' | 'neutral' | 'info' | 'white'

export function Tag({
  tone = 'neutral',
  children,
}: {
  tone?: TonoEtiqueta
  children: ReactNode
}) {
  return <span className={'tag ' + tone}>{children}</span>
}

export function DeptBadge({ code, small }: { code: string; small?: boolean }) {
  const { d } = useApp()
  return (
    <div
      className={cn('badge', small && 'sm')}
      style={{ background: deptColor(d, code) }}
    >
      {code}
    </div>
  )
}

export function Sheet({
  onClose,
  children,
}: {
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div className="scrim" onClick={onClose}>
      <div
        className="sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="grab" />
        {children}
      </div>
    </div>
  )
}

export function MoneyInput({
  value,
  onChange,
  className,
  placeholder,
  id,
}: {
  id?: string
  value: number
  onChange: (n: number) => void
  className?: string
  placeholder?: string
}) {
  return (
    <input
      id={id}
      className={cn('input', className)}
      inputMode="numeric"
      placeholder={placeholder}
      value={value ? money(value) : ''}
      onChange={(e) => onChange(parseInt(e.target.value.replace(/\D/g, '') || '0', 10))}
    />
  )
}

export function Row({
  label,
  value,
  strong,
  tone,
  small,
}: {
  label: ReactNode
  value: ReactNode
  strong?: boolean
  tone?: 'ok' | 'danger' | 'warn'
  small?: boolean
}) {
  return (
    <div className={cn('row', small ? 't13' : 't14')}>
      <span className={strong ? '' : 'muted'}>{label}</span>
      <span className={cn(strong ? 'b' : 'sb', tone)}>{value}</span>
    </div>
  )
}

export function MenuLink({
  to,
  badge,
  title,
  desc,
  color,
  disabled,
}: {
  to: string
  badge: string
  title: string
  desc: string
  color: string
  disabled?: boolean
}) {
  const contenido = (
    <>
      <div
        className="badge"
        style={{ background: disabled ? 'var(--muted-foreground)' : color }}
      >
        {badge}
      </div>
      <div className="grow stack">
        <p className="t16 sb">{title}</p>
        <p className="t12 muted">{desc}</p>
      </div>
      {disabled ? <Tag>Sin acceso</Tag> : <span className="chev">›</span>}
    </>
  )
  return disabled ? (
    <div className="list-item opacity-60">{contenido}</div>
  ) : (
    <Link className="list-item" to={to}>
      {contenido}
    </Link>
  )
}

export function NoAccess({ name }: { name: string }) {
  return (
    <Screen title={name} sub="Sin permiso" back>
      <div className="card center items-center p-7">
        <p className="t16 sb">Tu rol no tiene acceso</p>
        <p className="t13 muted">
          Los costos, reportes y usuarios solo los ven los roles autorizados (RF-USR-03).
          Ingresa como «Dueño» para verlo.
        </p>
      </div>
    </Screen>
  )
}
