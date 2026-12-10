import type { HttpHandler } from 'msw'

// Mocks MSW de los endpoints que aún no existen. Se agregan junto con cada
// microcomponente de cada grupo.
export const handlers: HttpHandler[] = []
