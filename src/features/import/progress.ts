// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

export type FileImportPhase = 'pending' | 'importing' | 'done'

/** Porcentaje entero de avance (0–100); 0 si todavía no hay total conocido. */
export function percentOf(current: number, total: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(total) || total <= 0) return 0
  const percent = Math.round((current / total) * 100)
  return Math.min(100, Math.max(0, percent))
}

interface FileImportPhaseInput {
  /** `true` mientras dura la fase de escritura en IndexedDB. */
  importing: boolean
  /** Identificadores de los ficheros ya importados en esta tanda. */
  done: ReadonlySet<string>
  /** Fichero que se está escribiendo ahora mismo. */
  activeId: string | null
  id: string
}

/** Estado de un fichero de la lista durante la importación; `null` si no se está importando. */
export function fileImportPhase({
  importing,
  done,
  activeId,
  id,
}: FileImportPhaseInput): FileImportPhase | null {
  if (!importing) return null
  if (done.has(id)) return 'done'
  if (activeId === id) return 'importing'
  return 'pending'
}

/** Cede un frame para que React pinte el avance antes de la siguiente escritura. */
export function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve())
    } else {
      setTimeout(resolve, 0)
    }
  })
}
