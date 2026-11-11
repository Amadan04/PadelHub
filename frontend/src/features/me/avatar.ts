import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'
import type { User } from '@/api/types'
import { useAuth } from '@/auth/context'

/** Profile pictures (P-27): the browser crops to a 256 px square and shrinks it before upload. */
export const AVATAR_SIZE = 256
const MAX_BYTES = 100 * 1024

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error ?? new Error('read failed'))
    r.readAsDataURL(blob)
  })
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

/**
 * Centre-crops any photo the browser can decode to a square, scales it to 256 px and encodes it as WebP
 * (JPEG where the browser can't write WebP), lowering the quality until it fits in 100 KB.
 */
export async function prepareAvatar(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Pick a photo (JPEG, PNG, WebP or HEIC).')
  let bmp: ImageBitmap
  try {
    bmp = await createImageBitmap(file)
  } catch {
    throw new Error("That photo couldn't be opened. Try a JPEG or PNG.")
  }
  const side = Math.min(bmp.width, bmp.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = AVATAR_SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error("Your browser can't resize photos.")
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    bmp,
    (bmp.width - side) / 2,
    (bmp.height - side) / 2,
    side,
    side,
    0,
    0,
    AVATAR_SIZE,
    AVATAR_SIZE,
  )
  bmp.close()
  for (const q of [0.85, 0.7, 0.55]) {
    for (const type of ['image/webp', 'image/jpeg']) {
      const blob = await encode(canvas, type, q)
      // a browser that can't write WebP silently returns PNG; skip it and try JPEG
      if (blob && blob.type === type && blob.size <= MAX_BYTES) return toDataUrl(blob)
    }
  }
  throw new Error('That photo is too detailed to shrink. Try another one.')
}

/** The signed-in user's picture as a data URL, or null. Cached per version (avatarUpdatedAt). */
export function useMyAvatar(user: Pick<User, 'id' | 'avatarUpdatedAt'> | null | undefined): string | null {
  const v = user?.avatarUpdatedAt ?? null
  const q = useQuery({
    queryKey: ['avatar', user?.id, v],
    enabled: Boolean(user && v),
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    queryFn: async ({ signal }) => {
      const res = await api<Response>('/me/avatar', { raw: true, signal, query: { v } })
      return toDataUrl(await res.blob())
    },
  })
  return v ? (q.data ?? null) : null
}

export function useAvatarMutations() {
  const { setUser } = useAuth()
  const upload = useMutation({
    mutationFn: async (file: File) =>
      api<User>('/me/avatar', { method: 'PUT', body: { image: await prepareAvatar(file) } }),
    onSuccess: (u) => setUser(u),
  })
  const remove = useMutation({
    mutationFn: () => api<User>('/me/avatar', { method: 'DELETE' }),
    onSuccess: (u) => setUser(u),
  })
  return { upload, remove }
}
