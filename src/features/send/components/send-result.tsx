"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { CheckCircle2, AlertCircle, Loader2, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTransactions } from "@/features/dashboard/hooks/use-transactions"
import { useQueryClient } from "@tanstack/react-query"
import type { ParsedTransaction } from "@/shared/lib/ton/transactions"

type ResultStatus = "submitting" | "success" | "timeout" | "error"

export interface SendSubmission {
  address: string
  amount: bigint
  comment?: string
  submittedAt: number
}

interface SendResultProps {
  error?: Error | null
  submission: SendSubmission | null
  onRetry: () => void
  onDone: () => void
  isRetrying: boolean
}

export function SendResult({
  error,
  submission,
  onRetry,
  onDone,
  isRetrying,
}: SendResultProps) {
  const t = useTranslations()
  const queryClient = useQueryClient()
  const { data: transactions } = useTransactions()
  const [status, setStatus] = useState<ResultStatus>(
    error ? "error" : "submitting",
  )
  const pollStartRef = useRef(Date.now())

  useEffect(() => {
    if (isRetrying) {
      setStatus("submitting")
      pollStartRef.current = Date.now()
    } else if (error) {
      setStatus("error")
    } else if (!submission) {
      setStatus("submitting")
    }
  }, [error, submission, isRetrying])

  useEffect(() => {
    if (status !== "submitting") return

    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] })

      const elapsed = Date.now() - pollStartRef.current
      if (elapsed > 60_000) {
        setStatus("timeout")
        clearInterval(interval)
      }
    }, 5_000)

    return () => clearInterval(interval)
  }, [status, queryClient])

  useEffect(() => {
    if (status !== "submitting") return
    if (!submission || !transactions) return

    if (transactions.some((tx) => matchesSubmittedTransaction(tx, submission))) {
      setStatus("success")
    }
  }, [submission, transactions, status])

  return (
    <div className="flex flex-col items-center gap-4 py-8">
      {status === "submitting" && (
        <>
          <Loader2 className="size-12 animate-spin text-primary" />
          <p className="text-sm font-medium">{t("send.submitting")}</p>
        </>
      )}

      {status === "success" && (
        <>
          <CheckCircle2 className="size-12 text-green-500" />
          <p className="text-sm font-medium">{t("send.success")}</p>
        </>
      )}

      {status === "timeout" && (
        <>
          <AlertCircle className="size-12 text-yellow-500" />
          <p className="px-4 text-center text-sm text-muted-foreground">
            {t("send.timeout")}
          </p>
        </>
      )}

      {status === "error" && (
        <>
          <AlertCircle className="size-12 text-destructive" />
          <p className="text-center text-sm text-destructive">
            {error?.message ?? t("common.error")}
          </p>
        </>
      )}

      {status === "error" && (
        <div className="mt-2 flex w-full gap-3">
          <Button variant="outline" onClick={onDone} className="flex-1">
            {t("common.done")}
          </Button>
          <Button onClick={onRetry} className="flex-1">
            <RotateCcw className="mr-2 size-4" />
            {t("common.retry")}
          </Button>
        </div>
      )}

      {(status === "success" || status === "timeout") && (
        <Button onClick={onDone} className="mt-2 w-full">
          {t("common.done")}
        </Button>
      )}
    </div>
  )
}

function matchesSubmittedTransaction(
  tx: ParsedTransaction,
  submission: SendSubmission,
) {
  const submittedAtSeconds = Math.floor(submission.submittedAt / 1000)

  return (
    tx.direction === "out" &&
    tx.counterparty === submission.address &&
    tx.amount === submission.amount &&
    (tx.comment ?? "") === (submission.comment ?? "") &&
    tx.timestamp >= submittedAtSeconds - 30
  )
}
