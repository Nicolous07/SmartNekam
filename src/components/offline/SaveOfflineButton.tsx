'use client'

import { useState } from 'react'
import { CheckCircle2, Download, Loader2 } from 'lucide-react'

const OFFLINE_CACHE = 'smartnekam-offline-content-v1'
const MAX_OFFLINE_FILE_BYTES = 80 * 1024 * 1024

type SaveOfflineButtonProps = {
  url: string | null | undefined
  title: string
  fileName?: string
  compact?: boolean
  showLibraryLink?: boolean
  watermark?: boolean
}

function safeFileName(value: string) {
  return value.replace(/[\\/:*?"<>|]/g, '-').trim().slice(0, 120) || 'smartnekam-file'
}

export default function SaveOfflineButton({
  url,
  title,
  fileName,
  compact = false,
  showLibraryLink = false,
  watermark = false,
}: SaveOfflineButtonProps) {
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  async function saveOffline() {
    if (!url || busy) return
    setBusy(true)
    setError('')
    try {
      const source = new URL(url, window.location.origin)
      const sameOrigin = source.origin === window.location.origin
      const isSupabaseStorage = source.hostname.endsWith('.supabase.co')
        && source.pathname.includes('/storage/v1/object/')
      if (!sameOrigin && !isSupabaseStorage) {
        throw new Error('Kwa sasa hifadhi offline inapatikana kwa maudhui ya SmartNekam pekee.')
      }

      const response = await fetch(source.href, {
        method: 'GET',
        mode: 'cors',
        credentials: sameOrigin ? 'same-origin' : 'omit',
        cache: 'no-store',
      })
      if (!response.ok) {
        throw new Error('Imeshindikana kupakua maudhui. Fungua tena ukurasa ukiwa na intaneti kisha ujaribu.')
      }

      const responseType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
      if (responseType === 'text/html' || responseType.includes('javascript')) {
        throw new Error('Link hii haionyeshi faili linaloweza kuhifadhiwa offline.')
      }
      const declaredSize = Number(response.headers.get('content-length') || 0)
      if (declaredSize > MAX_OFFLINE_FILE_BYTES) {
        throw new Error('Faili limezidi 80 MB. Pakua kwenye kifaa badala ya kulihifadhi ndani ya SmartNekam.')
      }

      let blob = await response.blob()
      if (blob.size > MAX_OFFLINE_FILE_BYTES) {
        throw new Error('Faili limezidi 80 MB. Pakua kwenye kifaa badala ya kulihifadhi ndani ya SmartNekam.')
      }

      let savedName = safeFileName(fileName || title)
      const contentType = (blob.type || responseType || 'application/octet-stream').toLowerCase()
      if (watermark && contentType.includes('pdf')) {
        const { watermarkLibraryDownload } = await import('@/lib/libraryWatermark')
        const watermarked = await watermarkLibraryDownload(blob, savedName)
        blob = watermarked.blob
        savedName = safeFileName(watermarked.fileName)
      }

      const storage = navigator.storage
      if (storage?.estimate) {
        const estimate = await storage.estimate()
        if (estimate.quota && typeof estimate.usage === 'number'
          && estimate.quota - estimate.usage < blob.size + 1024 * 1024) {
          throw new Error('Nafasi ya kuhifadhi kwenye kifaa imekaribia kujaa. Futa baadhi ya vitu vya offline kisha ujaribu tena.')
        }
      }
      if (storage?.persist) await storage.persist().catch(() => false)

      const id = crypto.randomUUID()
      const headers = new Headers()
      headers.set('Content-Type', blob.type || contentType)
      headers.set('Content-Length', String(blob.size))
      headers.set('Accept-Ranges', 'bytes')
      headers.set('Content-Disposition', 'inline; filename="' + savedName.replace(/"/g, '') + '"')
      headers.set('X-SmartNekam-Title', encodeURIComponent(title.slice(0, 180)))
      headers.set('X-SmartNekam-FileName', encodeURIComponent(savedName))
      headers.set('X-SmartNekam-SavedAt', new Date().toISOString())

      const cache = await caches.open(OFFLINE_CACHE)
      const offlineUrl = window.location.origin + '/_smartnekam_offline/' + id
      await cache.put(new Request(offlineUrl), new Response(blob, { status: 200, headers }))
      setSaved(true)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Imeshindikana kuhifadhi offline.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={compact ? 'flex min-w-0 flex-col items-end gap-1' : 'flex flex-col gap-1'}>
      <button
        type="button"
        onClick={() => void saveOffline()}
        disabled={busy || !url}
        className={compact
          ? 'inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-300/70 px-2 py-1.5 text-[10px] font-extrabold text-indigo-100 transition hover:bg-white/10 disabled:opacity-60'
          : 'inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-300/70 bg-indigo-50 px-4 py-3 text-sm font-extrabold text-indigo-800 transition hover:bg-indigo-100 disabled:opacity-60 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-100 dark:hover:bg-indigo-900/60'}
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : saved ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
        {busy ? 'Inahifadhi…' : saved ? 'Imehifadhiwa' : compact ? 'Offline' : 'Hifadhi offline'}
      </button>
      {(showLibraryLink || saved) && <a href="/offline.html" className="text-center text-xs font-bold text-indigo-600 underline underline-offset-2 dark:text-indigo-300">Fungua maudhui offline</a>}
      {error && <p role="alert" className="max-w-xs text-[11px] leading-4 text-rose-600 dark:text-rose-300">{error}</p>}
    </div>
  )
}
