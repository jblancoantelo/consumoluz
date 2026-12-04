// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useMemo, useState } from 'react'
import {
  Bell,
  BellOff,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Undo2,
} from 'lucide-react'
import { Badge, Button, Card, CardHeader, EmptyState, Field, Input, Modal, Select, StatCard, Switch } from '../components/ui'
import { useData } from '../hooks/useData'
import { evaluateRules, ruleTypeLabel } from '../lib/alerts/engine'
import { formatNumber } from '../lib/charts'
import { createDefaultRules, useAppStore } from '../store/useAppStore'
import type { AlertRule, AlertRuleType, AlertSeverity } from '../types'

interface ParamField {
  key: string
  label: string
  kind: 'number' | 'select'
  min?: number
  max?: number
  step?: number
  options?: { value: string; label: string }[]
}

const PARAM_FIELDS: Record<AlertRuleType, ParamField[]> = {
  trend: [
    { key: 'direction', label: 'Dirección', kind: 'select', options: [{ value: 'up', label: 'Subida' }, { value: 'down', label: 'Bajada' }] },
    { key: 'mode', label: 'Modo', kind: 'select', options: [{ value: 'consecutive', label: 'Día a día' }, { value: 'overall', label: 'Total del periodo' }] },
    { key: 'minDeltaPct', label: 'Cambio mínimo (%)', kind: 'number', min: 0, step: 0.5 },
  ],
  threshold: [
    { key: 'operator', label: 'Operador', kind: 'select', options: [{ value: '>', label: 'Por encima de' }, { value: '<', label: 'Por debajo de' }] },
    { key: 'value', label: 'Umbral (kWh)', kind: 'number', min: 0, step: 0.1 },
  ],
  spike: [
    { key: 'factor', label: 'Factor sobre la mediana', kind: 'number', min: 1, step: 0.1 },
    { key: 'baselineDays', label: 'Días de referencia', kind: 'number', min: 7, step: 1 },
  ],
  peakHour: [
    { key: 'sharePct', label: 'Peso mínimo (%)', kind: 'number', min: 0, max: 100, step: 1 },
    { key: 'topN', label: 'Horas a mostrar', kind: 'number', min: 1, max: 24, step: 1 },
  ],
  peakWeekday: [{ key: 'factor', label: 'Factor sobre la media', kind: 'number', min: 1, step: 0.05 }],
  weekend: [{ key: 'factor', label: 'Factor sobre laborables', kind: 'number', min: 1, step: 0.05 }],
  periodCompare: [
    { key: 'deltaPct', label: 'Cambio mínimo (%)', kind: 'number', min: 0, step: 1 },
    { key: 'direction', label: 'Dirección', kind: 'select', options: [{ value: 'up', label: 'Subida' }, { value: 'down', label: 'Bajada' }] },
  ],
  nightShare: [
    { key: 'fromHour', label: 'Desde hora (0–23)', kind: 'number', min: 0, max: 23, step: 1 },
    { key: 'toHour', label: 'Hasta hora (0–24)', kind: 'number', min: 1, max: 24, step: 1 },
    { key: 'sharePct', label: 'Peso mínimo (%)', kind: 'number', min: 0, max: 100, step: 1 },
  ],
  estimatedShare: [{ key: 'maxPct', label: 'Máximo estimado (%)', kind: 'number', min: 0, max: 100, step: 1 }],
  missingDays: [{ key: 'consecutiveDays', label: 'Días seguidos', kind: 'number', min: 1, step: 1 }],
  streak: [
    { key: 'direction', label: 'Sentido', kind: 'select', options: [{ value: 'above', label: 'Por encima' }, { value: 'below', label: 'Por debajo' }] },
    { key: 'threshold', label: 'Umbral (kWh)', kind: 'number', min: 0, step: 0.1 },
    { key: 'days', label: 'Días seguidos', kind: 'number', min: 1, step: 1 },
  ],
  dataMismatch: [],
  sourceConflict: [],
}

function defaultParams(type: AlertRuleType): Record<string, number | string | boolean> {
  switch (type) {
    case 'trend':
      return { direction: 'up', mode: 'consecutive', minDeltaPct: 2 }
    case 'threshold':
      return { operator: '>', value: 15 }
    case 'spike':
      return { factor: 1.5, baselineDays: 30 }
    case 'peakHour':
      return { sharePct: 20, topN: 3 }
    case 'peakWeekday':
      return { factor: 1.3 }
    case 'weekend':
      return { factor: 1.25 }
    case 'periodCompare':
      return { deltaPct: 15, direction: 'up' }
    case 'nightShare':
      return { fromHour: 0, toHour: 6, sharePct: 35 }
    case 'estimatedShare':
      return { maxPct: 50 }
    case 'missingDays':
      return { consecutiveDays: 2 }
    case 'streak':
      return { direction: 'above', threshold: 10, days: 5 }
    default:
      return {}
  }
}

function severityVariant(severity: AlertSeverity) {
  if (severity === 'critical') return 'danger' as const
  if (severity === 'warning') return 'warning' as const
  return 'info' as const
}

function paramsSummary(rule: AlertRule): string {
  return PARAM_FIELDS[rule.type]
    .map((field) => {
      const value = rule.params[field.key]
      if (value == null) return null
      const option = field.options?.find((candidate) => candidate.value === String(value))
      return `${field.label.split(' (')[0]}: ${option?.label ?? value}`
    })
    .filter(Boolean)
    .join(' · ')
}

export function AlertsPage() {
  const { buckets, hourly } = useData()
  const settings = useAppStore((state) => state.settings)
  const alertRules = useAppStore((state) => state.alertRules)
  const addRule = useAppStore((state) => state.addRule)
  const updateRule = useAppStore((state) => state.updateRule)
  const deleteRule = useAppStore((state) => state.deleteRule)
  const setAlertRules = useAppStore((state) => state.setAlertRules)
  const dismissals = useAppStore((state) => state.dismissals)
  const dismissAlert = useAppStore((state) => state.dismissAlert)
  const restoreDismissal = useAppStore((state) => state.restoreDismissal)
  const clearDismissals = useAppStore((state) => state.clearDismissals)
  const showToast = useAppStore((state) => state.showToast)

  const [draft, setDraft] = useState<AlertRule | null>(null)

  const alerts = useMemo(
    () => evaluateRules(buckets, hourly, alertRules, settings, dismissals),
    [buckets, hourly, alertRules, settings, dismissals],
  )
  const activeDismissals = useMemo(() => {
    const now = Date.now()
    return dismissals.filter((dismissal) => new Date(dismissal.dismissedUntil).getTime() > now)
  }, [dismissals])

  const enabled = alertRules.filter((rule) => rule.enabled).length

  const openNew = () => {
    setDraft({
      id: crypto.randomUUID(),
      name: 'Nueva regla',
      type: 'threshold',
      enabled: true,
      severity: 'warning',
      windowDays: 1,
      params: defaultParams('threshold'),
      cooldownHours: 24,
      createdAt: new Date().toISOString(),
    })
  }

  const saveDraft = () => {
    if (!draft) return
    if (!draft.name.trim()) {
      showToast('Pon un nombre a la regla.', 'error')
      return
    }
    addRule({ ...draft, name: draft.name.trim() })
    showToast('Regla creada.', 'success')
    setDraft(null)
  }

  const resetRules = () => {
    if (!window.confirm('¿Restaurar las reglas de aviso por defecto? Se perderán los cambios.')) return
    setAlertRules(createDefaultRules())
    showToast('Reglas restauradas.', 'success')
  }

  const removeRule = (rule: AlertRule) => {
    if (!window.confirm(`¿Eliminar la regla "${rule.name}"?`)) return
    deleteRule(rule.id)
    showToast('Regla eliminada.', 'success')
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Avisos activos"
          value={alerts.length}
          hint={`${alerts.filter((alert) => alert.severity === 'critical').length} críticos · ${alerts.filter((alert) => alert.severity === 'warning').length} avisos`}
          icon={<Bell className="h-4 w-4" />}
          tone={alerts.length ? 'danger' : 'real'}
        />
        <StatCard
          label="Reglas activas"
          value={`${enabled} / ${alertRules.length}`}
          hint="Puedes activar o desactivar cada regla"
          icon={<ShieldAlert className="h-4 w-4" />}
          tone="accent"
        />
        <StatCard
          label="Silenciados"
          value={activeDismissals.length}
          hint="Avisos ocultos temporalmente"
          icon={<BellOff className="h-4 w-4" />}
          tone="info"
        />
        <StatCard
          label="Datos analizados"
          value={`${buckets.length} días`}
          hint={`${hourly.length} registros horarios`}
          icon={<Bell className="h-4 w-4" />}
          tone="estimated"
        />
      </div>

      <Card>
        <CardHeader
          title="Avisos detectados"
          subtitle="Se recalculan al instante con los datos y las reglas actuales"
          actions={
            <Badge variant={alerts.length ? 'warning' : 'success'}>
              {alerts.length ? `${alerts.length} activos` : 'Todo en orden'}
            </Badge>
          }
        />
        {alerts.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Bell className="h-6 w-6" />}
              title="No hay avisos activos"
              description="Las reglas activas no han detectado nada con los datos del rango actual. Puedes ajustar umbrales o crear una regla nueva."
              action={<Button variant="secondary" size="sm" onClick={openNew}><Plus className="h-3.5 w-3.5" /> Nueva regla</Button>}
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {alerts.map((alert) => (
              <div key={alert.id} className="p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <Badge variant={severityVariant(alert.severity)}>{alert.ruleName}</Badge>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-text">{alert.message}</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {alert.period} · valor {formatNumber(alert.observed, 2)}{alert.unit} · umbral{' '}
                      {formatNumber(alert.threshold, 2)}{alert.unit}
                    </p>
                    {alert.evidence.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {alert.evidence.slice(0, 8).map((item) => (
                          <span
                            key={`${alert.id}-${item.label}`}
                            className="rounded-md border border-border bg-panel-2 px-1.5 py-0.5 text-[10px] text-muted"
                          >
                            {item.label}: <span className="num text-text">{formatNumber(item.value, 2)}</span>
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const hours = alertRules.find((rule) => rule.id === alert.ruleId)?.cooldownHours ?? 24
                      dismissAlert(alert.id, alert.ruleId, hours)
                      showToast(`Aviso silenciado durante ${hours} h.`, 'info')
                    }}
                  >
                    <BellOff className="h-3.5 w-3.5" /> Silenciar
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {activeDismissals.length > 0 ? (
        <Card>
          <CardHeader
            title="Avisos silenciados"
            subtitle="Puedes restaurarlos antes de que caduquen"
            actions={
              <Button variant="ghost" size="sm" onClick={clearDismissals}>
                <Undo2 className="h-3.5 w-3.5" /> Restaurar todos
              </Button>
            }
          />
          <div className="divide-y divide-border">
            {activeDismissals.map((dismissal) => {
              const rule = alertRules.find((candidate) => candidate.id === dismissal.ruleId)
              return (
                <div key={dismissal.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-xs">
                  <BellOff className="h-3.5 w-3.5 text-muted" />
                  <span className="font-medium text-text">{rule?.name ?? dismissal.ruleId}</span>
                  <span className="text-muted">
                    hasta {new Date(dismissal.dismissedUntil).toLocaleString('es-ES')}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto"
                    onClick={() => restoreDismissal(dismissal.id)}
                  >
                    Restaurar
                  </Button>
                </div>
              )
            })}
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader
          title="Reglas de aviso"
          subtitle="Ajusta umbrales, ventanas y severidad"
          actions={
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={resetRules}>
                <RotateCcw className="h-3.5 w-3.5" /> Restaurar
              </Button>
              <Button variant="primary" size="sm" onClick={openNew}>
                <Plus className="h-3.5 w-3.5" /> Nueva regla
              </Button>
            </div>
          }
        />
        <div className="divide-y divide-border">
          {alertRules.map((rule) => (
            <div key={rule.id} className="p-4">
              <div className="flex flex-wrap items-center gap-3">
                <Switch
                  checked={rule.enabled}
                  onChange={(enabled) => updateRule(rule.id, { enabled })}
                  label={rule.enabled ? 'Activa' : 'Inactiva'}
                />
                <Input
                  value={rule.name}
                  onChange={(event) => updateRule(rule.id, { name: event.target.value })}
                  className="h-8 w-56 text-xs"
                  aria-label="Nombre de la regla"
                />
                <Badge variant="muted">{ruleTypeLabel(rule.type)}</Badge>
                <Select
                  value={rule.severity}
                  onChange={(event) => updateRule(rule.id, { severity: event.target.value as AlertSeverity })}
                  className="h-8 w-32 text-xs"
                  aria-label="Severidad"
                >
                  <option value="info">Info</option>
                  <option value="warning">Aviso</option>
                  <option value="critical">Crítico</option>
                </Select>
                <label className="flex items-center gap-1 text-[11px] text-muted">
                  Ventana
                  <Input
                    type="number"
                    min={1}
                    max={365}
                    value={rule.windowDays}
                    onChange={(event) => updateRule(rule.id, { windowDays: Math.max(1, Number(event.target.value) || 1) })}
                    className="h-8 w-20 text-xs"
                  />
                  días
                </label>
                <label className="flex items-center gap-1 text-[11px] text-muted">
                  Silencio
                  <Input
                    type="number"
                    min={1}
                    max={720}
                    value={rule.cooldownHours}
                    onChange={(event) => updateRule(rule.id, { cooldownHours: Math.max(1, Number(event.target.value) || 1) })}
                    className="h-8 w-20 text-xs"
                  />
                  h
                </label>
                <Button variant="ghost" size="icon" className="ml-auto" onClick={() => removeRule(rule)} aria-label="Eliminar regla">
                  <Trash2 className="h-4 w-4 text-danger" />
                </Button>
              </div>

              {PARAM_FIELDS[rule.type].length > 0 ? (
                <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                  {PARAM_FIELDS[rule.type].map((field) => (
                    <Field key={field.key} label={field.label}>
                      {field.kind === 'select' ? (
                        <Select
                          value={String(rule.params[field.key] ?? '')}
                          onChange={(event) =>
                            updateRule(rule.id, { params: { ...rule.params, [field.key]: event.target.value } })
                          }
                          className="h-8 text-xs"
                        >
                          {field.options?.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <Input
                          type="number"
                          min={field.min}
                          max={field.max}
                          step={field.step}
                          value={Number(rule.params[field.key] ?? 0)}
                          onChange={(event) =>
                            updateRule(rule.id, {
                              params: { ...rule.params, [field.key]: Number(event.target.value) },
                            })
                          }
                          className="h-8 text-xs"
                        />
                      )}
                    </Field>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-muted">
                  Esta regla no tiene parámetros: se dispara cuando detecta el problema en los datos.
                </p>
              )}

              {paramsSummary(rule) ? (
                <p className="mt-2 text-[11px] text-muted-2">Configuración: {paramsSummary(rule)}</p>
              ) : null}
            </div>
          ))}
        </div>
      </Card>

      <Modal
        open={draft != null}
        onClose={() => setDraft(null)}
        title="Nueva regla de aviso"
        subtitle="Se evaluará junto al resto de reglas sobre los datos filtrados"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={saveDraft}>
              <Plus className="h-4 w-4" /> Crear regla
            </Button>
          </div>
        }
      >
        {draft ? (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nombre">
                <Input
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  placeholder="Ej. Consumo diario alto"
                />
              </Field>
              <Field label="Tipo">
                <Select
                  value={draft.type}
                  onChange={(event) => {
                    const type = event.target.value as AlertRuleType
                    setDraft({ ...draft, type, params: defaultParams(type) })
                  }}
                >
                  {(Object.keys(PARAM_FIELDS) as AlertRuleType[]).map((type) => (
                    <option key={type} value={type}>
                      {ruleTypeLabel(type)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Severidad">
                <Select
                  value={draft.severity}
                  onChange={(event) => setDraft({ ...draft, severity: event.target.value as AlertSeverity })}
                >
                  <option value="info">Info</option>
                  <option value="warning">Aviso</option>
                  <option value="critical">Crítico</option>
                </Select>
              </Field>
              <Field label="Ventana (días)">
                <Input
                  type="number"
                  min={1}
                  max={365}
                  value={draft.windowDays}
                  onChange={(event) => setDraft({ ...draft, windowDays: Math.max(1, Number(event.target.value) || 1) })}
                />
              </Field>
            </div>

            {PARAM_FIELDS[draft.type].length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {PARAM_FIELDS[draft.type].map((field) => (
                  <Field key={field.key} label={field.label}>
                    {field.kind === 'select' ? (
                      <Select
                        value={String(draft.params[field.key] ?? '')}
                        onChange={(event) =>
                          setDraft({ ...draft, params: { ...draft.params, [field.key]: event.target.value } })
                        }
                      >
                        {field.options?.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </Select>
                    ) : (
                      <Input
                        type="number"
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        value={Number(draft.params[field.key] ?? 0)}
                        onChange={(event) =>
                          setDraft({
                            ...draft,
                            params: { ...draft.params, [field.key]: Number(event.target.value) },
                          })
                        }
                      />
                    )}
                  </Field>
                ))}
              </div>
            ) : null}

            <div className="rounded-xl border border-border bg-panel-2/60 p-3 text-[11px] leading-5 text-muted">
              Las reglas se evalúan solo en la app, sin notificaciones del navegador. Si silencias un
              aviso, se ocultará durante el tiempo indicado en la regla.
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
