/** Money is integer fils (1 BHD = 1000 fils). The API sends "12.000" strings; never add floats. */

export function parseBhd(value: string | number): number {
  const s = typeof value === 'number' ? value.toFixed(3) : value.trim()
  const m = /^(-)?(\d+)(?:\.(\d{1,3}))?$/.exec(s)
  if (!m) throw new Error(`Not a BHD amount: ${String(value)}`)
  const fils = Number(m[2]) * 1000 + Number((m[3] ?? '').padEnd(3, '0'))
  return m[1] ? -fils : fils
}

/** "12.000" (no currency) */
export function filsToStr(fils: number): string {
  const sign = fils < 0 ? '-' : ''
  const abs = Math.abs(Math.trunc(fils))
  return `${sign}${Math.floor(abs / 1000)}.${String(abs % 1000).padStart(3, '0')}`
}

/** "BHD 12.000" */
export function formatBhd(fils: number): string {
  return `BHD ${filsToStr(fils)}`
}
