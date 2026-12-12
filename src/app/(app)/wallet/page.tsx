import { redirect } from 'next/navigation'

// Keep the old URL as a compatibility route; payment wallet is paused.
export default function WalletPage(): never {
  redirect('/profile')
}
