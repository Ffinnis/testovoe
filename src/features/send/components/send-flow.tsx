"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslations } from "next-intl"
import { toNano } from "@ton/core"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { useSendTransaction } from "../hooks/use-send-transaction"
import { SendForm, type SendFormData } from "./send-form"
import { SendConfirmation } from "./send-confirmation"
import { SendResult, type SendSubmission } from "./send-result"

type Step = "form" | "confirm" | "result"

interface SendFlowProps {
  initialAddress?: string
  onOpenAddressBook: () => void
  onClose: () => void
}

export function SendFlow({
  initialAddress,
  onOpenAddressBook,
  onClose,
}: SendFlowProps) {
  const t = useTranslations()
  const activeWallet = useWalletStore((s) => s.getActiveWallet())
  const addAddressBookEntry = useWalletStore((s) => s.addAddressBookEntry)

  const [step, setStep] = useState<Step>("form")
  const [formData, setFormData] = useState<SendFormData | null>(null)
  const [submission, setSubmission] = useState<SendSubmission | null>(null)

  const mutation = useSendTransaction()

  const handleReview = (data: SendFormData) => {
    setFormData(data)
    setStep("confirm")
  }

  const handleConfirm = async (saveToAddressBook: boolean) => {
    if (!formData || !activeWallet) return

    const nextSubmission: SendSubmission = {
      address: formData.address,
      amount: toNano(formData.amount),
      comment: formData.comment || undefined,
      submittedAt: Date.now(),
    }

    try {
      await mutation.mutateAsync({
        recipientAddress: formData.address,
        amount: formData.amount,
        comment: formData.comment || undefined,
      })
      setSubmission(nextSubmission)

      if (saveToAddressBook) {
        addAddressBookEntry(activeWallet.id, {
          address: formData.address,
          label: formData.address.slice(0, 8) + "...",
          lastUsed: Date.now(),
        })
        toast.success(t("send.saveToAddressBook"))
      }
    } catch {
      // Error handled by mutation state
    }

    setStep("result")
  }

  const handleDone = () => {
    setStep("form")
    setFormData(null)
    setSubmission(null)
    mutation.reset()
    onClose()
  }

  switch (step) {
    case "form":
      return (
        <SendForm
          initialAddress={initialAddress}
          onReview={handleReview}
          onOpenAddressBook={onOpenAddressBook}
        />
      )
    case "confirm":
      return formData ? (
        <SendConfirmation
          data={formData}
          onConfirm={handleConfirm}
          onBack={() => setStep("form")}
          isPending={mutation.isPending}
        />
      ) : null
    case "result":
      return (
        <SendResult
          error={mutation.error}
          submission={submission}
          onDone={handleDone}
        />
      )
  }
}
