import { describe, it, expect, vi } from "vitest"
import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderWithProviders } from "@/shared/lib/__tests__/test-utils"
import { WordVerification } from "../word-verification"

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

describe("WordVerification", () => {
  it("shows a word challenge with 4 options", () => {
    renderWithProviders(
      <WordVerification words={MOCK_WORDS} onComplete={() => {}} />,
    )

    expect(screen.getByText(/what is word #/i)).toBeInTheDocument()

    const optionButtons = screen.getAllByRole("button").filter((btn) =>
      MOCK_WORDS.includes(btn.textContent ?? ""),
    )
    expect(optionButtons).toHaveLength(4)
  })

  it("advances to next challenge on correct answer", async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <WordVerification words={MOCK_WORDS} onComplete={() => {}} />,
    )

    // Get the word number from the challenge text
    const challengeText = screen.getByText(/what is word #/i).textContent!
    const wordNum = parseInt(challengeText.match(/#(\d+)/)![1])
    const correctWord = MOCK_WORDS[wordNum - 1]

    // Click the correct option
    await user.click(screen.getByRole("button", { name: correctWord }))

    // Should show a new challenge (still showing "What is word #...")
    expect(screen.getByText(/what is word #/i)).toBeInTheDocument()
  })

  it("shows error on wrong answer and stays on same challenge", async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <WordVerification words={MOCK_WORDS} onComplete={() => {}} />,
    )

    const challengeText = screen.getByText(/what is word #/i).textContent!
    const wordNum = parseInt(challengeText.match(/#(\d+)/)![1])
    const correctWord = MOCK_WORDS[wordNum - 1]

    // Find a wrong option
    const allButtons = screen.getAllByRole("button").filter((btn) =>
      MOCK_WORDS.includes(btn.textContent ?? ""),
    )
    const wrongButton = allButtons.find(
      (btn) => btn.textContent !== correctWord,
    )!

    await user.click(wrongButton)

    // Error message should appear
    expect(screen.getByText(/incorrect/i)).toBeInTheDocument()

    // Same challenge should still be displayed
    expect(screen.getByText(challengeText!)).toBeInTheDocument()
  })

  it("calls onComplete after all 3 challenges are answered correctly", async () => {
    const onComplete = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(
      <WordVerification words={MOCK_WORDS} onComplete={onComplete} />,
    )

    for (let i = 0; i < 3; i++) {
      const text = screen.getByText(/what is word #/i).textContent!
      const wordNum = parseInt(text.match(/#(\d+)/)![1])
      const correctWord = MOCK_WORDS[wordNum - 1]

      await user.click(screen.getByRole("button", { name: correctWord }))
    }

    expect(onComplete).toHaveBeenCalledOnce()
  })

  it("renders progress dots reflecting current step", () => {
    renderWithProviders(
      <WordVerification words={MOCK_WORDS} onComplete={() => {}} />,
    )

    const dots = screen.getAllByTestId("progress-dot")
    expect(dots).toHaveLength(3)
  })
})
