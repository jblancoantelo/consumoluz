# Changelog

Todos los cambios relevantes de **Consumo Luz**. Hay una entrada por cada commit integrado en `main`, ordenadas de la más reciente a la más antigua.

Todas las entradas siguen este formato:

```md
## [YYYY-MM-DD] — Título descriptivo del cambio

| Cambio | Detalle |
|--------|---------|
| `ruta/fichero` | Qué se cambió y con qué detalle técnico |

### Añadido
- Lo nuevo que se incorpora (si aplica).

### Cambiado
- Lo que se modifica o reorganiza (si aplica).

### Corregido
- Lo que se arregla (si aplica).

### Por qué hacía falta
- El problema o la necesidad que motivó el cambio.

### Qué se hizo
- Qué se decidió, cómo se resolvió y qué se debe saber.

- Versión **x.y.z**.
```

Las secciones `Añadido`/`Cambiado`/`Corregido` son las de siempre (solo las que apliquen) y se mantienen junto a la tabla y a `Por qué hacía falta` y `Qué se hizo`.

## [2026-12-23] — Unifica todo el changelog con el formato de tabla, motivo y solución

| Cambio | Detalle |
|--------|---------|
| `CHANGELOG.md` | Todas las entradas antiguas se reescriben con título descriptivo, tabla `Cambio`/`Detalle`, secciones `Añadido`/`Cambiado`/`Corregido` (las que apliquen) y las secciones obligatorias `Por qué hacía falta` y `Qué se hizo`; la cabecera deja de indicar que las entradas antiguas conservan el formato anterior |
| `package.json`, `package-lock.json` | Versión 0.5.0 → 0.5.1 |

### Cambiado
- Todas las entradas del historial, desde la **0.1.0** hasta la **0.5.0**, usan ya el formato completo con tabla de ficheros, motivo y solución.
- El historial que se muestra en **Configuración** pasa a disponer de la misma información y estructura en todas las versiones.

### Por qué hacía falta
- Solo las entradas más recientes tenían la tabla de cambios y los apartados de motivo y solución; las anteriores se quedaban en el formato antiguo de listas.
- Al consultar el historial completo faltaba contexto homogéneo del porqué y del cómo de cada cambio.

### Qué se hizo
- Se reescribieron una a una las entradas antiguas con la información de cada commit, añadiendo título descriptivo, tabla de ficheros y secciones `Por qué hacía falta` y `Qué se hizo` sin perder su versión ni su fecha.
- Se actualizó la cabecera de `CHANGELOG.md` para documentar que el formato se aplica a todas las entradas.
- Verificado con `npm run build` y `npm test` (68 tests en verde).

- Versión **0.5.1**.

## [2026-12-23] — Reordena Configuración: versiones antes que privacidad

| Cambio | Detalle |
|--------|---------|
| `src/pages/SettingsPage.tsx` | El bloque «Versión y actualizaciones» se coloca antes del bloque «Privacidad y datos»; solo cambia el orden de renderizado de ambas tarjetas |
| `package.json`, `package-lock.json` | Versión 0.4.23 → 0.5.0 |

### Cambiado
- En **Configuración**, la tarjeta de versión y actualizaciones aparece justo debajo de «Series visibles», y la de privacidad y datos queda al final, antes del botón de restablecer ajustes.

### Por qué hacía falta
- La información de versión y actualizaciones es de uso más frecuente que el bloque informativo de privacidad, que ocupaba una posición más visible.

### Qué se hizo
- Se intercambian las dos tarjetas en `SettingsPage.tsx` sin modificar su contenido ni su comportamiento.
- Verificado con `npm run build` y `npm test` (68 tests en verde).

- Versión **0.5.0**.

## [2026-12-23] — Oculta la tabla de Cambio y Detalle en el historial de Configuración

| Cambio | Detalle |
|--------|---------|
| `src/pages/SettingsPage.tsx` | `ChangelogGroups` deja de renderizar la tabla de nivel de entrada (`entry.rows`, cabecera **Cambio**/**Detalle**) tanto en el desplegable del último cambio como en la modal de historial; se conservan las secciones con sus listas, párrafos y tablas internas |
| `package.json`, `package-lock.json` | Versión 0.4.22 → 0.4.23 |

### Cambiado
- El historial de cambios de **Configuración** ya no muestra la tabla técnica de ficheros y detalles de cada entrada; solo las secciones funcionales.

### Por qué hacía falta
- La tabla de **Cambio**/**Detalle** repetía rutas y detalles técnicos poco útiles para quien consulta la versión o el historial desde la app.

### Qué se hizo
- Se elimina el renderizado de `entry.rows` en `ChangelogGroups`, lo que afecta a la vez al bloque «Cambios de la versión» y a la modal del historial.
- El parser mantiene la lectura de tablas para no romper el formato del `CHANGELOG.md` ni su compatibilidad.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.23**.

## [2026-12-23] — Formato de changelog con motivo, tabla de cambios y parser ampliado

| Cambio | Detalle |
|--------|---------|
| `AGENTS.md` | La regla 5 documenta el formato de entrada nueva: título descriptivo, tabla de **Cambio** y **Detalle**, secciones `Añadido`/`Cambiado`/`Corregido` (las que apliquen), secciones obligatorias **Por qué hacía falta** y **Qué se hizo**, versión y verificación |
| `CONTRIBUTING.md` | La regla de versión y changelog remite a ese formato y a la cabecera de `CHANGELOG.md` |
| `CHANGELOG.md` | Cabecera con el formato para entradas nuevas; las antiguas conservan `Añadido`/`Cambiado`/`Corregido` |
| `src/lib/changelog.ts` | `parseChangelog()` admite tablas Markdown (filas de dos columnas) antes de la primera sección y dentro de cada `###`, párrafos por sección e ignora bloques de código; `changesForVersion()` combina también filas y párrafos al fusionar fechas de una misma versión |
| `src/pages/SettingsPage.tsx` | El historial de **Configuración** renderiza las tablas, los párrafos y las listas de cada sección con el Markdown inline de siempre |
| `src/lib/changelog.test.ts` | Test del formato nuevo (tabla + motivo + solución + bloque de código ignorado) y expectativas actualizadas al combinar versiones |
| `package.json`, `package-lock.json` | Versión 0.4.21 → 0.4.22 |

### Cambiado
- Las entradas de `CHANGELOG.md` pasan a llevar título descriptivo, tabla de ficheros y cambios y secciones **Por qué hacía falta** y **Qué se hizo**, manteniendo las secciones `Añadido`/`Cambiado`/`Corregido` de siempre.
- El historial de **Configuración** representa también las tablas y los párrafos del nuevo formato.

### Por qué hacía falta
- Las entradas antiguas solo indicaban qué se cambió, sin explicar por qué hacía falta ni qué decisión se tomó, así que al revisar el historial faltaba contexto del motivo del cambio.
- El formato de referencia separa la visión técnica (tabla de ficheros) de la funcional (por qué y qué se hizo).

### Qué se hizo
- Se documenta el nuevo formato en `AGENTS.md`, `CONTRIBUTING.md` y la cabecera de `CHANGELOG.md`.
- El parser del changelog admite tablas y párrafos para que la vista de Configuración muestre también esas secciones, y se añade un test de regresión.
- Verificado con `npm run build` y `npm test` (68 tests en verde).

- Versión **0.4.22**.

## [2026-12-23] — Filtros por año, mes y errores en las importaciones de Datos

| Cambio | Detalle |
|--------|---------|
| `src/features/import/importListFilters.ts` | Funciones puras para filtrar las importaciones por año, por mes y por presencia de errores |
| `src/features/import/importListFilters.test.ts` | Tests de los filtros de la lista de importaciones |
| `src/pages/DataPage.tsx` | Aplica los filtros a la tabla de importaciones, con botón para limpiar filtros, leyenda de que los KPIs no se filtran y estado vacío cuando no hay coincidencias |
| `README.md` | Recoge los nuevos filtros de la vista **Datos** |
| `package.json`, `package-lock.json` | Versión 0.4.20 → 0.4.21 |

### Añadido
- Filtros por **año**, **mes** y **datos con errores** en la tabla de importaciones de la vista **Datos**, con botón para limpiar filtros y estado vacío cuando no hay coincidencias.
- Leyenda en pequeño dentro del bloque de filtros que aclara que los KPIs superiores no se ven afectados y muestran siempre todos los datos.
- Funciones puras y tests de los filtros en `src/features/import/importListFilters.ts` y `src/features/import/importListFilters.test.ts`.

### Por qué hacía falta
- Con el historial de importaciones creciendo, localizar los ficheros de un año o mes concreto o revisar los que tuvieron errores obligaba a recorrer la tabla entera.

### Qué se hizo
- Se extrajo el filtrado a funciones puras con tests y se conectó a la página **Datos**, dejando claro que los indicadores superiores siguen reflejando el total general.
- Verificado con `npm run build` y `npm test` (67 tests en verde).

- Versión **0.4.21**.

## [2026-12-22] — Importación de ZIP con búsqueda recursiva de Excel

| Cambio | Detalle |
|--------|---------|
| `src/lib/parsers/zip.ts` | Recorre recursivamente las carpetas del ZIP y los ZIP anidados, y descarta basura de macOS (`.DS_Store`, `__MACOSX`), temporales (`~$…`) y archivos ocultos |
| `src/lib/parsers/zip.test.ts` | Tests de ZIP con subcarpetas, ZIP anidados y ficheros ignorados |
| `src/features/import/ImportDialog.tsx` | Usa el nuevo lector recursivo al analizar los `.zip` seleccionados |
| `README.md` | Documenta la búsqueda recursiva en los ZIP |
| `package.json`, `package-lock.json` | Versión 0.4.19 → 0.4.20 |

### Cambiado
- La importación de `.zip` busca los Excel recursivamente dentro de todas las carpetas y también dentro de ZIP anidados, ignorando basura de macOS (`.DS_Store`, `__MACOSX`), temporales (`~$…`) y ocultos.

### Por qué hacía falta
- Los ZIP exportados desde sistemas de archivos reales incluyen a menudo subcarpetas y metadatos que impedían detectar los Excel aunque estuvieran dentro.

### Qué se hizo
- Se hizo recursivo el lector de ZIP con filtros de ficheros ignorados, añadiendo pruebas unitarias para los casos habituales.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.20**.

## [2026-12-22] — Organiza los exports de UFD por año y mes

| Cambio | Detalle |
|--------|---------|
| `scripts/verify-exports.ts` | Recorre subcarpetas `AAAA/MM` dentro de `exports/luz/` al verificar los exports |
| `docs/exportacion-ufd.md` | Documenta la nueva estructura de carpetas `AAAA/MM` de los exports de UFD |
| `package.json`, `package-lock.json` | Versión 0.4.18 → 0.4.19 |

### Cambiado
- Los exports de UFD se organizan en subcarpetas `AAAA/MM` dentro de `exports/luz/` para facilitar su revisión; `scripts/verify-exports.ts` recorre ahora subcarpetas y `docs/exportacion-ufd.md` recoge la nueva estructura.

### Por qué hacía falta
- Acumular cientos de ficheros de varios años en una única carpeta hacía difícil revisar y mantener los exports de prueba.

### Qué se hizo
- Se organizaron los exports en carpetas por año y mes y se adaptó el script de verificación para encontrarlos igualmente.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.19**.

## [2026-12-21] — Amplía la documentación de la exportación de UFD hasta octubre de 2025

| Cambio | Detalle |
|--------|---------|
| `docs/exportacion-ufd.md` | Actualiza el estado de la exportación tras ampliar el rango hasta el 01/10/2025: 524 ficheros (15 meses, 64 semanas y 445 días, del 29/09/2025 al 19/12/2026), la corrección de 2026-12-19 y los pendientes de publicar |
| `package.json`, `package-lock.json` | Versión 0.4.17 → 0.4.18 |

### Cambiado
- `docs/exportacion-ufd.md` actualiza el estado de la exportación tras ampliar el rango hasta el 01/10/2025: **524 ficheros** de UFD (15 meses, 64 semanas y 445 días, del 29/09/2025 al 19/12/2026), la corrección de `2026-12-19` y los pendientes de publicar.

### Por qué hacía falta
- El documento reflejaba un conjunto anterior de exports y no permitía reproducir las pruebas con el rango completo actualizado.

### Qué se hizo
- Se actualizó el inventario de ficheros, el rango de fechas y los pendientes en la documentación de la exportación.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.18**.

## [2026-12-20] — Añade capturas de las vistas principales con datos simulados

| Cambio | Detalle |
|--------|---------|
| `README.md` | Nueva sección **Capturas** con pantallazos de las principales vistas |
| `docs/screenshots/*.png` | Capturas de Resumen, Evolución, Perfil horario, Días de la semana, Calendario, Reparto, Real vs totalizado, Avisos, Datos y Configuración generadas con datos simulados |
| `package.json`, `package-lock.json` | Versión 0.4.16 → 0.4.17 |

### Añadido
- Sección **Capturas** en `README.md` con pantallazos de las principales vistas (Resumen, Evolución, Perfil horario, Días de la semana, Calendario, Reparto, Real vs totalizado, Avisos, Datos y Configuración) generados con datos simulados en `docs/screenshots/`.

### Por qué hacía falta
- Quien llega al repositorio no podía ver cómo es la app sin descargarla y preparar datos de importación.

### Qué se hizo
- Se generaron capturas con datos simulados, sin datos reales, y se enlazaron desde el `README.md`.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.17**.

## [2026-12-20] — Documenta el estado final de la exportación de UFD

| Cambio | Detalle |
|--------|---------|
| `docs/exportacion-ufd.md` | Estado final de la exportación: 415 ficheros descargados (12 meses, 51 semanas y 352 días), correcciones de 2026-10-18 y 2026-02-18, 28 días estimados (10/02–09/03) y pendientes de publicar |
| `package.json`, `package-lock.json` | Versión 0.4.15 → 0.4.16 |

### Cambiado
- `docs/exportacion-ufd.md` recoge el estado final de la exportación: **415 ficheros** descargados de UFD (12 meses, 51 semanas y 352 días), las correcciones de `2026-10-18` y `2026-02-18`, los 28 días que UFD entrega como estimados (10/02–09/03) y los pendientes de publicar.

### Por qué hacía falta
- Faltaba dejar constancia del conjunto real de exports utilizados para validar la app y de sus incidencias conocidas.

### Qué se hizo
- Se completó `docs/exportacion-ufd.md` con el recuento definitivo, las correcciones y los pendientes.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.16**.

## [2026-12-20] — Versión 0.4.15 con entrada 0.4.14 para el commit anterior

| Cambio | Detalle |
|--------|---------|
| `CHANGELOG.md` | Se añade la entrada que faltaba para la versión 0.4.14 del commit `8bbf09a` y se documenta la versión 0.4.15 |
| `package.json`, `package-lock.json` | Versión 0.4.14 → 0.4.15 |

### Cambiado
- Cada commit a `main` tiene su propia versión publicada: se añade la entrada **0.4.14** que faltaba para el commit `8bbf09a` (la rama `main` está protegida y no admite reescribir el historial) y se sube la versión a **0.4.15**.

### Por qué hacía falta
- El commit `8bbf09a` modificó el changelog y las reglas pero no había dejado su propia versión publicada, y `main` no permite reescribir el historial para corregirlo.

### Qué se hizo
- En lugar de reescribir el commit, se documentó su entrada con la versión 0.4.14 y se publicó la versión 0.4.15 para este commit.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.15**.

## [2026-12-20] — Changelog por commit y regla de no acumulación en AGENTS

| Cambio | Detalle |
|--------|---------|
| `CHANGELOG.md` | Pasa a tener una entrada por cada commit integrado en `main`, con su propia versión |
| `AGENTS.md` | Recoge la regla de que cada commit a `main` (de cualquier tipo) lleva su entrada y su versión porque es lo que se publica al usuario |

### Cambiado
- `CHANGELOG.md` pasa a tener una entrada por cada commit integrado en `main`, con su propia versión, y `AGENTS.md` recoge la regla de que el changelog no se acumula: cada commit a `main` (de cualquier tipo) lleva su entrada y su versión porque es lo que se publica al usuario.
- (Este commit corresponde a la versión **0.4.14**; su entrada se completó en el commit siguiente.)

### Por qué hacía falta
- Agrupar varios commits en una misma entrada o versión dificultaba saber qué cambio correspondía a cada versión publicada.

### Qué se hizo
- Se estableció una entrada y una versión por commit en `AGENTS.md` y se ajustó el `CHANGELOG.md` a esa regla.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.14**.

## [2026-12-20] — Documenta la exportación de los consumos de UFD

| Cambio | Detalle |
|--------|---------|
| `docs/exportacion-ufd.md` | Guía de la exportación de los consumos de UFD y estado del conjunto de ficheros |

### Añadido
- Documentación de la exportación de consumos de UFD en `docs/exportacion-ufd.md`.

### Por qué hacía falta
- No había documentado cómo obtener los exports de UFD ni qué conjunto de ficheros se usaba para verificar la app.

### Qué se hizo
- Se creó `docs/exportacion-ufd.md` con el proceso de exportación y el estado de los ficheros.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.13**.

## [2026-12-19] — Plegar por defecto la información de origen de ficheros en la importación

| Cambio | Detalle |
|--------|---------|
| `src/features/import/ImportDialog.tsx` | El bloque «De dónde sacar los ficheros» aparece plegado por defecto y se despliega al pulsar el título |
| `package.json`, `package-lock.json` | Versión 0.4.11 → 0.4.12 |

### Cambiado
- En la modal **Importar consumos**, la información de **De dónde sacar los ficheros** (instrucciones, formatos admitidos y columnas necesarias) aparece plegada por defecto y se despliega al pulsar el título.

### Por qué hacía falta
- Las instrucciones ocupaban espacio permanente en la modal y empujaban hacia abajo la lista de ficheros que se va a importar.

### Qué se hizo
- Se convirtió la ayuda en un bloque plegable cerrado por defecto, accesible con un clic en el título.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.12**.

## [2026-12-19] — Porcentaje y avance por fichero al importar consumos

| Cambio | Detalle |
|--------|---------|
| `src/features/import/ImportDialog.tsx` | La lista de **Se importarán** marca cada fichero como pendiente, **Importando** o **Importado** y se repinta entre ficheros; el panel de progreso muestra porcentaje, contador **X de X** y nombre del fichero en curso |
| `src/features/import/progress.ts`, `src/features/import/progress.test.ts` | Cálculo del progreso por fichero y tests |
| `package.json`, `package-lock.json` | Versión 0.4.10 → 0.4.11 |

### Añadido
- Durante la importación, la lista de **Se importarán** marca cada fichero como pendiente, **Importando** o **Importado**, y se repinta entre fichero y fichero aunque sean muchos. El panel de progreso muestra el porcentaje, el contador **X de X** y el nombre del fichero que se está procesando.

### Por qué hacía falta
- Con muchos ficheros, la barra de progreso no indicaba qué fichero concreto se estaba procesando ni en qué estado estaba cada uno.

### Qué se hizo
- Se modeló el progreso por fichero en funciones puras con tests y se mostró el estado individual y el fichero actual en la modal.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.11**.

## [2026-12-19] — Enlace al repositorio en Configuración

| Cambio | Detalle |
|--------|---------|
| `src/pages/SettingsPage.tsx` | Enlace al repositorio (`github.com/jblancoantelo/consumoluz`, AGPL-3.0-only) en el apartado **Privacidad y datos** |
| `package.json`, `package-lock.json` | Versión 0.4.9 → 0.4.10 |

### Añadido
- En **Configuración**, apartado **Privacidad y datos**, enlace al repositorio del código fuente (`github.com/jblancoantelo/consumoluz`, AGPL-3.0-only) para poder auditarlo.

### Por qué hacía falta
- La AGPL exige facilitar el código fuente de la aplicación y era útil tenerlo a mano desde la propia interfaz.

### Qué se hizo
- Se añadió el enlace al repositorio en el bloque de privacidad y datos de Configuración.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.10**.

## [2026-12-19] — Indicador de progreso al analizar e importar ficheros

| Cambio | Detalle |
|--------|---------|
| `src/features/import/ImportDialog.tsx` | Indicador de progreso con porcentaje, contador **X de X** y barra de progreso al analizar los ficheros seleccionados y al importarlos |

### Añadido
- Indicador de progreso con porcentaje y contador **X de X** al analizar los ficheros seleccionados y al importarlos, con barra de progreso.

### Por qué hacía falta
- Al seleccionar muchos ficheros, la modal parecía congelada mientras los analizaba o importaba, sin feedback de avance.

### Qué se hizo
- Se añadió el estado de progreso y su barra en la modal de importación para las fases de análisis e importación.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.9**.

## [2026-12-19] — La modal de importar solo se cierra con la X o Cancelar

| Cambio | Detalle |
|--------|---------|
| `src/components/ui.tsx` | La modal base permite desactivar el cierre al pulsar fuera y con Escape |
| `src/features/import/ImportDialog.tsx` | Usa modal sin cierre accidental; solo se cierra con la **X**, **Cancelar** o tras completar la importación |
| `package.json`, `package-lock.json` | Versión 0.4.7 → 0.4.8 |

### Corregido
- La modal **Importar consumos** ya no se cierra al pulsar fuera de ella ni con la tecla Escape; solo se cierra con la **X**, con **Cancelar** o tras completar la importación, para no perder por accidente la lista de ficheros analizados.

### Por qué hacía falta
- Un clic accidental fuera de la modal o pulsar Escape descartaba el análisis de los ficheros y obligaba a repetir todo el proceso.

### Qué se hizo
- Se parametrizó la modal base para impedir ambos cierres y se aplicó en la modal de importación.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.8**.

## [2026-12-19] — En móvil prioriza la lista de ficheros al importar

| Cambio | Detalle |
|--------|---------|
| `src/features/import/ImportDialog.tsx` | Tras analizar los ficheros, en móvil se pliegan la zona de subida y las instrucciones y se ofrece el botón **Añadir más ficheros o ver instrucciones**; en escritorio no cambia |
| `package.json`, `package-lock.json` | Versión 0.4.6 → 0.4.7 |

### Cambiado
- En móvil, tras analizar los ficheros, la modal **Importar consumos** pliega automáticamente la zona de subida y las instrucciones para dar prioridad a la lista de **Se importarán** y **Con problemas**; se puede volver a desplegar con el botón **Añadir más ficheros o ver instrucciones**. En escritorio se mantiene igual.

### Por qué hacía falta
- En pantallas pequeñas la zona de subida y las instrucciones ocupaban la mayor parte de la modal y costaba ver los ficheros detectados.

### Qué se hizo
- Se plegó automáticamente esa zona en móvil tras el análisis, con un botón para volver a mostrarla, manteniendo sin cambios la experiencia de escritorio.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.7**.

## [2026-12-19] — Enlace a UFD e instrucciones de formatos en la importación

| Cambio | Detalle |
|--------|---------|
| `src/features/import/ImportDialog.tsx` | Enlace al área privada de UFD e instrucciones de los formatos admitidos (**Día**, **Semana**, **Mes** y **Rango horario**) en `.xlsx` o `.zip` |
| `package.json`, `package-lock.json` | Versión 0.4.5 → 0.4.6 |

### Añadido
- En la zona de importación, enlace al **área privada de UFD** (`https://areaprivada.ufd.es`) e instrucciones de dónde sacar los exports y qué formatos se admiten: **Día** (horario, método Real), **Semana** y **Mes** (totales diarios, método Estimado) y **Rango horario** (detalle horario de varios días), en `.xlsx` o `.zip`.

### Por qué hacía falta
- No era evidente desde la app dónde descargar los ficheros de UFD ni qué formatos y columnas eran válidos.

### Qué se hizo
- Se añadieron el enlace a UFD y las instrucciones de exportación y formatos admitidos dentro de la modal de importación.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.6**.

## [2026-12-19] — Filtros por tipo de problema y tipo detectado en la importación

| Cambio | Detalle |
|--------|---------|
| `src/features/import/filters.ts`, `src/features/import/filters.test.ts` | Funciones puras para filtrar ficheros con problemas por tipo de problema y por tipo de fichero detectado, con tests |
| `src/features/import/ImportDialog.tsx` | Filtros en la pestaña **Con problemas** con contador por opción y botón para limpiar filtros |
| `package.json`, `package-lock.json` | Versión 0.4.4 → 0.4.5 |

### Añadido
- En la pestaña **Con problemas** de la modal **Importar consumos**, filtros por tipo de problema (**Error** o **Ya importado**) y por tipo de fichero detectado (**Día**, **Semana**, **Mes** o **Rango horario**), con el contador de cada opción y un botón para limpiar los filtros.

### Por qué hacía falta
- Con muchos ficheros con problemas o duplicados, revisar la lista completa resultaba incómodo para localizar los de un tipo concreto.

### Qué se hizo
- Se extrajo el filtrado a funciones puras con pruebas y se añadieron los controles y contadores en la pestaña de problemas.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.5**.

## [2026-12-18] — Acepta la cabecera «Consumo kWh» de UFD y completa el día de cambio de hora

| Cambio | Detalle |
|--------|---------|
| `src/lib/parsers/parseSheet.ts` | Reconoce la cabecera **«Consumo kWh»** además de **«Consumo (kWh)»** y considera completo el día de cambio a horario de verano con 23 horas |
| `src/lib/parsers/parseSheet.test.ts` | Tests de la nueva cabecera y del día de 23 horas |
| `package.json`, `package-lock.json` | Versión 0.4.3 → 0.4.4 |

### Corregido
- La importación reconoce la cabecera **«Consumo kWh»** (sin paréntesis) que UFD incluye ahora en los Excel horarios, además de la anterior **«Consumo (kWh)»**. Antes esos ficheros fallaban con «No se reconoce la cabecera del Excel».
- El día de cambio a horario de verano (último domingo de marzo, con 23 horas horarias) se considera completo y ya no avisa de «Día incompleto: 23 de 24 horas».

### Por qué hacía falta
- Los nuevos exports de UFD traen una cabecera distinta que bloqueaba la importación de ficheros diarios.
- El día con 23 horas por el cambio de hora se marcaba erróneamente como incompleto.

### Qué se hizo
- Se amplió la detección de cabeceras y se ajustó la validación de horas para el día de cambio de hora, con tests de regresión.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.4**.

## [2026-12-17] — Changelog por versiones con formato Markdown y notas plegadas

| Cambio | Detalle |
|--------|---------|
| `src/lib/changelog.ts` | Nuevo parser del `CHANGELOG.md` que agrupa notas por versión e interpreta negritas, código y enlaces |
| `src/lib/changelog.test.ts` | Tests del parser y del formato inline |
| `src/pages/SettingsPage.tsx` | Muestra las notas agrupadas por versión con Markdown inline y los cambios de la versión actual plegados por defecto |
| `CHANGELOG.md` | Ajustes de formato para el nuevo parser |

### Cambiado
- El historial de cambios de **Configuración** agrupa las notas por versión e interpreta el formato de Markdown: muestra las negritas, el código y los enlaces en lugar de los asteriscos y las comillas invertidas.
- Los cambios de la versión actual en **Configuración** se muestran plegados por defecto para ahorrar espacio vertical.

### Por qué hacía falta
- El historial mostraba el texto Markdown en bruto y las notas de la versión actual ocupaban demasiado espacio.

### Qué se hizo
- Se creó un parser de changelog con tokens seguros de Markdown inline y se usó en Configuración con notas plegables.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.3**.

## [2026-12-16] — Filtro rápido de periodo en combo con fechas compactas

| Cambio | Detalle |
|--------|---------|
| `src/components/Layout.tsx` | Combo de filtro rápido de periodo (**Último mes**, **Último trimestre**, **Último semestre**, **Último año** y **Personalizado**) delante de los selectores de fecha, que van juntos sin etiquetas |
| `src/hooks/useData.ts`, `src/store/useAppStore.ts` | Cálculo del periodo rápido desde la fecha más reciente con datos y migración de filtros guardados |
| `src/pages/EvolutionPage.tsx` | Los presets de Evolución limpian el periodo rápido para no mezclarse |
| `package.json`, `package-lock.json` | Versión 0.4.1 → 0.4.2 |

### Añadido
- Filtro rápido de periodo con combo (**Último mes** por defecto, **Último trimestre**, **Último semestre**, **Último año** y **Personalizado**), calculado desde la fecha más reciente con datos y colocado delante de las fechas. Los dos selectores de fecha van juntos, sin las etiquetas «Desde» y «Hasta».

### Cambiado
- Los botones de preset de **Evolución** limpian el periodo rápido para no mezclarse con él; los filtros guardados de versiones anteriores se migran al nuevo formato.

### Por qué hacía falta
- Seleccionar periodos habituales exigía manejar dos fechas manualmente y las etiquetas ocupaban espacio en la cabecera.

### Qué se hizo
- Se añadió el combo de periodo rápido con cálculo relativo a los datos disponibles, se compactaron las fechas y se migraron los filtros persistidos.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.2**.

## [2026-12-16] — Muestra el changelog de la versión actual en Configuración

| Cambio | Detalle |
|--------|---------|
| `src/lib/changelog.ts`, `src/lib/changelog.test.ts` | Lectura de `CHANGELOG.md` y selección de los cambios de la versión instalada, con tests |
| `src/pages/SettingsPage.tsx` | Muestra los cambios de la versión actual junto a la versión instalada y un botón para abrir el historial completo |
| `package.json`, `package-lock.json` | Versión 0.4.0 → 0.4.1 |

### Añadido
- En **Configuración**, junto a la versión instalada se muestran los cambios de la versión actual, extraídos de `CHANGELOG.md`, y un botón para abrir el historial completo ordenado de más reciente a más antiguo.

### Por qué hacía falta
- Tras actualizar la app no había forma de ver en ella qué novedades traía la nueva versión.

### Qué se hizo
- Se importó el changelog en el bundle, se parseó para extraer los cambios por versión y se mostraron en Configuración con acceso al historial completo.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.1**.

## [2026-12-16] — Filtros rápidos de fecha y sin selector de CUPS en la cabecera

| Cambio | Detalle |
|--------|---------|
| `src/components/Layout.tsx` | Filtros rápidos de fecha (**Último mes**, **Último trimestre**, **Último semestre** y **Último año**) y botón de limpiar como icono de papelera; se quita el selector de **CUPS** |
| `src/hooks/useData.ts`, `src/lib/dates.ts`, `src/lib/dates.test.ts` | Cálculo y pruebas de los rangos rápidos |
| `src/store/useAppStore.ts` | Ajuste del estado de filtros sin selector de CUPS |
| `package.json`, `package-lock.json` | Versión 0.3.2 → 0.4.0 |

### Añadido
- Filtros rápidos de fecha en la barra de filtros: **Último mes**, **Último trimestre**, **Último semestre** y **Último año**, calculados desde la fecha más reciente con datos.

### Cambiado
- La barra de filtros ya no muestra el selector de **CUPS**; el rango de fechas y el modo de series siguen disponibles.
- El botón **Limpiar filtros** se muestra como icono de papelera para ocupar menos espacio.

### Por qué hacía falta
- La barra de filtros de la cabecera acumulaba controles y ocupaba demasiado espacio, especialmente en móvil.

### Qué se hizo
- Se sustituyeron los atajos por filtros rápidos con rango calculado desde los datos y se retiró el selector de CUPS para compactar la cabecera.
- Verificado con `npm run build` y `npm test`.

- Versión **0.4.0**.

## [2026-12-16] — Separa en pestañas los ficheros listos y con problemas al importar

| Cambio | Detalle |
|--------|---------|
| `src/features/import/ImportDialog.tsx` | Lista de ficheros detectados separada en pestañas **Se importarán** y **Con problemas**, cada una con contador; si no hay importables se abre directamente la de problemas |
| `package.json`, `package-lock.json` | Versión 0.3.1 → 0.3.2 |

### Añadido
- En la modal de **Importar consumos**, la lista de ficheros detectados se separa en dos pestañas con su contador: **Se importarán** (los que se cargarán al pulsar el botón) y **Con problemas** (duplicados ya importados y ficheros con error de lectura). Si no queda ningún fichero importable, se abre directamente la pestaña de problemas.

### Por qué hacía falta
- Mezclar ficheros válidos, duplicados y erróneos en una sola lista dificultaba distinguir rápidamente qué se iba a importar realmente.

### Qué se hizo
- Se separaron los ficheros en dos pestañas con contadores y selección automática de la pestaña de problemas cuando no hay nada que importar.
- Verificado con `npm run build` y `npm test`.

- Versión **0.3.2**.

## [2026-12-16] — Agrupa por mes las importaciones en Datos

| Cambio | Detalle |
|--------|---------|
| `src/pages/DataPage.tsx` | Lista de importaciones agrupada por mes del periodo del fichero en secciones plegables, cerradas por defecto, con totales y controles para desplegar o plegar todo |
| `src/components/ComparisonTable.tsx` | Reutilización de la sección plegable por mes |
| `src/lib/dates.ts`, `src/lib/dates.test.ts` | Agrupación por mes con tests |
| `package.json`, `package-lock.json` | Versión 0.3.0 → 0.3.1 |

### Añadido
- En **Datos**, la lista de importaciones se agrupa por mes del periodo del fichero en secciones plegables, plegadas por defecto, con el número de ficheros, filas, observaciones y avisos de cada mes. Se puede desplegar o plegar todo de una vez.

### Por qué hacía falta
- Con muchos ficheros importados, la lista plana de importaciones se hacía muy larga y difícil de recorrer.

### Qué se hizo
- Se agruparon las importaciones por mes con totales por sección y se reutilizó el patrón de secciones plegables con controles globales.
- Verificado con `npm run build` y `npm test`.

- Versión **0.3.1**.

## [2026-12-16] — Agrupa por mes el detalle diario en Real vs contabilizado

| Cambio | Detalle |
|--------|---------|
| `src/components/ComparisonTable.tsx` | Detalle diario agrupado por mes natural en secciones plegables, cerradas por defecto, con totales mensuales y controles para desplegar o plegar todo |
| `src/pages/ComparisonPage.tsx` | Usa las secciones mensuales en el detalle diario |
| `README.md` | Recoge la agrupación mensual |
| `package.json`, `package-lock.json` | Versión 0.2.5 → 0.3.0 |

### Añadido
- En **Real vs contabilizado**, el detalle diario se agrupa por mes natural en secciones plegables, plegadas por defecto, con el total de días, el real, el totalizado y la diferencia de cada mes. Se puede desplegar o plegar todo de una vez.

### Por qué hacía falta
- El detalle diario de periodos largos generaba una tabla muy extensa difícil de revisar por meses.

### Qué se hizo
- Se añadieron secciones plegables por mes con totales y botones globales de desplegar y plegar en el detalle diario.
- Verificado con `npm run build` y `npm test`.

- Versión **0.3.0**.

## [2026-12-16] — Reajusta las gráficas al rotar el móvil

| Cambio | Detalle |
|--------|---------|
| `src/components/EChart.tsx`, `src/components/ChartCard.tsx` | Las tarjetas dentro de rejillas no quedan bloqueadas por el ancho del canvas y se reintenta el redimensionado al estabilizarse el viewport móvil |
| `src/lib/chartResize.ts`, `src/lib/chartResize.test.ts` | Lógica de redimensionado y tests unitarios |
| `package.json`, `package-lock.json` | Versión 0.2.4 → 0.2.5 |

### Corregido
- Las gráficas vuelven a ajustarse al ancho disponible al rotar el móvil varias veces (horizontal → vertical → horizontal): se evita que las tarjetas dentro de rejillas queden bloqueadas por el ancho del canvas y se reintenta el redimensionado cuando el viewport móvil termina de estabilizarse, con pruebas unitarias.

### Por qué hacía falta
- Al rotar el dispositivo varias veces, algunas gráficas se quedaban con un ancho incorrecto y no se adaptaban al nuevo tamaño.

### Qué se hizo
- Se corrigió el cálculo de redimensionado de las gráficas en rejillas y se reintentó tras estabilizarse el viewport, con tests unitarios.
- Verificado con `npm run build` y `npm test`.

- Versión **0.2.5**.

## [2026-12-16] — Evita el parpadeo de los filtros al hacer scroll

| Cambio | Detalle |
|--------|---------|
| `src/hooks/useScrollDirection.ts` | Ignora el ajuste de posición del navegador durante la transición de colapso y re-sincroniza después |
| `src/hooks/useScrollDirection.test.ts` | Tests unitarios del comportamiento corregido |
| `package.json`, `package-lock.json` | Versión 0.2.3 → 0.2.4 |

### Corregido
- La barra de filtros ya no parpadea al bajar un poco: el ajuste de posición que hace el navegador al colapsar la cabecera se confundía con un scroll hacia arriba y provocaba un bucle. Ahora se ignora durante la transición y se re-sincroniza después, con pruebas unitarias.

### Por qué hacía falta
- Un pequeño desplazamiento hacia abajo hacía entrar en un bucle de mostrar/ocultar la barra de filtros.

### Qué se hizo
- Se detectó la transición de colapso de la cabecera para ignorar el evento de scroll asociado y re-sincronizar la dirección al terminar, con pruebas unitarias.
- Verificado con `npm run build` y `npm test`.

- Versión **0.2.4**.

## [2026-12-16] — Guía AGENTS.md y README sin detalles técnicos

| Cambio | Detalle |
|--------|---------|
| `AGENTS.md` | Guía para agentes de IA con stack, comandos, reglas y estructura del proyecto |
| `README.md` | Se retiran los detalles técnicos de implementación |

### Cambiado
- Guía `AGENTS.md` para agentes de IA y `README.md` sin detalles técnicos de implementación.

### Por qué hacía falta
- El `README.md` se centraba en detalles internos y faltaba una guía operativa para quien contribuye con agentes de IA.

### Qué se hizo
- Se creó `AGENTS.md` con las convenciones y reglas del repositorio y se simplificó el `README.md` para dejar en él la información de producto.
- Verificado con `npm run build` y `npm test`.

- Versión **0.2.3**.

## [2026-12-16] — Oculta los filtros al bajar y los muestra al subir

| Cambio | Detalle |
|--------|---------|
| `src/components/Layout.tsx` | Oculta la barra de filtros al hacer scroll hacia abajo y la muestra al subir; título y botones permanecen siempre visibles |
| `src/hooks/useScrollDirection.ts` | Hook para detectar la dirección del scroll |

### Añadido
- La barra de filtros de la cabecera se oculta al hacer scroll hacia abajo y vuelve a mostrarse al subir, para dejar más espacio al contenido. El título y los botones de la cabecera siguen siempre visibles.

### Por qué hacía falta
- En pantallas pequeñas la cabecera fija con filtros restaba mucho espacio vertical al contenido mientras se desplaza la página.

### Qué se hizo
- Se añadió la detección de dirección de scroll y se ocultó o mostró solo la barra de filtros, manteniendo los controles principales siempre accesibles.
- Verificado con `npm run build` y `npm test`.

- Versión **0.2.2**.

## [2026-12-05] — Enlace a UFD en el README

| Cambio | Detalle |
|--------|---------|
| `README.md` | Añade el enlace a UFD |

### Cambiado
- Enlace a UFD en `README.md`.

### Por qué hacía falta
- El README explicaba los exports de UFD sin enlazar a la fuente oficial para descargarlos.

### Qué se hizo
- Se añadió el enlace a UFD en la documentación del proyecto.
- Verificado con `npm run build` y `npm test`.

- Versión **0.2.1**.

## [2026-12-05] — Versionado y actualizaciones manuales

| Cambio | Detalle |
|--------|---------|
| `vite.config.ts`, `src/vite-env.d.ts` | Inyecta la versión de `package.json` y la fecha de compilación, y publica `version.json` en el build |
| `scripts/bump-version.mjs` | Script `npm run bump patch`, `minor` o `major` que actualiza `package.json` y `package-lock.json` conjuntamente |
| `src/pwa/version.ts`, `src/pwa/version.test.ts` | Utilidades de versión con pruebas unitarias |
| `src/pwa/update.ts` | Registro del service worker con actualización manual y aviso de nueva versión |
| `src/pages/SettingsPage.tsx`, `src/components/Layout.tsx`, `src/main.tsx` | Versión instalada, búsqueda y descarga de nueva versión en Configuración y banner de nueva compilación en la cabecera |
| `README.md`, `CONTRIBUTING.md` | Documentación del versionado y del proceso de publicación |
| `package.json`, `package-lock.json` | Versión 0.1.9 → 0.2.0 |

### Añadido
- **Versionado y actualizaciones**: la versión de `package.json` se inyecta en la app junto con la fecha de compilación, el build publica `version.json` y en **Configuración** se muestra la versión instalada, se busca una versión nueva y se descarga cuando el usuario quiere.
- Script `npm run bump [patch|minor|major]` (`scripts/bump-version.mjs`) que actualiza `package.json` y `package-lock.json` de forma conjunta.
- Utilidades de versión en `src/pwa/version.ts` y registro del service worker con comprobación manual en `src/pwa/update.ts`, con pruebas unitarias.
- Banner en la cabecera cuando hay una compilación nueva esperando, con el botón **Descargar la nueva versión**.

### Cambiado
- El service worker ya no se actualiza solo: queda en espera y la app avisa con un banner y desde **Configuración**, para no recargar mientras se está trabajando.

### Por qué hacía falta
- No había forma de saber qué versión estaba instalada ni de actualizar la PWA sin recargarla de forma automática, con el riesgo de perder el trabajo en curso.

### Qué se hizo
- Se inyectó la versión y la fecha en el build, se publicó `version.json` para detectar novedades y se pasó el service worker a modo aviso con confirmación del usuario.
- Verificado con `npm run build` y `npm test`.

- Versión **0.2.0**.

## [2026-12-04] — Actualiza las actions a sus últimas versiones

| Cambio | Detalle |
|--------|---------|
| `.github/workflows/ci.yml` | Usa las últimas versiones de las actions de GitHub |
| `.github/workflows/deploy-pages.yml` | Usa las últimas versiones de las actions de GitHub |

### Cambiado
- Los workflows de GitHub Actions usan las últimas versiones de las actions.

### Por qué hacía falta
- Los workflows usaban versiones anteriores de las actions y podían quedarse obsoletos o sin mejoras de seguridad.

### Qué se hizo
- Se actualizaron las versiones de las actions en los workflows de CI y despliegue.
- Verificado con `npm run build` y `npm test`.

- Versión **0.1.9**.

## [2026-12-04] — Integración continua en cada push y pull request

| Cambio | Detalle |
|--------|---------|
| `.github/workflows/ci.yml` | Instalación con `npm ci`, comprobación de tipos, compilación y todas las pruebas en cada push a `main` y en cada pull request, con caché de npm |
| `.github/workflows/deploy-pages.yml` | El despliegue espera a que el CI termine correctamente y publica ese mismo commit |
| `README.md` | Insignia del estado de CI y comprobaciones obligatorias para fusionar pull requests en `main` |

### Añadido
- Integración continua con GitHub Actions (`.github/workflows/ci.yml`): instalación reproducible con `npm ci`, comprobación de tipos, compilación y todas las pruebas en cada push a `main` y en cada pull request, con caché de npm.
- Insignia del estado de CI en el `README.md` y comprobaciones obligatorias para fusionar pull requests en `main`.

### Cambiado
- El despliegue en GitHub Pages ya no se lanza directamente con el push: espera a que la integración continua termine correctamente y publica ese mismo commit. Si las pruebas o la compilación fallan, el sitio conserva la última versión buena.

### Por qué hacía falta
- Un fallo en `main` podía publicarse directamente en GitHub Pages sin pasar antes por pruebas ni compilación.

### Qué se hizo
- Se creó el workflow de CI y se hizo depender el despliegue de su resultado correcto.
- Verificado con `npm run build` y `npm test`.

- Versión **0.1.8**.

## [2026-12-04] — Licencia AGPL-3.0-only y documentación legal

| Cambio | Detalle |
|--------|---------|
| `LICENSE`, `NOTICE` | Licencia declarada como **AGPL-3.0-only** y avisos con el titular y las licencias de terceros |
| `CONTRIBUTING.md`, `docs/legal/CLA.md`, `docs/legal/CLA-firmas.json`, `docs/legal/README.md`, `docs/legal/marca.md` | Guía de contribución, CLA v1.0, registro de firmas y guía de marca |
| `package.json` | Licencia declarada como **AGPL-3.0-only** |
| `src/**`, `vite.config.ts`, `scripts/verify-exports.ts` | Cabeceras SPDX en todos los ficheros de código |
| `src/components/Layout.tsx` | Enlace «Código fuente (AGPLv3)» en la barra lateral para cumplir la cláusula 13 de la AGPL |
| `README.md` | Nueva sección **Licencia** |

### Añadido
- Suite legal completa: licencia declarada como **AGPL-3.0-only** (`package.json`), `NOTICE` con el titular y las licencias de terceros, `CONTRIBUTING.md`, CLA v1.0 (`docs/legal/CLA.md`), registro de firmas y guía de marca.
- Cabeceras SPDX en todos los ficheros de `src/`, `vite.config.ts` y `scripts/verify-exports.ts`.
- Enlace «Código fuente (AGPLv3)» en la barra lateral para cumplir la cláusula 13 de la AGPL.
- Sección **Licencia** en el `README.md`.

### Por qué hacía falta
- El proyecto necesitaba una licencia y un marco legal claros que cumplieran la AGPL y regularan las contribuciones externas y el uso de la marca.

### Qué se hizo
- Se adoptó AGPL-3.0-only, se añadieron avisos y cabeceras SPDX, la documentación legal y el enlace al código fuente exigido por la licencia.
- Verificado con `npm run build` y `npm test`.

- Versión **0.1.7**.

## [2026-12-04] — Zoom por selección en las gráficas

| Cambio | Detalle |
|--------|---------|
| `src/components/EChart.tsx` | Herramienta de zoom por selección en gráficas con eje de fechas: se activa, se arrastra sobre el rango, se ajusta la vista y se desactiva al soltar; el botón de limpiar quita la selección |
| `src/lib/charts.ts` | Configuración compartida de la caja de herramientas con el zoom por selección |
| `src/pages/EvolutionPage.tsx`, `src/pages/HourlyPage.tsx`, `src/pages/WeekdayPage.tsx`, `src/pages/BreakdownPage.tsx`, `src/pages/ComparisonPage.tsx` | Gráficas con eje de fechas con la nueva herramienta de zoom |

### Añadido
- **Zoom por selección** en las gráficas con eje de fechas: el botón de selección de la caja de herramientas activa el modo, se arrastra sobre la zona que se quiere ampliar y la vista se ajusta a ese rango. La herramienta se desactiva sola al soltar, para que el ratón vuelva a mostrar los tooltips, y el botón de limpiar quita la selección.

### Por qué hacía falta
- El zoom por rueda y el control deslizante no permitían ampliar de forma precisa un intervalo concreto de fechas.

### Qué se hizo
- Se añadió la herramienta de zoom por selección en las gráficas con fechas, desactivándola automáticamente tras cada selección para no bloquear los tooltips.
- Verificado con `npm run build` y `npm test`.

- Versión **0.1.6**.

## [2026-12-04] — Analiza cada CUPS por separado al filtrar

| Cambio | Detalle |
|--------|---------|
| `src/hooks/useData.ts` | Aplica el filtro de CUPS a las observaciones antes de consolidar los días |
| `src/lib/analytics/index.ts` | Consolidación de días por CUPS sin mezclar suministros |
| `src/lib/analytics/analytics.test.ts` | Tests del filtrado por CUPS |

### Corregido
- El filtro por CUPS se aplica ahora a las observaciones antes de consolidar los días. Antes, si había varios suministros, un día podía quedar atribuido a un CUPS e incluir el consumo de los demás; ahora cada CUPS se analiza por separado y la opción **Todos** sigue sumando el conjunto.

### Por qué hacía falta
- Al filtrar por un CUPS concreto, un mismo día podía mezclar consumos de varios suministros y dar totales incorrectos.

### Qué se hizo
- Se movió el filtro de CUPS antes de la consolidación de días para que cada suministro se calcule aislado, manteniendo la suma conjunta en **Todos**, con pruebas unitarias.
- Verificado con `npm run build` y `npm test`.

- Versión **0.1.5**.

## [2026-12-04] — Changelog de la primera versión sin secciones de cambios

| Cambio | Detalle |
|--------|---------|
| `CHANGELOG.md` | Queda una única entrada de la primera versión, sin secciones de cambios |

### Cambiado
- `CHANGELOG.md` queda con una única entrada de la primera versión, sin secciones de cambios.

### Por qué hacía falta
- La entrada inicial incluía el detalle de la primera versión y se buscaba un changelog más escueto como punto de partida.

### Qué se hizo
- Se simplificó `CHANGELOG.md` dejando solo la entrada de la versión 0.1.0.
- Verificado con `npm run build` y `npm test`.

- Versión **0.1.4**.

## [2026-12-04] — Enlace a la app publicada en el README

| Cambio | Detalle |
|--------|---------|
| `README.md` | Incluye el enlace a la app publicada en GitHub Pages |

### Cambiado
- `README.md` incluye el enlace a la app publicada en GitHub Pages.

### Por qué hacía falta
- Quien abría el repositorio no encontraba en el README cómo acceder directamente a la aplicación publicada.

### Qué se hizo
- Se añadió al `README.md` el enlace a la app en GitHub Pages.
- Verificado con `npm run build` y `npm test`.

- Versión **0.1.3**.

## [2026-12-03] — Despliegue en GitHub Pages y changelog

| Cambio | Detalle |
|--------|---------|
| `.github/workflows/deploy-pages.yml` | Despliegue automático en GitHub Pages en cada push a `main` |
| `CHANGELOG.md` | Historial de cambios del proyecto |
| `vite.config.ts` | Base configurable con `VITE_BASE` (`/` en local y `/consumoluz/` en GitHub Pages) |
| `index.html`, `public/` | Manifiesto con `start_url` y `scope` relativos e iconos con rutas relativas |
| `README.md` | Documentación del despliegue |

### Añadido
- Despliegue automático en GitHub Pages con `.github/workflows/deploy-pages.yml` en cada push a `main`.
- `CHANGELOG.md` con el historial de cambios.

### Cambiado
- Base de Vite configurable con `VITE_BASE` (`/` en local y `/consumoluz/` en GitHub Pages), manifiesto con `start_url` y `scope` relativos e iconos del HTML con rutas relativas.

### Por qué hacía falta
- La app se ejecutaba solo en local y no tenía historial de versiones ni una forma sencilla de publicarla.

### Qué se hizo
- Se añadió el workflow de despliegue a GitHub Pages, la base configurable para funcionar en la subruta del repositorio y el primer `CHANGELOG.md`.
- Verificado con `npm run build` y `npm test`.

- Versión **0.1.2**.

## [2026-12-03] — App local-first para analizar consumos eléctricos de UFD

| Cambio | Detalle |
|--------|---------|
| `src/lib/parsers/*` | Lectura de `.xlsx` y `.zip`, detección del tipo de fichero por contenido, normalización de coma decimal, `"Sin dato"`, días/semanas/meses parciales y varios CUPS |
| `src/db/db.ts`, `src/types/index.ts` | Modelo de datos con `ImportRecord` y `Observation`, deduplicación por hash de fichero y de contenido y conservación de todas las observaciones originales |
| `src/lib/analytics/index.ts`, `src/hooks/useData.ts` | Consolidación al vuelo en `DayBucket` con `realDetail`, `realDaily`, `estimatedDaily`, `estimatedDetail` y `totalized`, comparativa real vs totalizado y conflicto de totalizados con el mes como referencia |
| `src/lib/alerts/engine.ts` | Motor de avisos con trece tipos de regla configurables |
| `src/lib/backup.ts` | Copia de seguridad JSON validada con Zod (fusionar o reemplazar) y exportación CSV con `;` y coma decimal |
| `src/pages/*` | Diez vistas: Resumen, Evolución, Perfil horario, Días de la semana, Calendario, Reparto, Real vs totalizado, Avisos, Datos y Configuración, con carga diferida |
| `src/components/*`, `src/lib/charts.ts` | Gráficas ECharts con zoom por rueda y control deslizante, pantalla completa y exportación a PNG |
| `src/store/useAppStore.ts` | Ajustes, filtros, reglas y silencios persistidos en `localStorage` con Zustand; importaciones y observaciones en IndexedDB con Dexie |
| `vite.config.ts`, `public/*` | PWA instalable con precache del shell, actualización automática y manifiesto en español |
| `abrir-app.cmd`, `scripts/verify-exports.ts`, `scripts/probe-excel.mjs` | Lanzador para compilar y abrir la app, verificación de solo lectura contra exports reales y volcado de primeras filas de un Excel |
| `README.md` | Funcionalidad, puesta en marcha, estructura, privacidad y notas sobre los exports de UFD |
| `package.json`, `package-lock.json` | Proyecto TypeScript + React 19 + Vite 8 + Tailwind 4 + ECharts 6 + Dexie 4 + Zustand 5 + Zod + read-excel-file + fflate + Vitest |

### Añadido
- Aplicación local-first para importar y analizar los exports de consumo eléctrico de UFD.
- Importación de ficheros `.xlsx` sueltos o de un `.zip` con varios ficheros, con detección del tipo (día, semana, mes o rango horario) **por el contenido**; el nombre del fichero solo se usa como comprobación secundaria y se avisa si no coincide con las fechas.
- Normalización de coma decimal, `"Sin dato"`, días, semanas y meses parciales y varios CUPS en un mismo conjunto de datos.
- Deduplicación por hash de fichero y por hash de contenido, que detecta los ficheros de mes repetidos y los días con el mismo contenido pero distinto nombre.
- Conservación de todas las observaciones originales; los días se consolidan al vuelo en `DayBucket` con `realDetail`, `realDaily`, `estimatedDaily`, `estimatedDetail` y `totalized`, sin descartar ninguna fuente.
- Comparativa **real vs totalizado** limitada a los días con ambos cálculos, con cobertura, días comparables, diferencia en kWh y porcentaje y tolerancia configurable `max(0.05 kWh, 1 %)`.
- Detección de conflicto entre el totalizado del mes y el de la semana: se conservan ambos, se marca `Conflicto de totalizados` y se usa el mes como referencia principal.
- Diez vistas: **Resumen**, **Evolución**, **Perfil horario**, **Días de la semana**, **Calendario**, **Reparto**, **Real vs totalizado**, **Avisos**, **Datos** y **Configuración**.
- Gráficas con Apache ECharts (barras, líneas, tartas, mapas de calor, boxplot y dispersión) con zoom por rueda y control deslizante, pantalla completa y exportación a PNG.
- Motor de avisos con trece tipos de regla: tendencia, pico, umbral, hora punta, día de la semana, fin de semana frente a laborables, comparación de periodos, peso nocturno, porcentaje estimado, huecos, rachas, desajuste real/totalizado y conflicto de fuentes, con ventana, umbral, severidad y horas de silenciado configurables.
- Estimación de coste con precios P1/P2/P3, término fijo diario e impuestos.
- Copia de seguridad completa en JSON validada con Zod, con restauración en modo **fusionar** o **reemplazar**, y exportación de la tabla diaria a CSV con `;` y coma decimal.
- Persistencia en IndexedDB con Dexie para importaciones y observaciones; ajustes, reglas y silencios en `localStorage` mediante Zustand.
- PWA instalable con precache del shell, actualización automática y manifiesto en español.
- Lectura de Excel con `read-excel-file`, sin dependencias con vulnerabilidades altas conocidas.
- Carga diferida de las diez vistas con `React.lazy` y `Suspense`; ECharts se agrupa en un chunk compartido y el principal ronda los 146 kB gzip.
- Lanzador `abrir-app.cmd` para compilar si hace falta y abrir la app en el navegador con doble clic.
- Scripts de apoyo `scripts/verify-exports.ts` (verificación de solo lectura contra los exports reales) y `scripts/probe-excel.mjs` (volcado de las primeras filas de un Excel).
- Pruebas con Vitest para el parser y la analítica (15 pruebas).
- `README.md` con funcionalidad, puesta en marcha, estructura, privacidad y notas sobre los exports de UFD.
- Textos de la interfaz con singular y plural correctos (`1 día` / `25 días`, `1 fichero importado` / `11 ficheros importados`).

### Por qué hacía falta
- No existía una herramienta que permitiera analizar los exports de consumo de UFD en el navegador, sin subir los datos a ningún servidor, comparando el detalle horario real con los totalizados de semana y mes.

### Qué se hizo
- Se creó la aplicación completa local-first con importación de Excel/ZIP, analítica de días y alertas, diez vistas, copia de seguridad, PWA y pruebas.
- Verificado con `npm run build` y `npm test` (15 pruebas).

- Versión **0.1.1**.

## [2026-11-28] — Primera versión

| Cambio | Detalle |
|--------|---------|
| `LICENSE` | Licencia AGPL-3.0-only |
| `README.md` | Descripción mínima del proyecto |

### Añadido
- Commit inicial del proyecto con la licencia AGPL-3.0-only y un `README.md` mínimo.

### Por qué hacía falta
- Había que iniciar el repositorio con la licencia decidida y una descripción básica del proyecto.

### Qué se hizo
- Se creó el commit inicial con `LICENSE` y `README.md`.
- Verificado con `npm run build` y `npm test`.

- Versión **0.1.0**.
