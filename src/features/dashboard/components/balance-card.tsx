"use client"

import { useTranslations } from "next-intl"
import { ArrowUpRight, ArrowDownLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { AddressDisplay } from "@/shared/components/address-display"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { useBalance } from "@/features/dashboard/hooks/use-balance"
import { formatTon } from "@/shared/lib/format"

interface BalanceCardProps {
  onOpenSend: () => void
  onOpenReceive: () => void
}

export function BalanceCard({ onOpenSend, onOpenReceive }: BalanceCardProps) {
  const t = useTranslations("dashboard")
  const tc = useTranslations("common")
  const activeWallet = useWalletStore((s) => s.getActiveWallet())
  const {
    data: balance,
    error,
    isLoading,
    isError,
    refetch,
  } = useBalance()

  if (!activeWallet) return null

  return (
    <div className="flex flex-col items-center gap-5 py-6">
      <AddressDisplay address={activeWallet.address} mode="truncated" />

      <div className="flex flex-col items-center gap-1">
        {isLoading ? (
          <Skeleton className="h-10 w-40" />
        ) : isError ? (
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm text-destructive">
              {error?.message ?? tc("error")}
            </p>
            <Button variant="ghost" size="sm" onClick={() => refetch()}>
              {tc("retry")}
            </Button>
          </div>
        ) : (
          <p className="text-4xl font-bold tracking-tight tabular-nums">
            {formatTon(balance!)}
            <span className="ml-1.5 text-lg font-medium text-muted-foreground">
              TON
            </span>
          </p>
        )}
      </div>

      <div className="flex gap-3">
        <Button onClick={onOpenSend} className="gap-1.5">
          <ArrowUpRight className="size-4" />
          {t("send")}
        </Button>
        <Button variant="outline" onClick={onOpenReceive} className="gap-1.5">
          <ArrowDownLeft className="size-4" />
          {t("receive")}
        </Button>
      </div>
    </div>
  )
}
