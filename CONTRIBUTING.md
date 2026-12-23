# Contribuir a Consumo Luz

Gracias por querer aportar algo. Este documento explica **cómo** hacerlo para
que tu trabajo no se pierda y para que el proyecto siga siendo sostenible.

## 1. Antes de escribir código: firma el CLA

El proyecto se publica bajo **GNU AGPLv3** (`AGPL-3.0-only`) y es titularidad de
Juan Blanco Antelo. Para poder aceptar aportaciones externas y, a la vez, poder
relicenciar el proyecto en el futuro, necesitamos que aceptes el
[**Acuerdo de Licencia de Contribuyente (CLA v1.0)**](./docs/legal/CLA.md).

**No cedes tu copyright.** Sigues siendo el autor de tu aportación y puedes
usarla donde quieras. Solo concedes al titular una licencia no exclusiva,
perpetua e irrevocable, que le permite —entre otras cosas— relicenciar el
proyecto (por ejemplo, para una edición comercial). A cambio, tu código se
publica siempre bajo AGPLv3 y con tu nombre en el historial de Git.

**Cómo firmar (2 minutos):**

1. Añade tu entrada a [`docs/legal/CLA-firmas.json`](./docs/legal/CLA-firmas.json):

   ```json
   {
     "github": "tu-usuario",
     "nombre": "Nombre Apellidos",
     "email": "tu@correo.example",
     "tipo": "individual",
     "fecha": "2026-12-04",
     "cla": "1.0"
   }
   ```

2. Escribe en el cuerpo del pull request: *«Acepto el CLA v1.0 del Proyecto.»*

Si contribuyes en nombre de una empresa, la entidad debe firmar el
[Anexo B](./docs/legal/CLA.md#anexo-b--formulario-corporativo).

> Las contribuciones triviales (una errata, un enlace roto) también necesitan
> firma. Si es solo una corrección de texto, abre un issue y lo cambiamos
> nosotros.

## 2. Entorno

Requisitos: Node.js 20 o superior.

```powershell
npm install
npm run dev        # servidor de desarrollo en http://localhost:5173
```

La app es una PWA local-first: todo se ejecuta en el navegador y los datos se
guardan en IndexedDB.

## 3. Reglas que no se pueden romper

- **TypeScript:** `npm run build` comprueba los tipos con `tsc --noEmit` y
  compila con Vite. Debe terminar en verde.
- **Tests:** `npm test` (Vitest). Una PR con tests rojos no se revisa.
- **Privacidad:** los datos de consumo y los Excel **no salen del navegador**.
  No se añade backend, analítica ni telemetría.
- **PWA:** si cambias assets o el manifiesto, comprueba que el build sigue
  generando el Service Worker y que la app funciona offline.
- **Versión y changelog:** cada commit a `main` lleva su propia entrada en
  `CHANGELOG.md` (no acumulativa), con título descriptivo, tabla de ficheros y
  cambios, las secciones `Añadido`/`Cambiado`/`Corregido` (las que apliquen) y
  las de **Por qué hacía falta** y **Qué se hizo**. Sube la
  versión con `npm run bump patch|minor|major`; no edites `package.json` y
  `package-lock.json` a mano por separado. El formato está en `AGENTS.md`
  (regla 5) y en la cabecera de `CHANGELOG.md`.
- **Dependencias:** evita añadir librerías nuevas sin justificarlo; la app ya
  carga ECharts, Dexie y las herramientas de Excel/ZIP.

## 4. Estilo

- **TypeScript + React** con componentes funcionales y hooks.
- Comentarios y textos de interfaz **en español**.
- Nombres de variables, tipos y funciones en inglés, como el resto del código.
- Cada fichero nuevo lleva la cabecera SPDX:

  ```ts
  // SPDX-License-Identifier: AGPL-3.0-only
  // Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz
  ```

## 5. Pull requests

1. Abre un issue antes si el cambio es grande (nueva vista, refactor del modelo
   de datos, dependencia nueva). Evita PRs sorpresa de 2.000 líneas.
2. Rama corta y descriptiva (`fix-filtro-cups`, `vista-perfil-horario`).
3. Un cambio por PR. Si tocas UI y lógica, sepáralo.
4. Mensajes de commit descriptivos, en español, sin «fix» ni «update» a secas.
5. Actualiza la documentación afectada: `README.md` y `CHANGELOG.md`.
6. Describe en la PR **qué** cambia, **por qué** y **cómo lo has probado**.

## 6. Qué encaja y qué no

**Bienvenido:** correcciones del parser de Excel, nuevas vistas y gráficas,
accesibilidad, rendimiento, tests y documentación.

**Consúltalo antes:** nuevas dependencias, cambios en el modelo de datos
(`ImportRecord`, `Observation`, `DayBucket`), en el motor de avisos o en el
formato de las copias de seguridad.

**No se acepta:** código generado que no entiendas, telemetría, publicidad,
código ofuscado, licencias incompatibles con AGPLv3 ni cambios que suban datos
del usuario a un servidor.

## 7. Seguridad y privacidad

Si encuentras una vulnerabilidad (XSS, fuga de datos de consumo, ejecución de
código al importar un Excel malicioso), **no abras un issue público**: escribe
al correo del titular y da unos días para publicar un parche.

## 8. Licencia de tus aportaciones

Al aceptar el CLA, aceptas que tu Contribución se distribuya bajo
**AGPL-3.0-only** y que el titular pueda relicenciarla según la cláusula 3.2.
Puedes leer el texto completo en [`docs/legal/CLA.md`](./docs/legal/CLA.md).
