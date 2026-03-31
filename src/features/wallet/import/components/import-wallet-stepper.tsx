"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { storeSessionKey } from "@/shared/lib/crypto-storage"
import { importWallet } from "../lib/import-wallet"
import { MnemonicInput } from "./mnemonic-input"
import { PasswordSetup } from "@/features/wallet/create/components/password-setup"

export function ImportWalletStepper() {
  const t = useTranslations("import")
  const router = useRouter()
  const wallets = useWalletStore((s) => s.wallets)
  const addWallet = useWalletStore((s) => s.addWallet)
  const [step, setStep] = useState(1)
  const [mnemonic, setMnemonic] = useState<string[]>([])
  const [detected, setDetected] = useState<{
    version: string
    address: string
  } | null>(null)
  const [isImporting, setIsImporting] = useState(false)

  const handleValidated = (words: string[], version: string, address: string) => {
    setMnemonic(words)
    setDetected({ version, address })
    setStep(2)
  }

  const handleImport = async (password: string) => {
    setIsImporting(true)
    try {
      const label = `Wallet ${wallets.length + 1}`
      const result = await importWallet(
        mnemonic,
        password,
        detected as { version: "v5r1" | "v4" | "v3r2"; address: string },
      )

      addWallet({
        id: crypto.randomUUID(),
        label,
        address: result.address,
        encryptedMnemonic: result.encryptedMnemonic,
        walletVersion: result.walletVersion,
        salt: result.salt,
        addressBook: [],
      })

      storeSessionKey(result.keyMaterial)
      router.push("/dashboard")
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Progress indicators */}
      <div className="flex gap-1.5">
        {[1, 2].map((s) => (
          <div
            key={s}
            data-testid="step-indicator"
            className={`h-1 flex-1 rounded-full transition-colors ${
              s <= step ? "bg-primary" : "bg-muted"
            }`}
          />
        ))}
      </div>

      {step === 1 ? (
        <MnemonicInput onValidated={handleValidated} />
      ) : (
        <PasswordSetup
          submitLabel={t("submit")}
          isLoading={isImporting}
          onSubmit={handleImport}
        />
      )}
    </div>
  )
}
