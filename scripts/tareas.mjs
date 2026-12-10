import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync, rmSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const raiz = process.cwd()
const spa = resolve('apps/spa-server')
function ejecutar(cmd, args, cwd = raiz, capturar = false, informe) {
  const r = spawnSync(cmd, args, {
    cwd,
    stdio: capturar ? 'pipe' : 'inherit',
    encoding: 'utf8',
    shell: process.platform === 'win32' && cmd.endsWith('.cmd'),
  })
  if (informe) writeFileSync(informe, r.stdout ?? '')
  if (r.error) throw r.error
  if (r.status !== 0) {
    if (capturar) console.error(r.stdout, r.stderr)
    process.exit(r.status ?? 1)
  }
  return r.stdout
}
mkdirSync('.tmp', { recursive: true })
switch (process.argv[2]) {
  case 'verify-go': {
    const cambios = ejecutar('gofmt', ['-l', '.'], spa, true)
    if (cambios.trim()) throw new Error(`Ejecuta gofmt: ${cambios}`)
    ejecutar('go', ['mod', 'verify'], spa)
    ejecutar('go', ['vet', './...'], spa)
    ejecutar('go', ['vet', '-tags=e2e', './...'], spa)
    ejecutar('go', ['test', './...'], spa)
    break
  }
  case 'test-spa':
    ejecutar('go', ['test', './...'], spa)
    break
  case 'build-spa':
    ejecutar(
      'go',
      [
        'build',
        '-trimpath',
        '-buildvcs=false',
        '-o',
        resolve(`.tmp/spa-server${process.platform === 'win32' ? '.exe' : ''}`),
        './cmd/spa-server',
      ],
      spa,
    )
    break
  case 'e2e-spa': {
    if (process.platform === 'win32')
      throw new Error(
        'El e2e instrumentado requiere Linux/WSL para cerrar con señales y volcar cobertura',
      )
    const cobertura = resolve('.tmp/cobertura-e2e')
    rmSync(cobertura, { recursive: true, force: true })
    mkdirSync(cobertura)
    const web = resolve('.tmp/web-e2e')
    ejecutar(
      'go',
      [
        'build',
        '-cover',
        '-coverpkg=./cmd/spa-server,./internal/spa',
        '-o',
        web,
        './cmd/spa-server',
      ],
      spa,
    )
    process.env.WEB_E2E_BINARY = web
    process.env.GOCOVERDIR = cobertura
    const reporte = ejecutar(
      'go',
      ['test', '-tags=e2e', '-count=1', '-json', './e2e'],
      spa,
      true,
      '.tmp/e2e.jsonl',
    )
    writeFileSync('.tmp/e2e.jsonl', reporte)
    const eventos = reporte
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .map((linea) => JSON.parse(linea))
    if (eventos.some((evento) => evento.Action === 'skip'))
      throw new Error('Una prueba requerida se omitió; no se permite aprobar por omisión')
    for (const nombre of [
      'TestSPA',
      'TestServidorWebReal',
      'TestRechazosDeArranque',
      'TestHealthchecksYConflictoDePuerto',
      'TestBundleSinIndice',
      'TestBundleConEnlaceExterno',
    ]) {
      if (!eventos.some((evento) => evento.Test === nombre && evento.Action === 'pass'))
        throw new Error('No se acreditó ejecución de ' + nombre)
    }
    if (!readdirSync(cobertura).some((x) => x.startsWith('covcounters.')))
      throw new Error('E2E sin contadores de cobertura')
    ejecutar(
      'go',
      ['tool', 'covdata', 'textfmt', '-i', cobertura, '-o', resolve('coverage.out')],
      spa,
    )
    break
  }
  default:
    throw new Error('Tarea desconocida')
}
