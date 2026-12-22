// Aviso corto que se va solo. notice es { text, id }: un id nuevo reinicia el tiempo.

import { useEffect } from 'react'

const DURATION_MS = 2600

export default function Notice({ notice, onDone }) {
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(onDone, DURATION_MS)
    return () => clearTimeout(timer)
  }, [notice, onDone])

  return (
    <div className="notice-area" role="status" aria-live="polite">
      {notice && (
        <div key={notice.id} className="notice">
          {notice.text}
        </div>
      )}
    </div>
  )
}
