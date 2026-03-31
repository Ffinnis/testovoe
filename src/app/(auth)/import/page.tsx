"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { ArrowLeft } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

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
      <ImportWalletStepper />
    </div>
  )
}
