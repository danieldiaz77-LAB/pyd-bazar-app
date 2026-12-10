# Contratos externos

Esta carpeta guardará **copias fijas** de los contratos OpenAPI de los servicios que compone pyd-bazar-app: los de los grupos de desarrollo, `pyd-compras` y `pyd-eventos`. Contra ellas se escriben los mocks de MSW (`apps/web/src/mocks/`) mientras esos servicios no estén disponibles.

Por ahora está vacía. Cada contrato se agrega en un PR propio, sin editarlo, desde un commit fijo del repositorio dueño y con su SHA-256, como en `contracts/externos/README.md` de pyd-compras y pyd-eventos. `.prettierignore` excluye esta carpeta para que nadie reformatee las copias.
