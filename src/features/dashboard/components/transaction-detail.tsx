"use client"

import { useTranslations } from "next-intl"
import { ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { ResponsiveModal } from "@/shared/components/responsive-modal"
import { AddressDisplay, Identicon } from "@/shared/components/address-display"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { formatTon, formatRelativeTime } from "@/shared/lib/format"
import { cn } from "@/lib/utils"
import type { ParsedTransaction } from "@/shared/lib/ton/transactions"

interface TransactionDetailProps {
  transaction: ParsedTransaction | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function TransactionDetail({
  transaction,
  open,
  onOpenChange,
}: TransactionDetailProps) {
  const t = useTranslations("txDetail")
  const activeWallet = useWalletStore((s) => s.getActiveWallet())

  if (!transaction || !activeWallet) return null

  const isIn = transaction.direction === "in"
  const fromAddress = isIn ? transaction.counterparty : activeWallet.address
  const toAddress = isIn ? activeWallet.address : transaction.counterparty

  const explorerUrl = `https://testnet.tonscan.org/tx/${transaction.hash}`
  const formattedDate = new Date(transaction.timestamp * 1000).toLocaleString()

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={t("title")}
    >
      <div className="flex flex-col gap-4 px-4 pb-4">
        {/* Amount */}
        <div className="flex flex-col items-center gap-2 py-2">
          <p
            className={cn(
              "text-3xl font-bold tabular-nums",
              isIn ? "text-green-600" : "text-red-500",
            )}
          >
            {isIn ? "+" : "-"}
            {formatTon(transaction.amount)} TON
          </p>
          <Badge variant={isIn ? "default" : "secondary"}>
            {isIn ? t("received") : t("sent")}
          </Badge>
        </div>

        <Separator />

        {/* Status */}
        <DetailRow label={t("status")}>
          <Badge variant="outline" className="text-green-600">
            {t("statusConfirmed")}
          </Badge>
        </DetailRow>

        {/* From */}
        <DetailRow label={t("from")}>
          <div className="flex items-center gap-2">
            <Identicon address={fromAddress} size={20} />
            <AddressDisplay address={fromAddress} mode="full" className="text-xs" />
          </div>
        </DetailRow>

        {/* To */}
        <DetailRow label={t("to")}>
          <div className="flex items-center gap-2">
            <Identicon address={toAddress} size={20} />
            <AddressDisplay address={toAddress} mode="full" className="text-xs" />
          </div>
        </DetailRow>

        {/* Date */}
        <DetailRow label={t("date")}>
          <span className="text-sm">{formattedDate}</span>
        </DetailRow>

        {/* Fee */}
        <DetailRow label={t("fee")}>
          <span className="text-sm tabular-nums">
            {formatTon(transaction.fee)} TON
          </span>
        </DetailRow>

        {/* Comment */}
        {transaction.comment ? (
          <DetailRow label={t("comment")}>
            <p className="text-sm break-all">{transaction.comment}</p>
          </DetailRow>
        ) : null}

        {/* Explorer link */}
        <a href={explorerUrl} target="_blank" rel="noopener noreferrer">
          <Button variant="outline" className="w-full gap-2">
            {t("viewOnExplorer")}
            <ExternalLink className="size-3.5" />
          </Button>
        </a>
      </div>
    </ResponsiveModal>
  )
}

function DetailRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  )
}
