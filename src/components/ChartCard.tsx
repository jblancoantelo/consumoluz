// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { useState, type ReactNode } from 'react'
import { Maximize2 } from 'lucide-react'
import { EChart, type ChartOption } from './EChart'
import { Button, Card, CardHeader, Modal, cn } from './ui'

export function ChartCard({
  title,
  subtitle,
  actions,
  option,
  height = 320,
  footer,
  className,
}: {
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  option: ChartOption
  height?: number
  footer?: ReactNode
  className?: string
}) {
  const [fullscreen, setFullscreen] = useState(false)
  return (
    <>
      <Card className={cn('min-w-0', className)}>
        <CardHeader
          title={title}
          subtitle={subtitle}
          actions={
            <>
              {actions}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setFullscreen(true)}
                aria-label="Pantalla completa"
                title="Pantalla completa"
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
            </>
          }
        />
        <div className="px-2 py-2">
          <EChart option={option} height={height} />
        </div>
        {footer ? <div className="border-t border-border px-4 py-2 text-xs text-muted">{footer}</div> : null}
      </Card>
      <Modal
        open={fullscreen}
        onClose={() => setFullscreen(false)}
        title={title}
        subtitle={subtitle}
        width="max-w-7xl"
      >
        <EChart option={option} height="72vh" />
      </Modal>
    </>
  )
}
