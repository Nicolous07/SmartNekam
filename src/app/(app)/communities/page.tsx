import Link from 'next/link'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { CalendarDays, GraduationCap, MessageCircleQuestion, MessagesSquare, Users, Video } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { CommunityActions, JoinGroupButton } from '@/components/community/CommunityActions'
import DirectMessages from '@/components/communities/DirectMessages'
import PeerMentorshipHub from '@/components/community/PeerMentorshipHub'
import InstitutionDirectory from '@/components/institutions/InstitutionDirectory'

const TABS = [
  { key: 'qa', label: 'Q&A', icon: MessageCircleQuestion },
  { key: 'groups', label: 'Study Groups', icon: Users },
  { key: 'mentors', label: 'Ushauri & Mentorship', icon: GraduationCap },
  { key: 'events', label: 'Events & Live', icon: Video },
  { key: 'chats', label: 'Chats', icon: MessagesSquare },
  { key: 'official', label: 'Shule na Vyuo Rasmi', icon: GraduationCap },
  { key: 'channels', label: 'Channels za Masomo', icon: MessagesSquare },
]
const levelLabel: Record<string, string> = { O_LEVEL: 'O-Level', A_LEVEL: 'A-Level', UNIVERSITY: 'University' }

export default async function CommunitiesPage({ searchParams }: { searchParams: Promise<{ tab?: string; create?: string; q?: string }> }) {
  const sp = await searchParams
  const requestedTab = sp.tab
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')
  const [eventCount, liveCount] = await Promise.all([
    supabase.from('community_events').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('live_sessions').select('id', { count: 'exact', head: true }).in('status', ['scheduled', 'live']),
  ])
  const visibleTabs = TABS.filter((tab) => tab.key !== 'channels' && (tab.key !== 'events' || (eventCount.count ?? 0) + (liveCount.count ?? 0) > 0))
  const active = visibleTabs.some((tab) => tab.key === requestedTab) ? requestedTab! : 'qa'
  // Pakia data ya tab iliyofunguliwa tu; tabs nyingine hazihitaji maombi ya database mapema.
  const [profileRes, subjectsRes, groupsRes, membershipRes, questionsRes, ownQuestionsRes, mentorsRes, eventsRes, livesRes, appPreferencesRes] = await Promise.all([
    active === 'mentors' ? supabase.from('profiles').select('full_name,level').eq('id', user.id).maybeSingle() : Promise.resolve(null),
    supabase.from('subjects').select('id,name,level').order('name'),
    active === 'groups' ? supabase.from('study_groups').select('id,name,description,level,privacy,member_count,subject_id,creator_id,created_at').eq('status', 'active').eq('privacy', 'public').is('school_id', null).is('university_id', null).order('created_at', { ascending: false }).limit(40) : Promise.resolve(null),
    active === 'groups' ? supabase.from('group_members').select('group_id').eq('user_id', user.id) : Promise.resolve(null),
    active === 'qa' ? supabase.from('questions').select('id,user_id,title,body,subject_id,status,upvotes,created_at,attachments').in('status', ['open','resolved']).is('school_id', null).is('university_id', null).order('created_at', { ascending: false }).limit(40) : Promise.resolve(null),
    active === 'qa' ? supabase.from('questions').select('id,user_id,title,body,subject_id,status,upvotes,created_at,attachments').eq('user_id', user.id).in('status', ['open','resolved']).is('school_id', null).is('university_id', null).order('created_at', { ascending: false }).limit(20) : Promise.resolve(null),
    active === 'mentors' ? supabase.from('mentors').select('id,user_id,display_name,headline,bio,subjects,hourly_rate,verified,status,rating_average,created_at').eq('verified', true).eq('status','active').order('rating_average', { ascending: false }).limit(30) : Promise.resolve(null),
    active === 'events' ? supabase.from('community_events').select('id,title,description,event_type,starts_at,ends_at,venue,registration_url,status').eq('status', 'active').order('starts_at', { ascending: true }).limit(20) : Promise.resolve(null),
    active === 'events' ? supabase.from('live_sessions').select('id,title,description,scheduled_start,scheduled_end,status,host_id').in('status', ['scheduled','live']).order('scheduled_start', { ascending: true }).limit(12) : Promise.resolve(null),
    supabase.from('user_app_preferences').select('low_data_mode').eq('user_id', user.id).maybeSingle(),
  ])
  const lowDataMode = appPreferencesRes.data ? Boolean(appPreferencesRes.data.low_data_mode) : true
  const currentProfile = profileRes?.data ?? { full_name: 'Mwanafunzi', level: null }
  const subjects = (subjectsRes.data ?? []) as { id: string; name: string; level: string }[]
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]))
  const memberIds = new Set((membershipRes?.data ?? []).map((r) => r.group_id))
  const groups = (groupsRes?.data ?? []) as { id: string; name: string; description: string; level: string | null; privacy: string; member_count: number; subject_id: string | null; creator_id: string; created_at: string }[]
  const ownQuestions = (ownQuestionsRes?.data ?? []) as { id: string; user_id: string; title: string | null; body: string; subject_id: string; status: string; upvotes: number; created_at: string; attachments?: string[] | null }[]
  const latestQuestions = (questionsRes?.data ?? []) as { id: string; user_id: string; title: string | null; body: string; subject_id: string; status: string; upvotes: number; created_at: string; attachments?: string[] | null }[]
  const seenQuestionIds = new Set(ownQuestions.map((q) => q.id))
  const questions = [...ownQuestions, ...latestQuestions.filter((q) => !seenQuestionIds.has(q.id))].slice(0, 50)
  const ownQuestionIds = new Set(ownQuestions.map((q) => q.id))
  const communityProfileIds = [...new Set([...questions.map((q) => q.user_id), ...groups.map((g) => g.creator_id)])]
  const { data: communityProfiles } = communityProfileIds.length
    ? await supabase.from('community_profiles').select('id,full_name').in('id', communityProfileIds)
    : { data: [] }
  const communityProfileMap = new Map((communityProfiles ?? []).map((p) => [p.id, { id: p.id, full_name: p.full_name as string | null, username: null as string | null }]))
  const mentors = (mentorsRes?.data ?? []) as { id: string; user_id: string; display_name: string; headline: string | null; bio: string | null; subjects: string[] | null; hourly_rate: number | null; rating_average: number; verified: boolean; status: string }[]
  const events = (eventsRes?.data ?? []) as { id: string; title: string; description: string | null; event_type: string; starts_at: string; ends_at: string | null; venue: string | null; registration_url: string | null; status: string }[]
  const lives = (livesRes?.data ?? []) as { id: string; title: string; description: string | null; scheduled_start: string; scheduled_end: string; status: string }[]

  return <div className="mx-auto max-w-6xl space-y-5">
    <section className="geometric-hero isolate relative overflow-hidden rounded-3xl p-5 text-white sm:p-7" data-low-data-mode={lowDataMode}><Image src="/images/reference-home-feed.webp" alt="Wanafunzi wakijifunza pamoja kwenye darasa la kidijitali" fill sizes="(max-width: 768px) 100vw, 1200px" className="sn-hero-photo anim-ken-burns absolute inset-0 z-0 object-cover object-center opacity-100"/><div className="absolute inset-0 z-[1] bg-gradient-to-r from-[#0B0F1A]/62 via-[#0B0F1A]/42 to-[#0B0F1A]/18"/><div className="relative z-10"><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-violet-200">Smart Community</p><h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Jamii ya wanafunzi</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-100">Uliza maswali, pata majibu, jiunge na study groups na ungana na mentors wa masomo na career.</p></div><Users className="absolute -bottom-5 -right-4 z-[2] h-36 w-36 text-white/10" /></section>
    <CommunityActions subjects={subjects} initialCreate={sp.create ?? ''} />
    <nav className="flex gap-2 overflow-x-auto pb-1">{visibleTabs.map(({ key, label, icon: Icon }) => <Link key={key} href={`/communities?tab=${key}`} className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-extrabold transition ${active === key ? 'bg-emerald-600 text-white' : 'geometric-card text-slate-600 hover:text-emerald-700 dark:text-slate-200'}`}><Icon className="h-4 w-4" />{label}</Link>)}</nav>

    {active === 'qa' && <section className="geometric-card overflow-hidden">
      <div className="flex items-center justify-between border-b border-emerald-100 px-4 py-3 dark:border-slate-800"><div><h2 className="font-heading text-lg font-extrabold text-slate-950 dark:text-white">Q&amp;A · Maswali yako kwanza</h2><p className="text-xs text-slate-500 dark:text-slate-400">Maswali yako yanaonekana juu; kisha maswali ya wanafunzi wengine.</p></div><span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">{questions.length} maswali</span></div>
      {questions.length ? <ul className="divide-y divide-emerald-50 dark:divide-slate-800">{questions.map((q) => {
        const author=communityProfileMap.get(q.user_id)
        const authorName=author?.full_name||(author?.username?'@'+author.username:'Mwanafunzi')
        return <li key={q.id} className="p-4 transition hover:bg-emerald-50/40 dark:hover:bg-slate-900/40"><Link href={'/communities/questions/'+q.id} className="block"><div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300"><MessageCircleQuestion className="h-5 w-5"/></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-extrabold text-slate-950 dark:text-white">{q.title||q.body.slice(0,100)}</h3>{ownQuestionIds.has(q.id)&&<span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">Swali lako</span>}<span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{subjectMap.get(q.subject_id)??'Somo'}</span>{q.status==='resolved'&&<span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Best answer</span>}</div><p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{q.body}</p><div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-slate-400"><span className="inline-flex items-center gap-2 rounded-full bg-slate-50 px-2 py-1 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-[9px] font-black text-white">{authorName.trim().split(/\s+/).slice(0,2).map(part=>part[0]?.toUpperCase()??'').join('')||'M'}</span>Aliuliza {authorName}</span><span>{q.upvotes} kura</span><span>{new Date(q.created_at).toLocaleDateString('sw-TZ')}</span>{(q.attachments??[]).length>0&&<span>Ina picha/kiambatisho</span>}<span className="font-bold text-emerald-700 dark:text-emerald-300">Fungua mazungumzo →</span></div></div></div></Link></li>
      })}</ul> : <Empty title="Hakuna maswali bado" text="Anzisha mjadala wa kwanza kwa kubonyeza Uliza swali."/>}
    </section>}

    {active === 'groups' && <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs font-black uppercase tracking-[.16em] text-violet-500">Jifunze pamoja</p><h2 className="mt-1 font-heading text-xl font-black text-slate-950 dark:text-white">Study Groups</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Jiunge na vikundi vya masomo, uliza maswali na changia maarifa.</p></div><span className="rounded-full bg-violet-100 px-3 py-1.5 text-xs font-extrabold text-violet-800 dark:bg-violet-950 dark:text-violet-200">{groups.length} vikundi</span></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{groups.map((g) => {
        const creator=communityProfileMap.get(g.creator_id)
        const creatorName=creator?.full_name||(creator?.username?'@'+creator.username:'Mwanafunzi')
        return <article key={g.id} className="geometric-card group relative isolate flex min-h-[250px] flex-col overflow-hidden p-4 transition hover:-translate-y-1 hover:shadow-lg"><div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400"/><div className="mt-1 flex items-start gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-100 to-violet-100 text-indigo-700 dark:from-indigo-950 dark:to-violet-950 dark:text-violet-200"><Users className="h-6 w-6"/></span><div className="min-w-0 flex-1"><h3 className="line-clamp-2 font-extrabold text-slate-950 dark:text-white">{g.name}</h3><div className="mt-1 flex flex-wrap gap-1.5"><span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-extrabold text-violet-700 dark:bg-violet-950 dark:text-violet-200">{levelLabel[g.level??'']??'Viwango vyote'}</span>{g.subject_id&&<span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950 dark:text-sky-200">{subjectMap.get(g.subject_id)??'Somo'}</span>}</div></div></div><p className="mt-4 line-clamp-3 flex-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{g.description||'Kikundi cha kujifunza, kuuliza maswali na kusaidiana.'}</p><div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 text-[10px] font-black text-white">{creatorName.trim().split(/\s+/).slice(0,2).map(part=>part[0]?.toUpperCase()??'').join('')||'M'}</span><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-extrabold text-slate-800 dark:text-slate-100">{creatorName}</p><p className="text-[10px] text-slate-400">Mwanzilishi · {g.member_count} wanachama</p></div>{memberIds.has(g.id)?<Link href={'/communities/room/'+g.id} className="rounded-xl border border-emerald-200 px-3 py-2 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-200">Fungua</Link>:<JoinGroupButton groupId={g.id}/>}</div></article>
      })}{groups.length===0&&<Empty title="Hakuna study groups" text="Unda group mpya na waalike wenzako wa masomo."/>}</div>
    </section>}

    {active === 'mentors' && <PeerMentorshipHub mentors={mentors} currentUserId={user.id} currentName={currentProfile.full_name ?? 'Mwanafunzi'} currentLevel={currentProfile.level} />}

    {active === 'events' && <section className="space-y-3">{[...lives.map((x) => ({ ...x, starts_at: x.scheduled_start, ends_at: x.scheduled_end, event_type: 'Live session', venue: null as string | null, registration_url: null as string | null })), ...events.map((x) => ({ ...x, venue: x.venue, registration_url: x.registration_url }))].sort((a, b) => a.starts_at.localeCompare(b.starts_at)).map((event) => <article key={`${event.event_type}-${event.id}`} className="geometric-card flex flex-wrap items-center gap-3 p-4"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">{event.event_type === 'Live session' ? <Video className="h-5 w-5" /> : <CalendarDays className="h-5 w-5" />}</span><div className="min-w-0 flex-1"><h2 className="font-extrabold text-slate-950 dark:text-white">{event.title}</h2><p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{event.description ?? 'Maelezo yataongezwa na mwenye tukio.'}</p><p className="mt-2 text-xs text-slate-500">{new Date(event.starts_at).toLocaleString('sw-TZ', { dateStyle: 'medium', timeStyle: 'short' })}</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">{event.status}</span></article>)}{events.length + lives.length === 0 && <Empty title="Hakuna matukio yaliyopangwa" text="Live rooms na events zitakapoidhinishwa zitaonekana hapa." />}</section>}

    {active === 'chats' && <DirectMessages />}

    {active === 'official' && <section className="space-y-5"><div className="geometric-card p-4 sm:p-5"><h2 className="text-lg font-extrabold text-slate-950 dark:text-white">Official Institution Communities</h2><p className="mt-1 text-sm text-slate-500">Tafuta shule, high school, college au university kwenye katalogi nzima iliyoingizwa Supabase. Orodha ina matokeo ya kurasa; haitazuiwa kwenye taasisi 300 za mwanzo.</p></div><InstitutionDirectory kind="school" title="Shule za Sekondari na High Schools" description="Shule zilizopo kwenye rejista ya SmartNekam. Tafuta kwa jina, au bonyeza kuonyesha taasisi zaidi."/><InstitutionDirectory kind="tertiary" title="Colleges, Vyuo na Universities" description="Vyuo vikuu pamoja na vyuo vya ufundi/TVET vilivyopatikana kwenye rejista rasmi."/></section>}

    {active === 'channels' && <section className="space-y-4"><div className="geometric-card p-4"><h2 className="text-lg font-extrabold text-slate-950 dark:text-white">Course & Faculty Channels</h2><p className="mt-1 text-sm text-slate-500">Vyumba vya masomo na fani. Fungua Study Groups ili kujiunga au kuanzisha group linalolingana na channel.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[{name:'#computing-it',level:'UNIVERSITY',desc:'Programming, AI, data science na coding.'},{name:'#medicine-health',level:'UNIVERSITY',desc:'Medicine, nursing na health sciences.'},{name:'#engineering',level:'UNIVERSITY',desc:'Engineering, practicals na lab manuals.'},{name:'#business-economics',level:'UNIVERSITY',desc:'Business, economics na entrepreneurship.'},{name:'#law',level:'UNIVERSITY',desc:'Law, legal studies na discussion.'},{name:'#form-4-csee',level:'O_LEVEL',desc:'CSEE revision, past papers na majibu.'},{name:'#a-level-pcb',level:'A_LEVEL',desc:'Physics, Chemistry na Biology.'},{name:'#a-level-pcm',level:'A_LEVEL',desc:'Physics, Chemistry na Mathematics.'},{name:'#a-level-egm',level:'A_LEVEL',desc:'Economics, Geography na Mathematics.'}].map((channel) => <article key={channel.name} className="geometric-card p-4"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">#</span><div><h3 className="font-extrabold text-slate-950 dark:text-white">{channel.name}</h3><p className="text-xs text-slate-500">{levelLabel[channel.level]}</p></div></div><p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{channel.desc}</p><Link href={`/communities?tab=groups&level=${channel.level}`} className="mt-4 inline-flex rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white">Tafuta group la channel</Link></article>)}</div></section>}
  </div>
}
function Empty({ title, text }: { title: string; text: string }) { return <div className="geometric-card px-6 py-10 text-center sm:col-span-2 xl:col-span-3"><Users className="mx-auto h-9 w-9 text-emerald-600" /><h2 className="mt-3 font-extrabold text-slate-950 dark:text-white">{title}</h2><p className="mt-1 text-sm text-slate-500">{text}</p></div> }
