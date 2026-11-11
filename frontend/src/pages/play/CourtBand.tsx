import type { ReactNode } from 'react'

const TAPE_REPEATS = 40

/** The net on the band's bottom edge: branded tape, perspective mesh with a bottom cord, posts, cast shadow. */
function Net() {
  return (
    <div className="court-net" aria-hidden="true" data-testid="court-net">
      <div className="court-net__shadow" />
      <div className="court-net__mesh" />
      <div className="court-net__tape">
        {Array.from({ length: TAPE_REPEATS }, (_, i) => (
          <span key={i} className="contents">
            <span className="court-net__word">PADELHUB</span>
            <span className="court-net__dot" />
          </span>
        ))}
      </div>
      <div className="court-net__post left-0" />
      <div className="court-net__post right-0" />
    </div>
  )
}

/**
 * Play tab header band (design_update_play_tab §1–2): full-bleed court blue with stripes and a top-down court
 * drawing, its height set by its content, and the net on its bottom edge. On phones it also covers the 50 px
 * top spacer so the blue runs to the top of the screen.
 */
export function CourtBand({ children }: { children: ReactNode }) {
  return (
    <div className="court-band -mt-[50px] pt-[50px] desk:mt-0 desk:pt-0" data-testid="court-band">
      <div className="court-band__art" aria-hidden="true">
        <div className="court-band__stripes" />
        <div className="court-band__court">
          <span className="net-line" />
          <span className="service-l" />
          <span className="service-r" />
          <span className="centre" />
          <span className="ball" />
        </div>
      </div>
      <div className="relative mx-auto flex w-full max-w-play flex-col gap-[18px] px-[clamp(16px,3cqw,40px)] pt-4 pb-6">
        {children}
        <div aria-hidden="true" className="h-[30px]" />
      </div>
      <Net />
    </div>
  )
}
