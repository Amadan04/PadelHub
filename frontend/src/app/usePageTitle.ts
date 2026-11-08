import { useEffect } from 'react'

/** Page <title> per route: "Find a court · PadelHub". */
export function usePageTitle(title: string | null | undefined): void {
  useEffect(() => {
    document.title = title ? `${title} · PadelHub` : 'PadelHub'
  }, [title])
}
