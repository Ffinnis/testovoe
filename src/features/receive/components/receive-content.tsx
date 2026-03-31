"use client"

import { useTranslations } from "next-intl"
import { QRCodeSVG } from "qrcode.react"
import { Copy, Check, Share2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useCopyToClipboard } from "@/shared/hooks/use-copy-to-clipboard"
import {
  AddressDisplay,
  Identicon,
} from "@/shared/components/address-display"
import { useWalletStore } from "@/shared/stores/wallet-store"
import { toast } from "sonner"

export function ReceiveContent() {
  const t = useTranslations()
  const activeWallet = useWalletStore((s) => s.getActiveWallet())
  const { copied, copy } = useCopyToClipboard()

  if (!activeWallet) return null

  const address = activeWallet.address
  const tonUri = `ton://transfer/${address}`

  const handleCopy = async () => {
    await copy(address)
    toast.success(t("common.copied"))
  }

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text: address })
      } catch {
        // User cancelled or share failed silently
      }
    }
  }

  return (
    <div className="flex flex-col items-center gap-6 px-2 py-4">
      {/* QR Code */}
      <div className="rounded-2xl border bg-white p-4 shadow-sm dark:bg-zinc-900">
        <QRCodeSVG
          value={tonUri}
          size={200}
          level="M"
          includeMargin={false}
          className="h-auto w-full max-w-[200px]"
        />
      </div>

      <p className="text-center text-sm text-muted-foreground">
        {t("receive.qrDescription")}
      </p>

      {/* Identicon + Address */}
      <div className="flex flex-col items-center gap-3">
        <Identicon address={address} size={48} />
        <AddressDisplay address={address} mode="full" />
      </div>

      {/* Actions */}
      <div className="flex w-full gap-3">
        <Button
          variant="outline"
          className="flex-1"
          onClick={handleCopy}
        >
          {copied ? (
            <Check className="mr-2 size-4" />
          ) : (
            <Copy className="mr-2 size-4" />
          )}
          {copied ? t("common.copied") : t("receive.copyAddress")}
        </Button>

        {typeof navigator !== "undefined" && "share" in navigator && (
          <Button
            variant="outline"
            className="flex-1"
            onClick={handleShare}
          >
            <Share2 className="mr-2 size-4" />
            {t("receive.share")}
          </Button>
        )}
      </div>
    </div>
  )
}
