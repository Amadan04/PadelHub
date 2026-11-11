import { useRef } from 'react'
import type { ApiError } from '@/api/client'
import type { User } from '@/api/types'
import { Avatar, Button } from '@/components/ui'
import { useToast } from '@/components/ui/toast-context'
import { useAvatarMutations, useMyAvatar } from '@/features/me/avatar'

/** The profile picture on the Me page, with Change / Remove (FR24, P-27). */
export function AvatarPicker({ user }: { user: User }) {
  const src = useMyAvatar(user)
  const { upload, remove } = useAvatarMutations()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const busy = upload.isPending || remove.isPending
  const fail = (e: unknown) =>
    toast((e as ApiError | Error).message || "Couldn't save the picture. Try again.")

  return (
    <div className="flex flex-none flex-col items-center gap-1">
      <Avatar
        initials={user.initials}
        src={src}
        size={72}
        tone="court"
        className="!text-2xl"
        label={src ? `${user.name}'s profile picture` : undefined}
      />
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) upload.mutate(file, { onSuccess: () => toast('Profile picture saved.'), onError: fail })
        }}
      />
      <div className="flex gap-2">
        <Button
          variant="link"
          size="sm"
          className="!px-0 text-xs"
          loading={upload.isPending}
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {src ? 'Change' : 'Add photo'}
        </Button>
        {user.avatarUpdatedAt && (
          <Button
            variant="danger-text"
            size="sm"
            className="!px-0 text-xs"
            disabled={busy}
            onClick={() =>
              remove.mutate(undefined, { onSuccess: () => toast('Profile picture removed.'), onError: fail })
            }
          >
            Remove
          </Button>
        )}
      </div>
    </div>
  )
}
