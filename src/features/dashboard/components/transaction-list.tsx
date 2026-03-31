"use client"

import { useMemo, useState } from "react"
import { useTranslations } from "next-intl"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useTransactions } from "@/features/dashboard/hooks/use-transactions"
import { useDebounce } from "@/shared/hooks/use-debounce"
import { TransactionItem } from "./transaction-item"
import type { ParsedTransaction } from "@/shared/lib/ton/transactions"

type TabFilter = "all" | "sent" | "received"

interface TransactionListProps {
  onSelectTransaction: (tx: ParsedTransaction) => void
}

export function TransactionList({
  onSelectTransaction,
}: TransactionListProps) {
  const t = useTranslations("dashboard")
  const tc = useTranslations("common")
  const {
    data: transactions,
    error,
    isLoading,
    isError,
    refetch,
  } = useTransactions()

  const [tab, setTab] = useState<TabFilter>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const debouncedSearch = useDebounce(searchQuery, 300)

  const filtered = useMemo(() => {
    if (!transactions) return []

    let result = transactions

    // Filter by tab
    if (tab === "sent") {
      result = result.filter((tx) => tx.direction === "out")
    } else if (tab === "received") {
      result = result.filter((tx) => tx.direction === "in")
    }

    // Filter by search
    if (debouncedSearch) {
      const query = debouncedSearch.toLowerCase()
      result = result.filter((tx) =>
        tx.counterparty.toLowerCase().includes(query),
      )
    }

    return result
  }, [transactions, tab, debouncedSearch])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">{t("transactions")}</h2>
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as TabFilter)}
      >
        <TabsList className="w-full">
          <TabsTrigger value="all" className="flex-1">
            {t("tabAll")}
          </TabsTrigger>
          <TabsTrigger value="sent" className="flex-1">
            {t("tabSent")}
          </TabsTrigger>
          <TabsTrigger value="received" className="flex-1">
            {t("tabReceived")}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
        <Input
          placeholder={t("searchPlaceholder")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <ScrollArea className="max-h-[400px]">
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-2">
                <Skeleton className="size-9 rounded-full" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 py-8">
            <p className="text-sm text-destructive">
              {error?.message ?? tc("error")}
            </p>
            <Button variant="ghost" size="sm" onClick={() => refetch()}>
              {tc("retry")}
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {t("noTransactions")}
          </p>
        ) : (
          <div className="flex flex-col">
            {filtered.map((tx) => (
              <TransactionItem
                key={`${tx.hash}-${tx.lt}`}
                transaction={tx}
                onSelect={onSelectTransaction}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  )
}
