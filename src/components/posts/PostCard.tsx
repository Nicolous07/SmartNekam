'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createPortal } from 'react-dom'
import { ArrowLeft, Heart, ThumbsUp, MessageCircle, Share2, Send, Loader2, Check, CornerDownRight, X, FileText, FileImage, Download, UserPlus, Pin, Megaphone } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import RichContent from '@/components/posts/RichContent'
import { AutoFeedVideo } from '@/components/posts/AutoFeedMedia'
import ImageLightbox from '@/components/ui/ImageLightbox'
import { useDataSaver } from '@/components/data-saver/DataSaverProvider'

export type FeedPost = {
  id: string
  author_id: string | null
  category: string
  subject: string | null
  content: string
  image_url: string | null
  created_at: string
  author_name: string | null
  author_username: string | null
  author_avatar: string | null
  author_role: string | null
  like_count: number
  comment_count: number
  share_count: number
  liked_by_me: boolean
  is_anonymous?: boolean
  attachments?: { url: string; name: string; mime_type: string; size_bytes?: number }[] | null
  author_follower_count?: number | null
  following_author_by_me?: boolean | null
  is_pinned?: boolean
  is_sponsored?: boolean
  promotion_label?: string | null
  promoted_until?: string | null
}

type FeedComment = {
  id: string
  post_id: string
  parent_comment_id: string | null
  content: string
  created_at: string
  author_name: string | null
  author_username: string | null
  author_avatar: string | null
}

const CATEGORY_LABELS: Record<string, string> = {
  academics: 'Academics',
  guidance: 'Guidance',
  campus_life: 'Campus Life',
}

const ROLE_LABELS: Record<string, string> = {
  secondary_student: 'Mwanafunzi',
  university_student: 'Mwanachuo',
  verified_university_student: 'Mwanachuo',
  campus_ambassador: 'Campus Ambassador',
  course_rep: 'Course Rep',
  moderator: 'Moderator',
  super_admin: 'Admin',
}

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'U'
  )
}

function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'Sasa hivi'
  if (mins < 60) return `Dakika ${mins} zilizopita`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `Masaa ${hrs} yaliyopita`
  const days = Math.floor(hrs / 24)
  return days === 1 ? 'Jana' : `Siku ${days} zilizopita`
}

function Avatar({ name, url, size = 'h-11 w-11' }: { name: string; url: string | null; size?: string }) {
  const avatarClass = `${size} flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-600 text-sm font-bold text-white`
  if (!url) {
    return <span className={avatarClass}>{initials(name)}</span>
  }
  return (
    <ImageLightbox
      src={url}
      alt={`Picha ya profile ya ${name}`}
      triggerLabel={`Tazama picha ya profile ya ${name} kwa ukubwa kamili`}
      className={`${avatarClass} cursor-zoom-in border-0 p-0 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" loading="lazy" decoding="async" width={44} height={44} className="h-full w-full object-cover" />
    </ImageLightbox>
  )
}


type PostActionDockProps = {
  authorId: string | null
  authorName: string
  avatarUrl: string | null
  canFollow: boolean
  followingAuthor: boolean
  followBusy: boolean
  onFollow: () => void
  liked: boolean
  likes: number
  onLike: () => void
  comments: number
  commentsOpen: boolean
  onComments: () => void
  shares: number
  copied: boolean
  onShare: () => void
}


function PostActionDock({
  authorId,
  authorName,
  avatarUrl,
  canFollow,
  followingAuthor,
  followBusy,
  onFollow,
  liked,
  likes,
  onLike,
  comments,
  commentsOpen,
  onComments,
  shares,
  copied,
  onShare,
}: PostActionDockProps) {
  const count = (value: number) => new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value)

  const iconButton = 'flex h-11 w-11 items-center justify-center text-white drop-shadow-[0_1px_4px_rgba(0,0,0,.9)] transition hover:scale-110 active:scale-90'

  return (
    <aside aria-label="Vitendo vya video" className="absolute bottom-4 right-2.5 z-20 flex flex-col items-center gap-3 sm:right-4">
      <div className="flex flex-col items-center gap-1">
        <span className="relative block h-11 w-11">
          {authorId ? (
            <Link
              href={`/members/${encodeURIComponent(authorId)}`}
              aria-label={`Fungua wasifu wa ${authorName} na machapisho yake`}
              title={`Angalia video na post za ${authorName}`}
              className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-black text-white shadow-lg transition hover:scale-105 active:scale-95"
            >
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              ) : initials(authorName)}
            </Link>
          ) : (
            <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-black text-white shadow-lg">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              ) : initials(authorName)}
            </span>
          )}
          {canFollow && (
            <button
              type="button"
              onClick={onFollow}
              disabled={followBusy}
              aria-pressed={followingAuthor}
              aria-label={followingAuthor ? 'Acha kumfuatilia mtumiaji' : 'Mfuatilie mtumiaji'}
              title={followingAuthor ? 'Unafuata' : 'Fuata'}
              className={"absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-950 text-[11px] font-black text-white shadow transition active:scale-90 disabled:opacity-60 " + (followingAuthor ? "bg-emerald-500" : "bg-[#1877F2]")}
            >
              {followingAuthor ? <Check className="h-3 w-3" /> : '+'}
            </button>
          )}
        </span>
        {canFollow && (
          <span className="text-[10px] font-extrabold text-white [text-shadow:0_1px_4px_rgba(0,0,0,.95)]">
            {followingAuthor ? 'Unafuata' : 'Fuata'}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={onLike}
        aria-pressed={liked}
        aria-label={liked ? 'Ondoa Like' : 'Like video'}
        className="group flex flex-col items-center gap-1 transition-transform duration-200 hover:scale-110 active:scale-90"
      >
        <span className={iconButton + (liked ? ' text-[#60A5FA] drop-shadow-[0_0_10px_rgba(96,165,250,.9)]' : ' text-white group-hover:text-[#93C5FD]')}>
          <ThumbsUp className={'h-7 w-7 transition-all duration-300 ' + (liked ? 'anim-pop fill-current' : 'group-hover:-rotate-12')} />
        </span>
        <span className={'text-[11px] font-extrabold leading-none [text-shadow:0_1px_4px_rgba(0,0,0,.95)] ' + (liked ? 'text-[#93C5FD]' : 'text-white')}>{count(likes)}</span>
        <span className={'text-[9px] font-semibold leading-none [text-shadow:0_1px_4px_rgba(0,0,0,.95)] ' + (liked ? 'text-[#BFDBFE]' : 'text-white/90')}>Like</span>
      </button>

      <button type="button" onClick={onComments} aria-expanded={commentsOpen} aria-label="Fungua comments" className="flex flex-col items-center gap-1">
        <span className={iconButton + (commentsOpen ? ' border-[#1877F2]/70 text-[#8ABEFF]' : '')}>
          <MessageCircle className="h-6 w-6" />
        </span>
        <span className="text-[11px] font-bold leading-none text-white [text-shadow:0_1px_4px_rgba(0,0,0,.95)]">{count(comments)}</span>
        <span className="text-[9px] font-semibold leading-none text-white/90 [text-shadow:0_1px_4px_rgba(0,0,0,.95)]">Maoni</span>
      </button>

      <button type="button" onClick={onShare} aria-label="Shiriki video" className="flex flex-col items-center gap-1">
        <span className={iconButton}>
          {copied ? <Check className="anim-pop h-6 w-6 text-emerald-300" /> : <Share2 className="h-6 w-6" />}
        </span>
        <span className="text-[11px] font-bold leading-none text-white [text-shadow:0_1px_4px_rgba(0,0,0,.95)]">{count(shares)}</span>
        <span className="text-[9px] font-semibold leading-none text-white/90 [text-shadow:0_1px_4px_rgba(0,0,0,.95)]">{copied ? 'Imekopi' : 'Shiriki'}</span>
      </button>
    </aside>
  )
}

export default function PostCard({
  post,
  defaultOpenComments = false,
  index = 0,
  viewerId = null,
}: {
  post: FeedPost
  defaultOpenComments?: boolean
  index?: number
  viewerId?: string | null
}) {
  const supabase = useMemo(() => createClient(), [])
  const { lowDataMode } = useDataSaver()

  const primaryVideoAttachmentIndex = post.attachments?.findIndex((attachment) => attachment.mime_type?.startsWith('video/')) ?? -1
  const hasUploadedVideo = primaryVideoAttachmentIndex >= 0
  const isAnon = Boolean(post.is_anonymous)
  const hiddenAuthor = isAnon && !post.author_name && !post.author_username
  const authorName = hiddenAuthor
    ? 'Mwanafunzi Asiyejulikana'
    : (post.author_name ?? post.author_username ?? 'Mtumiaji')


  const [liked, setLiked] = useState(post.liked_by_me)
  const [likes, setLikes] = useState(post.like_count)
  const [likeBusy, setLikeBusy] = useState(false)
  const [likeError, setLikeError] = useState('')

  const [shares, setShares] = useState(post.share_count)
  const [copied, setCopied] = useState(false)
  const [shareError, setShareError] = useState('')
  const [followingAuthor, setFollowingAuthor] = useState(Boolean(post.following_author_by_me))
  const [followerCount, setFollowerCount] = useState(Number(post.author_follower_count ?? 0))
  const [followBusy, setFollowBusy] = useState(false)
  const [followError, setFollowError] = useState('')

  const [commentCount, setCommentCount] = useState(post.comment_count)
  const [open, setOpen] = useState(defaultOpenComments)
  const [loaded, setLoaded] = useState(false)
  const [loadingComments, setLoadingComments] = useState(false)
  const [comments, setComments] = useState<FeedComment[]>([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [commentError, setCommentError] = useState('')
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null)

  async function loadComments() {
    setLoadingComments(true)
    setCommentError('')
    try {
      const { data, error } = await supabase
        .from('post_comments_feed')
        .select('id, post_id, parent_comment_id, content, created_at, author_name, author_username, author_avatar')
        .eq('post_id', post.id)
        .order('created_at', { ascending: true })
        .limit(lowDataMode ? 30 : 100)
      if (error) {
        setCommentError(`Imeshindikana kupakia comments: ${error.message}`)
      } else {
        setComments((data ?? []) as FeedComment[])
        setLoaded(true)
      }
    } catch (error) {
      setCommentError(error instanceof Error ? error.message : 'Imeshindikana kupakia comments.')
    } finally {
      setLoadingComments(false)
    }
  }

  // Ikiwa post ilifunguliwa na comments wazi (ukurasa wa post moja)
  useEffect(() => {
    if (defaultOpenComments) void loadComments()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function toggleComments() {
    setOpen(true)
    if (!loaded) void loadComments()
  }

  function closeComments() {
    setOpen(false)
    setReplyTo(null)
  }

  useEffect(() => {
    if (!open || typeof document === 'undefined') return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeComments()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  async function toggleLike() {
    if (likeBusy) return
    setLikeBusy(true)
    setLikeError('')
    const next = !liked
    setLiked(next)
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)))
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (authError || !user) throw new Error('Ingia tena kwenye SmartNekam ili kuweka Like.')
      const result = next
        ? await supabase.from('post_likes').insert({ post_id: post.id })
        : await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', user.id)
      if (result.error && !(next && result.error.code === '23505')) throw result.error
      if (next && result.error?.code === '23505') {
        // Like already exists in the database; keep the button in the liked state.
      }
    } catch (error) {
      setLiked(!next)
      setLikes((n) => Math.max(0, n + (next ? -1 : 1)))
      setLikeError(error instanceof Error ? error.message : 'Imeshindikana kuhifadhi Like.')
    } finally {
      setLikeBusy(false)
    }
  }

  async function submitComment() {
    const commentContent = text.trim()
    if (!commentContent || sending) return
    setSending(true)
    setCommentError('')
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (authError || !user) throw new Error('Ingia tena kwenye SmartNekam ili kutuma comment.')
      const { error } = await supabase.from('post_comments').insert({
        post_id: post.id,
        content: commentContent,
        parent_comment_id: replyTo?.id ?? null,
      })
      if (error) throw error
      setText('')
      setReplyTo(null)
      setCommentCount((n) => n + 1)
      await loadComments()
    } catch (error) {
      setCommentError(error instanceof Error ? `Imeshindikana kutuma comment: ${error.message}` : 'Imeshindikana kutuma comment.')
    } finally {
      setSending(false)
    }
  }

  async function toggleFollowAuthor() {
    if (!post.author_id || followBusy) return
    setFollowBusy(true)
    setFollowError('')
    const next = !followingAuthor
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (authError || !user) throw new Error('Ingia tena kwenye SmartNekam ili kufuatilia mtumiaji.')
      if (post.author_id === user.id) throw new Error('Huwezi kujifuata mwenyewe.')
      setFollowingAuthor(next)
      setFollowerCount((count) => Math.max(0, count + (next ? 1 : -1)))
      const result = next
        ? await supabase.from('user_follows').insert({ follower_id: user.id, following_id: post.author_id })
        : await supabase.from('user_follows').delete().eq('follower_id', user.id).eq('following_id', post.author_id)
      if (result.error && !(next && result.error.code === '23505')) throw result.error
    } catch (error) {
      setFollowingAuthor(!next)
      setFollowerCount((count) => Math.max(0, count + (next ? -1 : 1)))
      const message = error instanceof Error ? error.message : 'Kosa lisilojulikana.'
      setFollowError(message.includes('user_follows') || message.includes('relation')
        ? 'Jedwali user_follows halipo. Endesha SQL 021 kwenye Supabase SQL Editor.'
        : `Imeshindikana kufuatilia mtumiaji: ${message}`)
    } finally {
      setFollowBusy(false)
    }
  }

  async function sharePost() {
    const url = `${window.location.origin}/posts/${post.id}`
    setShareError('')
    let shared = false
    let shareMethod: 'native' | 'copy' = 'copy'
    const shareApi = (navigator as unknown as { share?: (data: ShareData) => Promise<void> }).share
    try {
      if (typeof shareApi === 'function') {
        try {
          await shareApi.call(navigator, {
            title: `${authorName} kwenye SmartNekam`,
            text: post.content.slice(0, 120),
            url,
          })
          shareMethod = 'native'
          shared = true
        } catch (nativeError) {
          if (nativeError instanceof Error && nativeError.name === 'AbortError') return
          // If native sharing is unavailable or fails, fall back to copying the link.
          await navigator.clipboard.writeText(url)
          shareMethod = 'copy'
          shared = true
          setCopied(true)
          window.setTimeout(() => setCopied(false), 2000)
        }
      } else {
        await navigator.clipboard.writeText(url)
        shareMethod = 'copy'
        shared = true
        setCopied(true)
        window.setTimeout(() => setCopied(false), 2000)
      }
      if (shared) {
        const { error } = await supabase.from('post_shares').insert({ post_id: post.id, share_method: shareMethod })
        if (error) setShareError(`Link imeshirikiwa, lakini rekodi ya share haikuhifadhiwa: ${error.message}`)
        else setShares((n) => n + 1)
      }
    } catch (error) {
      setShareError(error instanceof Error ? `Imeshindikana kushare: ${error.message}` : 'Imeshindikana kushare post.')
    }
  }

  const actionBtn =
    'flex min-w-0 flex-1 items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition active:scale-95 hover:bg-slate-100 sm:gap-2 sm:text-sm dark:hover:bg-slate-800'

  return (
    <article
      id={`post-${post.id}`}
      style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
      className="geometric-card hover-lift anim-fade-up p-4"
    >
      {(post.is_pinned || post.is_sponsored) && <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${post.is_sponsored ? 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'}`}>
          {post.is_sponsored ? <Megaphone className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
          {post.is_sponsored ? 'Tangazo lililolipiwa' : 'Imepandishwa juu'}
        </span>
        {post.promotion_label && <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{post.promotion_label}</span>}
      </div>}
      {/* Mwandishi */}
      <div className="flex items-start gap-3">
        <Avatar name={authorName} url={post.author_avatar} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p className="truncate font-bold text-slate-900 dark:text-slate-100">{authorName}</p>
            {isAnon && (
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                {hiddenAuthor ? 'Anonymous' : 'Anonymous (jina lako linaonekana kwako tu)'}
              </span>
            )}
            {post.author_role && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                {ROLE_LABELS[post.author_role] ?? 'Mwanafunzi'}
              </span>
            )}
          </div>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {post.author_username && <>@{post.author_username} · </>}
            <span suppressHydrationWarning>{timeAgo(post.created_at)}</span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            {CATEGORY_LABELS[post.category] ?? post.category}
          </span>
          {post.subject && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {post.subject}
            </span>
          )}
        </div>
      </div>

      {/* Maudhui */}
      <RichContent
        text={post.content}
        className="mt-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200"
      />
      <div className="relative">
      {post.attachments && post.attachments.length > 0 ? (
        <div className={`mt-3 grid gap-2 ${post.attachments.length > 1 ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
          {post.attachments.map((attachment, attachmentIndex) => {
            const key = `${attachment.url}-${attachmentIndex}`
            const sizeLabel = typeof attachment.size_bytes === 'number'
              ? `${(attachment.size_bytes / (1024 * 1024)).toFixed(1)} MB`
              : null
            if (attachment.mime_type?.startsWith('image/')) {              return (
                <ImageLightbox
                  key={key}
                  src={attachment.url}
                  alt={attachment.name || 'Picha ya post'}
                  triggerLabel={`Tazama picha ya post kwa ukubwa kamili: ${attachment.name || 'Picha'}`}
                  className="group relative block w-full overflow-hidden rounded-2xl border border-emerald-100 bg-slate-950 text-left dark:border-slate-800"
                >
                  <span className="relative isolate flex min-h-[12rem] w-full items-center justify-center overflow-hidden bg-slate-950">
                    {/* Background iliyofifishwa hujaza nafasi wazi pembeni bila kuikata picha kuu. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={attachment.url} alt="" aria-hidden="true" draggable={false} loading="lazy" decoding="async" className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-65 blur-2xl" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={attachment.url} alt={attachment.name || 'Picha ya post'} loading="lazy" decoding="async" className="relative z-10 h-auto max-h-[min(78svh,760px)] w-full object-contain transition duration-300 group-hover:scale-[1.01]" />
                  </span>
                </ImageLightbox>
              )
            }
            if (attachment.mime_type?.startsWith('video/')) {
              return (
                <div key={key} className="min-w-0 overflow-hidden rounded-2xl border border-emerald-100 bg-slate-950 dark:border-slate-800">
                  <div className="relative">
                    <AutoFeedVideo
                      src={attachment.url}
                      mimeType={attachment.mime_type}
                      controls
                      ariaLabel={attachment.name || 'Video fupi ya post'}
                      className="h-auto max-h-[min(78svh,760px)] w-full bg-black object-contain"
                    />
                    {attachmentIndex === primaryVideoAttachmentIndex && (
                      <PostActionDock
                        authorId={post.author_id}
                        authorName={authorName}
                        avatarUrl={post.author_avatar}
                        canFollow={Boolean(post.author_id && viewerId && post.author_id !== viewerId)}
                        followingAuthor={followingAuthor}
                        followBusy={followBusy}
                        onFollow={() => void toggleFollowAuthor()}
                        liked={liked}
                        likes={likes}
                        onLike={() => void toggleLike()}
                        comments={commentCount}
                        commentsOpen={open}
                        onComments={toggleComments}
                        shares={shares}
                        copied={copied}
                        onShare={() => void sharePost()}
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 text-[11px] text-slate-300">
                    <span className="min-w-0 truncate">{attachment.name || 'Video fupi'}</span>
                    {sizeLabel && <span className="shrink-0">{sizeLabel}</span>}
                    <a href={attachment.url} download={attachment.name || 'smartnekam-video'} className="shrink-0 font-bold text-indigo-200 hover:text-white">Pakua</a>
                  </div>
                </div>
              )
            }
            return (
              <a key={key} href={attachment.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3 transition hover:border-emerald-400 hover:bg-emerald-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm dark:bg-slate-800 dark:text-emerald-200">{attachment.mime_type === 'application/pdf' ? <FileText className="h-5 w-5"/> : <FileImage className="h-5 w-5"/>}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-extrabold text-slate-900 dark:text-white">{attachment.name || 'Kiambatisho'}</span><span className="mt-1 block text-[11px] text-slate-500">{attachment.mime_type === 'application/pdf' ? 'PDF document' : 'Faili lililoambatishwa'}</span></span>
                <Download className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300"/>
              </a>
            )
          })}
        </div>
      ) : post.image_url ? (
        (
          <ImageLightbox
            src={post.image_url}
            alt="Picha ya post"
            triggerLabel="Tazama picha ya post kwa ukubwa kamili"
            className="mt-3 block w-full cursor-zoom-in overflow-hidden rounded-2xl border-0 bg-slate-950 p-0 text-left"
          >
            <span className="relative isolate flex min-h-[12rem] w-full items-center justify-center overflow-hidden bg-slate-950">
              {/* Picha iliyofifishwa hujaza nafasi iliyo wazi pembeni bila kukata picha kuu. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.image_url} alt="" aria-hidden="true" draggable={false} loading="lazy" decoding="async" className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-65 blur-2xl" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.image_url} alt="Picha ya post" loading="lazy" decoding="async" className="relative z-10 h-auto max-h-[min(78svh,760px)] w-full object-contain" />
            </span>
          </ImageLightbox>
        )
      ) : null}
      </div>
      {!hasUploadedVideo && (
      <div className="mt-3 flex items-center gap-1 border-t border-emerald-100 pt-2 dark:border-slate-800">
        <button
          type="button"
          onClick={toggleLike}
          aria-pressed={liked}
          aria-label="Penda post"
          className={`${actionBtn} ${liked ? 'text-rose-500' : 'text-slate-600 dark:text-slate-300'}`}
        >
          <Heart
            key={liked ? 'on' : 'off'}
            className={`h-5 w-5 ${liked ? 'anim-pop fill-current' : ''}`}
          />
          {likes} <span className="hidden sm:inline">Like</span>
        </button>

        <button
          type="button"
          onClick={toggleComments}
          aria-expanded={open}
          aria-label="Comments"
          className={`${actionBtn} ${open ? 'text-emerald-600' : 'text-slate-600 dark:text-slate-300'}`}
        >
          <MessageCircle className="h-5 w-5" />
          {commentCount} <span className="hidden sm:inline">Comments</span>
        </button>

        <button
          type="button"
          onClick={sharePost}
          aria-label="Share"
          className={`${actionBtn} text-slate-600 dark:text-slate-300`}
        >
          {copied ? <Check className="anim-pop h-5 w-5 text-emerald-600" /> : <Share2 className="h-5 w-5" />}
          {copied ? 'Imenakiliwa' : shares} <span className="hidden sm:inline">{copied ? '' : 'Share'}</span>
        </button>
        {post.author_id && viewerId && post.author_id !== viewerId && (
          <button
            type="button"
            onClick={() => void toggleFollowAuthor()}
            disabled={followBusy}
            aria-pressed={followingAuthor}
            aria-label={followingAuthor ? 'Acha kumfuatilia mtumiaji' : 'Mfuatilie mtumiaji'}
            className={`${actionBtn} min-w-0 text-xs sm:text-sm ${followingAuthor ? 'text-[#36a91d] dark:text-[#70f753]' : 'text-slate-600 dark:text-slate-300'}`}
          >
            <UserPlus className="h-5 w-5 shrink-0" />
            <span className="sm:hidden">{followingAuthor ? 'Unafuata' : 'Fuata'}</span><span className="hidden sm:inline">{followerCount} · {followingAuthor ? 'Following' : 'Follow'}</span>
          </button>
        )}
      </div>
      )}
      {likeError && <p role="status" className="mb-2 text-[11px] text-red-600 dark:text-red-300">{likeError}</p>}
      {shareError && <p role="status" className="mb-2 break-words text-[11px] text-red-600 dark:text-red-300">{shareError}</p>}
      {followError && <p role="status" className="mt-1 text-[11px] text-red-600 dark:text-red-300">{followError}</p>}

      {open && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[120] flex items-stretch justify-center bg-slate-950/75 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={closeComments}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`comments-title-${post.id}`}
            onClick={(event) => event.stopPropagation()}
            className="flex h-[100dvh] w-full max-w-3xl flex-col overflow-hidden border-0 bg-[#0B0F1A] text-slate-100 shadow-2xl sm:h-[94dvh] sm:rounded-2xl sm:border sm:border-white/10"
          >
            <header className="flex shrink-0 items-center gap-3 border-b border-white/10 bg-[#101827] px-3 pb-3 pt-[calc(env(safe-area-inset-top)+12px)] sm:px-5 sm:pt-4">
              <button
                type="button"
                onClick={closeComments}
                aria-label="Rudi kwenye feed"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition hover:bg-white/10 active:scale-95"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="min-w-0 flex-1">
                <h2 id={`comments-title-${post.id}`} className="font-heading text-base font-extrabold text-white sm:text-lg">Maoni ya post</h2>
                <p className="truncate text-[11px] text-slate-400">Endelea na mjadala, soma na ujibu maoni.</p>
              </div>
              <span className="shrink-0 rounded-full bg-indigo-500/15 px-3 py-1.5 text-xs font-bold text-indigo-200">
                {commentCount.toLocaleString()} maoni
              </span>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6">
              <div className="mx-auto w-full max-w-2xl space-y-4">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 sm:p-4">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={authorName} url={post.author_avatar} size="h-9 w-9" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-white">{authorName}</p>
                      <p className="text-[10px] text-slate-400">Post inayojadiliwa</p>
                    </div>
                  </div>
                  <div className="mt-3 max-h-36 overflow-y-auto text-sm leading-6 text-slate-200">
                    <RichContent text={post.content} />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-extrabold text-white">Mazungumzo</h3>
                  <button type="button" onClick={() => void loadComments()} disabled={loadingComments} className="text-[11px] font-bold text-indigo-300 hover:text-indigo-200 disabled:opacity-50">
                    {loadingComments ? 'Inapakia...' : 'Onyesha upya'}
                  </button>
                </div>

                {loadingComments && !loaded && (
                  <div className="space-y-3">
                    <div className="shimmer-element h-16 rounded-2xl" />
                    <div className="shimmer-element h-16 rounded-2xl" />
                    <div className="shimmer-element h-16 rounded-2xl" />
                  </div>
                )}

                {loaded && comments.length === 0 && !loadingComments && (
                  <div className="rounded-2xl border border-dashed border-white/15 px-4 py-10 text-center">
                    <MessageCircle className="mx-auto h-8 w-8 text-slate-500" />
                    <p className="mt-3 text-sm font-bold text-slate-200">Hakuna maoni bado</p>
                    <p className="mt-1 text-xs text-slate-400">Anza mjadala kwa kuandika maoni yako hapa chini.</p>
                  </div>
                )}

                {comments.length > 0 && (() => {
                  const renderComment = (comment: FeedComment, depth = 0): React.ReactNode => {
                    const name = comment.author_name ?? comment.author_username ?? 'Mtumiaji'
                    const children = comments.filter((candidate) => candidate.parent_comment_id === comment.id)
                    return (
                      <div key={comment.id} className={`anim-fade-in ${depth > 0 ? 'ml-4 border-l-2 border-indigo-400/30 pl-3 sm:ml-7' : ''}`}>
                        <div className="flex gap-2.5">
                          <Avatar name={name} url={comment.author_avatar} size="h-9 w-9" />
                          <div className="min-w-0 flex-1 rounded-2xl border border-white/5 bg-[#151F30] px-3 py-2.5">
                            <p className="text-xs font-bold text-white">
                              {name}{' '}
                              <span className="font-normal text-slate-400" suppressHydrationWarning>· {timeAgo(comment.created_at)}</span>
                            </p>
                            <RichContent text={comment.content} className="mt-1 text-sm leading-6 text-slate-200" />
                            <button type="button" onClick={() => setReplyTo({ id: comment.id, name })} className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-indigo-300 hover:text-indigo-200">
                              <CornerDownRight className="h-3 w-3" /> Jibu maoni
                            </button>
                          </div>
                        </div>
                        {children.length > 0 && depth < 4 && <div className="mt-3 space-y-3">{children.map((child) => renderComment(child, depth + 1))}</div>}
                      </div>
                    )
                  }
                  return <div className="space-y-4">{comments.filter((comment) => !comment.parent_comment_id).map((comment) => renderComment(comment))}</div>
                })()}

                {commentError && <p role="status" className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{commentError}</p>}
              </div>
            </div>

            <footer className="shrink-0 border-t border-white/10 bg-[#101827] px-3 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 sm:px-5 sm:pb-4">
              <div className="mx-auto w-full max-w-2xl space-y-2">
                {replyTo && (
                  <div className="flex items-center gap-2 rounded-xl border border-indigo-400/20 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-100">
                    <CornerDownRight className="h-4 w-4 shrink-0" />
                    <span className="min-w-0 flex-1">Unajibu <strong>{replyTo.name}</strong></span>
                    <button type="button" onClick={() => setReplyTo(null)} aria-label="Ghairi jibu" className="rounded p-1 hover:bg-white/10">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    value={text}
                    onChange={(e) => setText(e.target.value.slice(0, 1000))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        void submitComment()
                      }
                    }}
                    placeholder={replyTo ? `Jibu ${replyTo.name}...` : 'Andika maoni yako...'}
                    className="h-11 min-w-0 flex-1 rounded-full border border-white/10 bg-[#1A2638] px-4 text-sm text-white outline-none placeholder:text-slate-400 focus:border-indigo-400"
                  />
                  <button
                    type="button"
                    onClick={submitComment}
                    disabled={sending || !text.trim()}
                    aria-label={replyTo ? 'Tuma jibu' : 'Tuma maoni'}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#4F7CFF] to-[#8B5CF6] text-white shadow-lg shadow-indigo-950/30 transition hover:brightness-110 active:scale-95 disabled:opacity-40"
                  >
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-center text-[10px] text-slate-500">Ukifunga dirisha, utarudi pale ulipoishia kwenye feed.</p>
              </div>
            </footer>
          </section>
        </div>,
        document.body
      )}
    </article>
  )
}
