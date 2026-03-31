import { describe, it, expect, vi, beforeEach } from "vitest"
import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderWithProviders } from "@/shared/lib/__tests__/test-utils"
import { CreateWalletStepper } from "../create-wallet-stepper"

const {
  MOCK_WORDS,
  mockPush,
  mockAddWallet,
  mockStoreSessionKey,
} = vi.hoisted(() => {
  const MOCK_WORDS = [
    "abandon", "ability", "able", "about", "above", "absent",
    "absorb", "abstract", "absurd", "abuse", "access", "accident",
    "account", "accuse", "achieve", "acid", "acoustic", "acquire",
    "across", "act", "action", "actor", "actress", "actual",
  ]
  return {
    MOCK_WORDS,
    mockPush: vi.fn(),
    mockAddWallet: vi.fn(),
    mockStoreSessionKey: vi.fn(),
  }
})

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

vi.mock("../../lib/create-wallet", () => ({
  generateMnemonic: vi.fn().mockResolvedValue(MOCK_WORDS),
  createWalletFromMnemonic: vi.fn().mockResolvedValue({
    address: "0QBtest-address",
    encryptedMnemonic: "encrypted-data",
    salt: "c2FsdA==",
    walletVersion: "v5r1",
    keyMaterial: "key-material-base64",
  }),
}))

describe("CreateWalletStepper", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("renders step 1 (mnemonic grid) initially", async () => {
    renderWithProviders(<CreateWalletStepper />)

    await waitFor(() => {
      expect(
        screen.getByText(/save your recovery phrase/i),
      ).toBeInTheDocument()
    })
  })

  it("advances to step 2 after confirming mnemonic", async () => {
    const user = userEvent.setup()
    renderWithProviders(<CreateWalletStepper />)

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /i've written it down/i }),
      ).toBeInTheDocument()
    })

    await user.click(
      screen.getByRole("button", { name: /i've written it down/i }),
    )

    expect(
      screen.getByText(/verify recovery phrase/i),
    ).toBeInTheDocument()
  })

  it("advances to step 3 after completing verification", async () => {
    const user = userEvent.setup()
    renderWithProviders(<CreateWalletStepper />)

    // Step 1 → 2
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /i've written it down/i }),
      ).toBeInTheDocument()
    })
    await user.click(
      screen.getByRole("button", { name: /i've written it down/i }),
    )

    // Answer all 3 word challenges correctly
    for (let i = 0; i < 3; i++) {
      const text = screen.getByText(/what is word #/i).textContent!
      const wordNum = parseInt(text.match(/#(\d+)/)![1])
      const correctWord = MOCK_WORDS[wordNum - 1]
      await user.click(screen.getByRole("button", { name: correctWord }))
    }

    // Should be on step 3 (password)
    expect(screen.getByText(/set password/i)).toBeInTheDocument()
  })

  it("creates wallet and redirects on password submit", async () => {
    const { createWalletFromMnemonic } = await import(
      "../../lib/create-wallet"
    )
    const user = userEvent.setup()
    renderWithProviders(<CreateWalletStepper />)

    // Step 1 → 2
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /i've written it down/i }),
      ).toBeInTheDocument()
    })
    await user.click(
      screen.getByRole("button", { name: /i've written it down/i }),
    )

    // Step 2 → 3
    for (let i = 0; i < 3; i++) {
      const text = screen.getByText(/what is word #/i).textContent!
      const wordNum = parseInt(text.match(/#(\d+)/)![1])
      const correctWord = MOCK_WORDS[wordNum - 1]
      await user.click(screen.getByRole("button", { name: correctWord }))
    }

    // Step 3: enter password
    await user.type(
      screen.getByPlaceholderText(/password \(min/i),
      "securepass",
    )
    await user.type(
      screen.getByPlaceholderText(/confirm/i),
      "securepass",
    )
    await user.click(screen.getByRole("button", { name: /create wallet/i }))

    await waitFor(() => {
      expect(createWalletFromMnemonic).toHaveBeenCalledWith(
        MOCK_WORDS,
        "securepass",
      )
    })

    await waitFor(() => {
      expect(mockAddWallet).toHaveBeenCalledWith(
        expect.objectContaining({
          address: "0QBtest-address",
          walletVersion: "v5r1",
        }),
      )
      expect(mockStoreSessionKey).toHaveBeenCalledWith("key-material-base64")
      expect(mockPush).toHaveBeenCalledWith("/dashboard")
    })
  })

  it("shows progress bar reflecting current step", async () => {
    renderWithProviders(<CreateWalletStepper />)

    await waitFor(() => {
      const steps = screen.getAllByTestId("step-indicator")
      expect(steps).toHaveLength(3)
    })
  })
})
