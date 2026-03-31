import { beforeEach, describe, expect, it, vi } from "vitest"
import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderWithProviders } from "@/shared/lib/__tests__/test-utils"
import { normalizeAddress } from "@/shared/lib/ton/address-utils"
import { SendConfirmation } from "../send-confirmation"

const mockUseTransactions = vi.fn()
const mockWallet = {
  address:
    "0QBvW8Z5iuBkcJYVnfAEN5JqTNLZKz4onHqiCm7giM5xhdqX",
  addressBook: [] as { address: string; label: string }[],
}

const targetAddress =
  "0QAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4-QO"
const targetRaw = normalizeAddress(targetAddress)
const similarRaw =
  targetRaw.slice(0, 6) +
  "f".repeat(targetRaw.length - 12) +
  targetRaw.slice(-6)

vi.mock("@/features/dashboard/hooks/use-transactions", () => ({
  useTransactions: () => mockUseTransactions(),
}))

vi.mock("@/shared/stores/wallet-store", () => ({
  useWalletStore: (
    selector: (state: { getActiveWallet: () => typeof mockWallet }) => unknown,
  ) =>
    selector({
      getActiveWallet: () => mockWallet,
    }),
}))

describe("SendConfirmation", () => {
  beforeEach(() => {
    mockUseTransactions.mockReset()
    mockUseTransactions.mockReturnValue({ data: [] })
  })

  it("keeps incoming dust counterparties from being treated as known", () => {
    mockUseTransactions.mockReturnValue({
      data: [
        {
          hash: "dust",
          lt: "1",
          timestamp: 1,
          direction: "in",
          amount: BigInt(1),
          counterparty: targetAddress,
          fee: BigInt(0),
          isDust: true,
        },
      ],
    })

    renderWithProviders(
      <SendConfirmation
        data={{ address: targetAddress, amount: "1", comment: "" }}
        onConfirm={() => {}}
        onBack={() => {}}
        isPending={false}
      />,
    )

    expect(
      screen.getByText(
        "You have never sent to this address before. Please verify it carefully.",
      ),
    ).toBeInTheDocument()
  })

  it("returns to the form when the similarity warning is canceled", async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()

    mockUseTransactions.mockReturnValue({
      data: [
        {
          hash: "recent",
          lt: "2",
          timestamp: 2,
          direction: "out",
          amount: BigInt(1),
          counterparty: similarRaw,
          fee: BigInt(0),
          isDust: false,
        },
      ],
    })

    renderWithProviders(
      <SendConfirmation
        data={{ address: targetRaw, amount: "1", comment: "" }}
        onConfirm={() => {}}
        onBack={onBack}
        isPending={false}
      />,
    )

    await user.click(screen.getByRole("button", { name: "Cancel" }))

    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it("does not go back when the similarity warning is explicitly acknowledged", async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()

    mockUseTransactions.mockReturnValue({
      data: [
        {
          hash: "recent",
          lt: "2",
          timestamp: 2,
          direction: "out",
          amount: BigInt(1),
          counterparty: similarRaw,
          fee: BigInt(0),
          isDust: false,
        },
      ],
    })

    renderWithProviders(
      <SendConfirmation
        data={{ address: targetRaw, amount: "1", comment: "" }}
        onConfirm={() => {}}
        onBack={onBack}
        isPending={false}
      />,
    )

    await user.click(
      screen.getByRole("button", { name: "I Understand the Risk" }),
    )

    await waitFor(() => {
      expect(
        screen.queryByText("Address Similarity Warning"),
      ).not.toBeInTheDocument()
    })
    expect(onBack).not.toHaveBeenCalled()
  })
})
