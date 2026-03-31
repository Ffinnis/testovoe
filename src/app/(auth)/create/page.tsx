"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { ArrowLeft } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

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
  const tCommon = useTranslations("common")

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
          aria-label={tCommon("back")}
        >
          <ArrowLeft />
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      </div>
      <CreateWalletStepper />
    </div>
  )
}
