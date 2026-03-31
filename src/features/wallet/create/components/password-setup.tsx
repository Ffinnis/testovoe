"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

interface PasswordSetupProps {
  onSubmit: (password: string) => void
  submitLabel: string
  isLoading?: boolean
}

export function PasswordSetup({
  onSubmit,
  submitLabel,
  isLoading = false,
}: PasswordSetupProps) {
  const t = useTranslations("create")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (password.length < 6) {
      setError(t("passwordTooShort"))
      return
    }

    if (password !== confirm) {
      setError(t("passwordMismatch"))
      return
    }

    setError(null)
    onSubmit(password)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t("step3Title")}</h2>
        <p className="text-sm text-muted-foreground">{t("step3Description")}</p>
      </div>

      <div className="space-y-3">
        <Input
          type="password"
          placeholder={t("passwordPlaceholder")}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            setError(null)
          }}
          autoComplete="new-password"
        />
        <Input
          type="password"
          placeholder={t("passwordConfirmPlaceholder")}
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value)
            setError(null)
          }}
          autoComplete="new-password"
        />
      </div>

      {error ? (
        <p className="text-sm text-destructive animate-in fade-in duration-200">
          {error}
        </p>
      ) : null}

      <Button type="submit" disabled={isLoading} className="w-full">
        {submitLabel}
      </Button>
    </form>
  )
}
