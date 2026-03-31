"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { Skeleton } from "@/components/ui/skeleton"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { storeSessionKey } from "@/shared/lib/crypto-storage"
import {
  generateMnemonic,
  createWalletFromMnemonic,
} from "../lib/create-wallet"
import { MnemonicGrid } from "./mnemonic-grid"
import { WordVerification } from "./word-verification"
import { PasswordSetup } from "./password-setup"

export function CreateWalletStepper() {
  const t = useTranslations("create")
  const router = useRouter()
  const wallets = useWalletStore((s) => s.wallets)
  const addWallet = useWalletStore((s) => s.addWallet)
  const [step, setStep] = useState(1)
  const [mnemonic, setMnemonic] = useState<string[]>([])
  const [isCreating, setIsCreating] = useState(false)

  useEffect(() => {
    generateMnemonic().then(setMnemonic)
  }, [])

  const handleCreate = async (password: string) => {
    setIsCreating(true)
    try {
      const label = `Wallet ${wallets.length + 1}`
      const result = await createWalletFromMnemonic(mnemonic, password)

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
      setIsCreating(false)
    }
  }

  if (mnemonic.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 24 }).map((_, i) => (
            <Skeleton key={i} className="h-9" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Progress indicators */}
      <div className="flex gap-1.5">
        {[1, 2, 3].map((s) => (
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
        <MnemonicGrid words={mnemonic} onConfirm={() => setStep(2)} />
      ) : step === 2 ? (
        <WordVerification words={mnemonic} onComplete={() => setStep(3)} />
      ) : (
        <PasswordSetup
          submitLabel={t("submit")}
          isLoading={isCreating}
          onSubmit={handleCreate}
        />
      )}
    </div>
  )
}
