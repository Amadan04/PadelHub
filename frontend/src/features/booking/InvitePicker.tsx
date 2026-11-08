import { useEffect, useId, useState, type KeyboardEvent } from 'react'
import { Avatar } from '@/components/ui'
import { inputClass } from '@/components/ui/styles'
import { cn } from '@/lib/cn'
import { emailInitials, isEmail, useRecentPlayers, useUserSearch, type Invitee, type Person } from './api'

export const MAX_INVITEES = 3

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

const firstName = (n: string) => n.split(' ')[0] ?? n
const fromPerson = (p: Person): Invitee => ({
  key: p.userId,
  userId: p.userId,
  name: p.name,
  initials: p.initials,
})

function PersonChip({
  on,
  initials,
  label,
  disabled,
  onClick,
}: {
  on: boolean
  initials: string
  label: string
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 rounded-control py-[5px] pr-3 pl-[5px] text-[13px] disabled:cursor-not-allowed disabled:opacity-50',
        on
          ? 'border-[1.5px] border-court bg-court-tint font-semibold text-court'
          : 'border border-border bg-surface font-medium',
      )}
    >
      <Avatar initials={initials} size={26} tone={on ? 'court' : 'fill'} />
      {on ? `${label} ✓` : `+ ${label}`}
    </button>
  )
}

/**
 * "Invite your friends" (1f): recent players as toggle chips plus a typeahead (`/users/search`, ≥ 3 chars) that
 * also offers "Invite {email} by email" for a valid address with no account. Max 3 invitees (4 players).
 */
export function InvitePicker({ value, onChange }: { value: Invitee[]; onChange: (v: Invitee[]) => void }) {
  const recent = useRecentPlayers(true)
  const [q, setQ] = useState('')
  const dq = useDebounced(q, 250)
  const search = useUserSearch(dq)
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(false)
  const listId = useId()
  const hintId = useId()
  const full = value.length >= MAX_INVITEES
  const has = (key: string) => value.some((v) => v.key === key)

  const toggle = (inv: Invitee) => {
    if (has(inv.key)) onChange(value.filter((v) => v.key !== inv.key))
    else if (!full) onChange([...value, inv])
  }

  const term = dq.trim()
  const results = (term.length >= 3 ? (search.data ?? []) : []).filter((p) => !has(p.userId))
  const emailKey = `email:${term.toLowerCase()}`
  const offerEmail =
    isEmail(term) && !search.isFetching && search.data?.length === 0 && !has(emailKey) && term === q.trim()
  const options: Invitee[] = [
    ...results.map(fromPerson),
    ...(offerEmail
      ? [
          {
            key: emailKey,
            email: term.toLowerCase(),
            name: term.toLowerCase(),
            initials: emailInitials(term),
          },
        ]
      : []),
  ]
  const showList = open && !full && options.length > 0

  const pick = (inv: Invitee) => {
    toggle(inv)
    setQ('')
    setActive(0)
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!showList) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % options.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a - 1 + options.length) % options.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const o = options[active]
      if (o) pick(o)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  // chips: recent players, then anyone added by search who isn't one of them
  const recentList = (recent.data ?? []).map(fromPerson)
  const extra = value.filter((v) => !recentList.some((r) => r.key === v.key))
  const chips = [...recentList, ...extra]

  return (
    <div className="flex flex-col gap-3">
      {chips.length > 0 && (
        <div role="group" aria-label="Recent players" className="flex flex-wrap gap-2">
          {chips.map((p) => {
            const on = has(p.key)
            return (
              <PersonChip
                key={p.key}
                on={on}
                initials={p.initials}
                label={p.email ?? firstName(p.name)}
                disabled={!on && full}
                onClick={() => toggle(p)}
              />
            )
          })}
        </div>
      )}
      <div className="relative">
        <label htmlFor={`${listId}-in`} className="sr-only">
          Invite by username or email
        </label>
        <input
          id={`${listId}-in`}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList ? `${listId}-${active}` : undefined}
          aria-describedby={full ? hintId : undefined}
          autoComplete="off"
          disabled={full}
          placeholder="+ Invite by username or email"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKey}
          className={cn(inputClass, 'w-full')}
        />
        {showList && (
          <ul
            id={listId}
            role="listbox"
            aria-label="People"
            className="absolute inset-x-0 top-full z-10 m-0 mt-1 list-none overflow-hidden rounded-control border border-border bg-surface p-1 shadow-card"
          >
            {options.map((o, i) => (
              // combobox pattern: keys go to the input (aria-activedescendant); the option only needs the click
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events
              <li
                key={o.key}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(o)}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-control px-2.5 text-sm font-medium',
                  i === active && 'bg-court-tint',
                )}
              >
                <Avatar initials={o.initials} size={26} />
                {o.email ? `Invite ${o.email} by email` : o.name}
              </li>
            ))}
          </ul>
        )}
      </div>
      {full && (
        <p id={hintId} className="m-0 text-xs font-medium text-muted">
          Max 4 players
        </p>
      )}
      {q.trim().length > 0 && q.trim().length < 3 && (
        <p className="m-0 text-xs font-medium text-muted">
          Type at least 3 letters of a username, or a full email.
        </p>
      )}
    </div>
  )
}
