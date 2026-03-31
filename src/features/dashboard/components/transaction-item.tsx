"use client"

import { ArrowUpRight, ArrowDownLeft } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Identicon } from "@/shared/components/address-display"
import { truncateAddress } from "@/shared/lib/ton/address-utils"
import { formatTon, formatRelativeTime } from "@/shared/lib/format"
import { cn } from "@/lib/utils"
import type { ParsedTransaction } from "@/shared/lib/ton/transactions"

interface TransactionItemProps {
  transaction: ParsedTransaction
  onSelect: (tx: ParsedTransaction) => void
}

export function TransactionItem({
  transaction,
  onSelect,
}: TransactionItemProps) {
  const isIn = transaction.direction === "in"
  const Icon = isIn ? ArrowDownLeft : ArrowUpRight

  return (
    <button
      type="button"
      onClick={() => onSelect(transaction)}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-muted",
        transaction.isDust && "opacity-50",
      )}
    >
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full",
          isIn ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-500",
        )}
      >
        <Icon className="size-4" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <Identicon address={transaction.counterparty} size={16} />
          <span
            className={cn(
              "truncate font-mono text-sm",
              transaction.isDust && "text-muted-foreground",
            )}
          >
            {truncateAddress(transaction.counterparty)}
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          {formatRelativeTime(transaction.timestamp)}
        </span>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <span
          className={cn(
            "text-sm font-medium tabular-nums",
            isIn ? "text-green-600" : "text-foreground",
            transaction.isDust && "text-muted-foreground",
          )}
        >
          {isIn ? "+" : "-"}
          {formatTon(transaction.amount)}
        </span>
        {transaction.isDust ? (
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
            Micro
          </Badge>
        ) : null}
      </div>
    </button>
  )
}
