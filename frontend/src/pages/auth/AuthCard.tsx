import type { ReactNode } from 'react'

/** Auth layout: centred column (max 440), "← Back", condensed H1 36px, muted sub. */
export function AuthCard({
  title,
  sub,
  onBack,
  children,
}: {
  title: string
  sub?: ReactNode
  onBack?: () => void
  children: ReactNode
}) {
  return (
    <div className="flex flex-1 justify-center overflow-x-hidden px-5 pt-3 pb-10">
      <div className="flex w-full max-w-auth flex-col gap-[18px] pt-[clamp(0px,3svh,40px)]">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="min-h-11 self-start py-1.5 text-sm font-semibold text-muted"
          >
            ← Back
          </button>
        )}
        <div className="flex flex-col gap-1.5">
          <h1 className="display m-0 text-[36px] leading-none">{title}</h1>
          {sub && <p className="m-0 text-muted">{sub}</p>}
        </div>
        {children}
      </div>
    </div>
  )
}
