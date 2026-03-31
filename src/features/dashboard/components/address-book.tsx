"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Plus, Trash2, Check, X, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Identicon } from "@/shared/components/address-display"
import { truncateAddress, isValidAddress } from "@/shared/lib/ton/address-utils"
import { useWalletStore } from "@/shared/stores/wallet-store"

interface AddressBookProps {
  onSelectAddress?: (address: string) => void
}

export function AddressBook({ onSelectAddress }: AddressBookProps) {
  const t = useTranslations()
  const activeWallet = useWalletStore((s) => s.getActiveWallet())
  const addEntry = useWalletStore((s) => s.addAddressBookEntry)
  const updateEntry = useWalletStore((s) => s.updateAddressBookEntry)
  const removeEntry = useWalletStore((s) => s.removeAddressBookEntry)

  const [adding, setAdding] = useState(false)
  const [newLabel, setNewLabel] = useState("")
  const [newAddress, setNewAddress] = useState("")
  const [addressError, setAddressError] = useState("")
  const [editingAddress, setEditingAddress] = useState<string | null>(null)
  const [editLabel, setEditLabel] = useState("")

  if (!activeWallet) return null

  const entries = activeWallet.addressBook

  const handleAdd = () => {
    const trimmedLabel = newLabel.trim()
    const trimmedAddress = newAddress.trim()

    if (!trimmedLabel || !trimmedAddress) return

    if (!isValidAddress(trimmedAddress)) {
      setAddressError(t("send.invalidAddress"))
      return
    }

    // Check for duplicate
    if (entries.some((e) => e.address === trimmedAddress)) {
      setAddressError("Address already in address book")
      return
    }

    addEntry(activeWallet.id, {
      address: trimmedAddress,
      label: trimmedLabel,
      lastUsed: Date.now(),
    })

    setNewLabel("")
    setNewAddress("")
    setAddressError("")
    setAdding(false)
  }

  const handleStartEdit = (address: string, currentLabel: string) => {
    setEditingAddress(address)
    setEditLabel(currentLabel)
  }

  const handleConfirmEdit = () => {
    if (editingAddress && editLabel.trim()) {
      updateEntry(activeWallet.id, editingAddress, {
        label: editLabel.trim(),
      })
    }
    setEditingAddress(null)
    setEditLabel("")
  }

  const handleSelect = (address: string) => {
    if (onSelectAddress) {
      onSelectAddress(address)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Entry list */}
      {entries.length === 0 && !adding && (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {t("addressBook.empty")}
        </p>
      )}

      {entries.map((entry) => (
        <div
          key={entry.address}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
            onSelectAddress ? "cursor-pointer hover:bg-muted" : ""
          }`}
          onClick={() => handleSelect(entry.address)}
        >
          <Identicon address={entry.address} size={32} />

          <div className="min-w-0 flex-1">
            {editingAddress === entry.address ? (
              <div className="flex items-center gap-1">
                <Input
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleConfirmEdit()
                    if (e.key === "Escape") setEditingAddress(null)
                  }}
                  className="h-7 text-sm"
                  autoFocus
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 shrink-0"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleConfirmEdit()
                  }}
                >
                  <Check className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 shrink-0"
                  onClick={(e) => {
                    e.stopPropagation()
                    setEditingAddress(null)
                  }}
                >
                  <X className="size-3.5" />
                </Button>
              </div>
            ) : (
              <>
                <div className="text-sm font-medium">{entry.label}</div>
                <div className="font-mono text-xs text-muted-foreground">
                  {truncateAddress(entry.address)}
                </div>
              </>
            )}
          </div>

          {editingAddress !== entry.address && (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                onClick={(e) => {
                  e.stopPropagation()
                  handleStartEdit(entry.address, entry.label)
                }}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-destructive hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation()
                  removeEntry(activeWallet.id, entry.address)
                }}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      ))}

      <Separator />

      {/* Add new */}
      {adding ? (
        <div className="flex flex-col gap-3 rounded-lg border p-3">
          <div className="space-y-1.5">
            <Label className="text-xs">{t("addressBook.labelPlaceholder")}</Label>
            <Input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder={t("addressBook.labelPlaceholder")}
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t("addressBook.addressPlaceholder")}</Label>
            <Input
              value={newAddress}
              onChange={(e) => {
                setNewAddress(e.target.value)
                setAddressError("")
              }}
              placeholder={t("addressBook.addressPlaceholder")}
              className="font-mono text-sm"
            />
            {addressError && (
              <p className="text-xs text-destructive">{addressError}</p>
            )}
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleAdd} className="flex-1">
              {t("common.save")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setAdding(false)
                setNewLabel("")
                setNewAddress("")
                setAddressError("")
              }}
            >
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          className="w-full justify-start"
          onClick={() => setAdding(true)}
        >
          <Plus className="mr-2 size-4" />
          {t("addressBook.addNew")}
        </Button>
      )}
    </div>
  )
}
