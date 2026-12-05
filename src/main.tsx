// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Registra el service worker en modo prompt y expone el estado de actualización.
import './pwa/update'
import App from './App'
import './index.css'

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
