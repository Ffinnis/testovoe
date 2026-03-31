"use client"

import dynamic from "next/dynamic"
import { useTranslations } from "next-intl"
import { Skeleton } from "@/components/ui/skeleton"

function ImportPageSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  )
}

const ImportWalletStepper = dynamic(
  () =>
    import("@/features/wallet/import/components/import-wallet-stepper").then(
      (m) => m.ImportWalletStepper,
    ),
  { ssr: false, loading: () => <ImportPageSkeleton /> },
)

export default function ImportPage() {
  const t = useTranslations("import")

  return (
    <div className="flex flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <ImportWalletStepper />
    </div>
  )
}
