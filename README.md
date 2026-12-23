# Consumo Luz

[![CI](https://github.com/jblancoantelo/consumoluz/actions/workflows/ci.yml/badge.svg)](https://github.com/jblancoantelo/consumoluz/actions/workflows/ci.yml)

Aplicación web local-first (PWA) para importar los exports de consumo eléctrico de UFD (https://areaprivada.ufd.es), analizarlos y comparar el **cálculo real** (detalle horario) con el **cálculo totalizado** (totales diarios de semana o mes).

Todo se ejecuta en el navegador: los Excel no se suben a ningún servidor y los datos se guardan en IndexedDB.

Consulta el [CHANGELOG.md](CHANGELOG.md) para ver la evolución del proyecto.

**En línea:** https://jblancoantelo.github.io/consumoluz/ — se puede instalar como aplicación; los datos siguen guardándose solo en tu navegador.

## Funcionalidad

- **Importación** de `.xlsx` sueltos o de un `.zip` con varios ficheros, buscándolos recursivamente en todas sus carpetas y ZIP anidados.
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
  - Comparativa por mes/semana y detalle diario agrupado por mes en secciones plegables.
  - Avisos configurables, con silenciado temporal.
  - Gestión de importaciones con filtros por año, mes y datos con errores, calidad, huecos y copias de seguridad.
  - Configuración de tarifa, tolerancias, tema y series visibles.
- **Avisos** (solo dentro de la app, sin notificaciones del navegador): tendencias, umbrales, picos, hora punta, día de la semana, fin de semana, comparación de periodos, consumo nocturno, porcentaje estimado, huecos, rachas, desajustes real/totalizado y conflictos de fuentes.
- **Coste estimado** con precios P1/P2/P3, término fijo diario e impuestos.
- **Exportación/importación**:
  - JSON completo (importaciones, observaciones, ajustes, reglas y silencios).
  - CSV diario con `;` y coma decimal, listo para Excel en español.
  - Al restaurar un JSON se puede **fusionar** o **reemplazar**.
- **PWA** instalable y con shell offline.
- **Versión y actualizaciones**: en Configuración se muestra la versión instalada y su fecha de compilación, se puede buscar una versión nueva y descargarla con un botón. Cuando el service worker detecta una compilación nueva aparece un aviso; nada se recarga hasta que el usuario lo decide.

## Capturas

Las imágenes usan datos simulados y se generan con la propia aplicación.

| Resumen | Evolución |
| --- | --- |
| ![Resumen](docs/screenshots/dashboard.png) | ![Evolución](docs/screenshots/evolution.png) |

| Perfil horario | Días de la semana |
| --- | --- |
| ![Perfil horario](docs/screenshots/hourly.png) | ![Días de la semana](docs/screenshots/weekday.png) |

| Calendario | Reparto |
| --- | --- |
| ![Calendario](docs/screenshots/calendar.png) | ![Reparto](docs/screenshots/breakdown.png) |

| Real vs totalizado | Avisos |
| --- | --- |
| ![Real vs totalizado](docs/screenshots/comparison.png) | ![Avisos](docs/screenshots/alerts.png) |

| Datos | Configuración |
| --- | --- |
| ![Datos](docs/screenshots/data.png) | ![Configuración](docs/screenshots/settings.png) |

## Puesta en marcha

Requisitos: Node.js 20 o superior.

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`.

### Abrir con doble clic (sin usar la terminal)

Ejecuta **`abrir-app.cmd`** (doble clic). Si es la primera vez, compila la app y después la abre en tu navegador en `http://localhost:4173`. Mantén la ventana negra abierta mientras la uses; al cerrarla se detiene el servidor.

> **No se puede abrir `dist/index.html` con doble clic:** la app necesita un servidor local, como el que lanza `abrir-app.cmd`.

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
licencia y marca) está en [`docs/legal/`](docs/legal/README.md). Los detalles
técnicos para desarrollar y colaborar están en [`AGENTS.md`](AGENTS.md).

## Limitaciones

- No se descargan datos de UFD: hay que importar los Excel exportados manualmente.
- Las notificaciones son solo internas; no se usan notificaciones push del navegador.
- El coste es una estimación, no una factura.
- El CSV exporta la tabla diaria consolidada, no las observaciones horarias originales.
