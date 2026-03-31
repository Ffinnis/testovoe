import { describe, it, expect, vi, beforeEach } from "vitest"
import { importKeyMaterial, decryptMnemonic } from "@/shared/lib/crypto-storage"
import {
  validateMnemonic,
  detectWalletVersion,
  importWallet,
} from "../import-wallet"

const {
  MOCK_WORDS,
  MOCK_PUBLIC_KEY,
  MOCK_SECRET_KEY,
  MOCK_ADDRESS_V5,
  MOCK_ADDRESS_V4,
  MOCK_ADDRESS_V3,
  mockGetBalance,
} = vi.hoisted(() => ({
  MOCK_WORDS: [
    "abandon", "ability", "able", "about", "above", "absent",
    "absorb", "abstract", "absurd", "abuse", "access", "accident",
    "account", "accuse", "achieve", "acid", "acoustic", "acquire",
    "across", "act", "action", "actor", "actress", "actual",
  ],
  MOCK_PUBLIC_KEY: Buffer.alloc(32, 1),
  MOCK_SECRET_KEY: Buffer.alloc(64, 2),
  MOCK_ADDRESS_V5: "0QBtest-v5r1-address",
  MOCK_ADDRESS_V4: "0QBtest-v4-address",
  MOCK_ADDRESS_V3: "0QBtest-v3r2-address",
  mockGetBalance: vi.fn(),
}))

vi.mock("@/lib/polyfills", () => ({}))

vi.mock("@ton/crypto", () => ({
  mnemonicValidate: vi.fn().mockImplementation(() => Promise.resolve(true)),
  mnemonicToPrivateKey: vi.fn().mockImplementation(() =>
    Promise.resolve({
      publicKey: MOCK_PUBLIC_KEY,
      secretKey: MOCK_SECRET_KEY,
    }),
  ),
}))

vi.mock("@ton/ton", () => {
  const createMockContract = (addr: string) => ({
    address: { toString: () => addr },
  })
  return {
    WalletContractV5R1: {
      create: vi.fn().mockReturnValue(createMockContract(MOCK_ADDRESS_V5)),
    },
    WalletContractV4: {
      create: vi.fn().mockReturnValue(createMockContract(MOCK_ADDRESS_V4)),
    },
    WalletContractV3R2: {
      create: vi.fn().mockReturnValue(createMockContract(MOCK_ADDRESS_V3)),
    },
  }
})

vi.mock("@/shared/lib/ton/client", () => ({
  getTonClient: () => ({
    open: (contract: { address: { toString: () => string } }) => ({
      getBalance: () => mockGetBalance(contract.address.toString()),
    }),
  }),
}))

describe("import-wallet", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetBalance.mockResolvedValue(BigInt(0))
  })

  describe("validateMnemonic", () => {
    it("returns true for valid 24-word mnemonic", async () => {
      const result = await validateMnemonic(MOCK_WORDS)
      expect(result).toBe(true)
    })

    it("returns false for invalid words", async () => {
      const { mnemonicValidate } = await import("@ton/crypto")
      vi.mocked(mnemonicValidate).mockResolvedValueOnce(false)

      const result = await validateMnemonic(["invalid", "words"])
      expect(result).toBe(false)
    })
  })

  describe("detectWalletVersion", () => {
    it("returns v5r1 when V5R1 wallet has balance", async () => {
      mockGetBalance.mockImplementation((addr: string) =>
        addr === MOCK_ADDRESS_V5
          ? Promise.resolve(BigInt(1000000000))
          : Promise.resolve(BigInt(0)),
      )

      const result = await detectWalletVersion(MOCK_WORDS)

      expect(result.version).toBe("v5r1")
      expect(result.address).toBe(MOCK_ADDRESS_V5)
    })

    it("returns v4 when only V4 wallet has balance", async () => {
      mockGetBalance.mockImplementation((addr: string) =>
        addr === MOCK_ADDRESS_V4
          ? Promise.resolve(BigInt(500000000))
          : Promise.resolve(BigInt(0)),
      )

      const result = await detectWalletVersion(MOCK_WORDS)

      expect(result.version).toBe("v4")
      expect(result.address).toBe(MOCK_ADDRESS_V4)
    })

    it("defaults to v5r1 when all balances are zero", async () => {
      const result = await detectWalletVersion(MOCK_WORDS)

      expect(result.version).toBe("v5r1")
      expect(result.address).toBe(MOCK_ADDRESS_V5)
    })
  })

  describe("importWallet", () => {
    it("returns wallet data with correct shape", async () => {
      const result = await importWallet(MOCK_WORDS, "testpass123")

      expect(result).toMatchObject({
        walletVersion: "v5r1",
      })
      expect(result.address).toBeTruthy()
      expect(result.encryptedMnemonic).toBeTruthy()
      expect(result.salt).toBeTruthy()
      expect(result.keyMaterial).toBeTruthy()
    })

    it("produces decryptable encrypted mnemonic", async () => {
      const result = await importWallet(MOCK_WORDS, "testpass123")

      const key = await importKeyMaterial(result.keyMaterial)
      const decrypted = await decryptMnemonic(result.encryptedMnemonic, key)
      expect(decrypted).toBe(MOCK_WORDS.join(" "))
    })
  })
})
