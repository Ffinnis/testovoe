"use client"

import { useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Skeleton } from "@/components/ui/skeleton"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { getSessionKey } from "@/shared/lib/crypto-storage"

type AuthState = "loading" | "no-wallets" | "no-session" | "authenticated"

export default function WalletLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const wallets = useWalletStore((s) => s.wallets)
  const isInitialized = useWalletStore((s) => s.isInitialized)
  const initialize = useWalletStore((s) => s.initialize)

  useEffect(() => {
    initialize()
  }, [initialize])

  const authState: AuthState = useMemo(() => {
    if (!isInitialized) return "loading"
    if (wallets.length === 0) return "no-wallets"
    if (getSessionKey() === null) return "no-session"
    return "authenticated"
  }, [isInitialized, wallets])

  useEffect(() => {
    if (authState === "no-wallets") router.push("/create")
    else if (authState === "no-session") router.push("/")
  }, [authState, router])

  if (authState !== "authenticated") {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="size-16 rounded-full" />
          <Skeleton className="h-5 w-32" />
        </div>
      </div>
    )
  }

  return <>{children}</>
}
