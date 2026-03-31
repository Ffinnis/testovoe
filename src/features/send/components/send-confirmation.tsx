"use client"

import { useMemo, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  AddressDisplay,
  Identicon,
} from "@/shared/components/address-display"
import {
  KnownAddressBadge,
  UnknownAddressWarning,
  SimilarAddressDialog,
} from "@/shared/components/security-warnings"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { useTransactions } from "@/features/dashboard/hooks/use-transactions"
import { checkAddressSecurity } from "../lib/send-validation"
import type { SendFormData } from "./send-form"

interface SendConfirmationProps {
  data: SendFormData
  onConfirm: (saveToAddressBook: boolean) => void
  onBack: () => void
  isPending: boolean
}

export function SendConfirmation({
  data,
  onConfirm,
  onBack,
  isPending,
}: SendConfirmationProps) {
  const t = useTranslations()
  const activeWallet = useWalletStore((s) => s.getActiveWallet())
  const { data: transactions } = useTransactions()

  const [saveToBook, setSaveToBook] = useState(false)
  const [similarDismissed, setSimilarDismissed] = useState(false)
  const similarAcknowledgedRef = useRef(false)

  const securityCheck = useMemo(() => {
    if (!activeWallet) return { isKnown: false }

    // Only previously sent-to counterparties are considered "known".
    // Incoming dust transfers must not suppress the unknown-address warning.
    const recentAddresses = (transactions ?? [])
      .filter((tx) => tx.direction === "out")
      .map((tx) => tx.counterparty)
      .filter(Boolean)

    return checkAddressSecurity(
      data.address,
      activeWallet.addressBook,
      recentAddresses,
    )
  }, [data.address, activeWallet, transactions])

  const showSimilarDialog =
    !similarDismissed &&
    securityCheck.similarity &&
    (securityCheck.similarity.level === "high" ||
      securityCheck.similarity.level === "medium")

  if (!activeWallet) return null

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-medium">{t("send.confirmTitle")}</h3>

      {/* Recipient */}
      <div className="flex flex-col items-center gap-2 rounded-lg border p-4">
        <Identicon address={data.address} size={40} />
        <AddressDisplay address={data.address} mode="full" />

        {securityCheck.isKnown && securityCheck.label && (
          <KnownAddressBadge label={securityCheck.label} />
        )}
        {!securityCheck.isKnown && <UnknownAddressWarning />}
      </div>

      {/* Amount & Details */}
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("send.amountLabel")}</span>
          <span className="font-medium">{data.amount} TON</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("send.estimatedFee")}</span>
          <span className="text-muted-foreground">~0.01 TON</span>
        </div>
        {data.comment && (
          <>
            <Separator />
            <div>
              <span className="text-muted-foreground">{t("send.commentLabel")}</span>
              <p className="mt-1 rounded bg-muted px-2 py-1 text-sm">
                {data.comment}
              </p>
            </div>
          </>
        )}
      </div>

      {!securityCheck.isKnown && (
        <div className="flex items-center gap-2">
          <Checkbox
            id="save-address"
            checked={saveToBook}
            onCheckedChange={(checked) => setSaveToBook(checked === true)}
          />
          <Label htmlFor="save-address" className="text-sm font-normal">
            {t("send.saveToAddressBook")}
          </Label>
        </div>
      )}

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1">
          {t("common.back")}
        </Button>
        <Button
          onClick={() => onConfirm(saveToBook)}
          disabled={isPending}
          className="flex-1"
        >
          {isPending ? t("send.submitting") : t("send.confirmSend")}
        </Button>
      </div>

      {securityCheck.similarity && (
        <SimilarAddressDialog
          open={!!showSimilarDialog}
          onOpenChange={(open) => {
            if (open) return
            if (similarAcknowledgedRef.current) {
              similarAcknowledgedRef.current = false
              return
            }
            onBack()
          }}
          targetAddress={data.address}
          similarAddress={securityCheck.similarity.matchedAddress}
          similarLabel={securityCheck.similarity.matchedLabel}
          onDismiss={() => {
            similarAcknowledgedRef.current = true
            setSimilarDismissed(true)
          }}
        />
      )}
    </div>
  )
}
