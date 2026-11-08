import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ApiError } from '@/api/client'
import { useAuth } from '@/auth/context'
import { Avatar, Button, ChipButton, EmptyState, Notice, Skeleton } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { inputClass } from '@/components/ui/styles'
import { useToast } from '@/components/ui/toast-context'
import {
  adminActions,
  ROLE_LABEL,
  useAdminClubs,
  useAdminUsers,
  type AdminUser,
  type Role,
} from '@/features/admin/api'
import { cn } from '@/lib/cn'
import { LoadMore } from './LoadMore'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'player', label: 'Players' },
  { key: 'club_manager', label: 'Managers' },
  { key: 'admin', label: 'Admins' },
  { key: 'deactivated', label: 'Deactivated' },
] as const

function RoleSheet({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [role, setRole] = useState<Role>(user.role)
  const [clubId, setClubId] = useState(user.club?.id ?? '')
  const clubs = useAdminClubs(undefined)
  const clubList = clubs.data?.pages.flatMap((p) => p.items) ?? []
  const m = useMutation({
    mutationFn: () =>
      adminActions.patchUser(user.id, { role, clubId: role === 'club_manager' ? clubId : null }),
    onSuccess: (u) => {
      toast(`${u.name}: ${ROLE_LABEL[u.role]}${u.club ? ` at ${u.club.name}` : ''}. They'll log in again.`)
      void qc.invalidateQueries({ queryKey: ['admin'] })
      onClose()
    },
  })
  const unchanged = role === user.role && (role !== 'club_manager' || clubId === (user.club?.id ?? ''))
  return (
    <Sheet
      open
      onOpenChange={(o) => !o && !m.isPending && onClose()}
      title={user.name}
      description={user.email}
    >
      <div className="flex flex-col gap-3">
        <div role="radiogroup" aria-label="Role" className="flex flex-col gap-2">
          {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={role === r}
              onClick={() => setRole(r)}
              className={cn(
                'rounded-control px-3.5 py-[13px] text-left text-sm',
                role === r
                  ? 'border-[1.5px] border-court bg-court-tint font-semibold text-court'
                  : 'border border-border bg-bg font-medium',
              )}
            >
              {ROLE_LABEL[r]}
            </button>
          ))}
        </div>
        {role === 'club_manager' && (
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold" htmlFor="role-club">
            Club
            <select
              id="role-club"
              value={clubId}
              onChange={(e) => setClubId(e.target.value)}
              className={inputClass}
            >
              <option value="">Choose a club…</option>
              {clubList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <p className="m-0 text-xs font-medium text-muted">
          They'll be signed out everywhere and log in with the new role.
        </p>
        {m.error && (
          <Notice tone="danger" role="alert">
            {(m.error as ApiError).message}
          </Notice>
        )}
        <Button
          size="lg"
          disabled={unchanged || (role === 'club_manager' && !clubId)}
          loading={m.isPending}
          onClick={() => m.mutate()}
        >
          Save role
        </Button>
      </div>
    </Sheet>
  )
}

function DeactivateSheet({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const m = useMutation({
    mutationFn: () => adminActions.patchUser(user.id, { status: 'deactivated' }),
    onSuccess: (u) => {
      toast(
        `${u.name} is deactivated.${u.bookingsCancelled ? ` ${u.bookingsCancelled} upcoming booking${u.bookingsCancelled === 1 ? '' : 's'} cancelled and refunded.` : ''}`,
      )
      void qc.invalidateQueries({ queryKey: ['admin'] })
      onClose()
    },
  })
  return (
    <Sheet
      open
      onOpenChange={(o) => !o && !m.isPending && onClose()}
      title={`Deactivate ${user.name}?`}
      description="They're signed out at once and can't log in. Upcoming bookings they made are cancelled with full refunds, and everyone on them is told."
    >
      <div className="flex flex-col gap-2.5">
        {m.error && (
          <Notice tone="danger" role="alert">
            {(m.error as ApiError).message}
          </Notice>
        )}
        <Button size="lg" variant="danger" loading={m.isPending} onClick={() => m.mutate()}>
          Deactivate
        </Button>
        <Button size="lg" variant="ghost" disabled={m.isPending} onClick={onClose}>
          Keep active
        </Button>
      </div>
    </Sheet>
  )
}

function UserRow({
  u,
  self,
  onRole,
  onDeactivate,
}: {
  u: AdminUser
  self: boolean
  onRole: () => void
  onDeactivate: () => void
}) {
  const qc = useQueryClient()
  const toast = useToast()
  const reactivate = useMutation({
    mutationFn: () => adminActions.patchUser(u.id, { status: 'active' }),
    onSuccess: () => {
      toast(`${u.name} is active again.`)
      void qc.invalidateQueries({ queryKey: ['admin'] })
    },
  })
  const active = u.status === 'active'
  return (
    <li className="flex flex-wrap items-center gap-3 border-b border-border px-[18px] py-3.5 last:border-b-0">
      <Avatar initials={u.initials} size={36} />
      <div className="min-w-[160px] flex-1">
        <div className="text-sm font-semibold">
          {u.name}
          {self && <span className="ml-1.5 text-xs font-medium text-muted">(you)</span>}
        </div>
        <div className="text-xs font-medium [overflow-wrap:anywhere] text-muted">
          {u.email}
          {u.club ? ` · ${u.club.name}` : ''}
        </div>
      </div>
      <button
        type="button"
        disabled={self}
        onClick={onRole}
        aria-label={`Role: ${ROLE_LABEL[u.role]}. Change role for ${u.name}`}
        className="rounded-control bg-fill px-2.5 py-[5px] text-xs font-semibold whitespace-nowrap hover:bg-border disabled:opacity-60"
      >
        {ROLE_LABEL[u.role]}
      </button>
      <button
        type="button"
        disabled={self || reactivate.isPending}
        onClick={() => (active ? onDeactivate() : reactivate.mutate())}
        aria-label={`${active ? 'Active' : 'Deactivated'}. ${active ? 'Deactivate' : 'Reactivate'} ${u.name}`}
        className={cn(
          'min-h-9 w-[108px] rounded-control px-3 py-2 text-xs font-semibold whitespace-nowrap disabled:opacity-60',
          active ? 'bg-court-tint text-court' : 'bg-neutral-tint text-danger',
        )}
      >
        {active ? 'Active' : 'Deactivated'}
      </button>
    </li>
  )
}

/** Users (BR-101): search, filters, role change, activate/deactivate. */
export function UsersTab() {
  const [params, setParams] = useSearchParams()
  const { user: me } = useAuth()
  const filter = params.get('filter') ?? 'all'
  const [text, setText] = useState(params.get('q') ?? '')
  const q = params.get('q') ?? ''
  // debounce typing into the URL
  useEffect(() => {
    const t = setTimeout(() => {
      if (text.trim() !== q)
        setParams(
          (p) => {
            const n = new URLSearchParams(p)
            if (text.trim()) n.set('q', text.trim())
            else n.delete('q')
            return n
          },
          { replace: true },
        )
    }, 300)
    return () => clearTimeout(t)
  }, [text, q, setParams])
  const role = ['player', 'club_manager', 'admin'].includes(filter) ? filter : undefined
  const status = filter === 'deactivated' ? 'deactivated' : undefined
  const list = useAdminUsers(q || undefined, role, status)
  const items = list.data?.pages.flatMap((p) => p.items) ?? []
  const [roleFor, setRoleFor] = useState<AdminUser | null>(null)
  const [deactivating, setDeactivating] = useState<AdminUser | null>(null)

  return (
    <section aria-label="Users" className="flex flex-col gap-4">
      <input
        type="search"
        aria-label="Search users"
        placeholder="Search name, email, username or phone"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={inputClass}
      />
      <div role="group" aria-label="Filter users" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <ChipButton
            key={f.key}
            tone={filter === f.key ? 'selected-ink' : 'neutral'}
            pressed={filter === f.key}
            onClick={() =>
              setParams(
                (p) => {
                  const n = new URLSearchParams(p)
                  if (f.key === 'all') n.delete('filter')
                  else n.set('filter', f.key)
                  return n
                },
                { replace: true },
              )
            }
          >
            {f.label}
          </ChipButton>
        ))}
      </div>
      {list.isPending && <Skeleton height={240} />}
      {list.isError && <Notice tone="danger">{(list.error as ApiError).message}</Notice>}
      {list.isSuccess && items.length === 0 && (
        <EmptyState title="No users match." body="Try another name, email or filter." />
      )}
      {items.length > 0 && (
        <ul className="m-0 list-none overflow-hidden rounded-card border border-border bg-surface p-0">
          {items.map((u) => (
            <UserRow
              key={u.id}
              u={u}
              self={u.id === me?.id}
              onRole={() => setRoleFor(u)}
              onDeactivate={() => setDeactivating(u)}
            />
          ))}
        </ul>
      )}
      <LoadMore q={list} />
      {roleFor && <RoleSheet user={roleFor} onClose={() => setRoleFor(null)} />}
      {deactivating && <DeactivateSheet user={deactivating} onClose={() => setDeactivating(null)} />}
    </section>
  )
}
