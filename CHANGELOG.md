# Changelog

Todos los cambios relevantes de **Consumo Luz**. Las entradas están ordenadas por fecha, de la más reciente a la más antigua.

## [2026-12-03]

### Añadido
- Aplicación local-first completa para importar y analizar los exports de consumo eléctrico de UFD.
- Importación de ficheros `.xlsx` sueltos o de un `.zip` con varios ficheros, con detección del tipo (día, semana, mes o rango horario) **por el contenido**; el nombre del fichero solo se usa como comprobación secundaria y se avisa si no coincide con las fechas.
- Normalización de coma decimal, `"Sin dato"`, días, semanas y meses parciales y varios CUPS en un mismo conjunto de datos.
- Deduplicación por hash de fichero y por hash de contenido, que detecta los ficheros de mes repetidos y los días con el mismo contenido pero distinto nombre.
- Conservación de todas las observaciones originales; los días se consolidan al vuelo en `DayBucket` con `realDetail`, `realDaily`, `estimatedDaily`, `estimatedDetail` y `totalized`, sin descartar ninguna fuente.
- Comparativa **real vs totalizado** limitada a los días con ambos cálculos, con cobertura, días comparables, diferencia en kWh y porcentaje y tolerancia configurable `max(0.05 kWh, 1 %)`.
- Detección de conflicto entre el totalizado del mes y el de la semana: se conservan ambos, se marca `Conflicto de totalizados` y se usa el mes como referencia principal.
- Diez vistas: **Resumen**, **Evolución**, **Perfil horario**, **Días de la semana**, **Calendario**, **Reparto**, **Real vs totalizado**, **Avisos**, **Datos** y **Configuración**.
- Gráficas con Apache ECharts (barras, líneas, tartas, mapas de calor, boxplot y dispersión) con zoom por rueda, control deslizante y selección, pantalla completa y exportación a PNG.
- Motor de avisos con trece tipos de regla: tendencia, pico, umbral, hora punta, día de la semana, fin de semana frente a laborables, comparación de periodos, peso nocturno, porcentaje estimado, huecos, rachas, desajuste real/totalizado y conflicto de fuentes, con ventana, umbral, severidad y horas de silenciado configurables.
- Estimación de coste con precios P1/P2/P3, término fijo diario e impuestos.
- Copia de seguridad completa en JSON validada con Zod, con restauración en modo **fusionar** o **reemplazar**, y exportación de la tabla diaria a CSV con `;` y coma decimal.
- Persistencia en IndexedDB con Dexie para importaciones y observaciones; ajustes, reglas y silencios en `localStorage` mediante Zustand.
- PWA instalable con precache del shell, actualización automática y manifiesto en español.
- Scripts de apoyo `scripts/verify-exports.ts` (verificación de solo lectura contra los exports reales) y `scripts/probe-excel.mjs` (volcado de las primeras filas de un Excel).
- Lanzador `abrir-app.cmd` para compilar si hace falta y abrir la app en el navegador con doble clic.
- Despliegue automático en GitHub Pages con `.github/workflows/deploy-pages.yml`, compilando con `VITE_BASE=/consumoluz/`.
- Pruebas con Vitest para el parser y la analítica (15 pruebas) y `README.md` con funcionalidad, puesta en marcha, estructura, privacidad y notas sobre los exports de UFD.
- `CHANGELOG.md` con el historial de cambios.

### Cambiado
- La base de Vite es configurable con `VITE_BASE`: `/` en local y `/consumoluz/` en GitHub Pages.
- El manifiesto PWA usa `start_url` y `scope` relativos, de modo que funciona en cualquier base, y declara `lang: "es"`.
- Las rutas de los iconos de `index.html` pasan a ser relativas para que funcionen igual en local y en Pages.
- Las diez vistas se cargan de forma diferida con `React.lazy` y `Suspense`; ECharts queda en un chunk compartido y el chunk principal baja a unos 146 kB gzip.
- Se sustituye `xlsx` por `read-excel-file` para eliminar las vulnerabilidades de severidad alta de la auditoría.
- La comparativa por periodo usa una sola escala: las barras suman los días comparables y la línea discontinua muestra el totalizado de todo el periodo, sin ejes duplicados.
- Los textos de la interfaz usan singular y plural correctos (`1 día` / `25 días`, `1 fichero importado` / `11 ficheros importados`).

### Corregido
- La diferencia del resumen se calcula solo sobre días comparables, igual que en la vista de comparativa.
- La tarjeta de la gráfica de **Real vs totalizado** ya no anida otra tarjeta con cabecera vacía.
- Se elimina la etiqueta sin formatear del pico en el perfil horario.
- La leyenda del perfil horario muestra los colores reales de media, mínimo y máximo.
- La caja de herramientas de las gráficas ya no se superpone a las etiquetas del eje.
- El silenciado de un aviso respeta las horas de silenciado configuradas en su regla.
- Los tests usan un CUPS ficticio en lugar del identificador real de suministro.

## [2026-11-28]

### Añadido
- Commit inicial del proyecto con la licencia y el `README.md`.
