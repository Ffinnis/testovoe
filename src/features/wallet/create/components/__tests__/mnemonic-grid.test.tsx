import { describe, it, expect, vi } from "vitest"
import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderWithProviders } from "@/shared/lib/__tests__/test-utils"
import { MnemonicGrid } from "../mnemonic-grid"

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

describe("MnemonicGrid", () => {
  it("renders 24 numbered words", () => {
    renderWithProviders(
      <MnemonicGrid words={MOCK_WORDS} onConfirm={() => {}} />,
    )

    for (let i = 0; i < 24; i++) {
      expect(screen.getByText(MOCK_WORDS[i])).toBeInTheDocument()
      expect(screen.getByText(`${i + 1}`)).toBeInTheDocument()
    }
  })

  it("copies all words to clipboard on copy button click", async () => {
    const user = userEvent.setup()
    const writeText = vi.fn()
    Object.assign(navigator.clipboard, { writeText })

    renderWithProviders(
      <MnemonicGrid words={MOCK_WORDS} onConfirm={() => {}} />,
    )

    await user.click(screen.getByRole("button", { name: /copy/i }))
    expect(writeText).toHaveBeenCalledWith(MOCK_WORDS.join(" "))
  })

  it("shows warning text", () => {
    renderWithProviders(
      <MnemonicGrid words={MOCK_WORDS} onConfirm={() => {}} />,
    )

    expect(
      screen.getByText(/write these words down/i),
    ).toBeInTheDocument()
  })

  it("calls onConfirm when confirm button is clicked", async () => {
    const onConfirm = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(
      <MnemonicGrid words={MOCK_WORDS} onConfirm={onConfirm} />,
    )

    await user.click(
      screen.getByRole("button", { name: /i've written it down/i }),
    )
    expect(onConfirm).toHaveBeenCalledOnce()
  })
})
