'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

type FeedMediaNode = HTMLVideoElement | HTMLIFrameElement
type FeedMediaEntry = {
  ratio: number
  play: () => void
  pause: () => void
}

const MIN_VISIBLE_RATIO = 0.55
const feedMediaEntries = new Map<FeedMediaNode, FeedMediaEntry>()
let activeFeedMedia: FeedMediaNode | null = null
let visibilityListenerInstalled = false

function syncActiveFeedMedia(forcePlay = false) {
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    if (activeFeedMedia) feedMediaEntries.get(activeFeedMedia)?.pause()
    activeFeedMedia = null
    return
  }

  let bestNode: FeedMediaNode | null = null
  let bestEntry: FeedMediaEntry | null = null
  for (const [node, entry] of feedMediaEntries) {
    if (entry.ratio >= MIN_VISIBLE_RATIO && (!bestEntry || entry.ratio > bestEntry.ratio)) {
      bestNode = node
      bestEntry = entry
    }
  }

  const nextActive = bestNode && bestEntry ? bestNode : null
  if (nextActive === activeFeedMedia) {
    if (forcePlay && nextActive) feedMediaEntries.get(nextActive)?.play()
    return
  }

  const previousActive = activeFeedMedia
  activeFeedMedia = nextActive
  if (previousActive) feedMediaEntries.get(previousActive)?.pause()
  if (nextActive) feedMediaEntries.get(nextActive)?.play()
}

function handleVisibilityChange() {
  if (typeof document === 'undefined') return
  if (document.visibilityState === 'hidden') {
    if (activeFeedMedia) feedMediaEntries.get(activeFeedMedia)?.pause()
    activeFeedMedia = null
    return
  }
  syncActiveFeedMedia(true)
}

function registerFeedMedia(
  node: FeedMediaNode,
  play: () => void,
  pause: () => void,
) {
  feedMediaEntries.set(node, { ratio: 0, play, pause })
  if (!visibilityListenerInstalled && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange)
    visibilityListenerInstalled = true
  }
  return () => {
    const entry = feedMediaEntries.get(node)
    entry?.pause()
    feedMediaEntries.delete(node)
    if (activeFeedMedia === node) activeFeedMedia = null
    syncActiveFeedMedia()
    if (feedMediaEntries.size === 0 && visibilityListenerInstalled && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      visibilityListenerInstalled = false
    }
  }
}

function updateFeedMediaVisibility(node: FeedMediaNode, ratio: number) {
  const entry = feedMediaEntries.get(node)
  if (!entry) return
  feedMediaEntries.set(node, { ...entry, ratio })
  syncActiveFeedMedia()
}

function claimFeedMedia(node: FeedMediaNode) {
  const entry = feedMediaEntries.get(node)
  if (!entry || activeFeedMedia === node) return
  // Ikiwa mtumiaji amebonyeza Play mwenyewe, heshimu chaguo lake na usimamishe nyingine.
  feedMediaEntries.set(node, { ...entry, ratio: 1 })
  syncActiveFeedMedia(true)
}

function retryActiveFeedMedia(node: FeedMediaNode) {
  if (activeFeedMedia === node) feedMediaEntries.get(node)?.play()
}

function useFeedMediaAutoplay(
  ref: RefObject<FeedMediaNode | null>,
  play: () => void,
  pause: () => void,
) {
  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') return

    const unregister = registerFeedMedia(node, play, pause)
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        updateFeedMediaVisibility(node, entry.isIntersecting ? entry.intersectionRatio : 0)
      }
    }, { threshold: [0, 0.1, 0.25, 0.4, MIN_VISIBLE_RATIO, 0.7, 0.85, 1] })

    observer.observe(node)
    return () => {
      observer.disconnect()
      unregister()
    }
  }, [ref, play, pause])
}

function supportsCanvasPreview(src: string) {
  try {
    const url = new URL(src, 'https://smartnekam.vercel.app/')
    // Same-origin media and Supabase Storage can provide a safe frame preview.
    return url.origin === 'https://smartnekam.vercel.app' || url.hostname.endsWith('.supabase.co')
  } catch {
    return false
  }
}


export function AutoFeedVideo({
  src,
  mimeType,
  controls = true,
  ariaLabel = 'Video ya SmartNekam',
  className = '',
  preload = 'none',
}: {
  src: string
  mimeType?: string
  controls?: boolean
  ariaLabel?: string
  className?: string
  preload?: 'none' | 'metadata' | 'auto'
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const previewCaptured = useRef(false)
  const [previewFrame, setPreviewFrame] = useState<string | null>(null)
  const [playbackError, setPlaybackError] = useState('')
  const canCapturePreview = supportsCanvasPreview(src)

  const capturePreviewFrame = useCallback((video: HTMLVideoElement) => {
    if (previewCaptured.current || !canCapturePreview || !video.videoWidth || !video.videoHeight) return
    try {
      // Thumbnail ndogo inatosha kujaza blur bila kuhifadhi video nzima kwenye memory.
      const scale = Math.min(1, 480 / video.videoWidth)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale))
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale))
      const context = canvas.getContext('2d')
      if (!context) return
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      const frame = canvas.toDataURL('image/jpeg', 0.68)
      previewCaptured.current = true
      setPreviewFrame(frame)
    } catch {
      // Video za nje zisizoruhusu CORS zinaendelea kucheza; background hubaki dark.
    }
  }, [canCapturePreview])

  const play = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    // Jaribu autoplay ikiwa na sauti. Baadhi ya browsers huzuia autoplay
    // yenye sauti mpaka mtumiaji awe amegusa/ameingiliana na ukurasa.
    video.muted = false
    video.defaultMuted = false
    const playback = video.play()
    if (playback && typeof playback.catch === 'function') {
      void playback.catch(() => {
        // Browser inaweza kuzuia autoplay; controls zinaendelea kufanya kazi kawaida.
      })
    }
  }, [])

  const pause = useCallback(() => {
    const video = videoRef.current
    if (video && !video.paused) video.pause()
  }, [])

  useFeedMediaAutoplay(videoRef, play, pause)

  return (
    <div className="relative isolate w-full overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {previewFrame && (
        <img
          src={previewFrame}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-2xl"
        />
      )}
      <video
        ref={videoRef}
        src={src}
        controls={controls}
        playsInline
        preload={preload}
        aria-label={ariaLabel}
        className={`relative z-10 ${className}`}
        style={{ backgroundColor: 'transparent' }}
        onLoadedMetadata={(event) => {
          const video = event.currentTarget
          if (!video.videoWidth || !video.videoHeight) {
            setPlaybackError('Browser imepata faili la video lakini haijatambua picha zake. Jaribu kuifungua au kuipakua kwenye kifaa.')
          } else {
            setPlaybackError('')
          }
        }}
        onLoadedData={(event) => {
          const video = event.currentTarget
          if (video.videoWidth > 0 && video.videoHeight > 0) {
            setPlaybackError('')
            capturePreviewFrame(video)
          } else {
            setPlaybackError('Sauti imepatikana, lakini browser haijaweza kusoma picha ya video. Video hii inahitaji kubadilishwa kuwa MP4 (H.264/AAC) au WebM inayoungwa mkono na browser.')
          }
        }}
        onError={() => setPlaybackError('Video hii haikuweza kuonyeshwa na browser. Inawezekana codec yake haitumiki; jaribu kuifungua au kuipakua kwenye kifaa.')}
        onPlay={() => videoRef.current && claimFeedMedia(videoRef.current)}
      >
        Kivinjari chako hakiwezi kucheza video hii.
      </video>
      {playbackError && (
        <div role="status" className="relative z-20 border-t border-white/10 bg-slate-950/95 px-3 py-2 text-xs leading-5 text-amber-100">
          <p>{playbackError}</p>
          <a href={src} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex font-bold text-indigo-200 underline underline-offset-2">
            Fungua faili la video
          </a>
        </div>
      )}
    </div>
  )
}

function sendEmbedCommand(frame: HTMLIFrameElement, platform: string, action: 'play' | 'pause') {
  const target = frame.contentWindow
  if (!target) return

  if (platform === 'YouTube') {
    if (action === 'play') {
      // Weka sauti wazi kabla ya kuomba playback; autoplay yenye sauti bado
      // inaweza kuzuiwa na sera za browser mpaka mtumiaji aguse player.
      target.postMessage(JSON.stringify({ event: 'command', func: 'unMute', args: [] }), '*')
      target.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [100] }), '*')
    }
    const command = action === 'play' ? 'playVideo' : 'pauseVideo'
    target.postMessage(JSON.stringify({ event: 'command', func: command, args: [] }), '*')
    return
  }

  if (platform === 'TikTok') {
    if (action === 'play') {
      target.postMessage({ type: 'unMute', value: null, 'x-tiktok-player': true }, '*')
    }
    target.postMessage({ type: action, value: null, 'x-tiktok-player': true }, '*')
    return
  }

  if (platform === 'Vimeo') {
    if (action === 'play') {
      target.postMessage(JSON.stringify({ method: 'setVolume', value: 1 }), '*')
    }
    target.postMessage(JSON.stringify({ method: action }), '*')
    return
  }

  // Watoa embed wengine hawatoi amri za play/pause zinazoweza kuitwa na ukurasa wenye embed.
}

export function AutoFeedEmbed({
  src,
  platform,
  title,
  loading = 'lazy',
  className = '',
}: {
  src: string
  platform: string
  title: string
  loading?: 'eager' | 'lazy'
  className?: string
}) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const play = useCallback(() => {
    if (frameRef.current) sendEmbedCommand(frameRef.current, platform, 'play')
  }, [platform])
  const pause = useCallback(() => {
    if (frameRef.current) sendEmbedCommand(frameRef.current, platform, 'pause')
  }, [platform])

  useFeedMediaAutoplay(frameRef, play, pause)

  return (
    <iframe
      ref={frameRef}
      src={src}
      title={title}
      loading={loading}
      onLoad={() => {
        const frame = frameRef.current
        if (frame) retryActiveFeedMedia(frame)
      }}
      className={className}
      style={{ border: 0, pointerEvents: 'auto', touchAction: 'manipulation' }}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    />
  )
}
