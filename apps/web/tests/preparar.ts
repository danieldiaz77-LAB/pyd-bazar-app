import '@testing-library/jest-dom/vitest'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { reiniciarBase } from '@/mocks/base'
import { handlers } from '@/mocks/handlers'

// Todas las pruebas hablan con los mocks MSW sacados de los contratos.
export const servidor = setupServer(...handlers)

beforeAll(() => servidor.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  servidor.resetHandlers()
  reiniciarBase()
})
afterAll(() => servidor.close())
