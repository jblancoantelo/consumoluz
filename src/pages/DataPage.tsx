// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  HardDriveDownload,
  Trash2,
  Upload,
} from 'lucide-react'
import { Badge, Button, Card, CardHeader, EmptyState, Modal, StatCard, cn } from '../components/ui'
import { useData } from '../hooks/useData'
import { clearAllData, deleteImport, mergeData, replaceAllData } from '../db/db'
import { buildBackup, downloadCsv, downloadJson, readBackupFile } from '../lib/backup'
import { findGaps, statusLabel } from '../lib/analytics'
import { formatNumber, longDate } from '../lib/charts'
import { plural } from '../lib/text'
import { useAppStore } from '../store/useAppStore'
import type { FileKind, JsonBackup, Method } from '../types'

const KIND_LABEL: Record<FileKind, string> = {
  day: 'Día',
  week: 'Semana',
  month: 'Mes',
  hourly: 'Rango',
}

function methodLabel(methods: Method[]): string {
  return methods
    .map((method) => (method === 'real' ? 'Real' : method === 'estimated' ? 'Estimado' : '—'))
    .join(' / ')
}

export function DataPage() {
  const { imports, observations, buckets, coverage } = useData()
  const settings = useAppStore((state) => state.settings)
  const alertRules = useAppStore((state) => state.alertRules)
  const dismissals = useAppStore((state) => state.dismissals)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const setAlertRules = useAppStore((state) => state.setAlertRules)
  const setDismissals = useAppStore((state) => state.setDismissals)
  const showToast = useAppStore((state) => state.showToast)
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<JsonBackup | null>(null)
  const [busy, setBusy] = useState(false)

  const observationsByImport = useMemo(() => {
    const map = new Map<string, number>()
    for (const observation of observations) {
      map.set(observation.importId, (map.get(observation.importId) ?? 0) + 1)
    }
    return map
  }, [observations])

  const gaps = useMemo(() => findGaps(buckets), [buckets])
  const conflicts = useMemo(
    () => buckets.filter((bucket) => bucket.totalizedConflict || bucket.realConflict),
    [buckets],
  )
  const partial = useMemo(() => buckets.filter((bucket) => bucket.partial), [buckets])
  const warningImports = useMemo(
    () => imports.filter((record) => record.warnings.length > 0),
    [imports],
  )

  const exportJson = () => {
    downloadJson(buildBackup(imports, observations, settings, alertRules, dismissals))
    showToast('Copia de seguridad JSON descargada.', 'success')
  }

  const exportCsv = () => {
    downloadCsv(buckets, settings.decimals)
    showToast('CSV diario descargado.', 'success')
  }

  const pickBackup = async (file: File | undefined) => {
    if (!file) return
    try {
      const backup = await readBackupFile(file)
      setPending(backup)
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo leer la copia.', 'error')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const applyBackup = async (mode: 'merge' | 'replace') => {
    if (!pending) return
    setBusy(true)
    try {
      let message: string
      if (mode === 'replace') {
        await replaceAllData(pending.imports, pending.observations)
        message = `Datos reemplazados: ${pending.imports.length} importaciones y ${pending.observations.length} observaciones.`
      } else {
        const result = await mergeData(pending.imports, pending.observations)
        message = `Fusionado: ${result.addedImports} importaciones y ${result.addedObservations} observaciones nuevas.`
      }
      updateSettings(pending.settings)
      setAlertRules(pending.alertRules)
      setDismissals(pending.alertDismissals)
      showToast(message, 'success')
      setPending(null)
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo restaurar la copia.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const removeImport = async (id: string, fileName: string) => {
    if (!window.confirm(`¿Eliminar la importación "${fileName}" y sus observaciones?`)) return
    try {
      await deleteImport(id)
      showToast('Importación eliminada.', 'success')
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo eliminar.', 'error')
    }
  }

  const removeAll = async () => {
    if (!window.confirm('¿Borrar TODOS los datos locales? Esta acción no se puede deshacer. Exporta antes una copia JSON si la necesitas.')) return
    try {
      await clearAllData()
      showToast('Todos los datos locales se han borrado.', 'success')
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo borrar.', 'error')
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Importaciones"
          value={imports.length}
          hint={`${observations.length} observaciones guardadas`}
          icon={<Database className="h-4 w-4" />}
          tone="accent"
        />
        <StatCard
          label="Días consolidados"
          value={coverage.days}
          hint={coverage.firstDate ? `${longDate(coverage.firstDate)} – ${longDate(coverage.lastDate ?? coverage.firstDate)}` : 'Sin datos'}
          icon={<FileSpreadsheet className="h-4 w-4" />}
          tone="info"
        />
        <StatCard
          label="Huecos"
          value={gaps.length}
          hint={gaps.length ? `${gaps.reduce((acc, gap) => acc + gap.days, 0)} días sin datos` : 'Sin huecos'}
          icon={<AlertTriangle className="h-4 w-4" />}
          tone={gaps.length ? 'danger' : 'real'}
        />
        <StatCard
          label="Avisos de calidad"
          value={warningImports.length + conflicts.length + partial.length}
          hint={`${warningImports.length} ficheros · ${conflicts.length} conflictos · ${partial.length} parciales`}
          icon={<AlertTriangle className="h-4 w-4" />}
          tone={warningImports.length + conflicts.length + partial.length ? 'estimated' : 'real'}
        />
      </div>

      <Card>
        <CardHeader
          title="Copias de seguridad y exportación"
          subtitle="El JSON incluye datos, ajustes y reglas; el CSV es solo la tabla diaria"
          actions={<Badge variant="muted">Local</Badge>}
        />
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <Button variant="primary" onClick={exportJson} disabled={imports.length === 0}>
            <FileJson className="h-4 w-4" /> Exportar JSON
          </Button>
          <Button variant="secondary" onClick={exportCsv} disabled={buckets.length === 0}>
            <HardDriveDownload className="h-4 w-4" /> Exportar CSV diario
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" /> Importar JSON
          </Button>
          <Button variant="danger" onClick={removeAll} disabled={imports.length === 0}>
            <Trash2 className="h-4 w-4" /> Borrar todo
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => void pickBackup(event.target.files?.[0])}
          />
        </div>
        <div className="border-t border-border px-4 py-3 text-[11px] leading-5 text-muted">
          Los datos viven en IndexedDB dentro de este navegador. El JSON sirve para moverlos a otro
          equipo o como copia de seguridad. El CSV usa punto y coma y coma decimal para abrirlo
          directamente en Excel en español.
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Importaciones"
          subtitle="Cada fichero conserva sus observaciones originales"
          actions={<Badge variant="muted">{imports.length} ficheros</Badge>}
        />
        {imports.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="Sin importaciones"
              description="Usa el botón Importar de la cabecera para cargar un ZIP o ficheros .xlsx de UFD."
            />
          </div>
        ) : (
          <div className="scrollbar-thin overflow-auto">
            <table className="w-full min-w-[980px] border-collapse text-left text-xs">
              <thead className="bg-panel-2 text-[11px] uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Fichero</th>
                  <th className="px-3 py-2 font-medium">Tipo</th>
                  <th className="px-3 py-2 font-medium">Periodo</th>
                  <th className="px-3 py-2 font-medium">Filas</th>
                  <th className="px-3 py-2 font-medium">Método</th>
                  <th className="px-3 py-2 font-medium">Estado</th>
                  <th className="px-3 py-2 font-medium">Importado</th>
                  <th className="px-3 py-2 font-medium" />
                </tr>
              </thead>
              <tbody>
                {imports.map((record) => (
                  <tr key={record.id} className="border-t border-border/70 hover:bg-panel-2/50">
                    <td className="max-w-[280px] px-3 py-2">
                      <p className="truncate font-medium text-text" title={record.fileName}>
                        {record.fileName}
                      </p>
                      <p className="mt-0.5 text-[10px] text-muted">
                        {observationsByImport.get(record.id) ?? 0} observaciones ·{' '}
                        {record.cups.join(', ')}
                      </p>
                      {record.warnings.length > 0 ? (
                        <details className="mt-1">
                          <summary className="cursor-pointer text-[10px] text-warning">
                            {plural(record.warnings.length, 'aviso', 'avisos')}
                          </summary>
                          <ul className="mt-1 space-y-0.5">
                            {record.warnings.map((warning) => (
                              <li key={warning} className="text-[10px] leading-4 text-warning">
                                • {warning}
                              </li>
                            ))}
                          </ul>
                        </details>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant="accent">{KIND_LABEL[record.kind]}</Badge>
                    </td>
                    <td className="px-3 py-2 text-muted">{record.periodLabel}</td>
                    <td className="num px-3 py-2 text-muted">
                      {record.rowCount}
                      <span className="block text-[10px] text-muted-2">
                        {record.hourlyCount} h · {record.dailyCount} d
                      </span>
                    </td>
                    <td className="px-3 py-2 text-muted">{methodLabel(record.methods)}</td>
                    <td className="px-3 py-2">
                      <Badge variant={record.complete ? 'success' : 'warning'}>
                        {record.complete ? (
                          <><CheckCircle2 className="h-3 w-3" /> Completo</>
                        ) : (
                          'Parcial'
                        )}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-muted">
                      {new Date(record.importedAt).toLocaleString('es-ES', {
                        day: '2-digit',
                        month: '2-digit',
                        year: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-3 py-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => void removeImport(record.id, record.fileName)}
                        aria-label="Eliminar importación"
                        title="Eliminar importación"
                      >
                        <Trash2 className="h-4 w-4 text-danger" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Huecos de datos"
            subtitle="Días sin ninguna observación entre el primer y el último dato"
            actions={<Badge variant={gaps.length ? 'warning' : 'success'}>{gaps.length}</Badge>}
          />
          <div className="max-h-[280px] overflow-auto p-4">
            {gaps.length === 0 ? (
              <p className="text-xs text-muted">No hay huecos: todos los días del rango tienen datos.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {gaps.map((gap) => (
                  <span
                    key={`${gap.from}-${gap.to}`}
                    className="rounded-lg border border-warning/30 bg-warning/10 px-2 py-1 text-[11px] text-warning"
                  >
                    {gap.from} → {gap.to} · {plural(gap.days, 'día', 'días')}
                  </span>
                ))}
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Conflictos y parciales"
            subtitle="Días donde las fuentes no coinciden o faltan horas"
            actions={
              <Badge variant={conflicts.length || partial.length ? 'warning' : 'success'}>
                {conflicts.length + partial.length}
              </Badge>
            }
          />
          <div className="max-h-[280px] overflow-auto p-4">
            {conflicts.length === 0 && partial.length === 0 ? (
              <p className="text-xs text-muted">Sin conflictos ni días parciales.</p>
            ) : (
              <div className="space-y-1.5">
                {conflicts.map((bucket) => (
                  <div key={`conflict-${bucket.date}`} className="rounded-lg border border-warning/25 bg-warning/5 px-2 py-1.5 text-[11px]">
                    <span className="font-medium text-text">{bucket.date}</span>{' '}
                    <span className="text-warning">
                      {bucket.totalizedConflict ? 'conflicto de totalizados' : 'conflicto real/real'}
                    </span>
                    <span className="text-muted">
                      {' '}· {bucket.totalizedSources.map((source) => source.fileName).join(', ') || '—'}
                    </span>
                  </div>
                ))}
                {partial.map((bucket) => (
                  <div key={`partial-${bucket.date}`} className="rounded-lg border border-border bg-panel-2/60 px-2 py-1.5 text-[11px]">
                    <span className="font-medium text-text">{bucket.date}</span>{' '}
                    <span className="text-info">{statusLabel(bucket.status)}</span>
                    <span className="text-muted"> · {bucket.hasHourly ? `${bucket.hours}/24 horas` : 'total diario parcial'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Detalle de calidad"
          subtitle="Cobertura y diferencias del rango actual"
          actions={<Badge variant={coverage.deviations || coverage.conflicts ? 'warning' : 'success'}>{coverage.days} días</Badge>}
        />
        <div className="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ['Días con real', `${coverage.daysWithReal} / ${coverage.days}`],
            ['Días con totalizado', `${coverage.daysWithTotalized} / ${coverage.days}`],
            ['Días comparables', `${coverage.daysComparable}`],
            ['Días con horas', `${coverage.hourlyDays}`],
            ['Días estimados', `${coverage.estimatedDays}`],
            ['Parciales', `${coverage.partialDays}`],
            ['Desviaciones', `${coverage.deviations}`],
            ['Conflictos', `${coverage.conflicts}`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-border bg-panel-2/60 p-2.5">
              <p className="text-[10px] uppercase tracking-wide text-muted">{label}</p>
              <p className="num mt-0.5 text-sm font-semibold text-text">{value}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-border px-4 py-3 text-[11px] text-muted">
          {formatNumber(observations.length, 0)} observaciones en {imports.length} ficheros. Tamaño
          aproximado del JSON: {formatNumber(JSON.stringify(observations).length / 1024, 1)} KB.
        </div>
      </Card>

      <Modal
        open={pending != null}
        onClose={() => (busy ? undefined : setPending(null))}
        title="Restaurar copia de seguridad"
        subtitle="Elige si quieres fusionar con los datos actuales o reemplazarlos"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-muted">
              {pending ? `Exportada el ${new Date(pending.exportedAt).toLocaleString('es-ES')}` : ''}
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setPending(null)} disabled={busy}>
                Cancelar
              </Button>
              <Button variant="secondary" onClick={() => void applyBackup('merge')} disabled={busy}>
                <Download className="h-4 w-4" /> Fusionar
              </Button>
              <Button variant="danger" onClick={() => void applyBackup('replace')} disabled={busy}>
                <Trash2 className="h-4 w-4" /> Reemplazar
              </Button>
            </div>
          </div>
        }
      >
        {pending ? (
          <div className="space-y-3 text-xs">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-panel-2/60 p-3">
                <p className="text-[10px] uppercase tracking-wide text-muted">Importaciones</p>
                <p className="num mt-1 text-lg font-semibold text-text">{pending.imports.length}</p>
              </div>
              <div className="rounded-xl border border-border bg-panel-2/60 p-3">
                <p className="text-[10px] uppercase tracking-wide text-muted">Observaciones</p>
                <p className="num mt-1 text-lg font-semibold text-text">{pending.observations.length}</p>
              </div>
              <div className="rounded-xl border border-border bg-panel-2/60 p-3">
                <p className="text-[10px] uppercase tracking-wide text-muted">Reglas de aviso</p>
                <p className="num mt-1 text-lg font-semibold text-text">{pending.alertRules.length}</p>
              </div>
              <div className="rounded-xl border border-border bg-panel-2/60 p-3">
                <p className="text-[10px] uppercase tracking-wide text-muted">Versión de esquema</p>
                <p className="num mt-1 text-lg font-semibold text-text">{pending.schemaVersion}</p>
              </div>
            </div>
            <div className={cn('rounded-xl border p-3', 'border-warning/30 bg-warning/5')}>
              <p className="font-medium text-text">Fusionar</p>
              <p className="mt-1 leading-5 text-muted">
                Añade solo las importaciones cuyo hash de fichero y contenido no exista ya. No borra
                nada.
              </p>
              <p className="mt-2 font-medium text-text">Reemplazar</p>
              <p className="mt-1 leading-5 text-muted">
                Borra todos los datos locales actuales y deja exactamente los de la copia. Los
                ajustes, reglas y silencios también se restauran en ambos casos.
              </p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
