import { describe, it, expect, vi, beforeEach } from "vitest"
import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderWithProviders } from "@/shared/lib/__tests__/test-utils"
import { UnlockScreen } from "../components/unlock-screen"
import type { WalletEntry } from "@/shared/stores/wallet-store"

const {
  mockPush,
  mockDeriveKey,
  mockDecryptMnemonic,
  mockExportKeyMaterial,
  mockStoreSessionKey,
} = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockDeriveKey: vi.fn(),
  mockDecryptMnemonic: vi.fn(),
  mockExportKeyMaterial: vi.fn(),
  mockStoreSessionKey: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock("@/shared/lib/crypto-storage", () => ({
  deriveKey: (...args: unknown[]) => mockDeriveKey(...args),
  decryptMnemonic: (...args: unknown[]) => mockDecryptMnemonic(...args),
  exportKeyMaterial: (...args: unknown[]) => mockExportKeyMaterial(...args),
  storeSessionKey: (...args: unknown[]) => mockStoreSessionKey(...args),
}))

const TEST_WALLET: WalletEntry = {
  id: "test-id",
  label: "Wallet 1",
  encryptedMnemonic: "encrypted-data",
  address: "EQBxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  walletVersion: "v5r1",
  salt: btoa(String.fromCharCode(...new Uint8Array(16))),
  addressBook: [],
}

describe("UnlockScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDeriveKey.mockResolvedValue("mock-key")
    mockDecryptMnemonic.mockResolvedValue("word1 word2 word3")
    mockExportKeyMaterial.mockResolvedValue("exported-key-base64")
  })

  it("renders wallet identicon and label", () => {
    renderWithProviders(<UnlockScreen wallet={TEST_WALLET} />)

    expect(screen.getByText("Wallet 1")).toBeInTheDocument()
    expect(screen.getByRole("img", { name: /identicon/i })).toBeInTheDocument()
  })

  it("renders password input and unlock button", () => {
    renderWithProviders(<UnlockScreen wallet={TEST_WALLET} />)

    expect(
      screen.getByPlaceholderText(/enter your password/i),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /unlock/i }),
    ).toBeInTheDocument()
  })

  it("shows error on incorrect password", async () => {
    mockDecryptMnemonic.mockRejectedValue(new Error("Decrypt failed"))
    const user = userEvent.setup()
    renderWithProviders(<UnlockScreen wallet={TEST_WALLET} />)

    await user.type(
      screen.getByPlaceholderText(/enter your password/i),
      "wrongpass",
    )
    await user.click(screen.getByRole("button", { name: /unlock/i }))

    await waitFor(() => {
      expect(screen.getByText(/incorrect password/i)).toBeInTheDocument()
    })
    expect(mockPush).not.toHaveBeenCalled()
  })

  it("stores session key and redirects on correct password", async () => {
    const user = userEvent.setup()
    renderWithProviders(<UnlockScreen wallet={TEST_WALLET} />)

    await user.type(
      screen.getByPlaceholderText(/enter your password/i),
      "correctpass",
    )
    await user.click(screen.getByRole("button", { name: /unlock/i }))

    await waitFor(() => {
      expect(mockStoreSessionKey).toHaveBeenCalledWith("exported-key-base64")
      expect(mockPush).toHaveBeenCalledWith("/dashboard")
    })
  })

  it("renders forgot password link to /import", () => {
    renderWithProviders(<UnlockScreen wallet={TEST_WALLET} />)

    const link = screen.getByText(/forgot password/i)
    expect(link).toBeInTheDocument()
    expect(link.closest("a")).toHaveAttribute("href", "/import")
  })

  it("disables unlock button while submitting", async () => {
    // Make deriveKey hang
    mockDeriveKey.mockReturnValue(new Promise(() => {}))
    const user = userEvent.setup()
    renderWithProviders(<UnlockScreen wallet={TEST_WALLET} />)

    await user.type(
      screen.getByPlaceholderText(/enter your password/i),
      "somepass",
    )
    await user.click(screen.getByRole("button", { name: /unlock/i }))

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /unlock/i })).toBeDisabled()
    })
  })
})
