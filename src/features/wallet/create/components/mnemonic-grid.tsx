"use client"

import { useTranslations } from "next-intl"
import { Copy, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useCopyToClipboard } from "@/shared/hooks/use-copy-to-clipboard"

interface MnemonicGridProps {
  words: string[]
  onConfirm: () => void
}

export function MnemonicGrid({ words, onConfirm }: MnemonicGridProps) {
  const t = useTranslations("create")
  const { copied, copy } = useCopyToClipboard()

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t("step1Title")}</h2>
        <Button
          variant="outline"
          size="sm"
          onClick={() => copy(words.join(" "))}
          aria-label={t("step1Copy")}
        >
          {copied ? (
            <CheckCircle2 className="size-4 text-green-600" />
          ) : (
            <Copy className="size-4" />
          )}
          {t("step1Copy")}
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {words.map((word, i) => (
          <div
            key={i}
            className="flex items-center gap-1.5 rounded-md border border-border/60 bg-muted/30 px-2 py-1.5 shadow-inner"
          >
            <span className="text-xs text-muted-foreground tabular-nums">
              {i + 1}
            </span>
            <span className="font-mono text-sm font-medium">{word}</span>
          </div>
        ))}
      </div>

      <Alert variant="default" className="border-yellow-500/40 bg-yellow-50/50 dark:bg-yellow-950/20">
        <AlertDescription className="text-sm">
          {t("step1Warning")}
        </AlertDescription>
      </Alert>

      <Button onClick={onConfirm} className="w-full">
        {t("step1Confirm")}
      </Button>
    </div>
  )
}
