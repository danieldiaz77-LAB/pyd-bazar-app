import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { seedData, uid, type Data } from './datos'

export type Rol = 'duenio' | 'vendedor'
export interface Usuario {
  id: string
  nombre: string
  rol: Rol
}

interface Contexto {
  d: Data
  usuario: Usuario | null
  rol: Rol
  isOwner: boolean
  upd: (fn: (d: Data) => void) => void
  iniciarSesion: (u: Usuario | null) => void
  toast: (m: string) => void
  toastMsg: string | null
}

const Ctx = createContext<Contexto | null>(null)

export function useApp(): Contexto {
  const valor = useContext(Ctx)
  if (!valor) throw new Error('useApp debe usarse dentro de AppProvider')
  return valor
}

// Estado provisorio en memoria: sin persistencia (el DAS prohíbe localStorage).
// Se reemplaza por las APIs de los grupos con TanStack Query y MSW.
export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(seedData)
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const timer = useRef<number>(0)

  const toast = useCallback((m: string) => {
    setToastMsg(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToastMsg(null), 2600)
  }, [])

  const value = useMemo<Contexto>(() => {
    const rol: Rol = usuario?.rol ?? 'duenio'
    return {
      d: data,
      usuario,
      rol,
      isOwner: rol === 'duenio',
      upd: (fn) =>
        setData((previo) => {
          const copia = structuredClone(previo)
          fn(copia)
          return copia
        }),
      iniciarSesion: setUsuario,
      toast,
      toastMsg,
    }
  }, [data, usuario, toast, toastMsg])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const newId = uid
