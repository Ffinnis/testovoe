"use client"

import dynamic from "next/dynamic"
import { useTranslations } from "next-intl"
import { Skeleton } from "@/components/ui/skeleton"

function CreatePageSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 24 }).map((_, i) => (
          <Skeleton key={i} className="h-9" />
        ))}
      </div>
      <Skeleton className="h-10 w-full" />
    </div>
  )
}

const CreateWalletStepper = dynamic(
  () =>
    import("@/features/wallet/create/components/create-wallet-stepper").then(
      (m) => m.CreateWalletStepper,
    ),
  { ssr: false, loading: () => <CreatePageSkeleton /> },
)

export default function CreatePage() {
  const t = useTranslations("create")

  return (
    <div className="flex flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <CreateWalletStepper />
    </div>
  )
}
