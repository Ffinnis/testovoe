import { describe, it, expect, vi, beforeEach } from "vitest"
import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderWithProviders } from "@/shared/lib/__tests__/test-utils"
import { MnemonicInput } from "../mnemonic-input"

const { mockValidate, mockDetect } = vi.hoisted(() => ({
  mockValidate: vi.fn(),
  mockDetect: vi.fn(),
}))

vi.mock("../../lib/import-wallet", () => ({
  validateMnemonic: (...args: unknown[]) => mockValidate(...args),
  detectWalletVersion: (...args: unknown[]) => mockDetect(...args),
}))

const VALID_WORDS = "abandon ability able about above absent absorb abstract absurd abuse access accident account accuse achieve acid acoustic acquire across act action actor actress actual"

describe("MnemonicInput", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockValidate.mockResolvedValue(true)
    mockDetect.mockResolvedValue({
      version: "v5r1",
      address: "0QBtest-address",
    })
  })

  it("renders textarea and validate button", () => {
    renderWithProviders(<MnemonicInput onValidated={() => {}} />)

    expect(
      screen.getByPlaceholderText(/enter 24 words/i),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /validate/i }),
    ).toBeInTheDocument()
  })

  it("shows error for invalid mnemonic", async () => {
    mockValidate.mockResolvedValue(false)
    const user = userEvent.setup()
    renderWithProviders(<MnemonicInput onValidated={() => {}} />)

    await user.type(
      screen.getByPlaceholderText(/enter 24 words/i),
      "invalid words here",
    )
    await user.click(screen.getByRole("button", { name: /validate/i }))

    await waitFor(() => {
      expect(screen.getByText(/invalid recovery phrase/i)).toBeInTheDocument()
    })
  })

  it("shows detected version and address on valid mnemonic", async () => {
    const user = userEvent.setup()
    renderWithProviders(<MnemonicInput onValidated={() => {}} />)

    await user.type(
      screen.getByPlaceholderText(/enter 24 words/i),
      VALID_WORDS,
    )
    await user.click(screen.getByRole("button", { name: /validate/i }))

    await waitFor(() => {
      expect(screen.getByText(/v5r1/i)).toBeInTheDocument()
    })
  })

  it("calls onValidated after detection", async () => {
    const onValidated = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(<MnemonicInput onValidated={onValidated} />)

    await user.type(
      screen.getByPlaceholderText(/enter 24 words/i),
      VALID_WORDS,
    )
    await user.click(screen.getByRole("button", { name: /validate/i }))

    await waitFor(() => {
      expect(onValidated).toHaveBeenCalledWith(
        VALID_WORDS.split(" "),
        "v5r1",
        "0QBtest-address",
      )
    })
  })

  it("shows loading state during validation", async () => {
    mockValidate.mockReturnValue(new Promise(() => {})) // never resolves
    const user = userEvent.setup()
    renderWithProviders(<MnemonicInput onValidated={() => {}} />)

    await user.type(
      screen.getByPlaceholderText(/enter 24 words/i),
      VALID_WORDS,
    )
    await user.click(screen.getByRole("button", { name: /validate/i }))

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /validate/i })).toBeDisabled()
    })
  })
})
