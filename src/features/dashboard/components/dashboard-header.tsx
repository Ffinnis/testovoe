"use client"

import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { Lock, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Identicon } from "@/shared/components/address-display"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { clearSessionKey } from "@/shared/lib/crypto-storage"

interface DashboardHeaderProps {
  onOpenWalletSwitcher: () => void
  onRefresh?: () => void
  isRefreshing?: boolean
}

export function DashboardHeader({
  onOpenWalletSwitcher,
  onRefresh,
  isRefreshing,
}: DashboardHeaderProps) {
  const router = useRouter()
  const t = useTranslations("walletSwitcher")
  const td = useTranslations("dashboard")
  const activeWallet = useWalletStore((s) => s.getActiveWallet())

  const handleLock = () => {
    clearSessionKey()
    router.push("/")
  }

  if (!activeWallet) return null

  return (
    <div className="flex items-center justify-between">
      <button
        type="button"
        onClick={onOpenWalletSwitcher}
        className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted"
      >
        <Identicon address={activeWallet.address} size={32} />
        <span className="text-sm font-medium">{activeWallet.label}</span>
      </button>
      <div className="flex items-center gap-1">
        {onRefresh && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label={td("refresh")}
          >
            <RefreshCw
              className={`size-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={handleLock}
          aria-label={t("lock")}
        >
          <Lock className="size-4" />
        </Button>
      </div>
    </div>
  )
}
