// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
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

const KIND_LABEL: Record<FileKind, string> = {
  day: 'Día',
  week: 'Semana',
  month: 'Mes',
  hourly: 'Rango horario',
}

type PreviewTab = 'ready' | 'issues'

function methodLabel(methods: Method[]): string {
  return methods
    .map((method) => (method === 'real' ? 'Real' : method === 'estimated' ? 'Estimado' : 'Sin método'))
    .join(' · ')
}

function isReady(preview: ImportPreview): boolean {
  return preview.status === 'ready' && Boolean(preview.parsed)
}

function PreviewRow({ preview }: { preview: ImportPreview }) {
  return (
    <div
      className={cn(
        'rounded-xl border p-3',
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
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3" /> Se importará
              </Badge>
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
  const setOpen = useAppStore((state) => state.setImportOpen)
  const showToast = useAppStore((state) => state.showToast)
  const inputRef = useRef<HTMLInputElement>(null)
  const [previews, setPreviews] = useState<ImportPreview[]>([])
  const [tab, setTab] = useState<PreviewTab>('ready')
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)

  const reset = () => {
    setPreviews([])
    setTab('ready')
    setBusy(false)
    setDragging(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = [...fileList]
    if (!files.length) return
    setBusy(true)
    const next: ImportPreview[] = []
    for (const file of files) {
      try {
        const entries = await expandFile(file)
        for (const entry of entries) {
          try {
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
    setBusy(false)
  }

  const ready = previews.filter(isReady)
  const issues = previews.filter((preview) => !isReady(preview))
  const activeTab: PreviewTab = ready.length === 0 && issues.length > 0 ? 'issues' : tab
  const visible = activeTab === 'ready' ? ready : issues

  const importAll = async () => {
    if (!ready.length) return
    setBusy(true)
    let imported = 0
    try {
      for (const preview of ready) {
        if (!preview.parsed) continue
        await addImport(preview.parsed, preview.fileHash)
        imported += 1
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
      setBusy(false)
    }
  }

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
      subtitle="Puedes soltar un ZIP con varios Excel o seleccionar ficheros .xlsx sueltos"
      width="max-w-4xl"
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
              Importar {ready.length || ''}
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
            'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition',
            dragging
              ? 'border-accent bg-accent/10'
              : 'border-border bg-panel-2/50 hover:border-accent/60 hover:bg-panel-2',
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
              Detección automática de día, semana y mes por el contenido del fichero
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
            <div className="scrollbar-thin max-h-[46vh] space-y-2 overflow-y-auto pr-1">
              {visible.length > 0 ? (
                visible.map((preview) => <PreviewRow key={preview.id} preview={preview} />)
              ) : (
                <p className="rounded-xl border border-dashed border-border bg-panel-2/40 px-3 py-6 text-center text-xs text-muted">
                  {activeTab === 'ready'
                    ? 'Ningún fichero de la lista se va a importar.'
                    : 'Todos los ficheros de la lista se van a importar sin problemas.'}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-panel-2/50 p-3 text-[11px] leading-5 text-muted">
            <p className="font-medium text-text">Qué se detecta automáticamente</p>
            <p className="mt-1">
              Día con 24 horas, semana con 7 días, mes con sus días, o un rango horario. El nombre
              del fichero solo se usa como comprobación: si no coincide con el contenido, se avisa
              pero no se bloquea la importación.
            </p>
          </div>
        )}
      </div>
    </Modal>
  )
}
