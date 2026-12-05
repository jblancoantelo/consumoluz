# Consumo Luz

[![CI](https://github.com/jblancoantelo/consumoluz/actions/workflows/ci.yml/badge.svg)](https://github.com/jblancoantelo/consumoluz/actions/workflows/ci.yml)

Aplicación web local-first (PWA) para importar los exports de consumo eléctrico de UFD (https://areaprivada.ufd.es), analizarlos y comparar el **cálculo real** (detalle horario) con el **cálculo totalizado** (totales diarios de semana o mes).

Todo se ejecuta en el navegador: los Excel no se suben a ningún servidor y los datos se guardan en IndexedDB.

Consulta el [CHANGELOG.md](CHANGELOG.md) para ver la evolución del proyecto.

**En línea:** https://jblancoantelo.github.io/consumoluz/ — se puede instalar como aplicación; los datos siguen guardándose solo en tu navegador.

## Funcionalidad

- **Importación** de `.xlsx` sueltos o de un `.zip` con varios ficheros.
  - Detección por contenido de día, semana, mes o rango horario.
  - El nombre del fichero se usa solo como comprobación secundaria: si no coincide, se avisa pero no se bloquea.
  - Soporta coma decimal, `"Sin dato"`, días/semanas/meses parciales y varios CUPS.
  - Detecta duplicados por hash de fichero y por contenido (por ejemplo, los ficheros de mes repetidos).
- **Conservación de fuentes**: se guardan todas las observaciones originales. Los días se construyen al vuelo combinando detalle horario, total diario estimado, total de semana y total de mes.
- **Comparativa real vs totalizado**:
  - Columnas separadas para real, estimado y totalizado, con selector de columnas.
  - Tolerancia configurable: `max(0.05 kWh, 1 %)` por defecto.
  - Solo se comparan días con ambos cálculos; el totalizado del periodo completo se muestra aparte.
  - Conflictos entre mes y semana marcados como `Conflicto de totalizados`, usando el mes como referencia.
- **Vistas**:
  - Resumen con KPIs, evolución reciente, calidad de datos y avisos.
  - Evolución diaria con zoom, media móvil y diferencia real − totalizado.
  - Perfil horario con barras, mapa de calor día × hora y boxplot.
  - Días de la semana con comparación fin de semana vs laborables y mapa de calor.
  - Calendario diario y horario; clic en un día para ver su detalle.
  - Reparto P1/P2/P3, histograma, boxplot mensual y dispersión real vs totalizado.
  - Comparativa por mes/semana y detalle diario.
  - Avisos configurables, con silenciado temporal.
  - Gestión de importaciones, calidad, huecos y copias de seguridad.
  - Configuración de tarifa, tolerancias, tema y series visibles.
- **Avisos** (solo dentro de la app, sin notificaciones del navegador): tendencias, umbrales, picos, hora punta, día de la semana, fin de semana, comparación de periodos, consumo nocturno, porcentaje estimado, huecos, rachas, desajustes real/totalizado y conflictos de fuentes.
- **Coste estimado** con precios P1/P2/P3, término fijo diario e impuestos.
- **Exportación/importación**:
  - JSON completo (importaciones, observaciones, ajustes, reglas y silencios).
  - CSV diario con `;` y coma decimal, listo para Excel en español.
  - Al restaurar un JSON se puede **fusionar** o **reemplazar**.
- **PWA** instalable y con shell offline.
- **Versión y actualizaciones**: en Configuración se muestra la versión instalada y su fecha de compilación, se puede buscar una versión nueva y descargarla con un botón. Cuando el service worker detecta una compilación nueva aparece un aviso; nada se recarga hasta que el usuario lo decide.

## Puesta en marcha

Requisitos: Node.js 20 o superior.

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`.

### Abrir con doble clic (sin usar la terminal)

Ejecuta **`abrir-app.cmd`** (doble clic). Si es la primera vez, compila la app y después la abre en tu navegador en `http://localhost:4173`. Mantén la ventana negra abierta mientras la uses; al cerrarla se detiene el servidor.

> **No se puede abrir `dist/index.html` con doble clic.** Los navegadores bloquean los módulos y hojas de estilo servidos desde `file://` por CORS, y en ese origen tampoco está disponible IndexedDB, que es donde se guardan los datos. La app necesita un servidor local (el que lanza `abrir-app.cmd`).

Para generar la versión de producción:

```bash
npm run build
npm run preview
```

## Scripts

| Script | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con HMR. |
| `npm run build` | Comprueba TypeScript y genera `dist/`. |
| `npm run preview` | Sirve la build de producción. |
| `npm test` | Tests con Vitest. |
| `npm run verify:exports` | Lee los exports reales de `E:\Temp\VS\exports\luz` y muestra un resumen de detección, cobertura, duplicados, conflictos y desviaciones. |
| `npm run bump [patch\|minor\|major]` | Sube la versión en `package.json` y `package-lock.json` (por defecto `patch`). |
| `abrir-app.cmd` | Doble clic: compila si hace falta y sirve la app en `http://localhost:4173`. |

## Estructura

```
src/
  components/        UI base, layout, gráficas y tabla comparativa
  db/                Dexie/IndexedDB
  features/import/   Diálogo de importación
  hooks/             Datos vivos y filtros
  lib/
    alerts/          Motor de reglas de aviso
    analytics/       Días, periodos, agregados, huecos, coste
    parsers/         Lectura de Excel/ZIP y normalización
    backup.ts        JSON/CSV y validación con Zod
    charts.ts        Tema y utilidades de ECharts
  pages/             Vistas de la aplicación
  pwa/               Registro del service worker y comprobación de versiones
  store/             Zustand (ajustes, filtros, reglas, silencios)
scripts/
  bump-version.mjs   Sube la versión en package.json y package-lock.json
  verify-exports.ts  Verificación de solo lectura contra exports reales
```

## Modelo de datos

- `ImportRecord`: metadatos de cada fichero importado (hash, tipo, rango, filas, avisos).
- `Observation`: una lectura horaria o un total diario, con CUPS, fecha, hora, kWh, P1/P2/P3, método y tipo de fuente.
- `DayBucket`: consolidado de un día con `realDetail`, `realDaily`, `estimatedDaily`, `estimatedDetail`, `totalized`, comparación, estado y conflictos.
- Ajustes, reglas y silencios se guardan en `localStorage` mediante Zustand; importaciones y observaciones en IndexedDB.

## Privacidad

- Los ficheros se leen en el navegador.
- No hay backend ni analítica.
- El JSON de copia de seguridad contiene datos personales de consumo. Guárdalo en un lugar seguro.
- El repositorio ignora `exports/`, `*.xlsx` y `*.xls` para no subir exports reales.

## Licencia

Este proyecto se distribuye bajo la **GNU Affero General Public License v3.0,
solo versión 3 (`AGPL-3.0-only`)**. El texto completo está en
[`LICENSE`](LICENSE) y el aviso de copyright en [`NOTICE`](NOTICE).

```
Copyright (C) 2026 Juan Blanco Antelo

Este programa es software libre: puedes redistribuirlo y/o modificarlo
bajo los términos de la GNU Affero General Public License, versión 3.
Se distribuye SIN NINGUNA GARANTÍA.
```

En resumen:

- **Puedes** usar, copiar, modificar y vender el software, y cobrar por soporte
  o alojamiento.
- **Debes** entregar el código fuente completo —incluidas tus modificaciones— a
  quien lo use, también si lo ofreces como servicio web (cláusula 13).
- **Debes** mantener los avisos de copyright y de licencia.
- La licencia **no concede derechos de marca**: el nombre «Consumo Luz» y sus
  iconos no se pueden usar para identificar un fork.

Si quieres contribuir, lee [`CONTRIBUTING.md`](CONTRIBUTING.md): hay que aceptar
el [CLA v1.0](docs/legal/CLA.md). La estrategia legal completa (venta, doble
licencia y marca) está en [`docs/legal/`](docs/legal/README.md).

## Notas sobre los exports de UFD

- Los ficheros de día contienen 24 filas horarias con método `Real`.
- Los de semana y mes contienen totales diarios con método `Estimado`.
- La suma de las 24 lecturas horarias puede diferir del total diario en unas centésimas por redondeo; la tolerancia por defecto lo absorbe.
- Es habitual encontrar ficheros de mes con el mismo contenido pero nombre distinto. La app los marca como duplicados por contenido y avisa si el nombre no coincide con las fechas.
- Si un mes y una semana dan totales distintos para el mismo día, se conservan ambos y se usa el mes como referencia principal.

## Limitaciones

- No se descargan datos de UFD: hay que importar los Excel exportados manualmente.
- Las notificaciones son solo internas; no se usan notificaciones push del navegador.
- El coste es una estimación, no una factura.
- El CSV exporta la tabla diaria consolidada, no las observaciones horarias originales.
