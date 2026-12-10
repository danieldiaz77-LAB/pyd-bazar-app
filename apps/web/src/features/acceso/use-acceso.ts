import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useApp, type Usuario } from '@/utilidades/store'

// Usuarios de prueba mientras no esté el servicio de identidad (G6): se reemplaza por su
// login y por los roles que defina Daniel.
const USUARIOS: Record<string, Usuario> = {
  dueno: { id: 'usuario-dueno', nombre: 'Dueño', rol: 'duenio' },
  vendedor: { id: 'usuario-vendedor', nombre: 'Vendedor tienda', rol: 'vendedor' },
}

export function useAcceso() {
  const { iniciarSesion, toast } = useApp()
  const nv = useNavigate()
  const [error, setError] = useState('')
  return {
    ingresar: (usuario: string, clave: string) => {
      const u = USUARIOS[usuario.trim().toLowerCase()]
      if (!u || !clave) return setError('Usuario o contraseña incorrectos.')
      iniciarSesion(u)
      toast('Sesión iniciada como ' + u.nombre)
      nv('/inicio')
    },
    enviando: false,
    error,
    limpiarError: () => setError(''),
  }
}
