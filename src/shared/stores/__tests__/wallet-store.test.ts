import { describe, it, expect, beforeEach } from "vitest"
import { useWalletStore } from "../wallet-store"

describe("wallet-store", () => {
  beforeEach(() => {
    useWalletStore.setState({
      wallets: [],
      activeWalletId: null,
      isInitialized: false,
    })
  })

  describe("initial state", () => {
    it("starts with empty wallets", () => {
      const state = useWalletStore.getState()
      expect(state.wallets).toEqual([])
      expect(state.activeWalletId).toBeNull()
      expect(state.isInitialized).toBe(false)
    })
  })

  describe("addWallet", () => {
    it("adds a wallet and sets it as active", () => {
      const { addWallet } = useWalletStore.getState()
      addWallet({
        id: "w1",
        label: "Wallet 1",
        encryptedMnemonic: "encrypted-data",
        address: "0QAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4-QO",
        walletVersion: "v5r1",
        salt: "base64salt",
        addressBook: [],
      })

      const state = useWalletStore.getState()
      expect(state.wallets).toHaveLength(1)
      expect(state.activeWalletId).toBe("w1")
      expect(state.wallets[0].label).toBe("Wallet 1")
    })

    it("sets new wallet as active when adding second wallet", () => {
      const { addWallet } = useWalletStore.getState()
      addWallet({
        id: "w1",
        label: "Wallet 1",
        encryptedMnemonic: "enc1",
        address: "addr1",
        walletVersion: "v5r1",
        salt: "salt1",
        addressBook: [],
      })
      addWallet({
        id: "w2",
        label: "Wallet 2",
        encryptedMnemonic: "enc2",
        address: "addr2",
        walletVersion: "v5r1",
        salt: "salt2",
        addressBook: [],
      })

      const state = useWalletStore.getState()
      expect(state.wallets).toHaveLength(2)
      expect(state.activeWalletId).toBe("w2")
    })
  })

  describe("removeWallet", () => {
    it("removes a wallet and switches active to next", () => {
      const { addWallet } = useWalletStore.getState()
      addWallet({
        id: "w1",
        label: "Wallet 1",
        encryptedMnemonic: "enc1",
        address: "addr1",
        walletVersion: "v5r1",
        salt: "salt1",
        addressBook: [],
      })
      addWallet({
        id: "w2",
        label: "Wallet 2",
        encryptedMnemonic: "enc2",
        address: "addr2",
        walletVersion: "v5r1",
        salt: "salt2",
        addressBook: [],
      })

      useWalletStore.getState().removeWallet("w2")

      const state = useWalletStore.getState()
      expect(state.wallets).toHaveLength(1)
      expect(state.activeWalletId).toBe("w1")
    })

    it("sets active to null when last wallet removed", () => {
      const { addWallet } = useWalletStore.getState()
      addWallet({
        id: "w1",
        label: "Wallet 1",
        encryptedMnemonic: "enc1",
        address: "addr1",
        walletVersion: "v5r1",
        salt: "salt1",
        addressBook: [],
      })

      useWalletStore.getState().removeWallet("w1")

      const state = useWalletStore.getState()
      expect(state.wallets).toHaveLength(0)
      expect(state.activeWalletId).toBeNull()
    })
  })

  describe("setActiveWallet", () => {
    it("switches the active wallet", () => {
      const { addWallet } = useWalletStore.getState()
      addWallet({
        id: "w1",
        label: "Wallet 1",
        encryptedMnemonic: "enc1",
        address: "addr1",
        walletVersion: "v5r1",
        salt: "salt1",
        addressBook: [],
      })
      addWallet({
        id: "w2",
        label: "Wallet 2",
        encryptedMnemonic: "enc2",
        address: "addr2",
        walletVersion: "v5r1",
        salt: "salt2",
        addressBook: [],
      })

      useWalletStore.getState().setActiveWallet("w1")
      expect(useWalletStore.getState().activeWalletId).toBe("w1")
    })
  })

  describe("renameWallet", () => {
    it("updates the wallet label", () => {
      const { addWallet } = useWalletStore.getState()
      addWallet({
        id: "w1",
        label: "Wallet 1",
        encryptedMnemonic: "enc1",
        address: "addr1",
        walletVersion: "v5r1",
        salt: "salt1",
        addressBook: [],
      })

      useWalletStore.getState().renameWallet("w1", "My TON Wallet")
      expect(useWalletStore.getState().wallets[0].label).toBe("My TON Wallet")
    })
  })

  describe("address book", () => {
    beforeEach(() => {
      const { addWallet } = useWalletStore.getState()
      addWallet({
        id: "w1",
        label: "Wallet 1",
        encryptedMnemonic: "enc1",
        address: "addr1",
        walletVersion: "v5r1",
        salt: "salt1",
        addressBook: [],
      })
    })

    it("adds an address book entry", () => {
      useWalletStore.getState().addAddressBookEntry("w1", {
        address: "contact-addr",
        label: "Alice",
        lastUsed: Date.now(),
      })

      const wallet = useWalletStore.getState().wallets[0]
      expect(wallet.addressBook).toHaveLength(1)
      expect(wallet.addressBook[0].label).toBe("Alice")
    })

    it("updates an address book entry", () => {
      useWalletStore.getState().addAddressBookEntry("w1", {
        address: "contact-addr",
        label: "Alice",
        lastUsed: Date.now(),
      })

      useWalletStore
        .getState()
        .updateAddressBookEntry("w1", "contact-addr", { label: "Bob" })

      const wallet = useWalletStore.getState().wallets[0]
      expect(wallet.addressBook[0].label).toBe("Bob")
    })

    it("removes an address book entry", () => {
      useWalletStore.getState().addAddressBookEntry("w1", {
        address: "contact-addr",
        label: "Alice",
        lastUsed: Date.now(),
      })

      useWalletStore.getState().removeAddressBookEntry("w1", "contact-addr")

      const wallet = useWalletStore.getState().wallets[0]
      expect(wallet.addressBook).toHaveLength(0)
    })
  })

  describe("initialize", () => {
    it("sets isInitialized to true", () => {
      useWalletStore.getState().initialize()
      expect(useWalletStore.getState().isInitialized).toBe(true)
    })
  })

  describe("getActiveWallet", () => {
    it("returns the active wallet entry", () => {
      const { addWallet } = useWalletStore.getState()
      addWallet({
        id: "w1",
        label: "Wallet 1",
        encryptedMnemonic: "enc1",
        address: "addr1",
        walletVersion: "v5r1",
        salt: "salt1",
        addressBook: [],
      })

      const active = useWalletStore.getState().getActiveWallet()
      expect(active?.id).toBe("w1")
    })

    it("returns undefined when no active wallet", () => {
      const active = useWalletStore.getState().getActiveWallet()
      expect(active).toBeUndefined()
    })
  })
})
