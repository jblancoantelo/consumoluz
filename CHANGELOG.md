# Changelog

Todos los cambios relevantes de **Consumo Luz**. Hay una entrada por cada commit integrado en `main`, ordenadas de la más reciente a la más antigua.

Cada entrada nueva tiene un **título descriptivo** y sigue este formato:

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

Las secciones `Añadido`/`Cambiado`/`Corregido` son las de siempre (solo las que apliquen) y se mantienen junto a la tabla y a `Por qué hacía falta` y `Qué se hizo`. Las entradas antiguas conservan su formato.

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

### Añadido
- Filtros por **año**, **mes** y **datos con errores** en la tabla de importaciones de la vista **Datos**, con botón para limpiar filtros y estado vacío cuando no hay coincidencias.
- Leyenda en pequeño dentro del bloque de filtros que aclara que los KPIs superiores no se ven afectados y muestran siempre todos los datos.
- Funciones puras y tests de los filtros en `src/features/import/importListFilters.ts` y `src/features/import/importListFilters.test.ts`.
- Verificado con `npm run build` y `npm test` (67 tests en verde).
- Versión **0.4.21**.

## [2026-12-22] — importación de ZIP

### Cambiado
- La importación de `.zip` busca los Excel recursivamente dentro de todas las carpetas y también dentro de ZIP anidados, ignorando basura de macOS (`.DS_Store`, `__MACOSX`), temporales (`~$…`) y ocultos.
- Versión **0.4.20**.

## [2026-12-22]

### Cambiado
- Los exports de UFD se organizan en subcarpetas `AAAA/MM` dentro de `exports/luz/` para facilitar su revisión; `scripts/verify-exports.ts` recorre ahora subcarpetas y `docs/exportacion-ufd.md` recoge la nueva estructura.
- Versión **0.4.19**.

## [2026-12-21]

### Cambiado
- `docs/exportacion-ufd.md` actualiza el estado de la exportación tras ampliar el rango hasta el 01/10/2025: **524 ficheros** de UFD (15 meses, 64 semanas y 445 días, del 29/09/2025 al 19/12/2026), la corrección de `2026-12-19` y los pendientes de publicar.
- Versión **0.4.18**.

## [2026-12-20]

### Añadido
- Sección **Capturas** en `README.md` con pantallazos de las principales vistas (Resumen, Evolución, Perfil horario, Días de la semana, Calendario, Reparto, Real vs totalizado, Avisos, Datos y Configuración) generados con datos simulados en `docs/screenshots/`.
- Versión **0.4.17**.

## [2026-12-20]

### Cambiado
- `docs/exportacion-ufd.md` recoge el estado final de la exportación: **415 ficheros** descargados de UFD (12 meses, 51 semanas y 352 días), las correcciones de `2026-10-18` y `2026-02-18`, los 28 días que UFD entrega como estimados (10/02–09/03) y los pendientes de publicar.
- Versión **0.4.16**.

## [2026-12-20]

### Cambiado
- Cada commit a `main` tiene su propia versión publicada: se añade la entrada **0.4.14** que faltaba para el commit `8bbf09a` (la rama `main` está protegida y no admite reescribir el historial) y se sube la versión a **0.4.15**.
- Versión **0.4.15**.

## [2026-12-20] — 8bbf09a

### Cambiado
- `CHANGELOG.md` pasa a tener una entrada por cada commit integrado en `main`, con su propia versión, y `AGENTS.md` recoge la regla de que el changelog no se acumula: cada commit a `main` (de cualquier tipo) lleva su entrada y su versión porque es lo que se publica al usuario.
- Versión **0.4.14**.

## [2026-12-20] — 46b25af

### Cambiado
- Documentación de la exportación de consumos de UFD en `docs/exportacion-ufd.md`.
- Versión **0.4.13**.

## [2026-12-19] — 481c249

### Cambiado
- En la modal **Importar consumos**, la información de **De dónde sacar los ficheros** (instrucciones, formatos admitidos y columnas necesarias) aparece plegada por defecto y se despliega al pulsar el título.
- Versión **0.4.12**.

## [2026-12-19] — 893bd77

### Añadido
- Durante la importación, la lista de **Se importarán** marca cada fichero como pendiente, **Importando** o **Importado**, y se repinta entre fichero y fichero aunque sean muchos. El panel de progreso muestra el porcentaje, el contador **X de X** y el nombre del fichero que se está procesando.
- Versión **0.4.11**.

## [2026-12-19] — cb3819d

### Añadido
- En **Configuración**, apartado **Privacidad y datos**, enlace al repositorio del código fuente (`github.com/jblancoantelo/consumoluz`, AGPL-3.0-only) para poder auditarlo.
- Versión **0.4.10**.

## [2026-12-19] — fba00ea

### Añadido
- Indicador de progreso con porcentaje y contador **X de X** al analizar los ficheros seleccionados y al importarlos, con barra de progreso.
- Versión **0.4.9**.

## [2026-12-19] — 3f67b6b

### Corregido
- La modal **Importar consumos** ya no se cierra al pulsar fuera de ella ni con la tecla Escape; solo se cierra con la **X**, con **Cancelar** o tras completar la importación, para no perder por accidente la lista de ficheros analizados.
- Versión **0.4.8**.

## [2026-12-19] — 7fd1b23

### Cambiado
- En móvil, tras analizar los ficheros, la modal **Importar consumos** pliega automáticamente la zona de subida y las instrucciones para dar prioridad a la lista de **Se importarán** y **Con problemas**; se puede volver a desplegar con el botón **Añadir más ficheros o ver instrucciones**. En escritorio se mantiene igual.
- Versión **0.4.7**.

## [2026-12-19] — 11d4a7e

### Añadido
- En la zona de importación, enlace al **área privada de UFD** (`https://areaprivada.ufd.es`) e instrucciones de dónde sacar los exports y qué formatos se admiten: **Día** (horario, método Real), **Semana** y **Mes** (totales diarios, método Estimado) y **Rango horario** (detalle horario de varios días), en `.xlsx` o `.zip`.
- Versión **0.4.6**.

## [2026-12-19] — b94bf74

### Añadido
- En la pestaña **Con problemas** de la modal **Importar consumos**, filtros por tipo de problema (**Error** o **Ya importado**) y por tipo de fichero detectado (**Día**, **Semana**, **Mes** o **Rango horario**), con el contador de cada opción y un botón para limpiar los filtros.
- Versión **0.4.5**.

## [2026-12-18] — f623a7f

### Corregido
- La importación reconoce la cabecera **«Consumo kWh»** (sin paréntesis) que UFD incluye ahora en los Excel horarios, además de la anterior **«Consumo (kWh)»**. Antes esos ficheros fallaban con «No se reconoce la cabecera del Excel».
- El día de cambio a horario de verano (último domingo de marzo, con 23 horas horarias) se considera completo y ya no avisa de «Día incompleto: 23 de 24 horas».
- Versión **0.4.4**.

## [2026-12-17] — 0333f90

### Cambiado
- El historial de cambios de **Configuración** agrupa las notas por versión e interpreta el formato de Markdown: muestra las negritas, el código y los enlaces en lugar de los asteriscos y las comillas invertidas.
- Los cambios de la versión actual en **Configuración** se muestran plegados por defecto para ahorrar espacio vertical.
- Versión **0.4.3**.

## [2026-12-16] — f2571dc

### Añadido
- Filtro rápido de periodo con combo (**Último mes** por defecto, **Último trimestre**, **Último semestre**, **Último año** y **Personalizado**), calculado desde la fecha más reciente con datos y colocado delante de las fechas. Los dos selectores de fecha van juntos, sin las etiquetas «Desde» y «Hasta».

### Cambiado
- Los botones de preset de **Evolución** limpian el periodo rápido para no mezclarse con él; los filtros guardados de versiones anteriores se migran al nuevo formato.
- Versión **0.4.2**.

## [2026-12-16] — 06b82bb

### Añadido
- En **Configuración**, junto a la versión instalada se muestran los cambios de la versión actual, extraídos de `CHANGELOG.md`, y un botón para abrir el historial completo ordenado de más reciente a más antiguo.
- Versión **0.4.1**.

## [2026-12-16] — 6b4aa7f

### Añadido
- Filtros rápidos de fecha en la barra de filtros: **Último mes**, **Último trimestre**, **Último semestre** y **Último año**, calculados desde la fecha más reciente con datos.

### Cambiado
- La barra de filtros ya no muestra el selector de **CUPS**; el rango de fechas y el modo de series siguen disponibles.
- El botón **Limpiar filtros** se muestra como icono de papelera para ocupar menos espacio.
- Versión **0.4.0**.

## [2026-12-16] — 24884b0

### Añadido
- En la modal de **Importar consumos**, la lista de ficheros detectados se separa en dos pestañas con su contador: **Se importarán** (los que se cargarán al pulsar el botón) y **Con problemas** (duplicados ya importados y ficheros con error de lectura). Si no queda ningún fichero importable, se abre directamente la pestaña de problemas.
- Versión **0.3.2**.

## [2026-12-16] — c679283

### Añadido
- En **Datos**, la lista de importaciones se agrupa por mes del periodo del fichero en secciones plegables, plegadas por defecto, con el número de ficheros, filas, observaciones y avisos de cada mes. Se puede desplegar o plegar todo de una vez.
- Versión **0.3.1**.

## [2026-12-16] — 13e8539

### Añadido
- En **Real vs contabilizado**, el detalle diario se agrupa por mes natural en secciones plegables, plegadas por defecto, con el total de días, el real, el totalizado y la diferencia de cada mes. Se puede desplegar o plegar todo de una vez.
- Versión **0.3.0**.

## [2026-12-16] — 9c54add

### Corregido
- Las gráficas vuelven a ajustarse al ancho disponible al rotar el móvil varias veces (horizontal → vertical → horizontal): se evita que las tarjetas dentro de rejillas queden bloqueadas por el ancho del canvas y se reintenta el redimensionado cuando el viewport móvil termina de estabilizarse, con pruebas unitarias.
- Versión **0.2.5**.

## [2026-12-16] — 5307c13

### Corregido
- La barra de filtros ya no parpadea al bajar un poco: el ajuste de posición que hace el navegador al colapsar la cabecera se confundía con un scroll hacia arriba y provocaba un bucle. Ahora se ignora durante la transición y se re-sincroniza después, con pruebas unitarias.
- Versión **0.2.4**.

## [2026-12-16] — d973b51

### Cambiado
- Guía `AGENTS.md` para agentes de IA y `README.md` sin detalles técnicos de implementación.
- Versión **0.2.3**.

## [2026-12-16] — aec2419

### Añadido
- La barra de filtros de la cabecera se oculta al hacer scroll hacia abajo y vuelve a mostrarse al subir, para dejar más espacio al contenido. El título y los botones de la cabecera siguen siempre visibles.
- Versión **0.2.2**.

## [2026-12-05] — 41c157a

### Cambiado
- Enlace a UFD en `README.md`.
- Versión **0.2.1**.

## [2026-12-05] — 97c43ac

### Añadido
- **Versionado y actualizaciones**: la versión de `package.json` se inyecta en la app junto con la fecha de compilación, el build publica `version.json` y en **Configuración** se muestra la versión instalada, se busca una versión nueva y se descarga cuando el usuario quiere.
- Script `npm run bump [patch|minor|major]` (`scripts/bump-version.mjs`) que actualiza `package.json` y `package-lock.json` de forma conjunta.
- Utilidades de versión en `src/pwa/version.ts` y registro del service worker con comprobación manual en `src/pwa/update.ts`, con pruebas unitarias.
- Banner en la cabecera cuando hay una compilación nueva esperando, con el botón **Descargar la nueva versión**.

### Cambiado
- El service worker ya no se actualiza solo: queda en espera y la app avisa con un banner y desde **Configuración**, para no recargar mientras se está trabajando.
- Versión **0.2.0**.

## [2026-12-04] — 5090067

### Cambiado
- Los workflows de GitHub Actions usan las últimas versiones de las actions.
- Versión **0.1.9**.

## [2026-12-04] — c277ba7

### Añadido
- Integración continua con GitHub Actions (`.github/workflows/ci.yml`): instalación reproducible con `npm ci`, comprobación de tipos, compilación y todas las pruebas en cada push a `main` y en cada pull request, con caché de npm.
- Insignia del estado de CI en el `README.md` y comprobaciones obligatorias para fusionar pull requests en `main`.

### Cambiado
- El despliegue en GitHub Pages ya no se lanza directamente con el push: espera a que la integración continua termine correctamente y publica ese mismo commit. Si las pruebas o la compilación fallan, el sitio conserva la última versión buena.
- Versión **0.1.8**.

## [2026-12-04] — c5b51ab

### Añadido
- Suite legal completa: licencia declarada como **AGPL-3.0-only** (`package.json`), `NOTICE` con el titular y las licencias de terceros, `CONTRIBUTING.md`, CLA v1.0 (`docs/legal/CLA.md`), registro de firmas y guía de marca.
- Cabeceras SPDX en todos los ficheros de `src/`, `vite.config.ts` y `scripts/verify-exports.ts`.
- Enlace «Código fuente (AGPLv3)» en la barra lateral para cumplir la cláusula 13 de la AGPL.
- Sección **Licencia** en el `README.md`.
- Versión **0.1.7**.

## [2026-12-04] — 4d4fe44

### Añadido
- **Zoom por selección** en las gráficas con eje de fechas: el botón de selección de la caja de herramientas activa el modo, se arrastra sobre la zona que se quiere ampliar y la vista se ajusta a ese rango. La herramienta se desactiva sola al soltar, para que el ratón vuelva a mostrar los tooltips, y el botón de limpiar quita la selección.
- Versión **0.1.6**.

## [2026-12-04] — e831a30

### Corregido
- El filtro por CUPS se aplica ahora a las observaciones antes de consolidar los días. Antes, si había varios suministros, un día podía quedar atribuido a un CUPS e incluir el consumo de los demás; ahora cada CUPS se analiza por separado y la opción **Todos** sigue sumando el conjunto.
- Versión **0.1.5**.

## [2026-12-03] — 4e07707

### Cambiado
- `CHANGELOG.md` queda con una única entrada de la primera versión, sin secciones de cambios.
- Versión **0.1.4**.

## [2026-12-03] — d80a2fb

### Cambiado
- `README.md` incluye el enlace a la app publicada en GitHub Pages.
- Versión **0.1.3**.

## [2026-12-03] — da7a640

### Añadido
- Despliegue automático en GitHub Pages con `.github/workflows/deploy-pages.yml` en cada push a `main`.
- `CHANGELOG.md` con el historial de cambios.

### Cambiado
- Base de Vite configurable con `VITE_BASE` (`/` en local y `/consumoluz/` en GitHub Pages), manifiesto con `start_url` y `scope` relativos e iconos del HTML con rutas relativas.
- Versión **0.1.2**.

## [2026-12-03] — b39bc70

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
- Versión **0.1.1**.

## [2026-11-28] — Primera versión (c4d1392)

### Añadido
- Commit inicial del proyecto con la licencia AGPL-3.0-only y un `README.md` mínimo.
- Versión **0.1.0**.
