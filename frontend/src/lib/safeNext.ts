/**
 * Accept a post-login return path only when it's a same-site path: starts with a single "/", and no backslash or
 * control character anywhere (browsers read "/\evil.com" as "//evil.com"; GHSA-wrjc-x8rr-h8h6).
 */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || next[0] !== '/' || next[1] === '/' || next.length > 2000) return null
  for (let i = 0; i < next.length; i++) {
    const c = next.charCodeAt(i)
    if (c === 0x5c || c < 0x20 || c === 0x7f) return null // backslash, control characters
  }
  return next
}
