/** BR-40: share = floor(P / n); leftover fils go to the booker (index 0). Mirrors backend/app/services/splits.py. */
export function equalSplit(totalFils: number, n: number): number[] {
  if (n < 1) throw new Error('at least one player')
  const share = Math.floor(totalFils / n)
  const shares = Array.from({ length: n }, () => share)
  shares[0] = share + (totalFils - share * n)
  return shares
}

export function leftover(totalFils: number, n: number): number {
  return totalFils - Math.floor(totalFils / n) * n
}
