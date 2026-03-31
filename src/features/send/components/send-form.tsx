"use client"

import { useState, useEffect } from "react"
import { useTranslations } from "next-intl"
import { BookOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { useBalance } from "@/features/dashboard/hooks/use-balance"
import { formatTon } from "@/shared/lib/format"
import { validateSendForm } from "../lib/send-validation"

export interface SendFormData {
  address: string
  amount: string
  comment: string
}

interface SendFormProps {
  initialAddress?: string
  onReview: (data: SendFormData) => void
  onOpenAddressBook: () => void
}

export function SendForm({
  initialAddress,
  onReview,
  onOpenAddressBook,
}: SendFormProps) {
  const t = useTranslations()
  const activeWallet = useWalletStore((s) => s.getActiveWallet())
  const { data: balance } = useBalance()

  const [address, setAddress] = useState(initialAddress ?? "")
  const [amount, setAmount] = useState("")
  const [comment, setComment] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [selfSendWarning, setSelfSendWarning] = useState(false)

  useEffect(() => {
    setAddress(initialAddress ?? "")
    setErrors((prev) => ({ ...prev, address: "" }))
  }, [initialAddress])

  if (!activeWallet) return null

  const handleReview = () => {
    if (balance === undefined) return

    const result = validateSendForm({
      address,
      amount,
      balance,
      myAddress: activeWallet.address,
    })

    setErrors(
      Object.fromEntries(
        Object.entries(result.errors).filter(([, v]) => v !== undefined),
      ) as Record<string, string>,
    )
    setSelfSendWarning(!!result.warnings.selfSend)

    if (Object.values(result.errors).some(Boolean)) return

    onReview({ address: address.trim(), amount, comment })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label>{t("send.recipientLabel")}</Label>
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs"
            onClick={onOpenAddressBook}
          >
            <BookOpen className="mr-1 size-3" />
            {t("send.pickFromAddressBook")}
          </Button>
        </div>
        <Input
          value={address}
          onChange={(e) => {
            setAddress(e.target.value)
            setErrors((prev) => ({ ...prev, address: "" }))
          }}
          placeholder={t("send.recipientPlaceholder")}
          className="font-mono text-sm"
        />
        {errors.address && (
          <p className="text-xs text-destructive">{errors.address}</p>
        )}
        {selfSendWarning && (
          <Alert className="border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-300">
            <AlertTitle className="text-xs font-normal">
              {t("send.selfSendWarning")}
            </AlertTitle>
          </Alert>
        )}
      </div>

      <div className="space-y-1.5">
        <Label>{t("send.amountLabel")}</Label>
        <Input
          type="number"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value)
            setErrors((prev) => ({ ...prev, amount: "" }))
          }}
          placeholder={t("send.amountPlaceholder")}
          min="0"
          step="0.01"
        />
        {balance !== undefined && (
          <p className="text-xs text-muted-foreground">
            {t("send.available", { amount: formatTon(balance) })}
          </p>
        )}
        {errors.amount && (
          <p className="text-xs text-destructive">{errors.amount}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label>{t("send.commentLabel")}</Label>
        <Textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t("send.commentPlaceholder")}
          rows={2}
        />
      </div>

      <Button
        onClick={handleReview}
        disabled={balance === undefined}
        className="w-full"
      >
        {t("send.review")}
      </Button>
    </div>
  )
}
