"use client"

import "@/lib/polyfills"
import { useState, useCallback } from "react"
import { useTranslations } from "next-intl"
import { Separator } from "@/components/ui/separator"
import { ResponsiveModal } from "@/shared/components/responsive-modal"
import { useIsDesktop } from "@/shared/hooks/use-is-desktop"
import { useRefreshDashboard } from "@/features/dashboard/hooks/use-refresh-dashboard"
import { DashboardHeader } from "./dashboard-header"
import { BalanceCard } from "./balance-card"
import { TransactionList } from "./transaction-list"
import { TransactionDetail } from "./transaction-detail"
import { WalletSwitcher } from "./wallet-switcher"
import { AddressBook } from "./address-book"
import { PullToRefresh } from "./pull-to-refresh"
import { ReceiveContent } from "@/features/receive/components/receive-content"
import { SendFlow } from "@/features/send/components/send-flow"
import type { ParsedTransaction } from "@/shared/lib/ton/transactions"

export function DashboardContent() {
  const t = useTranslations()
  const isDesktop = useIsDesktop()
  const { refresh, isRefreshing } = useRefreshDashboard()

  // Overlay state
  const [sendOpen, setSendOpen] = useState(false)
  const [receiveOpen, setReceiveOpen] = useState(false)
  const [walletSwitcherOpen, setWalletSwitcherOpen] = useState(false)
  const [addressBookOpen, setAddressBookOpen] = useState(false)
  const [selectedTx, setSelectedTx] = useState<ParsedTransaction | null>(null)

  // Bridge: address book → send flow
  const [prefillAddress, setPrefillAddress] = useState<string | undefined>()
  const [addressBookFromSend, setAddressBookFromSend] = useState(false)

  const handleOpenAddressBookFromSend = useCallback(() => {
    setAddressBookFromSend(true)
    setAddressBookOpen(true)
  }, [])

  const handleSelectAddress = useCallback(
    (address: string) => {
      setAddressBookOpen(false)
      if (addressBookFromSend) {
        setPrefillAddress(address)
        setSendOpen(true)
        setAddressBookFromSend(false)
      }
    },
    [addressBookFromSend],
  )

  const handleCloseSend = useCallback(() => {
    setSendOpen(false)
    setPrefillAddress(undefined)
  }, [])

  const dashboardBody = (
    <>
      <DashboardHeader
        onOpenWalletSwitcher={() => setWalletSwitcherOpen(true)}
        onRefresh={isDesktop ? refresh : undefined}
        isRefreshing={isRefreshing}
      />

      <BalanceCard
        onOpenSend={() => setSendOpen(true)}
        onOpenReceive={() => setReceiveOpen(true)}
      />

      <Separator />

      <TransactionList onSelectTransaction={setSelectedTx} />
    </>
  )

  return (
    <div className="flex flex-col gap-2 p-6">
      {isDesktop ? (
        dashboardBody
      ) : (
        <PullToRefresh onRefresh={refresh} isRefreshing={isRefreshing}>
          {dashboardBody}
        </PullToRefresh>
      )}

      {/* Transaction Detail */}
      <TransactionDetail
        transaction={selectedTx}
        open={selectedTx !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedTx(null)
        }}
      />

      {/* Send Overlay */}
      <ResponsiveModal
        open={sendOpen}
        onOpenChange={(open) => {
          if (!open) handleCloseSend()
          else setSendOpen(true)
        }}
        title={t("send.title")}
      >
        <SendFlow
          initialAddress={prefillAddress}
          onOpenAddressBook={handleOpenAddressBookFromSend}
          onClose={handleCloseSend}
        />
      </ResponsiveModal>

      {/* Receive Overlay */}
      <ResponsiveModal
        open={receiveOpen}
        onOpenChange={setReceiveOpen}
        title={t("receive.title")}
      >
        <ReceiveContent />
      </ResponsiveModal>

      {/* Wallet Switcher */}
      <ResponsiveModal
        open={walletSwitcherOpen}
        onOpenChange={setWalletSwitcherOpen}
        title={t("walletSwitcher.title")}
      >
        <WalletSwitcher onClose={() => setWalletSwitcherOpen(false)} />
      </ResponsiveModal>

      {/* Address Book */}
      <ResponsiveModal
        open={addressBookOpen}
        onOpenChange={(open) => {
          setAddressBookOpen(open)
          if (!open) setAddressBookFromSend(false)
        }}
        title={t("addressBook.title")}
      >
        <AddressBook
          onSelectAddress={
            addressBookFromSend ? handleSelectAddress : undefined
          }
        />
      </ResponsiveModal>
    </div>
  )
}
