import { useEffect, useState } from 'react'

export function App() {
  const [status, setStatus] = useState<string>('checking')

  useEffect(() => {
    fetch('/api/v1/health')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((h: { status: string }) => setStatus(h.status))
      .catch(() => setStatus('unreachable'))
  }, [])

  return (
    <main id="content" style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1>PadelHub</h1>
      <p>API: {status}</p>
    </main>
  )
}
