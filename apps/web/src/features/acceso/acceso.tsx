import { useState, type FormEvent } from 'react'
import { Field } from '@/compartido/base'
import { useAcceso } from './use-acceso'

export function Ingreso() {
  const { ingresar, enviando, error, limpiarError } = useAcceso()
  const [usuario, setUsuario] = useState('dueno')
  const [clave, setClave] = useState('prototipo')
  const [vacio, setVacio] = useState(false)
  const [verClave, setVerClave] = useState(false)

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!usuario.trim() || !clave) return setVacio(true)
    ingresar(usuario.trim(), clave)
  }
  const mensaje = vacio ? 'Escribe tu usuario y tu contraseña.' : error
  return (
    <div className="screen acceso">
      <div className="access-hero">
        <div className="logo">PB</div>
        <p className="t28 b">PyD Bazar</p>
        <p className="t14" style={{ color: 'var(--on-primary-muted)' }}>
          Juegos, coleccionables y libros
        </p>
      </div>
      <form className="content" onSubmit={enviar}>
        <p className="t20 b md:text-[28px]">Iniciar sesión</p>
        <Field label="Usuario">
          <input
            className="input"
            value={usuario}
            onChange={(e) => {
              setUsuario(e.target.value)
              setVacio(false)
              limpiarError()
            }}
            autoCapitalize="none"
          />
        </Field>
        <Field label="Contraseña">
          <input
            className="input"
            type={verClave ? 'text' : 'password'}
            value={clave}
            onChange={(e) => {
              setClave(e.target.value)
              setVacio(false)
              limpiarError()
            }}
          />
        </Field>
        <button
          type="button"
          className="t13 sb link self-start py-2"
          aria-pressed={verClave}
          onClick={() => setVerClave((v) => !v)}
        >
          {verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        </button>
        {mensaje && (
          <p className="notice danger" role="alert">
            {mensaje}
          </p>
        )}
        <button className="btn" type="submit" disabled={enviando}>
          {enviando ? 'Ingresando…' : 'Ingresar'}
        </button>
        <p className="t13 muted center">
          ¿No puedes entrar? Pide al administrador que restablezca tu acceso.
        </p>
        <p className="t13 muted center">
          Ninguna pantalla es accesible sin iniciar sesión (RF-USR-01). Con los datos de
          prueba: usuarios «dueno» y «vendedor», cualquier contraseña.
        </p>
      </form>
    </div>
  )
}
