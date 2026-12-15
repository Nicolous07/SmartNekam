"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Heart, MessageCircle, Play, Video, LoaderCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { FeedPost } from '@/components/posts/PostCard'

type Cursor = { created_at: string; id: string }
const PAGE_SIZE = 18
const POST_FIELDS = 'id,author_id,category,subject,content,image_url,created_at,author_name,author_username,author_avatar,author_role,like_count,comment_count,share_count,liked_by_me,is_anonymous,attachments,author_follower_count,following_author_by_me'

function PostTile({ post }: { post: FeedPost }) {
  const video = post.attachments?.find((item) => item.mime_type?.startsWith('video/'))
  const image = post.attachments?.find((item) => item.mime_type?.startsWith('image/'))
  const thumbnail = post.image_url || (video ? null : image?.url) || null
  const hasMedia = Boolean(video || image || post.image_url)

  return (
    <Link
      href={`/posts/${encodeURIComponent(post.id)}`}
      aria-label={`Fungua post ya ${post.author_name ?? 'mtumiaji'}`}
      className="group relative block aspect-[3/4] min-w-0 overflow-hidden rounded-lg bg-gradient-to-br from-[#17264D] via-[#20264D] to-[#302259] outline-none ring-indigo-400 transition focus-visible:ring-2"
    >
      {thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbnail} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#15213c] via-[#25234b] to-[#39265b] p-2 text-center">
          {video ? <Video className="h-8 w-8 text-white/85" /> : <span className="text-2xl font-black text-white/70">SN</span>}
          <span className="line-clamp-4 text-xs font-semibold leading-5 text-white/90">{post.content || (video ? 'Video ya SmartNekam' : 'Post ya SmartNekam')}</span>
        </div>
      )}
      {video && (
        <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white shadow-lg backdrop-blur-sm">
          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
        </span>
      )}
      {!hasMedia && <span className="absolute inset-0 bg-black/10" />}
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent px-2 pb-2 pt-10 text-white">
        <span className="line-clamp-2 text-[10px] font-semibold leading-4 sm:text-xs">{post.content || (video ? 'Video' : 'Chapisho')}</span>
        <span className="mt-1.5 flex items-center gap-3 text-[10px] font-bold text-white/90">
          <span className="inline-flex items-center gap-1"><Heart className="h-3 w-3" />{post.like_count}</span>
          <span className="inline-flex items-center gap-1"><MessageCircle className="h-3 w-3" />{post.comment_count}</span>
        </span>
      </span>
    </Link>
  )
}

export default function MemberPostGrid({
  authorId,
  initialPosts,
  initialHasMore,
}: {
  authorId: string
  initialPosts: FeedPost[]
  initialHasMore: boolean
}) {
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const supabase = useMemo(() => createClient(), [])
  const cursor = posts.length ? { created_at: posts[posts.length - 1].created_at, id: posts[posts.length - 1].id } : null

  const loadMore = useCallback(async () => {
    if (!hasMore || loading || !cursor) return
    setLoading(true)
    setError('')
    try {
      let query = supabase.from('posts_feed').select(POST_FIELDS).eq('author_id', authorId)
      query = query.or(`created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`)
      const { data, error: queryError } = await query
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(PAGE_SIZE + 1)
      if (queryError) throw queryError
      const rows = (data ?? []) as FeedPost[]
      const nextRows = rows.slice(0, PAGE_SIZE)
      setPosts((current) => {
        const seen = new Set(current.map((post) => post.id))
        return [...current, ...nextRows.filter((post) => !seen.has(post.id))]
      })
      setHasMore(rows.length > PAGE_SIZE)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Imeshindikana kupakia machapisho mengine.')
    } finally {
      setLoading(false)
    }
  }, [authorId, cursor?.created_at, cursor?.id, hasMore, loading, supabase])

  useEffect(() => {
    const node = sentinelRef.current
    if (!node || !hasMore || error) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) void loadMore()
    }, { rootMargin: '500px 0px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [error, hasMore, loadMore])

  if (!posts.length) {
    return <div className="geometric-card px-5 py-12 text-center"><Video className="mx-auto h-9 w-9 text-slate-400" /><p className="mt-3 font-bold text-slate-900 dark:text-white">Bado hakuna post au video</p><p className="mt-1 text-xs text-slate-500">Machapisho mapya ya mtumiaji yataonekana hapa.</p></div>
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
        {posts.map((post) => <PostTile key={post.id} post={post} />)}
      </div>
      <div ref={sentinelRef} className="flex min-h-10 items-center justify-center" aria-live="polite">
        {loading && <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" /> Inapakia machapisho...</span>}
        {error && <div className="text-center"><p className="text-xs text-red-500">{error}</p><button type="button" onClick={() => void loadMore()} className="mt-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white">Jaribu tena</button></div>}
        {!hasMore && !loading && !error && <p className="text-xs text-slate-400">Umefika mwisho wa machapisho.</p>}
      </div>
    </div>
  )
}
