"use client"

import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Identicon } from "@/shared/components/address-display"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { clearSessionKey } from "@/shared/lib/crypto-storage"

interface DashboardHeaderProps {
  onOpenWalletSwitcher: () => void
}

export function DashboardHeader({
  onOpenWalletSwitcher,
}: DashboardHeaderProps) {
  const router = useRouter()
  const t = useTranslations("walletSwitcher")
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
      <Button
        variant="ghost"
        size="icon"
        onClick={handleLock}
        aria-label={t("lock")}
      >
        <Lock className="size-4" />
      </Button>
    </div>
  )
}
