# AGENTS.md — Consumo Luz

Guía para agentes de IA que trabajen en este repositorio. Lee este fichero antes de tocar código.

## Resumen del proyecto

**Consumo Luz** es una PWA **local-first** para importar los exports de consumo eléctrico de UFD (`.xlsx` o `.zip`), analizarlos y comparar el cálculo **real** (detalle horario) con el **totalizado** (totales diarios de semana/mes). Todo se ejecuta en el navegador: los ficheros no se suben a ningún servidor y los datos se guardan en IndexedDB.

- Licencia: **AGPL-3.0-only** (titular: Juan Blanco Antelo). No se aceptan licencias incompatibles.
- En línea: https://jblancoantelo.github.io/consumoluz/
- Idioma: documentación, interfaz, comentarios y commits **en español**; identificadores de código en inglés.

## Stack

- **TypeScript** + **React 19** (componentes funcionales y hooks) + **Vite 8**
- **Tailwind CSS 4** (`@tailwindcss/vite`)
- **ECharts 6** para gráficas
- **Dexie 4** (IndexedDB) para importaciones y observaciones
- **Zustand 5** con `persist` (localStorage) para ajustes, filtros, reglas y silencios
- **Zod** para validar copias de seguridad
- **read-excel-file** + **fflate** para leer Excel/ZIP
- **Vitest** para pruebas; **vite-plugin-pwa** para la PWA

## Comandos

| Comando | Uso |
| --- | --- |
| `npm install` | Instalar dependencias (Node.js 20+; CI usa Node 22). |
| `npm run dev` | Desarrollo con HMR en `http://localhost:5173`. |
| `npm run build` | `tsc --noEmit` + `vite build`. **Debe terminar en verde.** |
| `npm test` | Ejecutar Vitest una vez. **Debe terminar en verde.** |
| `npm run preview` | Servir la build de producción (`http://localhost:4173`). |
| `npm run verify:exports` | Solo lectura contra exports reales en `E:\Temp\VS\exports\luz` (no disponible en CI). |
| `npm run bump [patch\|minor\|major]` | Subir versión en `package.json` y `package-lock.json` conjuntamente. |

Antes de dar un cambio por terminado, ejecuta siempre `npm run build` y `npm test`.

## Reglas que no se pueden romper

1. **Privacidad:** los datos de consumo y los Excel **no salen del navegador**. Nada de backend, analítica, telemetría ni peticiones con datos del usuario.
2. **SPDX:** todo fichero nuevo de código lleva cabecera:
   ```ts
   // SPDX-License-Identifier: AGPL-3.0-only
   // Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz
   ```
3. **TypeScript estricto:** sin errores de tipos (`npm run build`).
4. **Tests:** una PR con tests rojos no se revisa. Añade o actualiza tests en `*.test.ts` junto al módulo afectado.
5. **Versión y changelog (no acumulativo):** cada commit que llegue a `main`, sea del tipo que sea (`feat`, `fix`, `docs`, `chore`, `ci`...), tiene **su propia entrada** en `CHANGELOG.md` (lo más reciente arriba) con su fecha (`YYYY-MM-DD`), un **título descriptivo** y su propia versión (`- Versión **x.y.z**.`). Las entradas nuevas siguen este formato:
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
   El título debe decir de un vistazo **qué** cambia (nada de «cambios varios»); la tabla enumera los ficheros tocados y su cambio concreto; las secciones **Añadido**, **Cambiado** o **Corregido** (solo las que apliquen) resumen el cambio funcional como hasta ahora; y **Por qué hacía falta** (el motivo, qué problema resolvía) y **Qué se hizo** (la decisión y la solución, en lenguaje comprensible) son obligatorias. Cuando aplique, indicar la verificación (`npm run build`, `npm test`, número de tests). No se acumulan varios commits en una misma entrada ni se reutiliza la versión de otro commit, y nunca se deja una versión sin su entrada. Ejecuta `npm run bump patch|minor|major` en cada commit (no edites `package.json`/`package-lock.json` a mano): `patch` si no es visible para el usuario, `minor`/`major` si lo es. Actualiza también `README.md` si aplica.
6. **Dependencias:** evita añadir librerías nuevas sin justificarlas.
7. **No rompas la PWA:** si cambias assets o el manifiesto, comprueba que el build genera el Service Worker y que la app funciona offline.
8. **Sin datos reales en el repo:** `.gitignore` ignora `exports/`, `*.xlsx` y `*.xls`. No subas exports reales ni JSON de copias de seguridad.

## Estructura

```
src/
  App.tsx             Router por estado (activeView) con React.lazy + Suspense
  components/         UI base, Layout, EChart, ChartCard, ComparisonTable
  db/db.ts            Dexie: tablas imports y observations (indexedDB "consumoluz")
  features/import/    ImportDialog (carga de .xlsx/.zip)
  hooks/useData.ts    Consulta viva (useLiveQuery) + filtros + agregados derivados
  hooks/useScrollDirection.ts
  lib/
    parsers/          readWorkbook, parseSheet, zip, index (detección y normalización)
    analytics/        day buckets, periodos, agregados, huecos, coste
    alerts/engine.ts  Motor de reglas de aviso
    backup.ts         JSON/CSV y validación con Zod
    charts.ts         Tema y utilidades de ECharts
    text.ts
  pages/              Una página por vista (Dashboard, Evolution, Hourly, Weekday,
                      Calendar, Breakdown, Comparison, Alerts, Data, Settings)
  pwa/                update.ts (registro SW, actualización manual), version.ts
  store/useAppStore.ts  Zustand persistido en localStorage ("consumoluz-ui")
  types/index.ts      Modelo de datos completo
scripts/
  bump-version.mjs    Sube versión en package.json + package-lock.json
  verify-exports.ts   Verificación de solo lectura contra exports reales
  probe-excel.mjs
docs/legal/           CLA, firmas, marca y estrategia legal
.github/workflows/    ci.yml (build + test) y deploy-pages.yml (solo tras CI verde en main)
```

## Modelo de datos y flujo

- **`ImportRecord`**: metadatos de cada fichero importado (hashes de fichero y contenido, tipo `day|week|month|hourly`, rango, conteos, avisos). Persiste en IndexedDB (`imports`).
- **`Observation`**: una lectura horaria (`granularity: 'hourly'`, `hour: 1..24`) o un total diario (`hour: null`), con `cups`, `date` (`YYYY-MM-DD`), `kwh`, `p1/p2/p3`, `method` (`real|estimated|unknown`), `sourceType` (`day|week|month`) y `key` de deduplicación. Persiste en IndexedDB (`observations`). Nunca se descartan observaciones originales.
- **`DayBucket`**: consolidado **al vuelo** (no persistido) en `buildDayBuckets` a partir de observaciones + imports + ajustes. Campos clave: `realDetail`, `realDaily`, `estimatedDaily`, `estimatedDetail`, `totalized`, `comparison`, `status`, conflictos. Estados: `ok`, `deviation`, `no-real`, `no-totalized`, `real-conflict`, `totalized-conflict`, `partial`, `empty`.
- **Ajustes, filtros, reglas y silencios**: `useAppStore` con `persist` en `localStorage`.
- **Backup JSON** (`JsonBackup`, `schemaVersion: 1`): validado con Zod; restaurar permite **fusionar** o **reemplazar**.
- **`useData()`** es el punto central de la UI: filtra observaciones por CUPS/rango **antes** de consolidar días (cada CUPS se analiza por separado; "Todos" suma el conjunto). No vuelvas a mover el filtro después de `buildDayBuckets`.

### Reglas de negocio de los exports de UFD

- Ficheros de **día**: 24 filas horarias, método `Real`.
- Ficheros de **semana** y **mes**: totales diarios, método `Estimado`.
- El tipo se detecta **por el contenido**; el nombre del fichero es solo comprobación secundaria (si no coincide se avisa, no se bloquea).
- La suma horaria puede diferir del total diario en centésimas por redondeo; la tolerancia por defecto `max(0.05 kWh, 1 %)` lo absorbe.
- Ficheros de mes repetidos con distinto nombre se detectan como duplicados por `contentHash`.
- Si mes y semana discrepan para un día, se conservan ambos, se marca `Conflicto de totalizados` y se usa el **mes** como referencia.
- Comparativa real vs totalizado: solo días con ambos cálculos; el totalizado del periodo completo se muestra aparte.

## Convenciones de código y UI

- Componentes funcionales y hooks; comentarios y textos de interfaz en **español**; nombres de variables, tipos y funciones en **inglés**.
- Una página nueva = componente en `src/pages/`, entrada en `VIEWS` de `src/App.tsx`, `ViewId` en `useAppStore.ts` y enlace en `Layout.tsx`.
- Las vistas se cargan con `lazy`; ECharts va en chunk compartido.
- Las gráficas usan `EChart`/`ChartCard` y utilidades de `lib/charts.ts`; los días sin dato se muestran como `—`, no como `0,00 kWh`.
- Commits descriptivos en español (sin "fix"/"update" a secas). Ramas cortas y un cambio por PR.

## PWA, versión y despliegue

- Versión inyectada con `__APP_VERSION__` y `__BUILD_TIME__` (definidos en `vite.config.ts`); el build emite `version.json` con `{ version, buildTime }` (no precacheado; se pide a la red para detectar actualizaciones).
- Service worker con `registerType: 'prompt'`: **nunca** se recarga la app automáticamente; el usuario decide desde el banner o Configuración.
- `VITE_BASE` controla la base (`/` en local, `/consumoluz/` en GitHub Pages). El manifiesto usa `start_url`/`scope` relativos.
- CI (`.github/workflows/ci.yml`) ejecuta `npm ci`, `npm run build` y `npm test` en push a `main` y PRs. El despliegue a Pages espera a que CI termine en verde.

## Licencia y contribuciones

- AGPL-3.0-only; ver `LICENSE` y `NOTICE`. El nombre «Consumo Luz» e iconos son marca del titular: no usar en forks.
- Contribuciones externas requieren aceptar el CLA v1.0 (`docs/legal/CLA.md`) añadiendo entrada en `docs/legal/CLA-firmas.json`.
- Vulnerabilidades: reporte privado al titular, no issue público.
