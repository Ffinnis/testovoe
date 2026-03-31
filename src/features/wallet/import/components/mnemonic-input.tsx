"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Identicon } from "@/shared/components/address-display"
import { truncateAddress } from "@/shared/lib/ton/address-utils"
import {
  validateMnemonic,
  detectWalletVersion,
} from "../lib/import-wallet"

interface MnemonicInputProps {
  onValidated: (
    mnemonic: string[],
    version: string,
    address: string,
  ) => void
}

export function MnemonicInput({ onValidated }: MnemonicInputProps) {
  const t = useTranslations("import")
  const [input, setInput] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isValidating, setIsValidating] = useState(false)
  const [detected, setDetected] = useState<{
    version: string
    address: string
  } | null>(null)

  const handleValidate = async () => {
    setError(null)
    setDetected(null)
    setIsValidating(true)

    try {
      const words = input.trim().split(/\s+/)
      const isValid = await validateMnemonic(words)

      if (!isValid) {
        setError(t("step1Invalid"))
        return
      }

      const result = await detectWalletVersion(words)
      setDetected(result)
      onValidated(words, result.version, result.address)
    } catch {
      setError(t("step1Invalid"))
    } finally {
      setIsValidating(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t("step1Title")}</h2>
        <p className="text-sm text-muted-foreground">{t("step1Description")}</p>
      </div>

      <Textarea
        placeholder={t("step1Placeholder")}
        value={input}
        onChange={(e) => {
          setInput(e.target.value)
          setError(null)
          setDetected(null)
        }}
        className="font-mono text-sm"
        rows={4}
      />

      {error ? (
        <p className="text-sm text-destructive animate-in fade-in duration-200">
          {error}
        </p>
      ) : null}

      {detected ? (
        <div className="flex items-center gap-3 rounded-lg border border-green-500/30 bg-green-50/50 p-3 dark:bg-green-950/20">
          <Identicon address={detected.address} size={32} />
          <div className="flex flex-col gap-0.5">
            <Badge variant="secondary" className="w-fit text-xs">
              {detected.version.toUpperCase()}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {truncateAddress(detected.address)}
            </span>
          </div>
        </div>
      ) : null}

      <Button
        onClick={handleValidate}
        disabled={isValidating || input.trim().length === 0}
        className="w-full"
      >
        {t("step1Validate")}
      </Button>
    </div>
  )
}
