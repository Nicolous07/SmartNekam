'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, GraduationCap, X } from 'lucide-react'

type Props = {
  profileComplete: boolean
  registeredAt: string
}

export default function ProfileCompletionReminder({ profileComplete, registeredAt }: Props) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [hasShown, setHasShown] = useState(false)
  const previousPath = useRef(pathname)

  useEffect(() => {
    if (profileComplete) {
      setOpen(false)
      return
    }

    const createdAt = Date.parse(registeredAt)
    const firstReminderAt = Number.isFinite(createdAt) ? createdAt + 3 * 60 * 1000 : Date.now() + 3 * 60 * 1000
    const delay = Math.max(0, firstReminderAt - Date.now())

    const timer = window.setTimeout(() => {
      setHasShown(true)
      setOpen(true)
    }, delay)

    return () => window.clearTimeout(timer)
  }, [profileComplete, registeredAt])

  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname

    if (!profileComplete && hasShown) {
      setOpen(true)
    }
  }, [pathname, profileComplete, hasShown])

  if (profileComplete || !open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#050914]/75 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-completion-title"
        className="anim-pop relative w-full max-w-md rounded-3xl border border-emerald-300/25 bg-[#121826] p-6 text-white shadow-2xl shadow-black/40"
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Funga ujumbe"
          className="absolute right-4 top-4 rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
          <GraduationCap className="h-6 w-6" />
        </span>
        <p className="mt-4 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-300">SmartNekam · Hatua ya mwisho</p>
        <h2 id="profile-completion-title" className="mt-2 pr-8 text-xl font-extrabold">
          Kamilisha usajili wako
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          Akaunti yako iko tayari. Ongeza kiwango cha masomo, kidato au mwaka, kozi na masomo yako ili SmartNekam ikuonyeshe nyenzo na fursa zinazokufaa.
        </p>

        <Link
          href="/onboarding"
          onClick={() => setOpen(false)}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-[#07130f] transition hover:bg-emerald-400"
        >
          Kamilisha taarifa sasa <ArrowRight className="h-4 w-4" />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="mt-2 w-full rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/5"
        >
          Endelea kutumia SmartNekam
        </button>
      </section>
    </div>
  )
}
