// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

/**
 * Devuelve `count` junto a la forma singular o plural del sustantivo.
 * Ejemplo: plural(1, 'día', 'días') → "1 día"; plural(3, 'día', 'días') → "3 días".
 */
export function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`
}
