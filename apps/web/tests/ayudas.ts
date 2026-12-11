import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect } from 'vitest'

export async function ingresar(usuario = 'dueno') {
  const campo = await screen.findByLabelText('Usuario')
  const u = userEvent.setup()
  await u.clear(campo)
  await u.type(campo, usuario)
  await u.click(screen.getByRole('button', { name: 'Ingresar' }))
  return u
}

export async function irA(ruta: string) {
  window.location.hash = ruta
  await waitFor(() => expect(window.location.hash).toBe(ruta))
}
