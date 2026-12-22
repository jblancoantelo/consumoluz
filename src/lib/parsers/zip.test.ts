// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { extractXlsxFromZip } from './zip'

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

function fakeXlsx(marker: string): Uint8Array {
  return new TextEncoder().encode(`xlsx:${marker}`)
}

describe('extractXlsxFromZip', () => {
  it('busca recursivamente en varias carpetas con distintos niveles', () => {
    const zip = zipSync({
      '2025/01/2025-01-01.xlsx': fakeXlsx('a'),
      '2026/03/15/2026-03-15.xlsx': fakeXlsx('b'),
      'suelto.xlsx': fakeXlsx('c'),
      '2025/01/notas.txt': new TextEncoder().encode('no es excel'),
    })

    const files = extractXlsxFromZip(toArrayBuffer(zip))
    expect(files.map((file) => file.name).sort()).toEqual([
      '2025-01-01.xlsx',
      '2026-03-15.xlsx',
      'suelto.xlsx',
    ])
    expect(new TextDecoder().decode(files[0].buffer)).toBe('xlsx:a')
  })

  it('descarta basura de macOS, temporales y ocultos en cualquier nivel', () => {
    const zip = zipSync({
      'carpeta/__MACOSX/._real.xlsx': fakeXlsx('mac'),
      'carpeta/._real.xlsx': fakeXlsx('mac2'),
      'carpeta/~$real.xlsx': fakeXlsx('temp'),
      'carpeta/.oculto.xlsx': fakeXlsx('hidden'),
      'carpeta/real.xlsx': fakeXlsx('ok'),
    })

    const files = extractXlsxFromZip(toArrayBuffer(zip))
    expect(files.map((file) => file.name)).toEqual(['real.xlsx'])
  })

  it('entra en ZIP anidados dentro de carpetas', () => {
    const inner = zipSync({
      '2026/04/2026-04-01.xlsx': fakeXlsx('inner'),
    })
    const outer = zipSync({
      'exportaciones/abr-2026.zip': inner,
      'exportaciones/2026/2026-05-01.xlsx': fakeXlsx('outer'),
    })

    const files = extractXlsxFromZip(toArrayBuffer(outer))
    expect(files.map((file) => file.name).sort()).toEqual(['2026-04-01.xlsx', '2026-05-01.xlsx'])
  })

  it('ignora entradas de directorio y ZIP anidados corruptos', () => {
    const zip = zipSync({
      'vacia/': new Uint8Array(0),
      'roto.zip': new TextEncoder().encode('no es un zip'),
      'valido/2026-01-01.xlsx': fakeXlsx('ok'),
    })

    const files = extractXlsxFromZip(toArrayBuffer(zip))
    expect(files.map((file) => file.name)).toEqual(['2026-01-01.xlsx'])
  })
})
