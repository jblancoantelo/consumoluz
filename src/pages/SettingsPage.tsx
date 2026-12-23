// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useMemo, useState } from 'react'
import { ChevronDown, Coins, Download, Eye, Gauge, History, Moon, RefreshCw, RotateCcw, ShieldCheck, Sun } from 'lucide-react'
import { Badge, Button, Card, CardHeader, Field, Input, Modal, Select, StatCard, Switch } from '../components/ui'
import { useData } from '../hooks/useData'
import { estimateCost } from '../lib/analytics'
import { formatKwh, formatMoney } from '../lib/charts'
import {
  CHANGELOG_ENTRIES,
  changesForVersion,
  parseInlineMarkdown,
  type ChangelogEntry,
} from '../lib/changelog'
import { APP_VERSION, BUILD_TIME, versionLabel } from '../pwa/version'
import { checkForUpdate, downloadUpdate, usePwaUpdate, type UpdateCheck } from '../pwa/update'
import { DEFAULT_SETTINGS, useAppStore } from '../store/useAppStore'

function num(value: string): number {
  const parsed = Number(value.replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : 0
}

function InlineMarkdown({ text }: { text: string }) {
  return (
    <>
      {parseInlineMarkdown(text).map((token, index) => {
        if (token.type === 'strong') {
          return (
            <strong key={index} className="font-semibold text-text">
              {token.text}
            </strong>
          )
        }
        if (token.type === 'code') {
          return (
            <code
              key={index}
              className="rounded bg-panel-3 px-1 py-0.5 font-mono text-[10px] text-text"
            >
              {token.text}
            </code>
          )
        }
        if (token.type === 'link') {
          return (
            <a
              key={index}
              href={token.href}
              target="_blank"
              rel="noreferrer"
              className="text-accent underline underline-offset-2 hover:brightness-110"
            >
              {token.text}
            </a>
          )
        }
        return token.text
      })}
    </>
  )
}

function ChangelogTable({ rows }: { rows: string[][] }) {
  if (rows.length === 0) return null
  const [head, ...body] = rows
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-[11px] leading-5 text-text">
        <thead>
          <tr className="text-[10px] uppercase tracking-wide text-muted">
            {head.map((cell, index) => (
              <th key={index} className="border-b border-border py-1 pr-3 font-semibold">
                <InlineMarkdown text={cell} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, rowIndex) => (
            <tr key={rowIndex} className="align-top">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="border-b border-border/60 py-1 pr-3">
                  <InlineMarkdown text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ChangelogGroups({ entry }: { entry: ChangelogEntry }) {
  return (
    <div className="space-y-3">
      <ChangelogTable rows={entry.rows} />
      {entry.groups.map((group) => (
        <div key={group.title}>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">{group.title}</p>
          {group.paragraphs.map((paragraph, index) => (
            <p key={index} className="mt-1 text-[11px] leading-5 text-text">
              <InlineMarkdown text={paragraph} />
            </p>
          ))}
          <ChangelogTable rows={group.rows} />
          {group.items.length > 0 ? (
            <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] leading-5 text-text">
              {group.items.map((item, index) => (
                <li key={index}>
                  <InlineMarkdown text={item} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ))}
    </div>
  )
}

function formatChangelogDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  return match ? `${match[3]}/${match[2]}/${match[1]}` : date
}

export function SettingsPage() {
  const { buckets } = useData()
  const settings = useAppStore((state) => state.settings)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const showToast = useAppStore((state) => state.showToast)
  const resetFilters = useAppStore((state) => state.resetFilters)
  const updateAvailable = usePwaUpdate()
  const [checking, setChecking] = useState(false)
  const [checkResult, setCheckResult] = useState<UpdateCheck | null>(null)
  const [showChangelog, setShowChangelog] = useState(false)
  const currentChanges = useMemo(() => changesForVersion(CHANGELOG_ENTRIES, APP_VERSION), [])

  const preview = useMemo(() => {
    const values = buckets
      .map((bucket) => estimateCost(bucket.real ?? bucket.totalized, settings, 1))
      .filter((item): item is NonNullable<typeof item> => item != null)
    return {
      days: values.length,
      total: values.reduce((acc, item) => acc + item.total, 0),
      partial: values.some((item) => item.partial),
    }
  }, [buckets, settings])

  const reset = () => {
    updateSettings(DEFAULT_SETTINGS)
    resetFilters()
    showToast('Ajustes restablecidos a los valores por defecto.', 'success')
  }

  async function runCheck() {
    setChecking(true)
    setCheckResult(null)
    try {
      setCheckResult(await checkForUpdate())
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Tema"
          value={settings.theme === 'dark' ? 'Oscuro' : settings.theme === 'light' ? 'Claro' : 'Sistema'}
          hint="Se guarda en este navegador"
          icon={settings.theme === 'light' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          tone="accent"
        />
        <StatCard
          label="Tolerancia"
          value={`${settings.toleranceKwh} kWh / ${settings.tolerancePct} %`}
          hint="Se aplica la mayor de las dos"
          icon={<Gauge className="h-4 w-4" />}
          tone="info"
        />
        <StatCard
          label="Precio medio P1"
          value={formatMoney(settings.priceP1, settings.currency, 3)}
          hint={`P2 ${formatMoney(settings.priceP2, settings.currency, 3)} · P3 ${formatMoney(settings.priceP3, settings.currency, 3)}`}
          icon={<Coins className="h-4 w-4" />}
          tone="estimated"
        />
        <StatCard
          label="Coste de ejemplo"
          value={formatMoney(preview.total, settings.currency)}
          hint={`${preview.days} días${preview.partial ? ' · parcial' : ''}`}
          icon={<Coins className="h-4 w-4" />}
          tone="real"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Apariencia" subtitle="Tema y formato de números" actions={<Eye className="h-4 w-4 text-muted" />} />
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            <Field label="Tema">
              <Select
                value={settings.theme}
                onChange={(event) => updateSettings({ theme: event.target.value as typeof settings.theme })}
              >
                <option value="dark">Oscuro</option>
                <option value="light">Claro</option>
                <option value="system">Seguir al sistema</option>
              </Select>
            </Field>
            <Field label="Decimales" hint="Para kWh y porcentajes">
              <Select
                value={String(settings.decimals)}
                onChange={(event) => updateSettings({ decimals: Number(event.target.value) })}
              >
                <option value="0">0</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
              </Select>
            </Field>
            <Field label="Moneda" hint="Código ISO, por ejemplo EUR">
              <Input
                value={settings.currency}
                onChange={(event) => updateSettings({ currency: event.target.value.toUpperCase().slice(0, 3) })}
                maxLength={3}
              />
            </Field>
            <div className="rounded-xl border border-border bg-panel-2/60 p-3">
              <p className="text-[10px] uppercase tracking-wide text-muted">Vista previa</p>
              <p className="num mt-1 text-lg font-semibold text-text">
                {formatKwh(1234.567, settings.decimals)}
              </p>
              <p className="num text-xs text-muted">{formatMoney(123.456, settings.currency, settings.decimals)}</p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Tarifa eléctrica" subtitle="Para estimar el coste de cada periodo" actions={<Coins className="h-4 w-4 text-muted" />} />
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            <Field label={`P1 · Punta (${settings.currency}/kWh)`}>
              <Input
                type="number"
                step="0.001"
                min="0"
                value={settings.priceP1}
                onChange={(event) => updateSettings({ priceP1: num(event.target.value) })}
              />
            </Field>
            <Field label={`P2 · Llano (${settings.currency}/kWh)`}>
              <Input
                type="number"
                step="0.001"
                min="0"
                value={settings.priceP2}
                onChange={(event) => updateSettings({ priceP2: num(event.target.value) })}
              />
            </Field>
            <Field label={`P3 · Valle (${settings.currency}/kWh)`}>
              <Input
                type="number"
                step="0.001"
                min="0"
                value={settings.priceP3}
                onChange={(event) => updateSettings({ priceP3: num(event.target.value) })}
              />
            </Field>
            <Field label={`Término fijo (${settings.currency}/día)`}>
              <Input
                type="number"
                step="0.001"
                min="0"
                value={settings.fixedDaily}
                onChange={(event) => updateSettings({ fixedDaily: num(event.target.value) })}
              />
            </Field>
            <Field label="Impuestos (%)" hint="IVA, impuesto eléctrico u otros">
              <Input
                type="number"
                step="0.1"
                min="0"
                value={settings.taxPct}
                onChange={(event) => updateSettings({ taxPct: num(event.target.value) })}
              />
            </Field>
            <div className="rounded-xl border border-border bg-panel-2/60 p-3">
              <p className="text-[10px] uppercase tracking-wide text-muted">Fórmula</p>
              <p className="mt-1 text-[11px] leading-5 text-muted">
                (P1 × precio P1 + P2 × precio P2 + P3 × precio P3 + fijo × días) × (1 + impuestos)
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Tolerancia real vs totalizado"
            subtitle="Se aplica la mayor de las dos cantidades"
            actions={<Gauge className="h-4 w-4 text-muted" />}
          />
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            <Field label="Tolerancia absoluta (kWh)" hint="Mínimo 0,05 kWh recomendado">
              <Input
                type="number"
                step="0.01"
                min="0"
                value={settings.toleranceKwh}
                onChange={(event) => updateSettings({ toleranceKwh: Math.max(0, num(event.target.value)) })}
              />
            </Field>
            <Field label="Tolerancia relativa (%)" hint="1 % cubre el redondeo horario">
              <Input
                type="number"
                step="0.1"
                min="0"
                value={settings.tolerancePct}
                onChange={(event) => updateSettings({ tolerancePct: Math.max(0, num(event.target.value)) })}
              />
            </Field>
            <div className="sm:col-span-2 rounded-xl border border-info/25 bg-info/5 p-3 text-[11px] leading-5 text-muted">
              Un día se marca como desviación cuando la diferencia supera{' '}
              <strong className="text-text">
                max({settings.toleranceKwh} kWh, {settings.tolerancePct} % del totalizado)
              </strong>
              . Las diferencias pequeñas suelen deberse al redondeo de las 24 lecturas horarias.
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Series visibles"
            subtitle="Controla qué cálculos aparecen en las gráficas"
            actions={<Eye className="h-4 w-4 text-muted" />}
          />
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-panel-2/60 p-3">
              <div>
                <p className="text-sm font-medium text-text">Cálculo real</p>
                <p className="text-[11px] text-muted">Suma de las 24 lecturas horarias de los ficheros de día.</p>
              </div>
              <Switch
                checked={settings.showReal}
                onChange={(showReal) => updateSettings({ showReal })}
                label={settings.showReal ? 'Sí' : 'No'}
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-panel-2/60 p-3">
              <div>
                <p className="text-sm font-medium text-text">Cálculo estimado</p>
                <p className="text-[11px] text-muted">Total diario marcado como estimado por UFD.</p>
              </div>
              <Switch
                checked={settings.showEstimated}
                onChange={(showEstimated) => updateSettings({ showEstimated })}
                label={settings.showEstimated ? 'Sí' : 'No'}
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-panel-2/60 p-3">
              <div>
                <p className="text-sm font-medium text-text">Cálculo totalizado</p>
                <p className="text-[11px] text-muted">Total diario de semana o mes; referencia para comparar.</p>
              </div>
              <Switch
                checked={settings.showTotalized}
                onChange={(showTotalized) => updateSettings({ showTotalized })}
                label={settings.showTotalized ? 'Sí' : 'No'}
              />
            </div>
          </div>
        </Card>
      </div>

      <Card className="border-success/25 bg-success/5">
        <CardHeader
          title="Privacidad y datos"
          subtitle="Todo se queda en tu navegador"
          actions={<ShieldCheck className="h-4 w-4 text-success" />}
        />
        <div className="space-y-2 p-4 text-[11px] leading-5 text-muted">
          <p>
            Los Excel se leen en local, sin subirlos a ningún servidor. Las observaciones se guardan
            en IndexedDB y los ajustes en localStorage. El JSON de copia de seguridad incluye datos
            personales de consumo: guárdalo en un sitio seguro y no lo subas a repositorios.
          </p>
          <p>
            Si borras los datos del navegador, perderás las importaciones. Exporta un JSON antes de
            limpiar el almacenamiento o cambiar de equipo.
          </p>
          <p>
            El código es abierto y se puede auditar:{' '}
            <a
              href="https://github.com/jblancoantelo/consumoluz"
              target="_blank"
              rel="noreferrer"
              className="text-accent underline underline-offset-2 hover:brightness-110"
            >
              github.com/jblancoantelo/consumoluz
            </a>{' '}
            (AGPL-3.0-only).
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Versión y actualizaciones"
          subtitle="Comprueba si hay una compilación nueva publicada"
          actions={<RefreshCw className="h-4 w-4 text-muted" />}
        />
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] text-muted">
              Versión instalada:{' '}
              <strong className="text-text">{versionLabel(APP_VERSION, BUILD_TIME)}</strong>
            </p>
            <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setShowChangelog(true)}>
              <History className="h-3.5 w-3.5" /> Ver historial de cambios
            </Button>
          </div>

          {currentChanges ? (
            <details className="group rounded-xl border border-border bg-panel-2/60">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-xs font-medium text-text">
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted transition group-open:rotate-180" />
                Cambios de la versión {currentChanges.version ?? APP_VERSION}
                <span className="font-normal text-muted">· {formatChangelogDate(currentChanges.date)}</span>
              </summary>
              <div className="border-t border-border p-3">
                <ChangelogGroups entry={currentChanges} />
              </div>
            </details>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => void runCheck()} disabled={checking}>
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
              {checking ? 'Buscando…' : 'Buscar actualizaciones'}
            </Button>
            {updateAvailable || checkResult?.status === 'update' ? (
              <Button variant="primary" size="sm" onClick={() => void downloadUpdate()}>
                <Download className="h-3.5 w-3.5" />
                Descargar la nueva versión
              </Button>
            ) : null}
          </div>

          {checking ? (
            <p className="text-[11px] text-muted">Comprobando si hay una versión nueva…</p>
          ) : checkResult == null ? (
            <p className="text-[11px] text-muted">No verificado.</p>
          ) : checkResult.status === 'current' ? (
            <p className="text-[11px] text-muted">
              Tienes la última versión ({versionLabel(APP_VERSION, BUILD_TIME)}).
            </p>
          ) : checkResult.status === 'update' ? (
            <div className="rounded-xl border border-info/25 bg-info/5 p-3 text-[11px] leading-5 text-muted">
              Nueva versión disponible
              {checkResult.remote
                ? `: ${versionLabel(checkResult.remote.version, checkResult.remote.buildTime)}`
                : ''}
              . Pulsa «Descargar la nueva versión» para instalarla y recargar.
            </div>
          ) : checkResult.status === 'error' ? (
            <div className="rounded-xl border border-danger/25 bg-danger/5 p-3 text-[11px] leading-5 text-muted">
              No se pudo comprobar: {checkResult.message}
            </div>
          ) : (
            <p className="text-[11px] text-muted">
              Este navegador no tiene el service worker activo (en desarrollo no se registra).
            </p>
          )}
        </div>
      </Card>

      <Modal
        open={showChangelog}
        onClose={() => setShowChangelog(false)}
        title="Historial de cambios"
        subtitle="Todo el changelog, de más reciente a más antiguo"
      >
        <div className="space-y-5">
          {CHANGELOG_ENTRIES.map((entry, index) => (
            <section key={`${entry.date}-${entry.version ?? 'sin-version'}-${index}`} className="border-b border-border pb-4 last:border-b-0 last:pb-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge variant={entry.version === APP_VERSION ? 'accent' : 'default'}>
                  {entry.version ? `v${entry.version}` : entry.date}
                </Badge>
                <span className="text-xs font-medium text-text">{formatChangelogDate(entry.date)}</span>
                {entry.note ? <span className="text-[11px] text-muted">{entry.note}</span> : null}
              </div>
              <ChangelogGroups entry={entry} />
            </section>
          ))}
        </div>
      </Modal>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-[11px] text-muted">
            Los ajustes se aplican al instante en todas las vistas.
          </p>
          <Button variant="danger" size="sm" className="ml-auto" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" /> Restablecer ajustes
          </Button>
        </div>
      </Card>
    </div>
  )
}
