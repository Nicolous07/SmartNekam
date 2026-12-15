import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, CalendarDays, GraduationCap, MapPin, Video } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import type { FeedPost } from '@/components/posts/PostCard'
import MemberPostGrid from '@/components/profile/MemberPostGrid'

const ROLE_LABELS: Record<string, string> = {
  student: 'Mwanafunzi',
  mentor: 'Mentor',
  teacher: 'Mwalimu / Tutor',
  school_admin: 'Msimamizi wa shule',
  parent: 'Mzazi',
  moderator: 'Moderator',
  super_admin: 'Super Admin',
}
const LEVEL_LABELS: Record<string, string> = {
  O_LEVEL: 'O-Level',
  A_LEVEL: 'A-Level',
  UNIVERSITY: 'University',
}
const PAGE_SIZE = 18

type MemberProfile = {
  id: string
  full_name: string | null
  username: string | null
  bio: string | null
  avatar_url: string | null
  cover_url: string | null
  role: string
  level: string | null
  form_or_year: string | null
  combination: string | null
  course: string | null
  region: string | null
  institution_name: string | null
  created_at: string | null
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || 'S'
}

export default async function MemberProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  // The RPC returns only profile fields approved for community/public viewing.
  const { data: profileData, error: profileError } = await supabase
    .rpc('get_smartnekam_member_profile', { p_profile_id: id })
    .maybeSingle()
  const profile = profileData as MemberProfile | null

  if (profileError || !profile) notFound()

  const { data: postRows, error: postsError } = await supabase
    .from('posts_feed')
    .select('id,author_id,category,subject,content,image_url,created_at,author_name,author_username,author_avatar,author_role,like_count,comment_count,share_count,liked_by_me,is_anonymous,attachments,author_follower_count,following_author_by_me')
    .eq('author_id', id)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(PAGE_SIZE + 1)

  const rows = (postRows ?? []) as FeedPost[]
  const initialPosts = rows.slice(0, PAGE_SIZE)
  const hasMore = rows.length > PAGE_SIZE
  const fullName = profile.full_name ?? profile.username ?? 'Mwanafunzi'
  const joinedDate = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString('sw-TZ', { month: 'long', year: 'numeric', timeZone: 'Africa/Dar_es_Salaam' })
    : null
  const level = LEVEL_LABELS[profile.level ?? ''] ?? null
  const studyDetails = [level, profile.form_or_year, profile.combination, profile.course].filter(Boolean).join(' · ')
  const location = profile.region ?? profile.institution_name ?? null

  return (
    <div className="mx-auto max-w-4xl space-y-4 sm:space-y-5">
      <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-100 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-indigo-200">
        <ArrowLeft className="h-4 w-4" /> Rudi Home Feed
      </Link>

      <section className="geometric-card overflow-hidden">
        <div className="relative h-32 overflow-hidden bg-gradient-to-br from-[#17264D] via-[#20264D] to-[#302259] sm:h-48">
          {profile.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.cover_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F1A]/60 via-transparent to-[#0B0F1A]/10" />
          <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-black/20 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[.15em] text-white backdrop-blur-sm">SmartNekam · Member</span>
          <div className="absolute bottom-3 right-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/30 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
            <Video className="h-3.5 w-3.5" /> Video na post
          </div>
        </div>

        <div className="px-4 pb-4 sm:px-6 sm:pb-6">
          <div className="-mt-12 flex items-end gap-3 sm:-mt-14 sm:gap-4">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-indigo-500 to-violet-700 text-2xl font-black text-white shadow-xl dark:border-[#121826] sm:h-28 sm:w-28">
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatar_url} alt={fullName} className="h-full w-full object-cover" />
              ) : initials(fullName)}
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <h1 className="truncate text-xl font-black text-slate-950 dark:text-white sm:text-2xl">{fullName}</h1>
              {profile.username && <p className="mt-0.5 truncate text-sm font-semibold text-indigo-600 dark:text-indigo-300">@{profile.username}</p>}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-200">{ROLE_LABELS[profile.role] ?? 'Mwanafunzi'}</span>
            {studyDetails && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{studyDetails}</span>}
          </div>

          {profile.bio && <p className="mt-3 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">{profile.bio}</p>}
          {(location || joinedDate) && (
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              {location && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-indigo-500" />{location}</span>}
              {joinedDate && <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-indigo-500" />Mwanachama tangu {joinedDate}</span>}
            </div>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3 px-1">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.16em] text-indigo-600 dark:text-indigo-300">Creator profile</p>
            <h2 className="mt-1 font-heading text-xl font-extrabold text-slate-950 dark:text-white">Video na machapisho</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Gusa post au video yoyote kuifungua na kuona mjadala wake.</p>
          </div>
          <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{initialPosts.length}{hasMore ? '+' : ''}</span>
        </div>

        {postsError && <p role="status" className="geometric-card p-4 text-sm text-red-600 dark:text-red-300">Machapisho hayakuweza kupakiwa: {postsError.message}</p>}
        {!postsError && (
          <MemberPostGrid authorId={id} initialPosts={initialPosts} initialHasMore={hasMore} />
        )}
      </section>
    </div>
  )
}
