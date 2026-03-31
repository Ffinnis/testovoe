"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { Plus, Settings, Trash2, Check, X, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Identicon } from "@/shared/components/address-display"
import { truncateAddress } from "@/shared/lib/ton/address-utils"
import { useWalletStore } from "@/shared/stores/wallet-store"

interface WalletSwitcherProps {
  onClose: () => void
}

export function WalletSwitcher({ onClose }: WalletSwitcherProps) {
  const t = useTranslations("walletSwitcher")
  const tCommon = useTranslations("common")
  const router = useRouter()
  const wallets = useWalletStore((s) => s.wallets)
  const activeWalletId = useWalletStore((s) => s.activeWalletId)
  const setActiveWallet = useWalletStore((s) => s.setActiveWallet)
  const renameWallet = useWalletStore((s) => s.renameWallet)
  const removeWallet = useWalletStore((s) => s.removeWallet)

  const [managing, setManaging] = useState(false)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string
    label: string
  } | null>(null)
  const [deleteStep, setDeleteStep] = useState<1 | 2>(1)
  const [deleteConfirmText, setDeleteConfirmText] = useState("")

  const handleSwitch = (id: string) => {
    if (managing) return
    setActiveWallet(id)
    onClose()
  }

  const handleStartRename = (id: string, currentLabel: string) => {
    setRenamingId(id)
    setRenameValue(currentLabel)
  }

  const handleConfirmRename = () => {
    if (renamingId && renameValue.trim()) {
      renameWallet(renamingId, renameValue.trim())
    }
    setRenamingId(null)
    setRenameValue("")
  }

  const resetDelete = () => {
    setDeleteTarget(null)
    setDeleteStep(1)
    setDeleteConfirmText("")
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    removeWallet(deleteTarget.id)
    resetDelete()

    // If last wallet was deleted, redirect to create
    const remaining = wallets.filter((w) => w.id !== deleteTarget.id)
    if (remaining.length === 0) {
      onClose()
      router.push("/create")
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Wallet list */}
      <div className="flex flex-col gap-1">
        {wallets.map((wallet) => (
          <div
            key={wallet.id}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
              wallet.id === activeWalletId
                ? "bg-primary/10"
                : managing
                  ? ""
                  : "cursor-pointer hover:bg-muted"
            }`}
            onClick={() => handleSwitch(wallet.id)}
          >
            <Identicon address={wallet.address} size={36} />

            <div className="min-w-0 flex-1">
              {renamingId === wallet.id ? (
                <div className="flex items-center gap-1">
                  <Input
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleConfirmRename()
                      if (e.key === "Escape") setRenamingId(null)
                    }}
                    className="h-7 text-sm"
                    autoFocus
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 shrink-0"
                    onClick={handleConfirmRename}
                  >
                    <Check className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 shrink-0"
                    onClick={() => setRenamingId(null)}
                  >
                    <X className="size-3.5" />
                  </Button>
                </div>
              ) : (
                <>
                  <div className="text-sm font-medium">{wallet.label}</div>
                  <div className="font-mono text-xs text-muted-foreground">
                    {truncateAddress(wallet.address)}
                  </div>
                </>
              )}
            </div>

            {managing && renamingId !== wallet.id && (
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleStartRename(wallet.id, wallet.label)
                  }}
                >
                  {t("rename")}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 text-destructive hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation()
                    setDeleteTarget({ id: wallet.id, label: wallet.label })
                  }}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            )}

            {!managing && wallet.id === activeWalletId && (
              <Check className="size-4 shrink-0 text-primary" />
            )}
          </div>
        ))}
      </div>

      <Separator />

      {/* Actions */}
      <div className="flex flex-col gap-2">
        <Button
          variant="outline"
          className="w-full justify-start"
          onClick={() => {
            onClose()
            router.push("/create")
          }}
        >
          <Plus className="mr-2 size-4" />
          {t("createNew")}
        </Button>
        <Button
          variant="outline"
          className="w-full justify-start"
          onClick={() => {
            onClose()
            router.push("/import")
          }}
        >
          <Plus className="mr-2 size-4" />
          {t("importExisting")}
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start"
          onClick={() => {
            setManaging(!managing)
            setRenamingId(null)
          }}
        >
          <Settings className="mr-2 size-4" />
          {t("manage")}
        </Button>
      </div>

      {/* Delete confirmation bottom sheet */}
      <Drawer open={!!deleteTarget} onOpenChange={(open) => !open && resetDelete()}>
        <DrawerContent>
          {deleteStep === 1 ? (
            <>
              <DrawerHeader className="items-center pt-6">
                <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-destructive/10">
                  <TriangleAlert className="size-6 text-destructive" />
                </div>
                <DrawerTitle>{t("deleteWallet")}</DrawerTitle>
                <DrawerDescription className="text-center">
                  {t("deleteWarning")}
                </DrawerDescription>
              </DrawerHeader>

              {deleteTarget && (
                <div className="mx-4 flex items-center gap-3 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-3">
                  <Identicon address={
                    wallets.find((w) => w.id === deleteTarget.id)?.address ?? ""
                  } size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{deleteTarget.label}</div>
                    <div className="font-mono text-xs text-muted-foreground">
                      {truncateAddress(
                        wallets.find((w) => w.id === deleteTarget.id)?.address ?? ""
                      )}
                    </div>
                  </div>
                </div>
              )}

              <DrawerFooter>
                <Button
                  variant="destructive"
                  size="lg"
                  onClick={() => setDeleteStep(2)}
                >
                  {tCommon("continue")}
                </Button>
                <Button variant="outline" size="lg" onClick={resetDelete}>
                  {tCommon("cancel")}
                </Button>
              </DrawerFooter>
            </>
          ) : (
            <>
              <DrawerHeader className="items-center pt-6">
                <DrawerTitle>{t("deleteWallet")}</DrawerTitle>
                <DrawerDescription className="text-center">
                  {t("deleteConfirm", { name: deleteTarget?.label ?? "" })}
                </DrawerDescription>
              </DrawerHeader>
              <div className="px-4">
                <Input
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={deleteTarget?.label ?? ""}
                  autoFocus
                />
              </div>
              <DrawerFooter>
                <Button
                  variant="destructive"
                  size="lg"
                  disabled={deleteConfirmText !== deleteTarget?.label}
                  onClick={handleDelete}
                >
                  {t("deleteWallet")}
                </Button>
                <Button variant="outline" size="lg" onClick={() => setDeleteStep(1)}>
                  {tCommon("back")}
                </Button>
              </DrawerFooter>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  )
}
