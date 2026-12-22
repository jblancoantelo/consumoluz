// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FileUp,
  Loader2,
  UploadCloud,
} from 'lucide-react'
import { addImport, hasImportHash } from '../../db/db'
import { expandFile, parseFileBuffer } from '../../lib/parsers'
import { plural } from '../../lib/text'
import { useAppStore } from '../../store/useAppStore'
import type { FileKind, ImportPreview, Method } from '../../types'
import { Badge, Button, Modal, Tabs, cn } from '../../components/ui'
import {
  countIssuesByKind,
  countIssuesByType,
  filterIssues,
  type IssueTypeFilter,
  type KindFilter,
} from './filters'
import { fileImportPhase, nextFrame, percentOf, type FileImportPhase } from './progress'

const KIND_LABEL: Record<FileKind, string> = {
  day: 'Día',
  week: 'Semana',
  month: 'Mes',
  hourly: 'Rango horario',
}

type PreviewTab = 'ready' | 'issues'

type ProgressPhase = 'analyzing' | 'importing'

interface ImportProgress {
  phase: ProgressPhase
  current: number
  total: number
  /** Fichero que se está procesando ahora mismo, para dar contexto si hay muchos. */
  fileName?: string
}

const PHASE_LABEL: Record<ProgressPhase, string> = {
  analyzing: 'Analizando ficheros',
  importing: 'Importando ficheros',
}

const KIND_ORDER: FileKind[] = ['day', 'week', 'month', 'hourly']

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full border px-2.5 py-1 text-[11px] font-medium transition',
        active
          ? 'border-accent/40 bg-accent/15 text-accent'
          : 'border-border bg-panel-2 text-muted hover:text-text',
      )}
    >
      {children}
    </button>
  )
}

function methodLabel(methods: Method[]): string {
  return methods
    .map((method) => (method === 'real' ? 'Real' : method === 'estimated' ? 'Estimado' : 'Sin método'))
    .join(' · ')
}

function ProgressPanel({ progress }: { progress: ImportProgress }) {
  const percent = percentOf(progress.current, progress.total)
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${percent} %, ${progress.current} de ${progress.total}`}
      aria-live="polite"
      aria-label={`${PHASE_LABEL[progress.phase]}: ${progress.current} de ${progress.total}`}
      className="rounded-xl border border-accent/30 bg-accent/5 p-3"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-text">
          {PHASE_LABEL[progress.phase]}… {progress.current} de {progress.total}
        </span>
        <span className="tabular-nums font-medium text-accent">{percent} %</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-panel-2" aria-hidden="true">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-200"
          style={{ width: `${percent}%` }}
        />
      </div>
      {progress.fileName ? (
        <p className="mt-1.5 truncate text-[11px] text-muted-2" title={progress.fileName}>
          {progress.fileName}
        </p>
      ) : null}
    </div>
  )
}

function isReady(preview: ImportPreview): boolean {
  return preview.status === 'ready' && Boolean(preview.parsed)
}

function PreviewRow({
  preview,
  phase,
}: {
  preview: ImportPreview
  phase?: FileImportPhase | null
}) {
  return (
    <div
      className={cn(
        'rounded-xl border p-3 transition-opacity',
        phase === 'pending' && 'opacity-60',
        preview.status === 'error'
          ? 'border-danger/30 bg-danger/5'
          : preview.status === 'duplicate'
            ? 'border-warning/25 bg-warning/5'
            : 'border-border bg-panel-2/60',
      )}
    >
      <div className="flex flex-wrap items-start gap-2">
        <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-medium text-text">{preview.fileName}</p>
            {preview.parsed ? <Badge variant="accent">{KIND_LABEL[preview.parsed.kind]}</Badge> : null}
            {preview.status === 'duplicate' ? (
              <Badge variant="warning">
                <Copy className="h-3 w-3" /> Ya importado
              </Badge>
            ) : null}
            {preview.status === 'ready' ? (
              phase === 'done' ? (
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" /> Importado
                </Badge>
              ) : phase === 'importing' ? (
                <Badge variant="accent">
                  <Loader2 className="h-3 w-3 animate-spin" /> Importando
                </Badge>
              ) : (
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" /> Se importará
                </Badge>
              )
            ) : null}
            {preview.status === 'error' ? (
              <Badge variant="danger">
                <AlertTriangle className="h-3 w-3" /> Error
              </Badge>
            ) : null}
          </div>

          {preview.parsed ? (
            <>
              <p className="mt-1 text-xs text-muted">
                {preview.parsed.periodLabel} · {preview.parsed.rowCount} filas ·{' '}
                {preview.parsed.hourlyCount} horarias · {preview.parsed.dailyCount} diarias
                {preview.parsed.complete ? ' · completo' : ' · parcial'}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-2">
                {methodLabel(preview.parsed.methods)} · {preview.parsed.cups.join(', ')}
              </p>
              {preview.parsed.warnings.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {preview.parsed.warnings.map((warning) => (
                    <li key={warning} className="flex items-start gap-1.5 text-[11px] text-warning">
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                      {warning}
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : (
            <p className="mt-1 text-xs text-danger">{preview.error}</p>
          )}
        </div>
      </div>
    </div>
  )
}

export function ImportDialog() {
  const open = useAppStore((state) => state.importOpen)
  const [infoOpen, setInfoOpen] = useState(false)
  const setOpen = useAppStore((state) => state.setImportOpen)
  const showToast = useAppStore((state) => state.showToast)
  const inputRef = useRef<HTMLInputElement>(null)
  const [previews, setPreviews] = useState<ImportPreview[]>([])
  const [tab, setTab] = useState<PreviewTab>('ready')
  const [issueType, setIssueType] = useState<IssueTypeFilter>('all')
  const [issueKind, setIssueKind] = useState<KindFilter>('all')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<ImportProgress | null>(null)
  const [importedIds, setImportedIds] = useState<Set<string>>(() => new Set())
  const [activeImportId, setActiveImportId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [composerOpen, setComposerOpen] = useState(true)

  const reset = () => {
    setPreviews([])
    setTab('ready')
    setIssueType('all')
    setIssueKind('all')
    setBusy(false)
    setProgress(null)
    setImportedIds(new Set())
    setActiveImportId(null)
    setDragging(false)
    setComposerOpen(true)
    setInfoOpen(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = [...fileList]
    if (!files.length) return
    setBusy(true)
    let done = 0
    let total = files.length
    const report = () => setProgress({ phase: 'analyzing', current: done, total })
    report()
    const next: ImportPreview[] = []
    for (const file of files) {
      try {
        setProgress({ phase: 'analyzing', current: done, total, fileName: file.name })
        const entries = await expandFile(file)
        total += entries.length - 1
        report()
        for (const entry of entries) {
          try {
            setProgress({ phase: 'analyzing', current: done, total, fileName: entry.name })
            const parsed = await parseFileBuffer(entry.buffer, entry.name)
            const duplicate = await hasImportHash(entry.hash, parsed.contentHash)
            next.push({
              id: crypto.randomUUID(),
              fileName: entry.name,
              fileHash: entry.hash,
              contentHash: parsed.contentHash,
              parsed,
              error: null,
              duplicate,
              status: duplicate ? 'duplicate' : 'ready',
            })
          } catch (error) {
            next.push({
              id: crypto.randomUUID(),
              fileName: entry.name,
              fileHash: entry.hash,
              contentHash: '',
              parsed: null,
              error: error instanceof Error ? error.message : 'Error al leer el Excel',
              duplicate: false,
              status: 'error',
            })
          }
          done += 1
          report()
        }
      } catch (error) {
        next.push({
          id: crypto.randomUUID(),
          fileName: file.name,
          fileHash: '',
          contentHash: '',
          parsed: null,
          error: error instanceof Error ? error.message : 'Error al abrir el fichero',
          duplicate: false,
          status: 'error',
        })
        done += 1
        report()
      }
    }

    const ordered = [...next].sort((a, b) => {
      const warningsA = a.parsed?.warnings.length ?? 99
      const warningsB = b.parsed?.warnings.length ?? 99
      if (warningsA !== warningsB) return warningsA - warningsB
      return a.fileName.localeCompare(b.fileName)
    })

    setPreviews((current) => {
      const seen = new Set(current.filter((preview) => preview.parsed).map((preview) => preview.contentHash))
      for (const preview of ordered) {
        if (!preview.parsed) continue
        if (preview.status === 'duplicate') {
          seen.add(preview.contentHash)
          continue
        }
        if (seen.has(preview.contentHash)) {
          preview.status = 'duplicate'
          preview.duplicate = true
        } else {
          seen.add(preview.contentHash)
        }
      }
      return [...current, ...ordered]
    })
    setComposerOpen(false)
    setProgress(null)
    setBusy(false)
  }

  const ready = previews.filter(isReady)
  const issues = previews.filter((preview) => !isReady(preview))
  const activeTab: PreviewTab = ready.length === 0 && issues.length > 0 ? 'issues' : tab
  const issueTypeCounts = countIssuesByType(issues)
  const issueKindCounts = countIssuesByKind(issues)
  const issueKinds = KIND_ORDER.filter((kind) => (issueKindCounts[kind] ?? 0) > 0)
  const issueFiltersActive = issueType !== 'all' || issueKind !== 'all'
  const filteredIssues = filterIssues(issues, issueType, issueKind)
  const visible = activeTab === 'ready' ? ready : filteredIssues

  const importAll = async () => {
    if (!ready.length) return
    setBusy(true)
    setImportedIds(new Set())
    setActiveImportId(null)
    setProgress({ phase: 'importing', current: 0, total: ready.length })
    let imported = 0
    try {
      for (const preview of ready) {
        if (!preview.parsed) continue
        setActiveImportId(preview.id)
        setProgress({
          phase: 'importing',
          current: imported,
          total: ready.length,
          fileName: preview.fileName,
        })
        // Deja pintar el avance antes de escribir el siguiente fichero en IndexedDB.
        await nextFrame()
        await addImport(preview.parsed, preview.fileHash)
        imported += 1
        setImportedIds((current) => {
          const next = new Set(current)
          next.add(preview.id)
          return next
        })
        setProgress({
          phase: 'importing',
          current: imported,
          total: ready.length,
          fileName: preview.fileName,
        })
      }
      showToast(
        `${plural(imported, 'fichero importado', 'ficheros importados')}. Los datos ya están disponibles en las vistas.`,
        'success',
      )
      reset()
      setOpen(false)
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo importar', 'error')
    } finally {
      setProgress(null)
      setActiveImportId(null)
      setBusy(false)
    }
  }

  const progressPercent = progress ? percentOf(progress.current, progress.total) : 0
  const importing = progress?.phase === 'importing'

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!busy) {
          reset()
          setOpen(false)
        }
      }}
      title="Importar consumos"
      subtitle="Puedes soltar un ZIP con varios Excel (en subcarpetas o ZIP anidados) o seleccionar ficheros .xlsx sueltos"
      width="max-w-4xl"
      dismissible={false}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-muted">
            Los ficheros se leen en tu navegador. No se suben a ningún servidor.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                reset()
                setOpen(false)
              }}
              disabled={busy}
            >
              Cancelar
            </Button>
            <Button variant="primary" onClick={importAll} disabled={!ready.length || busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
              {progress
                ? `${progress.phase === 'importing' ? 'Importando' : 'Analizando'} ${progress.current}/${progress.total} · ${progressPercent} %`
                : `Importar ${ready.length || ''}`}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click()
          }}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            void handleFiles(event.dataTransfer.files)
          }}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition md:py-10',
            dragging
              ? 'border-accent bg-accent/10'
              : 'border-border bg-panel-2/50 hover:border-accent/60 hover:bg-panel-2',
            previews.length > 0 && !composerOpen && 'hidden md:flex',
          )}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
            {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <UploadCloud className="h-6 w-6" />}
          </div>
          <div>
            <p className="text-sm font-medium text-text">
              Arrastra aquí un ZIP o varios .xlsx
            </p>
            <p className="mt-1 text-xs text-muted">
              Dentro del ZIP se buscan los Excel en todas las carpetas, también en ZIP anidados
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".zip,.xlsx"
            multiple
            className="hidden"
            onChange={(event) => {
              if (event.target.files) void handleFiles(event.target.files)
            }}
          />
        </div>

        {progress ? <ProgressPanel progress={progress} /> : null}

        {previews.length > 0 ? (
          <Button
            variant="secondary"
            size="sm"
            className="w-full md:hidden"
            onClick={() => setComposerOpen((current) => !current)}
            aria-expanded={composerOpen}
          >
            {composerOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            {composerOpen ? 'Ocultar zona de importación' : 'Añadir más ficheros o ver instrucciones'}
          </Button>
        ) : null}

        {previews.length > 0 ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-medium text-muted">
                  {plural(previews.length, 'fichero detectado', 'ficheros detectados')}
                </p>
                <Tabs
                  value={activeTab}
                  onChange={setTab}
                  options={[
                    { value: 'ready', label: `Se importarán (${ready.length})` },
                    { value: 'issues', label: `Con problemas (${issues.length})` },
                  ]}
                />
              </div>
              <Button variant="ghost" size="sm" onClick={reset} disabled={busy}>
                Quitar lista
              </Button>
            </div>
            {activeTab === 'issues' && issues.length > 0 ? (
              <div className="space-y-1.5 rounded-xl border border-border bg-panel-2/40 px-3 py-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-medium text-muted-2">Problema</span>
                  <FilterChip active={issueType === 'all'} onClick={() => setIssueType('all')}>
                    Todos ({issues.length})
                  </FilterChip>
                  <FilterChip active={issueType === 'error'} onClick={() => setIssueType('error')}>
                    Error ({issueTypeCounts.error})
                  </FilterChip>
                  <FilterChip
                    active={issueType === 'duplicate'}
                    onClick={() => setIssueType('duplicate')}
                  >
                    Ya importado ({issueTypeCounts.duplicate})
                  </FilterChip>
                </div>
                {issueKinds.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-medium text-muted-2">Tipo detectado</span>
                    <FilterChip active={issueKind === 'all'} onClick={() => setIssueKind('all')}>
                      Todos
                    </FilterChip>
                    {issueKinds.map((kind) => (
                      <FilterChip
                        key={kind}
                        active={issueKind === kind}
                        onClick={() => setIssueKind(kind)}
                      >
                        {KIND_LABEL[kind]} ({issueKindCounts[kind]})
                      </FilterChip>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            <div className="scrollbar-thin max-h-[60vh] space-y-2 overflow-y-auto pr-1 md:max-h-[46vh]">
              {visible.length > 0 ? (
                visible.map((preview) => (
                  <PreviewRow
                    key={preview.id}
                    preview={preview}
                    phase={
                      activeTab === 'ready'
                        ? fileImportPhase({
                            importing: importing,
                            done: importedIds,
                            activeId: activeImportId,
                            id: preview.id,
                          })
                        : null
                    }
                  />
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-panel-2/40 px-3 py-6 text-center text-xs text-muted">
                  {activeTab === 'ready' ? (
                    'Ningún fichero de la lista se va a importar.'
                  ) : issues.length === 0 ? (
                    'Todos los ficheros de la lista se van a importar sin problemas.'
                  ) : (
                    <span className="inline-flex flex-wrap items-center justify-center gap-2">
                      Ningún fichero coincide con el filtro.
                      {issueFiltersActive ? (
                        <button
                          type="button"
                          onClick={() => {
                            setIssueType('all')
                            setIssueKind('all')
                          }}
                          className="font-medium text-accent hover:underline"
                        >
                          Limpiar filtros
                        </button>
                      ) : null}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : null}

        <div
          className={cn(
            'rounded-xl border border-border bg-panel-2/50 p-3 text-[11px] leading-5 text-muted',
            previews.length > 0 && !composerOpen && 'hidden md:block',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setInfoOpen((value) => !value)}
              aria-expanded={infoOpen}
              className="inline-flex items-center gap-1 font-medium text-text"
            >
              <ChevronDown
                className={cn(
                  'h-3 w-3 transition-transform',
                  infoOpen ? 'rotate-180' : 'rotate-0',
                )}
              />
              De dónde sacar los ficheros
            </button>
            <a
              href="https://areaprivada.ufd.es"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
            >
              Área privada de UFD <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          {infoOpen ? (
            <>
              <p className="mt-1">
                Entra en el <span className="text-text">área privada de UFD</span> con tu usuario, ve a{' '}
                <span className="text-text">Mis suministros → Mi consumo</span> y exporta el consumo en
                Excel (<span className="text-text">.xlsx</span>). Puedes subir los .xlsx sueltos o un .zip
                que los contenga (aunque estén en subcarpetas o en ZIP anidados); no se admite el CSV-CNMC.
              </p>
              <p className="mt-2 font-medium text-text">Ficheros soportados</p>
              <ul className="mt-1 space-y-0.5">
                <li>
                  <span className="text-text">Día:</span> Excel horario de un día (24 filas, una por
                  hora, 23 en el cambio a horario de verano), método <span className="text-text">Real</span>.
                </li>
                <li>
                  <span className="text-text">Semana:</span> totales diarios de 7 días consecutivos (sin
                  hora), método <span className="text-text">Estimado</span>.
                </li>
                <li>
                  <span className="text-text">Mes:</span> totales diarios de todos los días del mes (sin
                  hora), método <span className="text-text">Estimado</span>.
                </li>
                <li>
                  <span className="text-text">Rango horario:</span> detalle horario de varios días en un
                  mismo Excel, método <span className="text-text">Real</span>.
                </li>
              </ul>
              <p className="mt-2">
                Columnas necesarias: <span className="text-text">Fecha</span> y{' '}
                <span className="text-text">Consumo (kWh)</span> o <span className="text-text">Consumo kWh</span>;
                opcionales <span className="text-text">Hora</span>, <span className="text-text">CUPS</span>,{' '}
                <span className="text-text">P1/P2/P3</span> y <span className="text-text">Método</span>. El tipo se
                detecta por el contenido y el nombre del fichero solo se usa como comprobación: si no
                coincide, se avisa pero no se bloquea la importación.
              </p>
            </>
          ) : null}
        </div>
      </div>
    </Modal>
  )
}
