import { redirect } from 'next/navigation'
import AppNavbar, { type NavProfile } from '@/components/layout/AppNavbar'
import { createClient } from '@/lib/supabase/server'
import { isStaffUser } from '@/lib/admin'
import CreatePostButton from '@/components/posts/CreatePostButton'
import MobileSwipeNavigation from '@/components/layout/MobileSwipeNavigation'
import NotificationRealtimeBridge from '@/components/notifications/NotificationRealtimeBridge'
import { DataSaverProvider } from '@/components/data-saver/DataSaverProvider'
import ProfileCompletionReminder from '@/components/onboarding/ProfileCompletionReminder'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, role, level, form_or_year, course, xp, coins, streak, longest_streak, status')
    .eq('id', user.id)
    .maybeSingle()

  if (error || !profile) redirect('/onboarding')
  if (profile.status !== 'active') redirect('/auth?error=account_unavailable')

  const profileHasRequiredBasics = Boolean(
    profile.full_name?.trim().length >= 3 &&
    ['O_LEVEL', 'A_LEVEL', 'UNIVERSITY'].includes(profile.level ?? '') &&
    profile.form_or_year?.trim().length &&
    (profile.level !== 'UNIVERSITY' || profile.course?.trim().length)
  )

  let profileComplete = profileHasRequiredBasics
  if (profileComplete && profile.level) {
    const [availableSubjects, selectedSubjects] = await Promise.all([
      supabase.from('subjects').select('id', { count: 'exact', head: true }).eq('level', profile.level),
      supabase.from('profile_subjects').select('subject_id', { count: 'exact', head: true }).eq('profile_id', user.id),
    ])
    if ((availableSubjects.count ?? 0) > 0 && (selectedSubjects.count ?? 0) === 0) {
      profileComplete = false
    }
  }

  const { data: appPreferences } = await supabase
    .from('user_app_preferences')
    .select('low_data_mode')
    .eq('user_id', user.id)
    .maybeSingle()

  return (
    <DataSaverProvider initialLowDataMode={appPreferences ? Boolean(appPreferences.low_data_mode) : true}>
      <div className="min-h-screen">
        <AppNavbar profile={profile as NavProfile} isAdmin={isStaffUser(profile.role, user.email)} />
        <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-4 lg:px-6 lg:pb-0"><MobileSwipeNavigation>{children}</MobileSwipeNavigation></main>
        <CreatePostButton />
        <NotificationRealtimeBridge />
        <ProfileCompletionReminder profileComplete={profileComplete} registeredAt={user.created_at} />
      </div>
    </DataSaverProvider>
  )
}
