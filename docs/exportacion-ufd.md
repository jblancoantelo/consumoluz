# Exportación de los consumos desde la web de UFD (octubre 2025 – diciembre 2026)

Este documento describe el procedimiento seguido para conseguir los exports
originales de consumo eléctrico de UFD (ficheros `.xlsx` de día, semana y mes)
sin generar ni reconstruir ningún fichero a mano.

> **Idea clave:** todos los ficheros los produce y descarga la propia aplicación
> de UFD. La automatización solo maneja su interfaz web (navegador real con
> Playwright) para evitar hacer cientos de clics manuales. Los datos «reales»
> (día/hora) y los «totalizados» (semana/mes) son distintos y no son
> intercambiables, así que nunca se derivan unos de otros.

## 1. De dónde salen los datos

- Origen: área privada de UFD, vista del detalle del suministro
  (`https://areaprivada.ufd.es/supplies/detail`), bloque **Gráfica**.
- En esa gráfica se elige el modo (**Mes**, **Semana** o **Día**) y la fecha, se
  pulsa **Ver consumo** y después **Exportar datos gráfica → Exportar**.
- UFD genera el Excel en su backend y lo entrega al navegador como un `blob:`
  a través de un enlace con atributo `download`. Ese contenido es exactamente
  el que se guarda en `exports/luz/` (carpeta ignorada por Git, junto con
  `*.xlsx`).
- No se rellena, transforma ni repara ningún dato: si UFD devuelve un fichero
  con una fila duplicada (p. ej. `2026-03.xlsx` y `2026-03 sem 1.xlsx` repiten
  el 04/03) o con 23 horas (cambio de hora), se conserva tal cual.

### Lo que NO se hace

- **No** se escriben `.xlsx` a partir de respuestas del API. Las pocas llamadas
  directas a `mapi.ufd.es` que se hicieron fueron solo de **diagnóstico**:
  comprobar si el servicio de consumos estaba operativo cuando devolvía
  «Error técnico (2001)» y comprobar si un día ya está publicado (código
  `1007`, «No existen datos en el periodo solicitado»). Nunca se guardó ni
  transformó esa respuesta en un fichero.
- **No** se construyen semanas o meses combinando días, ni días combinando
  horas o mensuales.

## 2. Nomenclatura y organización de los ficheros

Los ficheros se guardan en `E:\Temp\VS\exports\luz\<año>\<mes>\` con este nombre:

| Tipo | Patrón | Ejemplo |
| --- | --- | --- |
| Mes | `YYYY-MM.xlsx` | `2026-03.xlsx` |
| Semana | `YYYY-MM sem N.xlsx` | `2026-07 sem 1.xlsx` |
| Día | `YYYY-MM-DD.xlsx` | `2026-10-18.xlsx` |

Criterios:

- La subcarpeta de año y mes sale del propio nombre: los días van al mes de su
  fecha; las semanas, al mes del jueves por el que se nombran; los mensuales, a
  su mes.
- **Semanas de lunes a domingo**, nombradas por el **mes del jueves** de esa
  semana y su orden dentro de ese mes. Así, `2026-07 sem 1` es 29/06–05/07 y
  `2026-10 sem 5` es 26/10–01/11 (coincide con los ficheros de referencia).
  La última semana en curso puede tener menos de 7 filas.
- Los meses y semanas se exportan con la granularidad que ofrece UFD para ese
  modo: resumen diario. Los días, con las 24 filas horarias (23 en el cambio
  de hora).
- No se borra ni se sustituye un fichero bueno por uno derivado.

## 3. Automatización (solo interfaz web)

La automatización vive en `.playwright-mcp/` (carpeta local, fuera del código
de la aplicación):

- `ufd_tasks.json`: lista de tareas. Cada una tiene `id`, `mode`
  (`Mes`/`Semana`/`Día`), `date`, `out`, `done`, `tries`, `size` y `error`.
  Solo se procesan las que tienen `done: false`.
- `ufd_export.js`: script que ejecuta el navegador (Playwright) para cada tarea
  pendiente:
  1. Comprueba que la página no esté en `/login` ni en un CAPTCHA; si es así,
     se detiene sin insistir.
  2. Cambia el modo de la gráfica al de la tarea (en UFD el cambio de modo
     necesita un clic real del ratón, no basta `element.click()`).
  3. Abre el selector de fecha: en modo Mes es un selector de meses; en Día y
     Semana, un calendario normal. Elige la fecha de la tarea.
  4. Pulsa **Ver consumo** y espera la respuesta de la API del propio frontend.
  5. Pulsa **Exportar datos gráfica** y **Exportar** en el diálogo.
  6. Captura el enlace `blob:` generado por UFD (se intercepta
     `HTMLAnchorElement.prototype.click` para quedarse con el `href`) y guarda
     esos bytes con `fs.writeFileSync` en `out`. Después cierra los diálogos de
     confirmación con `Escape`.
  7. Escribe `ufd_tasks.json` tras cada tarea (reanudable) y respeta un
     presupuesto de tiempo por ejecución (se lanza en varios lotes).
- Tras cada lote, las tareas con error se revisan: si el fallo es transitorio
  de UFD («No se ha podido exportar…», «tu sesión ha expirado» o cambio de modo
  lento) se reintenta; si el API devuelve 5xx o no responde, se **aborta** la
  ejecución sin marcar la tarea como hecha, para no quemar intentos mientras el
  servicio está caído.
- Errores conocidos y tratamiento:
  - `Error técnico (2001)` en todas las consultas: incidencia del backend de
    consumos de UFD (no de la sesión; `supplypoints` seguía respondiendo 200).
    Se espera y se reintenta.
  - «No existen datos en el periodo solicitado»: el día aún no está publicado.
    Se deja la tarea pendiente para más adelante.
  - El cambio de modo (Mes/Semana/Día) puede tardar más de diez segundos en
    reflejarse en la interfaz; hay que esperar a que la clase `active` cambie
    antes de abrir el selector de fecha, no basta con esperar un tiempo fijo.
  - La navegación entre páginas del área privada (por ejemplo, a `/dashboard`)
    puede disparar el CAPTCHA de Radware (`validate.perfdrive.com`). Se resuelve
    a mano en la ventana y no se insiste automáticamente.
  - El MCP de Playwright puede reiniciarse y dejar la pestaña en blanco: se
    pierde la sesión (está en `sessionStorage`) y hay que pedir al usuario que
    vuelva a iniciar sesión. **No se recarga la página** mientras haya sesión.

## 4. Verificación de lo descargado

1. **Estado por tipo**: contar ficheros recorriendo `AAAA/MM/` por nombre
   (mes: `YYYY-MM.xlsx`, semana: `YYYY-MM sem N.xlsx`, día: `YYYY-MM-DD.xlsx`).
2. **Fechas internas**: abrir cada `.xlsx`, leer la columna `Fecha` y comprobar
   que coincide con la del nombre. Para semanas, que empiecen en lunes y sean
   días consecutivos; para meses, que todas las fechas sean del mes del nombre.
   (Este paso destapó que `2026-10-18.xlsx` contenía el 19/10 y que
   `2026-02-18.xlsx` contenía el 16/12; ambos se volvieron a exportar.)
3. **Contenido con la app**: `npm run verify:exports` parsea todos los ficheros
   con el parser real, muestra duplicados por contenido, cobertura y avisos, y
   confirma que no hay errores de parseo, desviaciones ni conflictos.
4. **Muestra de ficheros**: los días deben tener 24 filas horarias (23 el día
   del cambio de hora), las semanas 7 filas (o las de la semana en curso) y los
   meses los días transcurridos.

## 5. Estado y pendientes

- Descargados de UFD: **524 ficheros** (15 meses, 64 semanas y 445 días), que
  cubren del **29/09/2025 al 19/12/2026**. Los días van del 01/10/2025 al
  19/12/2026; la primera semana (`2025-10 sem 1`, 29/09–05/10/2025) incluye el
  29 y 30 de septiembre por ser la semana natural que contiene el 1 de octubre.
- Sin duplicados por contenido, sin conflictos y sin desviaciones según
  `npm run verify:exports` (11.573 observaciones).
- Correcciones hechas: `2026-10-18.xlsx`, `2026-02-18.xlsx` y `2026-12-19.xlsx`
  se re-exportaron tras detectar que contenían, respectivamente, el 19/10, el
  16/12 y el 18/12.
- En el periodo **10/02–09/03/2026** UFD no tiene lectura real del contador y
  sus exports horarios vienen con método **Estimado**: son datos auténticos de
  UFD y la aplicación los trata como estimados, no como reales.
- Pendiente: los días que UFD vaya publicando con retraso (`2026-12-20` en
  adelante). UFD suele tardar uno o dos días en ofrecerlos.
