# Bitácora de continuidad: pyd-bazar-app

`pyd-bazar-app` es el App Shell de PyD Bazar: la aplicación que usa el cliente. Compone los microcomponentes de los grupos de desarrollo, de `pyd-compras` y de `pyd-eventos`. No tiene backend propio.

## 2026-12-10: creación de pyd-bazar-app

- **Origen:** copia de `pyd-compras` en `origin/main` `d3744fc` (merge del PR #25, posterior a `7ae1737`), hecha con `git archive`: sin historial y sin `.git`, `node_modules`, `.tmp`, `.tools` ni nada ignorado. Después: `git init -b main`, `core.longpaths true`, exclusiones locales en `.git/info/exclude` y `origin` en `https://github.com/danieldiaz77-LAB/pyd-bazar-app.git`.
- **Nombre:** `pyd-compras` pasa a `pyd-bazar-app` en `package.json`, `apps/web/package.json` (`@pyd-bazar-app/web`), Compose, `sonar-project.properties` y `scripts/sonar.mjs` (`danieldiaz77-LAB_pyd-bazar-app`), y el módulo Go. El lockfile no cambia, porque pnpm identifica los proyectos por carpeta.

### Qué se quitó

- La API: `apps/api/cmd/api`, `cmd/openapi`, `internal/api`, `internal/config` (el spa-server no lo usa), `internal/repository`, `db/`, `sqlc.yaml`, `apps/api/Makefile`, `Dockerfile`, `Dockerfile.migrate` y los e2e de la API.
- El contrato propio: `contracts/openapi.yaml`, `apps/web/src/api/schema.d.ts` (solo venía de ese contrato) y el script `codegen` de `apps/web`.
- `docker-compose.integracion.yaml`, `scripts/contrato.mjs`, `scripts/mutacion.mjs`, `docs/modos-de-falla.md` y el `Makefile` raíz (sus 3 objetivos eran de sqlc, codegen y Goose).
- Los contratos de G3, G8 y G6 de `contracts/externos/`: la carpeta queda solo con un README.
- En Compose: `postgres`, `migrate`, `backend`, `mailpit` y el volumen. Queda `frontend`, con `BACKEND_URL` obligatorio (el gateway que enruta `/api`). `.env.example` queda con `WEB_PORT` y `BACKEND_URL`.

### Qué se movió

- `apps/spa-server/`: módulo propio `github.com/danieldiaz77-LAB/pyd-bazar-app/apps/spa-server` (`go 1.26.0`, `toolchain go1.26.11`, igual que pyd-compras). Usa solo la biblioteca estándar: `go mod tidy` lo deja sin `require` y sin `go.sum`. El código de `cmd/spa-server` e `internal/spa` no cambia, salvo la ruta de import.
- Pruebas en `apps/spa-server/e2e/`:
  - `spa_test.go` (`TestSPA`), sin tag: corre en Windows con `pnpm test:spa`, dentro de `pnpm verify` y en el pre-push.
  - `binario_test.go`, con tag `e2e`: las pruebas web del e2e de pyd-compras (`TestServidorWebReal`, `TestRechazosDeArranque`, `TestHealthchecksYConflictoDePuerto`, `TestBundleSinIndice` y `TestBundleConEnlaceExterno`), sin los casos de la API.
  - `pnpm test:e2e:spa` (`scripts/tareas.mjs e2e-spa`) usa el mismo mecanismo que pyd-compras: binario con `-cover`, `GOCOVERDIR`, `go test -tags=e2e -json`, sin omitidas, las 6 pruebas obligatorias y `covdata textfmt` a `coverage.out`. Necesita Linux.
- `apps/web/Dockerfile` compila el spa-server desde `apps/spa-server/`.
- `scripts/tareas.mjs` queda con `verify-go` (agrega `go vet -tags=e2e`), `test-spa`, `build-spa` y `e2e-spa`. `validar-cobertura.mjs` lee `apps/spa-server/go.mod`. En `lefthook.yml`, el pre-push corre `test:spa` en vez de `test:api`: solo pruebas que corren en Windows.

### Qué cambió del pipeline

- **calidad:** sin el servicio `postgres`, `test:mutation`, `codegen`/`check:generated`, `check:contract` ni el e2e de la API. Paso nuevo "E2E spa-server con cobertura instrumentada" (`pnpm test:e2e:spa && pnpm check:coverage`). Siguen `verify`, el e2e del navegador, `check:sonar`, Sonar, el quality gate y `upload-artifact`, con las mismas rutas.
- **seguridad:** `apps/spa-server` en vez de `apps/api` en `go mod verify` y govulncheck. `setup-go` usa `cache-dependency-path: apps/spa-server/go.mod` en los 2 jobs, porque no hay `go.sum`.
- **imagen:** construye solo `web:ci`, con Trivy web y Dockle web.
- Sin `OASDIFF_VERSION`. Los 3 jobs conservan su nombre, y las actions, sus versiones y SHA.
- **Dependabot:** sigue pausado. `gomod` apunta a `/apps/spa-server`; la entrada `docker` de `/apps/api` se quitó (la imagen sale de `apps/web/Dockerfile`, que tiene la suya). Quedan 4 entradas.
- `docs/versiones.md`: salen las filas de x/text, x/sync, Goose y Alpine de migrate; entran 4 filas por ser un App Shell sin API.

### Verificación (Windows, PowerShell 5.1, herramientas de `..\pyd-compras\.tools`)

| Comando                                                                                                                                             | Resultado                                                                                                                                       |
| :-------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install --frozen-lockfile` y `pnpm exec lefthook install`                                                                                     | exit 0; hooks `pre-commit` y `pre-push`                                                                                                         |
| `pnpm verify`                                                                                                                                       | exit 0: prettier, oxlint, arquitectura, tipos, Go (gofmt, mod verify, vet, vet con tag `e2e`, `TestSPA`), Vitest 2 archivos y 3 pruebas, builds |
| `pnpm test:spa`                                                                                                                                     | exit 0                                                                                                                                          |
| E2E del spa-server en un contenedor `golang:1.26.11-alpine3.23` temporal (`--rm`, solo `apps/spa-server` montado) con los mismos pasos de `e2e-spa` | 6 de 6 pruebas pasan, 0 omitidas; cobertura 95,6 % (`cmd/spa-server` 96,7 %, `internal/spa` 95,0 %)                                             |
| `pnpm check:coverage` sobre ese `coverage.out`                                                                                                      | exit 0: 86 de 90 sentencias, sin fuentes Go fuera del reporte                                                                                   |
| `docker build --pull -f apps/web/Dockerfile`                                                                                                        | exit 0; la imagen responde `/healthz` 200, la SPA 200, `/api` sin gateway 502 y `healthcheck` exit 0                                            |
| hadolint v2.15.1 (`--failure-threshold error`)                                                                                                      | exit 0; solo DL3066 (info) en `USER nonroot:nonroot`, igual que en pyd-compras                                                                  |
| gitleaks (`dir .`) y actionlint sobre `ci.yml`                                                                                                      | Sin hallazgos                                                                                                                                   |
| Búsqueda de términos prohibidos (repo completo)                                                                                                     | Sin resultados                                                                                                                                  |

### Qué falta

| Responsable | Pendiente                                                                                                       |
| :---------- | :-------------------------------------------------------------------------------------------------------------- |
| Daniel      | Crear el repositorio en GitHub, hacer el primer commit y el push                                                |
| Daniel      | Crear el proyecto `danieldiaz77-LAB_pyd-bazar-app` en SonarCloud y los secrets `SONAR_TOKEN` y `SONAR_HOST_URL` |
| Daniel      | Proteger `main` con el mismo ruleset de pyd-compras (checks `calidad`, `seguridad` e `imagen`)                  |
| Equipo      | Número de servicio N (`WEB_PORT`) y URL del gateway (`BACKEND_URL`)                                             |
| Equipo      | Contratos de los servicios que compone en `contracts/externos/` y sus mocks de MSW                              |

### Siguiente paso

1. Daniel hace el primer commit y el push, y revisa la CI (`calidad`, `seguridad` e `imagen`).
2. SonarCloud, secrets y protección de `main`.

## 2026-12-31: Go 1.26.12, Vite 8.1.7, react-router 8.5.1 y js-yaml 4.3.3

- **Rama:** `chore/go-1.26.12-vite-8.1.7`. **Base:** `origin/main` en `746e264`. **Responsable:** Daniel.
- **Motivo:** los mismos cambios del PR #26 de pyd-compras. Go 1.26.12 corrige fallas de seguridad en `mime`, `mime/multipart` y `net/http`; Vite 8.1.7 corrige GHSA-p4f5-76q4-ffq7 (CRITICAL).
- **react-router:** pasa de 8.3.0 a 8.5.1, la primera versión sin avisos altos ni críticos (la 8.5.0 todavía tiene GHSA-2rq8-3rm6-2w8f y GHSA-qhgm-jj2j-75wj). Solo está en el catalog: `apps/web` no la usa todavía, así que no aparece en el lockfile y `pnpm audit` no la revisa.
- **js-yaml:** override a 4.3.3 en `pnpm-workspace.yaml` por GHSA-2xrw-5p2q-h55j (HIGH, publicado el 30/12/2026). Llega por `openapi-typescript` > `@redocly/openapi-core`. No estaba en el PR #26 de pyd-compras.
- **Qué cambió:** toolchain de Go, `go-version` del CI (2 jobs), imagen `golang` de build de `apps/web/Dockerfile` (ahora `alpine3.24`), `scripts/entorno-local.ps1`, Vite y react-router en el catalog, el lockfile (el del PR #26 más el override de js-yaml), `docs/versiones.md`, la copia del DAS con versiones actualizadas y la guía de herramientas de Windows del README.
- **Sin cambios:** código del spa-server y del frontend, imagen final (distroless) y umbrales del pipeline.

### Verificación (Windows, PowerShell 5.1)

| Comando                                                                                   | Resultado                                                                                  |
| :---------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------- |
| SHA-256 de `go1.26.12.windows-amd64.zip` en el README                                     | Igual al publicado en go.dev                                                               |
| Digest de `golang:1.26.12-alpine3.24` en Docker Hub                                       | Igual al del Dockerfile                                                                    |
| `pnpm install --frozen-lockfile`                                                          | exit 0                                                                                     |
| `pnpm audit --audit-level high`                                                           | exit 0, sin vulnerabilidades conocidas. Antes del override daba exit 1 por `js-yaml` 4.3.2 |
| `pnpm audit` con react-router como dependencia, en una copia temporal con `js-yaml` 4.3.3 | 8.3.0: 3 altas; 8.5.0: 2 altas; 8.5.1 y 8.5.3: sin vulnerabilidades conocidas              |
| `actionlint .github/workflows/ci.yml`                                                     | exit 0                                                                                     |
| `pnpm verify`                                                                             | exit 0                                                                                     |
| Build de la imagen, Trivy y e2e del spa-server                                            | No ejecutados en local (Docker Desktop apagado; el e2e exige Linux). Los confirma la CI    |

### Siguiente paso

1. Daniel hace commit, push y el PR, y revisa la CI.
