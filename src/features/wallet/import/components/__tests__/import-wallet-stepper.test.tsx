import { describe, it, expect, vi, beforeEach } from "vitest"
import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderWithProviders } from "@/shared/lib/__tests__/test-utils"
import { ImportWalletStepper } from "../import-wallet-stepper"

const {
  mockPush,
  mockAddWallet,
  mockStoreSessionKey,
  mockImportWallet,
  mockValidate,
  mockDetect,
} = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockAddWallet: vi.fn(),
  mockStoreSessionKey: vi.fn(),
  mockImportWallet: vi.fn(),
  mockValidate: vi.fn(),
  mockDetect: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock("@/shared/stores/wallet-store", () => ({
  useWalletStore: Object.assign(
    (selector: (s: unknown) => unknown) =>
      selector({
        wallets: [],
        addWallet: mockAddWallet,
      }),
    { getState: () => ({ wallets: [], addWallet: mockAddWallet }) },
  ),
}))

vi.mock("@/shared/lib/crypto-storage", () => ({
  storeSessionKey: (...args: unknown[]) => mockStoreSessionKey(...args),
}))

vi.mock("../../lib/import-wallet", () => ({
  validateMnemonic: (...args: unknown[]) => mockValidate(...args),
  detectWalletVersion: (...args: unknown[]) => mockDetect(...args),
  importWallet: (...args: unknown[]) => mockImportWallet(...args),
}))

const VALID_WORDS = "abandon ability able about above absent absorb abstract absurd abuse access accident account accuse achieve acid acoustic acquire across act action actor actress actual"

describe("ImportWalletStepper", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockValidate.mockResolvedValue(true)
    mockDetect.mockResolvedValue({
      version: "v5r1",
      address: "0QBtest-address",
    })
    mockImportWallet.mockResolvedValue({
      address: "0QBtest-address",
      encryptedMnemonic: "encrypted-data",
      salt: "c2FsdA==",
      walletVersion: "v5r1",
      keyMaterial: "key-material-base64",
    })
  })

  it("renders step 1 (mnemonic input) initially", () => {
    renderWithProviders(<ImportWalletStepper />)

    expect(
      screen.getByText(/enter recovery phrase/i),
    ).toBeInTheDocument()
  })

  it("advances to step 2 after validation", async () => {
    const user = userEvent.setup()
    renderWithProviders(<ImportWalletStepper />)

    await user.type(
      screen.getByPlaceholderText(/enter 24 words/i),
      VALID_WORDS,
    )
    await user.click(screen.getByRole("button", { name: /validate/i }))

    await waitFor(() => {
      expect(screen.getByText(/set password/i)).toBeInTheDocument()
    })
  })

  it("imports wallet and redirects on password submit", async () => {
    const user = userEvent.setup()
    renderWithProviders(<ImportWalletStepper />)

    // Step 1: enter mnemonic
    await user.type(
      screen.getByPlaceholderText(/enter 24 words/i),
      VALID_WORDS,
    )
    await user.click(screen.getByRole("button", { name: /validate/i }))

    // Step 2: enter password
    await waitFor(() => {
      expect(screen.getByText(/set password/i)).toBeInTheDocument()
    })

    await user.type(
      screen.getByPlaceholderText(/password \(min/i),
      "securepass",
    )
    await user.type(
      screen.getByPlaceholderText(/confirm/i),
      "securepass",
    )
    await user.click(screen.getByRole("button", { name: /import wallet/i }))

    await waitFor(() => {
      expect(mockImportWallet).toHaveBeenCalledWith(
        VALID_WORDS.split(" "),
        "securepass",
        { version: "v5r1", address: "0QBtest-address" },
      )
      expect(mockAddWallet).toHaveBeenCalled()
      expect(mockStoreSessionKey).toHaveBeenCalledWith("key-material-base64")
      expect(mockPush).toHaveBeenCalledWith("/dashboard")
    })
  })

  it("shows 2-step progress bar", () => {
    renderWithProviders(<ImportWalletStepper />)

    const steps = screen.getAllByTestId("step-indicator")
    expect(steps).toHaveLength(2)
  })
})
