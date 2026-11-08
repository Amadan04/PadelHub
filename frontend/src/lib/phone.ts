/** Reduce a typed or autofilled phone ("+973 3333 4444", "00973…", "3333-4444") to the 8-digit local number. */
export function localPhone(raw: string): string {
  let d = raw.replace(/\D/g, '')
  if (d.length > 8 && d.startsWith('00973')) d = d.slice(5)
  else if (d.length > 8 && d.startsWith('973')) d = d.slice(3)
  return d.slice(0, 8)
}
