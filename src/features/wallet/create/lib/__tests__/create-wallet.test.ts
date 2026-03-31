import { describe, it, expect, vi, beforeEach } from "vitest"
import {
  decryptMnemonic,
  importKeyMaterial,
} from "@/shared/lib/crypto-storage"

const MOCK_WORDS = [
  "abandon",
  "ability",
  "able",
  "about",
  "above",
  "absent",
  "absorb",
  "abstract",
  "absurd",
  "abuse",
  "access",
  "accident",
  "account",
  "accuse",
  "achieve",
  "acid",
  "acoustic",
  "acquire",
  "across",
  "act",
  "action",
  "actor",
  "actress",
  "actual",
]

const MOCK_PUBLIC_KEY = Buffer.alloc(32, 1)
const MOCK_SECRET_KEY = Buffer.alloc(64, 2)
const MOCK_ADDRESS = "0QBxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

vi.mock("@ton/crypto", () => ({
  mnemonicNew: vi.fn().mockResolvedValue(MOCK_WORDS),
  mnemonicToPrivateKey: vi.fn().mockResolvedValue({
    publicKey: MOCK_PUBLIC_KEY,
    secretKey: MOCK_SECRET_KEY,
  }),
}))

vi.mock("@ton/ton", () => {
  const mockAddress = {
    toString: vi.fn().mockReturnValue(MOCK_ADDRESS),
  }
  return {
    WalletContractV5R1: {
      create: vi.fn().mockReturnValue({ address: mockAddress }),
    },
  }
})

vi.mock("@/lib/polyfills", () => ({}))

describe("create-wallet", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("generateMnemonic", () => {
    it("returns 24 words", async () => {
      const { generateMnemonic } = await import("../create-wallet")
      const words = await generateMnemonic()
      expect(words).toHaveLength(24)
      expect(words).toEqual(MOCK_WORDS)
    })
  })

  describe("createWalletFromMnemonic", () => {
    it("returns wallet data with correct shape", async () => {
      const { createWalletFromMnemonic } = await import("../create-wallet")
      const result = await createWalletFromMnemonic(
        MOCK_WORDS,
        "testpass123",
      )

      expect(result).toMatchObject({
        address: MOCK_ADDRESS,
        walletVersion: "v5r1",
      })
      expect(result.encryptedMnemonic).toBeTruthy()
      expect(result.salt).toBeTruthy()
      expect(result.keyMaterial).toBeTruthy()
    })

    it("produces a valid encrypted mnemonic that can be decrypted", async () => {
      const { createWalletFromMnemonic } = await import("../create-wallet")
      const password = "testpass123"
      const result = await createWalletFromMnemonic(
        MOCK_WORDS,
        password,
      )

      // Reconstruct the key from exported material
      const key = await importKeyMaterial(result.keyMaterial)
      const decrypted = await decryptMnemonic(result.encryptedMnemonic, key)
      expect(decrypted).toBe(MOCK_WORDS.join(" "))
    })

    it("stores salt as base64-encoded string", async () => {
      const { createWalletFromMnemonic } = await import("../create-wallet")
      const result = await createWalletFromMnemonic(
        MOCK_WORDS,
        "testpass123",
      )

      // Salt should be valid base64
      const decoded = Uint8Array.from(atob(result.salt), (c) =>
        c.charCodeAt(0),
      )
      expect(decoded.length).toBe(16) // SALT_LENGTH
    })

    it("derives address using testnet config", async () => {
      const { createWalletFromMnemonic } = await import("../create-wallet")
      const { WalletContractV5R1 } = await import("@ton/ton")

      await createWalletFromMnemonic(MOCK_WORDS, "testpass123")

      expect(WalletContractV5R1.create).toHaveBeenCalledWith(
        expect.objectContaining({
          publicKey: MOCK_PUBLIC_KEY,
          walletId: expect.objectContaining({
            networkGlobalId: -3,
          }),
        }),
      )
    })
  })
})
