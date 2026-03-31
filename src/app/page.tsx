"use client"

import { useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Skeleton } from "@/components/ui/skeleton"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { getSessionKey } from "@/shared/lib/crypto-storage"
import { UnlockScreen } from "@/features/wallet/unlock/components/unlock-screen"
import { WelcomeScreen } from "@/features/wallet/welcome/components/welcome-screen"

type PageState = "loading" | "welcome" | "redirect-dashboard" | "unlock"

export default function EntryPage() {
  const router = useRouter()
  const wallets = useWalletStore((s) => s.wallets)
  const activeWalletId = useWalletStore((s) => s.activeWalletId)
  const isInitialized = useWalletStore((s) => s.isInitialized)
  const initialize = useWalletStore((s) => s.initialize)

  useEffect(() => {
    initialize()
  }, [initialize])

  const pageState: PageState = useMemo(() => {
    if (!isInitialized) return "loading"
    if (wallets.length === 0) return "welcome"
    if (getSessionKey() !== null) return "redirect-dashboard"
    return "unlock"
  }, [isInitialized, wallets])

  useEffect(() => {
    if (pageState === "redirect-dashboard") router.push("/dashboard")
  }, [pageState, router])

  if (pageState === "welcome") return <WelcomeScreen />

  if (pageState !== "unlock") {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="size-16 rounded-full" />
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-10 w-64" />
        </div>
      </div>
    )
  }

  const activeWallet = wallets.find((w) => w.id === activeWalletId) ?? wallets[0]

  return <UnlockScreen wallet={activeWallet} />
}
