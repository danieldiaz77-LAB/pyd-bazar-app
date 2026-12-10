# Brechas entre el prototipo y los contratos de los grupos

Lo que el prototipo aprobado por el cliente necesita y los contratos de `contracts/externos/` no
traen. Mientras no estén, la app **no los inventa**: la pantalla hace solo lo que el contrato
permite. Cada fila es un pedido para quien coordina con ese grupo.

Estado al migrar login, Inicio, Catálogo y Nueva venta (contratos copiados el 03-12-2026).

| #   | Pantalla    | Falta                                                                     | Dónde debería estar                               | Efecto hoy en la app                                                                                                                |
| :-- | :---------- | :------------------------------------------------------------------------ | :------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Catálogo    | Precio de venta en Productos y EAN                                        | G3 (o G2 si lo guarda ella)                       | El precio sale de G2 y solo de lo que tiene stock; el resto dice «Sin precio»                                                       |
| 2   | Catálogo    | Formato de SKU: G3 genera `JDM-000001`, el cliente pidió `JDM00001` (PV9) | G3 / cliente                                      | Se muestra el SKU tal cual lo entrega G3                                                                                            |
| 3   | Catálogo    | Stock mínimo por producto                                                 | G8 o G3                                           | No hay alerta de stock bajo ni «Bajo mínimo»                                                                                        |
| 4   | Catálogo    | Subcategorías y color del departamento                                    | G3                                                | El color sale de una tabla local por código; las subcategorías no se muestran                                                       |
| 5   | Catálogo    | Stock por ubicación (tienda, bodega, tienda móvil) y traslados            | G8                                                | Solo se ve el stock total                                                                                                           |
| 6   | Nueva venta | Canal local o evento (RF-VEN-06) y precio de evento (PV1)                 | G9                                                | Se quitó el selector de canal                                                                                                       |
| 7   | Nueva venta | Pagos mixtos                                                              | G9 (`medio_pago` es uno solo)                     | Un solo medio de pago por venta                                                                                                     |
| 8   | Nueva venta | N° de voucher con débito o crédito (RF-VEN-04)                            | G9                                                | No se pide ni se guarda                                                                                                             |
| 9   | Nueva venta | Boleta o factura y RUT del cliente                                        | G9 / G1                                           | Se quitó el selector de documento                                                                                                   |
| 10  | Nueva venta | Ajustar el precio al vender (RF-VEN-08)                                   | G9 (el precio lo fija el servidor)                | Se quitó «Editar precio»                                                                                                            |
| 11  | Nueva venta | Vender con stock cero y motivo (RF-INV-08)                                | G2 solo lista lo que tiene stock; G9 responde 409 | No se puede agregar un producto sin stock                                                                                           |
| 12  | Inicio      | Meta diaria y costo diario del local                                      | `pyd-eventos` (nuestro)                           | Salen del estado local (gastos fijos, días y meta) hasta que `pyd-eventos` publique su contrato. Las ventas del día sí vienen de G9 |
| 13  | Inicio      | Aviso de stock bajo                                                       | ver 3                                             | Se sacó el aviso                                                                                                                    |
| 14  | Login       | No hay repo ni contrato de G6                                             | G6                                                | El login es local (usuarios `dueno` y `vendedor`) hasta que Daniel conecte el servicio de identidad                                 |
| 15  | Todas       | Rutas: G2 y G3 publican ambas `/api/categorias`; G8 usa `/api/v1/…`       | punto de entrada (Daniel)                         | Cada servicio tiene su URL base (`VITE_<SERVICIO>_URL`)                                                                             |

## Pantallas que todavía usan datos semilla en memoria

Ventas (lista), Detalle, Cambio, Devolución, Nuevo producto, Departamentos, Stock, Traslado,
Ajuste, Compras, Nueva compra, Evento, Gastos, Reportes, Usuarios e Importar. Se migran de a una;
las de compras y eventos pasan a ser microcomponentes de `pyd-compras` y `pyd-eventos`.
