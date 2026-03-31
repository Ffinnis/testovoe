"use client"

import { useTranslations } from "next-intl"
import { AlertTriangle, ShieldCheck } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { truncateAddress } from "@/shared/lib/ton/address-utils"
import { cn } from "@/lib/utils"

const WARNING_CLASSES =
  "border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-300"

// --- KnownAddressBadge ---

interface KnownAddressBadgeProps {
  label: string
}

export function KnownAddressBadge({ label }: KnownAddressBadgeProps) {
  const t = useTranslations("security")

  return (
    <Badge
      variant="secondary"
      className="border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300"
    >
      <ShieldCheck data-icon="inline-start" />
      {t("knownAddress", { label })}
    </Badge>
  )
}

// --- UnknownAddressWarning ---

interface UnknownAddressWarningProps {
  className?: string
}

export function UnknownAddressWarning({
  className,
}: UnknownAddressWarningProps) {
  const t = useTranslations("security")

  return (
    <Alert className={cn(WARNING_CLASSES, className)}>
      <AlertTriangle className="size-4" />
      <AlertTitle>{t("unknownAddress")}</AlertTitle>
    </Alert>
  )
}

// --- SimilarAddressDialog ---

interface SimilarAddressDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  targetAddress: string
  similarAddress: string
  similarLabel?: string
  onDismiss: () => void
}

export function SimilarAddressDialog({
  open,
  onOpenChange,
  targetAddress,
  similarAddress,
  similarLabel,
  onDismiss,
}: SimilarAddressDialogProps) {
  const t = useTranslations("security")
  const displayLabel = similarLabel || truncateAddress(similarAddress)

  const handleDismiss = () => {
    onDismiss()
    onOpenChange(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-destructive">
            {t("similarAddressTitle")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t("similarAddressMessage", { label: displayLabel })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AddressComparison
          targetAddress={targetAddress}
          similarAddress={similarAddress}
        />
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleDismiss}>
            {t("similarAddressDismiss")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function AddressComparison({
  targetAddress,
  similarAddress,
}: {
  targetAddress: string
  similarAddress: string
}) {
  // Find which character positions differ
  const maxLen = Math.max(targetAddress.length, similarAddress.length)
  const targetDiffs = new Set<number>()
  const similarDiffs = new Set<number>()
  for (let i = 0; i < maxLen; i++) {
    if (targetAddress[i] !== similarAddress[i]) {
      targetDiffs.add(i)
      similarDiffs.add(i)
    }
  }

  return (
    <div className="space-y-2 rounded-lg bg-muted p-3">
      <AddressComparisonRow
        label="You are sending to:"
        address={targetAddress}
        diffPositions={targetDiffs}
      />
      <AddressComparisonRow
        label="Similar known address:"
        address={similarAddress}
        diffPositions={similarDiffs}
      />
    </div>
  )
}

function AddressComparisonRow({
  label,
  address,
  diffPositions,
}: {
  label: string
  address: string
  diffPositions: Set<number>
}) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="flex flex-wrap font-mono text-xs">
        {Array.from(address).map((char, i) => (
          <span
            key={i}
            data-diff={diffPositions.has(i) ? "" : undefined}
            className={
              diffPositions.has(i)
                ? "rounded-xs bg-destructive/20 font-bold text-destructive"
                : undefined
            }
          >
            {char}
          </span>
        ))}
      </div>
    </div>
  )
}

// --- DustWarningBanner ---

interface DustWarningBannerProps {
  className?: string
}

export function DustWarningBanner({ className }: DustWarningBannerProps) {
  const t = useTranslations("security")

  return (
    <Alert className={cn(WARNING_CLASSES, className)}>
      <AlertTriangle className="size-4" />
      <AlertTitle>{t("dustBanner")}</AlertTitle>
    </Alert>
  )
}
