"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import Link from "next/link"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Identicon } from "@/shared/components/address-display"
import {
  deriveKey,
  decryptMnemonic,
  exportKeyMaterial,
  storeSessionKey,
} from "@/shared/lib/crypto-storage"
import type { WalletEntry } from "@/shared/stores/wallet-store"

interface UnlockScreenProps {
  wallet: WalletEntry
}

export function UnlockScreen({ wallet }: UnlockScreenProps) {
  const t = useTranslations("unlock")
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isUnlocking, setIsUnlocking] = useState(false)

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsUnlocking(true)
    setError(null)

    try {
      const saltBytes = Uint8Array.from(atob(wallet.salt), (c) =>
        c.charCodeAt(0),
      )
      const key = await deriveKey(password, saltBytes)
      await decryptMnemonic(wallet.encryptedMnemonic, key)
      const material = await exportKeyMaterial(key)
      storeSessionKey(material)
      router.push("/dashboard")
    } catch {
      setError(t("wrongPassword"))
      setIsUnlocking(false)
    }
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <div className="flex flex-col items-center gap-3">
        <div className="rounded-full bg-muted/50 p-3 ring-2 ring-primary/20">
          <Identicon address={wallet.address} size={64} />
        </div>
        <p className="text-lg font-semibold text-muted-foreground">
          {wallet.label}
        </p>
      </div>

      <form onSubmit={handleUnlock} className="flex w-full flex-col gap-4">
        <h1 className="text-center text-2xl font-semibold tracking-tight">
          {t("title")}
        </h1>

        <Input
          type="password"
          placeholder={t("passwordPlaceholder")}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            setError(null)
          }}
          autoComplete="current-password"
          autoFocus
        />

        {error ? (
          <p className="text-center text-sm text-destructive animate-in fade-in duration-200">
            {error}
          </p>
        ) : null}

        <Button type="submit" disabled={isUnlocking} className="w-full">
          {t("submit")}
        </Button>
      </form>

      <Link
        href="/import"
        className="text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        {t("forgotPassword")}
      </Link>
    </div>
  )
}
