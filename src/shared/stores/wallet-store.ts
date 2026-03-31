import { create } from "zustand"
import { persist } from "zustand/middleware"

export interface AddressBookEntry {
  address: string
  label: string
  lastUsed: number
}

export interface WalletEntry {
  id: string
  label: string
  encryptedMnemonic: string
  address: string
  walletVersion: "v5r1" | "v4" | "v3r2"
  salt: string
  addressBook: AddressBookEntry[]
}

interface WalletState {
  wallets: WalletEntry[]
  activeWalletId: string | null
  isInitialized: boolean
}

interface WalletActions {
  addWallet: (wallet: WalletEntry) => void
  removeWallet: (id: string) => void
  setActiveWallet: (id: string) => void
  renameWallet: (id: string, label: string) => void
  updateWalletMnemonics: (
    updates: { id: string; encryptedMnemonic: string; salt: string }[],
  ) => void
  addAddressBookEntry: (walletId: string, entry: AddressBookEntry) => void
  updateAddressBookEntry: (
    walletId: string,
    address: string,
    updates: Partial<Omit<AddressBookEntry, "address">>,
  ) => void
  removeAddressBookEntry: (walletId: string, address: string) => void
  getActiveWallet: () => WalletEntry | undefined
  initialize: () => void
}

export const useWalletStore = create<WalletState & WalletActions>()(
  persist(
    (set, get) => ({
      wallets: [],
      activeWalletId: null,
      isInitialized: false,

      addWallet: (wallet) =>
        set((state) => ({
          wallets: [...state.wallets, wallet],
          activeWalletId: wallet.id,
        })),

      removeWallet: (id) =>
        set((state) => {
          const wallets = state.wallets.filter((w) => w.id !== id)
          const activeWalletId =
            state.activeWalletId === id
              ? (wallets[0]?.id ?? null)
              : state.activeWalletId
          return { wallets, activeWalletId }
        }),

      setActiveWallet: (id) => set({ activeWalletId: id }),

      renameWallet: (id, label) =>
        set((state) => ({
          wallets: state.wallets.map((w) =>
            w.id === id ? { ...w, label } : w,
          ),
        })),

      updateWalletMnemonics: (updates) =>
        set((state) => ({
          wallets: state.wallets.map((w) => {
            const update = updates.find((u) => u.id === w.id)
            return update
              ? {
                  ...w,
                  encryptedMnemonic: update.encryptedMnemonic,
                  salt: update.salt,
                }
              : w
          }),
        })),

      addAddressBookEntry: (walletId, entry) =>
        set((state) => ({
          wallets: state.wallets.map((w) =>
            w.id === walletId
              ? { ...w, addressBook: [...w.addressBook, entry] }
              : w,
          ),
        })),

      updateAddressBookEntry: (walletId, address, updates) =>
        set((state) => ({
          wallets: state.wallets.map((w) =>
            w.id === walletId
              ? {
                  ...w,
                  addressBook: w.addressBook.map((e) =>
                    e.address === address ? { ...e, ...updates } : e,
                  ),
                }
              : w,
          ),
        })),

      removeAddressBookEntry: (walletId, address) =>
        set((state) => ({
          wallets: state.wallets.map((w) =>
            w.id === walletId
              ? {
                  ...w,
                  addressBook: w.addressBook.filter(
                    (e) => e.address !== address,
                  ),
                }
              : w,
          ),
        })),

      getActiveWallet: () => {
        const state = get()
        return state.wallets.find((w) => w.id === state.activeWalletId)
      },

      initialize: () => set({ isInitialized: true }),
    }),
    {
      name: "ton-wallet-store",
      version: 1,
      partialize: (state) => ({
        wallets: state.wallets,
        activeWalletId: state.activeWalletId,
      }),
    },
  ),
)
