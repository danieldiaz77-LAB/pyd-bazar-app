# pyd-bazar-app

**App Shell** de PyD Bazar SpA, la tienda de artículos de colección, libros de arte, juegos de mesa y juguetería: la aplicación que usa el cliente. Compone en una sola interfaz los microcomponentes de los grupos de desarrollo del curso PINGESO (USACH) y los de `pyd-compras` y `pyd-eventos`.

**No tiene backend propio:** no expone API, no tiene base de datos ni migraciones, y no guarda datos. Todo lo pide a las APIs de esos servicios. El repositorio tiene dos partes:

- `apps/web/`: la aplicación React + Vite que compone los microcomponentes.
- `apps/spa-server/`: el servidor en Go que, dentro de la imagen, sirve el build de la aplicación, responde `/healthz` y reenvía `/api/` al gateway indicado en `BACKEND_URL`.

Se creó como copia de `pyd-compras` (commit `d3744fc`) sin historial, quitando la API. El detalle está en [docs/continuidad.md](docs/continuidad.md).

## Versiones

Las reglas técnicas y las versiones salen del DAS oficial del curso, [DAS — Desarrollo de Microservicios](docs/referencias/DAS%20—%20Desarrollo%20de%20Microservicios.md), que no se modifica.

Este repositorio usa esas versiones, más algunas **actualizaciones justificadas por seguridad** respecto del DAS oficial: Go, Vite y Vitest. Cada una, con su motivo y el lugar donde se fija, está en [docs/versiones.md](docs/versiones.md), junto con lo que cambia por ser un App Shell sin API. La copia del DAS con esas actualizaciones y su anexo está en [DAS — Desarrollo de Microservicios (versiones actualizadas)](<docs/referencias/DAS%20—%20Desarrollo%20de%20Microservicios%20(versiones%20actualizadas).md>).

Las versiones de las dependencias de JavaScript se fijan sin `^` en el catalog de `pnpm-workspace.yaml`.

## Instalar las herramientas desde cero (Windows)

Esta guía es para quien clona el repositorio por primera vez. Las herramientas de desarrollo quedan dentro del repositorio, en `.tools\` (que Git ignora), así cada repo usa exactamente las versiones acordadas sin tocar lo que tengas instalado en el sistema.

### 1. Programas del sistema

| Programa           | Para qué                                 | Dónde se descarga                                                                                     |
| :----------------- | :--------------------------------------- | :---------------------------------------------------------------------------------------------------- |
| Git para Windows   | Control de versiones                     | <https://git-scm.com/downloads/win>                                                                   |
| WSL 2 (con Ubuntu) | Ejecutar las pruebas que necesitan Linux | <https://learn.microsoft.com/windows/wsl/install> (en PowerShell como administrador: `wsl --install`) |
| Docker Desktop     | Compose e imágenes                       | <https://docs.docker.com/desktop/setup/install/windows-install/>                                      |

Después de instalar Git, activa las rutas largas: `git config --global core.longpaths true`.

### 2. Dónde clonar

Clona los repositorios **fuera de OneDrive**, por ejemplo en `C:\dev\pyd-bazar`. OneDrive intenta sincronizar `node_modules`, las cachés de Go y `.tools`, y eso pone lenta la máquina.

```powershell
New-Item -ItemType Directory -Force C:\dev\pyd-bazar
Set-Location C:\dev\pyd-bazar
git clone https://github.com/danieldiaz77-LAB/pyd-bazar-app
Set-Location pyd-bazar-app
```

### 3. Herramientas en `.tools\`

`scripts/entorno-local.ps1` espera exactamente esta estructura:

```text
.tools\
  node-v22.22.0-win-x64\     node.exe, npm.cmd
  go1.26.11\bin\             go.exe
  pnpm\node_modules\.bin\    pnpm.cmd
  gitleaks\                  gitleaks.exe
  actionlint\                actionlint.exe
  gopath\                    (vacía; Go la llena)
  gocache\                   (vacía; Go la llena)
```

Descarga cada archivo desde su sitio o release oficial y compara su SHA-256 con el publicado antes de descomprimirlo:

| Herramienta      | Archivo para Windows x64             | Descarga                                                                                          | Checksums oficiales                                                                            | SHA-256                                                            |
| :--------------- | :----------------------------------- | :------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------- | :----------------------------------------------------------------- |
| Node.js 22.22.0  | `node-v22.22.0-win-x64.zip`          | <https://nodejs.org/dist/v22.22.0/node-v22.22.0-win-x64.zip>                                      | <https://nodejs.org/dist/v22.22.0/SHASUMS256.txt>                                              | `c97fa376d2becdc8863fcd3ca2dd9a83a9f3468ee7ccf7a6d076ec66a645c77a` |
| Go 1.26.11       | `go1.26.11.windows-amd64.zip`        | <https://go.dev/dl/go1.26.11.windows-amd64.zip>                                                   | Columna SHA256 en <https://go.dev/dl/>                                                         | `71ae086f0137e665f855a811cc119152b6a783e0bbc1b906e709f46d80141eb0` |
| Gitleaks 8.30.1  | `gitleaks_8.30.1_windows_x64.zip`    | <https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_windows_x64.zip>  | <https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_checksums.txt> | `d29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e` |
| actionlint 1.7.7 | `actionlint_1.7.7_windows_amd64.zip` | <https://github.com/rhysd/actionlint/releases/download/v1.7.7/actionlint_1.7.7_windows_amd64.zip> | <https://github.com/rhysd/actionlint/releases/download/v1.7.7/actionlint_1.7.7_checksums.txt>  | `7f12f1801bca3d480d67aaf7774f4c2a6359a3ca8eebe382c95c10c9704aa731` |

Desde la raíz del repositorio, en PowerShell (los zip quedan en `.tmp\`, que Git ignora):

```powershell
New-Item -ItemType Directory -Force .tools, .tools\gopath, .tools\gocache, .tmp
function Get-Herramienta($url, $sha256) {
  $zip = Join-Path .tmp (Split-Path $url -Leaf)
  Invoke-WebRequest -UseBasicParsing $url -OutFile $zip
  $real = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
  if ($real -ne $sha256) { throw "Checksum distinto en ${zip}: $real" }
  $zip
}

# Node: el zip ya trae la carpeta node-v22.22.0-win-x64
$zip = Get-Herramienta 'https://nodejs.org/dist/v22.22.0/node-v22.22.0-win-x64.zip' 'c97fa376d2becdc8863fcd3ca2dd9a83a9f3468ee7ccf7a6d076ec66a645c77a'
Expand-Archive $zip -DestinationPath .tools

# Go: el zip trae una carpeta "go"; se renombra a go1.26.11
$zip = Get-Herramienta 'https://go.dev/dl/go1.26.11.windows-amd64.zip' '71ae086f0137e665f855a811cc119152b6a783e0bbc1b906e709f46d80141eb0'
Expand-Archive $zip -DestinationPath .tmp\go-zip
Move-Item .tmp\go-zip\go .tools\go1.26.11

# Gitleaks y actionlint: el ejecutable va directo en su carpeta
$zip = Get-Herramienta 'https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_windows_x64.zip' 'd29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e'
Expand-Archive $zip -DestinationPath .tools\gitleaks
$zip = Get-Herramienta 'https://github.com/rhysd/actionlint/releases/download/v1.7.7/actionlint_1.7.7_windows_amd64.zip' '7f12f1801bca3d480d67aaf7774f4c2a6359a3ca8eebe382c95c10c9704aa731'
Expand-Archive $zip -DestinationPath .tools\actionlint
```

**pnpm 10.13.1** se instala con el npm del Node portátil, con la versión exacta y solo dentro de `.tools\pnpm`. No toca el Node ni el npm globales:

```powershell
$env:PATH = "$PWD\.tools\node-v22.22.0-win-x64;$env:PATH"
npm install --prefix .tools\pnpm --save-exact pnpm@10.13.1
```

`.tools\pnpm\package.json` debe quedar con `"pnpm": "10.13.1"`, sin `^`.

### 4. Verificar

En cada terminal nueva, desde la raíz del repositorio:

```powershell
. .\scripts\entorno-local.ps1
$env:GOTOOLCHAIN = 'local'
node -v            # v22.22.0
pnpm -v            # 10.13.1
go version         # go version go1.26.11 windows/amd64
gitleaks version   # 8.30.1
```

`GOTOOLCHAIN=local` impide que Go descargue otra versión por su cuenta.

### 5. Primeros comandos

```powershell
pnpm install --frozen-lockfile
pnpm exec lefthook install
pnpm verify
pnpm --dir apps/web exec playwright install chromium
```

- `pnpm verify` revisa formato, lint, tipos, el spa-server en Go (gofmt, vet y pruebas), pruebas del front y build.
- La última línea descarga el Chromium que usa Playwright para `pnpm test:e2e:web`.

## Correr la aplicación con mocks

Mientras los servicios de los grupos no estén disponibles, la aplicación funciona con mocks de MSW (`apps/web/src/mocks/`), escritos a partir de las copias de sus contratos en `contracts/externos/`:

```powershell
. .\scripts\entorno-local.ps1
pnpm dev:web:mock
```

Vite abre `http://127.0.0.1:5173/?mocks=1`. El parámetro `?mocks=1` (o `VITE_USE_MOCKS=true` en `apps/web/.env`) activa MSW, y solo en desarrollo: `main.tsx` exige `import.meta.env.DEV`. Sin mocks, `pnpm dev:web` reenvía `/api` a `http://127.0.0.1:8080`.

## Variables de entorno por terminal

| Variable                                | Cuándo                                         | Por qué                                                                              |
| :-------------------------------------- | :--------------------------------------------- | :----------------------------------------------------------------------------------- |
| `$env:GOTOOLCHAIN = 'local'`            | Siempre, después de cargar `entorno-local.ps1` | Usa el Go 1.26.11 de `.tools` y no descarga otro                                     |
| `$env:NO_COLOR = '1'; $env:CI = 'true'` | Antes de `git commit` y `git push`             | Los hooks de lefthook corren sin animación; sin esto la terminal de Windows se traba |

## Comandos útiles

| Comando               | Qué hace                                                                                                                  |
| :-------------------- | :------------------------------------------------------------------------------------------------------------------------ |
| `pnpm dev:web:mock`   | Aplicación con mocks MSW, sin backend                                                                                     |
| `pnpm test`           | Pruebas de la aplicación con cobertura                                                                                    |
| `pnpm test:spa`       | Pruebas del spa-server que corren en Windows                                                                              |
| `pnpm test:e2e:spa`   | E2E del binario del spa-server, compilado con cobertura (`coverage.out`). Necesita Linux (WSL); en Windows lo cubre la CI |
| `pnpm test:e2e:web`   | E2E de la aplicación en Chromium (Playwright)                                                                             |
| `pnpm check:coverage` | Valida `coverage.out` contra las fuentes de Sonar                                                                         |

Con Docker, `docker compose up --build` levanta la imagen de producción en `127.0.0.1:<WEB_PORT>`. Antes hay que copiar `.env.example` a `.env` y completar `WEB_PORT` y `BACKEND_URL`.

## Pendientes

- Número de servicio N para el puerto `51N0` en `.env.example` y `docker-compose.yaml`, y la URL del gateway (`BACKEND_URL`).
- Proyecto en SonarCloud, secrets del repositorio y protección de `main`.
- Contratos de los servicios que compone en `contracts/externos/`.

El estado al día está en [docs/continuidad.md](docs/continuidad.md).
