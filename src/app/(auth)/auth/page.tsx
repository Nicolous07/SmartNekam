'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Eye, EyeOff, Loader2, Mail, Lock, BookOpen, MessagesSquare, Briefcase } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import ThemeToggle from '@/components/layout/ThemeToggle'

export default function AuthPage() {
  const supabase = useMemo(() => createClient(), [])

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  // Show authentication callback errors once, then clean the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const authError = params.get('error')
    if (!authError) return

    const reason = params.get('reason')
    const providerDescription = params.get('error_description')
    let callbackMessage = ''

    if (reason === 'missing_code') {
      callbackMessage = 'Kiungo cha uthibitisho hakina code ya kuingia. Anza tena kuingia na ujaribu kiungo kipya.'
    } else if (reason === 'exchange_failed') {
      callbackMessage = 'Kiungo cha kuingia kimeisha muda, tayari kimetumika, au hakilingani na kivinjari kilichoanza kuingia. Jaribu tena.'
    } else if (reason === 'provider_error') {
      callbackMessage = providerDescription
        ? `Mtoa huduma wa kuingia amekataa ombi: ${providerDescription}`
        : 'Mtoa huduma wa kuingia amekataa ombi. Jaribu tena kwa barua pepe na nywila.'
    } else if (reason === 'server_error') {
      callbackMessage = 'Seva imeshindwa kukamilisha uthibitisho. Hakikisha mipangilio ya Supabase iko sahihi, kisha jaribu tena.'
    } else {
      callbackMessage = 'Imeshindikana kukamilisha kuingia. Jaribu tena kwa barua pepe na nywila.'
    }

    setError(callbackMessage)
    for (const key of ['error', 'reason', 'error_code', 'error_description']) params.delete(key)
    const query = params.toString()
    window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`)
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=%2Fdashboard`,
          },
        })
        if (error) {
          setError(error.message)
        } else if (data.session) {
          // A full navigation ensures the first server request sees the new
          // Supabase cookies instead of a potentially cached App Router result.
          window.location.assign('/dashboard')
          return
        } else {
          setMessage('Tumekutumia barua pepe. Bofya kiungo kilichomo kuthibitisha akaunti yako.')
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (error) {
          if (error.code === 'invalid_credentials') {
            // Supabase intentionally returns the same error for an unknown
            // email and an incorrect password. Send the visitor to registration
            // with their email (and entered password) preserved, without an
            // error or explanatory message.
            setMode('register')
            setError(null)
            setMessage(null)
            return
          }
          setError(error.message)
        } else if (!data.session) {
          setError('Kuingia hakukamilika kwa sababu session haikupatikana. Jaribu tena.')
        } else {
          // Force a clean request so the Next.js proxy reads the new auth cookies.
          window.location.assign('/dashboard')
          return
        }
      }
    } catch (err) {
      console.error('[SmartNekam auth] Sign-in request failed:', err instanceof Error ? err.name : 'UnknownError')
      setError('Imeshindikana kuwasiliana na huduma ya kuingia. Angalia intaneti na mipangilio ya Supabase kisha ujaribu tena.')
    } finally {
      setLoading(false)
    }
  }




  async function handleGoogleSignIn() {
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=%2Fdashboard`,
          queryParams: { prompt: 'select_account' },
        },
      })

      if (error) {
        setError('Imeshindikana kuanza kuingia kwa Google. Hakikisha Google provider imewashwa kwenye Supabase kisha ujaribu tena.')
      }
    } catch {
      setError('Imeshindikana kuwasiliana na huduma ya Google. Angalia intaneti kisha ujaribu tena.')
    } finally {
      setLoading(false)
    }
  }

  const inputWrap =
    'auth-input-wrap flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-3 transition focus-within:border-emerald-400 focus-within:bg-white/10 focus-within:ring-4 focus-within:ring-emerald-400/15'
  const inputBase =
    'auth-input w-full bg-transparent py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none'

  const FEATURES = [
    { icon: BookOpen, title: 'Pata Maarifa', text: 'Past papers, vitabu na notes kulingana na mtaala wako.' },
    { icon: MessagesSquare, title: 'Shirikiana', text: 'Uliza maswali na jifunze pamoja na wenzako na wanachuo.' },
    { icon: Briefcase, title: 'Pata Fursa', text: 'Scholarships, internships na maombi ya vyuo mahali pamoja.' },
  ]

  return (
    <main className="auth-screen relative flex min-h-screen flex-col overflow-hidden bg-[#0B0F1A] text-[var(--sn-text)]">
      {/* Mandhari ya picha yenye overlay inayofuata theme iliyochaguliwa */}
      <Image
        src="/images/reference-login.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center opacity-90"
      />
      <div className="auth-image-overlay absolute inset-0 bg-gradient-to-b from-[#0B0F1A]/55 via-[#121826]/40 to-[#0B0F1A]/85" />
      <div className="auth-color-overlay absolute inset-0 bg-emerald-950/25 mix-blend-multiply" />
      <div className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />

      <div className="relative z-10 flex flex-1 flex-col">
        <div className="absolute right-4 top-3 z-30 sm:right-6"><ThemeToggle /></div>
        {/* Juu: chapa + kadi ya kuingia */}
        <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-5 py-8 lg:grid-cols-[1fr_26rem_1fr] lg:px-8">
          {/* Chapa (kushoto) */}
          <div className="anim-fade-in flex flex-col items-center gap-2 text-center lg:items-start lg:self-start lg:pt-6 lg:text-left">
            <Link href="/" className="inline-flex items-center justify-center rounded-2xl bg-white/95 p-2 shadow-lg shadow-black/10">
              <Image src="/images/smartnekam-logo.png" alt="Nembo rasmi ya SmartNekam — Learn • Connect • Grow" width={190} height={174} priority className="h-auto w-36 object-contain sm:w-44" />
            </Link>
            <p className="text-sm text-emerald-300">Soma. Ungana. Pata Fursa.</p>

            <blockquote className="mt-10 hidden max-w-[14rem] text-sm text-slate-300 lg:block">
              “Elimu ni ufunguo wa fursa zako.”
              <footer className="mt-1 text-xs text-emerald-300">SmartNekam</footer>
            </blockquote>
          </div>

          {/* Kadi ya glass */}
          <div className="auth-card anim-fade-up w-full rounded-3xl border border-emerald-300/30 bg-black/25 p-6 shadow-2xl shadow-emerald-950/40 backdrop-blur-[3px] sm:p-8">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-emerald-400/60 bg-white p-2">
              <Image src="/images/smartnekam-mark.png" alt="SmartNekam" width={64} height={64} className="h-full w-full object-contain" />
            </div>

            {/* key inafanya animation ianze upya mode inapobadilika */}
            <div key={mode} className="anim-fade-in text-center">
              <h1 className="text-2xl font-extrabold">
                {mode === 'login' ? 'Karibu Tena!' : 'Karibu SmartNekam!'}
              </h1>
              <p className="mb-6 mt-1 text-sm text-slate-300">
                {mode === 'login'
                  ? 'Ingia ili uendelee na safari yako ya kujifunza.'
                  : 'Fungua akaunti kwa email na nywila. Taarifa za masomo utazikamilisha ukiwa ndani ya app.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <>
                <label className={inputWrap}>
                  <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Barua pepe" autoComplete="email" className={inputBase} />
                </label>
                <label className={inputWrap}>
                  <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                  <input type={showPassword ? 'text' : 'password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Nywila (angalau herufi 8)" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className={inputBase} />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Ficha nywila' : 'Onyesha nywila'} className="text-slate-400 hover:text-white">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </label>
              </>

              <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 py-3 text-sm font-bold text-emerald-950 shadow-lg shadow-emerald-500/25 transition hover:from-emerald-400 hover:to-emerald-300 active:scale-[0.98] disabled:opacity-60">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? 'Subiri...' : (mode === 'login' ? 'Ingia' : 'Jisajili')}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
              <span className="h-px flex-1 bg-white/15" />
              <span>Au endelea na</span>
              <span className="h-px flex-1 bg-white/15" />
            </div>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="group flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-[#3c4043] shadow-md shadow-black/10 transition hover:border-slate-300 hover:bg-slate-50 hover:shadow-lg active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5 shrink-0">
                <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"/>
                <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"/>
                <path fill="#FBBC05" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z"/>
                <path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 5.9 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12Z"/>
              </svg>
              <span>Endelea na Google</span>
            </button>

            {error && (
              <p className="anim-scale-in mt-3 rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">
                {error}
              </p>
            )}
            {message && (
              <p className="anim-scale-in mt-3 rounded-lg bg-emerald-500/15 px-3 py-2 text-sm text-emerald-200">
                {message}
              </p>
            )}


            <button
              type="button"
              onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(null); setMessage(null) }}
              className="mt-6 w-full text-center text-sm text-slate-300"
            >
              {mode === 'login' ? 'Huna akaunti? ' : 'Una akaunti tayari? '}
              <span className="font-bold text-emerald-300 hover:underline">
                {mode === 'login' ? 'Jisajili' : 'Ingia'}
              </span>
            </button>
          </div>

          {/* Nafasi ya kulia (kusawazisha mpangilio kwenye kompyuta) */}
          <div className="hidden lg:block" />
        </div>

        {/* Chini: vipengele 3 + hakimiliki */}
        <div className="mx-auto w-full max-w-4xl px-5 pb-6">
          <ul className="grid gap-6 sm:grid-cols-3 sm:divide-x sm:divide-white/10">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex flex-col items-center px-4 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300">
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-2 text-sm font-semibold">{title}</p>
                <p className="mt-0.5 text-xs text-slate-400">{text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} SmartNekam. Haki zote zimehifadhiwa.
          </p>
        </div>
      </div>
    </main>
  )
}
