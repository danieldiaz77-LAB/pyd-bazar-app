# Contratos externos

Esta carpeta guardará **copias fijas** de los contratos OpenAPI de los servicios que compone pyd-bazar-app: los de los grupos de desarrollo, `pyd-compras` y `pyd-eventos`. Contra ellas se escriben los mocks de MSW (`apps/web/src/mocks/`) mientras esos servicios no estén disponibles.

Cada contrato se agrega en un PR propio, sin editarlo, desde un commit fijo del repositorio dueño y con su SHA-256, como en `contracts/externos/README.md` de pyd-compras y pyd-eventos. `.prettierignore` excluye esta carpeta para que nadie reformatee las copias.

| Archivo          | Servicio               | Repositorio de origen                 | Commit                                     | SHA-256                                                            |
| :--------------- | :--------------------- | :------------------------------------ | :----------------------------------------- | :----------------------------------------------------------------- |
| `productos.yaml` | G3 · Productos         | `PINGESO-EJECU/ejecu-productos`       | `534cd3933ace96daab35ea043b0db99c0de5ce15` | `90eee8ee036695ecca4a3f7de774b74c03dd586d5ea105b3dc889197b2ac36ee` |
| `catalogo.yaml`  | G2 · Catálogo          | `PINGESO-EJECU/ejecu-catalogo-grupo2` | `7d259083e164889b86c0cdd28db2e8bab1fcac65` | `d48107110b80120df26de6a28554b4dd4dfd5b16743a6c70d9b50b40bcb710a8` |
| `stock.yaml`     | G8 · Stock             | `PINGESO-EJECU/stock_pingeso`         | `6cda0e5eef0e7345c6ed6aa03208b3b6a1f49bfd` | `2556fbc20c3c9c388be83d35d9fef99eb81a00c66ad80c9f2e1e70554e0c1d77` |
| `ventas.yaml`    | G9 · Registro de venta | `PINGESO-EJECU/ejecu-registro-ventas` | `8b70a5c3ffc3981afb30462873d5572a56f2f4cd` | `576f340c05c4d47982252c2e59b509e5ed4998e444ffe442321d25226a540b2b` |

Todos salen de `contracts/openapi.yaml` del repositorio de origen en ese commit, sin editar. De acá se generan los tipos de `apps/web/src/api/*.d.ts` con `pnpm codegen`, y se escriben los mocks de MSW.
