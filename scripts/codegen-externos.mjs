import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Genera apps/web/src/api/<servicio>.d.ts desde contracts/externos/*.yaml.
// Las rutas salen de la ubicación del script, no del directorio desde donde se invoca.
const raiz = resolve(fileURLToPath(import.meta.url), '..', '..')
const origen = join(raiz, 'contracts', 'externos')
const destino = join(raiz, 'apps', 'web', 'src', 'api')
const bin = join(raiz, 'apps', 'web', 'node_modules', '.bin', 'openapi-typescript')
for (const archivo of readdirSync(origen).filter((f) => f.endsWith('.yaml'))) {
  const nombre = basename(archivo, '.yaml').replace('.provisional', '')
  execFileSync(bin, [join(origen, archivo), '-o', join(destino, `${nombre}.d.ts`)], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
}
