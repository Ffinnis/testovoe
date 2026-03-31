"use client"

import "@/lib/polyfills"
import { useState } from "react"
import { useTranslations } from "next-intl"
import { Separator } from "@/components/ui/separator"
import { ResponsiveModal } from "@/shared/components/responsive-modal"
import { DashboardHeader } from "./dashboard-header"
import { BalanceCard } from "./balance-card"
import { TransactionList } from "./transaction-list"
import { TransactionDetail } from "./transaction-detail"
import type { ParsedTransaction } from "@/shared/lib/ton/transactions"

export function DashboardContent() {
  const t = useTranslations()

  // Overlay state
  const [sendOpen, setSendOpen] = useState(false)
  const [receiveOpen, setReceiveOpen] = useState(false)
  const [walletSwitcherOpen, setWalletSwitcherOpen] = useState(false)
  const [addressBookOpen, setAddressBookOpen] = useState(false)
  const [selectedTx, setSelectedTx] = useState<ParsedTransaction | null>(null)

  return (
    <div className="flex flex-col gap-2 p-6">
      <DashboardHeader
        onOpenWalletSwitcher={() => setWalletSwitcherOpen(true)}
      />

      <BalanceCard
        onOpenSend={() => setSendOpen(true)}
        onOpenReceive={() => setReceiveOpen(true)}
      />

      <Separator />

      <TransactionList onSelectTransaction={setSelectedTx} />

      {/* Transaction Detail */}
      <TransactionDetail
        transaction={selectedTx}
        open={selectedTx !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedTx(null)
        }}
      />

      {/* Stub: Send Overlay — Phase 6 */}
      <ResponsiveModal
        open={sendOpen}
        onOpenChange={setSendOpen}
        title={t("send.title")}
      >
        <p className="p-4 text-center text-muted-foreground">
          Coming in Phase 6
        </p>
      </ResponsiveModal>

      {/* Stub: Receive Overlay — Phase 6 */}
      <ResponsiveModal
        open={receiveOpen}
        onOpenChange={setReceiveOpen}
        title={t("receive.title")}
      >
        <p className="p-4 text-center text-muted-foreground">
          Coming in Phase 6
        </p>
      </ResponsiveModal>

      {/* Stub: Wallet Switcher — Phase 6 */}
      <ResponsiveModal
        open={walletSwitcherOpen}
        onOpenChange={setWalletSwitcherOpen}
        title={t("walletSwitcher.title")}
      >
        <p className="p-4 text-center text-muted-foreground">
          Coming in Phase 6
        </p>
      </ResponsiveModal>

      {/* Stub: Address Book — Phase 6 */}
      <ResponsiveModal
        open={addressBookOpen}
        onOpenChange={setAddressBookOpen}
        title={t("addressBook.title")}
      >
        <p className="p-4 text-center text-muted-foreground">
          Coming in Phase 6
        </p>
      </ResponsiveModal>
    </div>
  )
}
