"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
import { Plus, Download } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function WelcomeScreen() {
  const t = useTranslations("welcome")

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-12 p-6">
      {/* Logo + branding */}
      <div className="flex flex-col items-center gap-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* TON diamond */}
        <div className="relative flex size-24 items-center justify-center">
          <div className="absolute size-24 rounded-full bg-primary/5" />
          <div className="absolute size-20 rounded-full bg-primary/10" />
          <svg
            viewBox="0 0 56 56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="relative size-14"
          >
            <path
              d="M28 3.47L6.46 28L28 52.53L49.54 28L28 3.47Z"
              className="fill-primary"
            />
            <path
              d="M28 3.47L6.46 28L28 28V3.47Z"
              className="fill-primary/80"
            />
            <path
              d="M28 28L6.46 28L28 52.53V28Z"
              className="fill-primary/60"
            />
          </svg>
        </div>

        <div className="flex flex-col items-center gap-2">
          <h1 className="text-3xl font-bold tracking-tight">
            {t("title")}
          </h1>
          <p className="text-center text-sm text-muted-foreground">
            {t("subtitle")}
          </p>
        </div>
      </div>

      {/* Action buttons */}
      <div
        className="flex w-full flex-col gap-3 animate-in fade-in slide-in-from-bottom-2 duration-500 fill-mode-both"
        style={{ animationDelay: "150ms" }}
      >
        <Link
          href="/create"
          className={cn(buttonVariants({ size: "lg" }), "h-12 gap-2 text-base")}
        >
          <Plus className="size-5" />
          {t("createButton")}
        </Link>

        <Link
          href="/import"
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-12 gap-2 text-base",
          )}
        >
          <Download className="size-5" />
          {t("importButton")}
        </Link>
      </div>
    </div>
  )
}
