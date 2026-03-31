import { beforeEach, describe, expect, it, vi } from "vitest"
import { screen } from "@testing-library/react"
import { renderWithProviders } from "@/shared/lib/__tests__/test-utils"
import { SendForm } from "../send-form"

const mockUseBalance = vi.fn()
const mockWallet = {
  address:
    "0QBvW8Z5iuBkcJYVnfAEN5JqTNLZKz4onHqiCm7giM5xhdqX",
}

vi.mock("@/features/dashboard/hooks/use-balance", () => ({
  useBalance: () => mockUseBalance(),
}))

vi.mock("@/shared/stores/wallet-store", () => ({
  useWalletStore: (selector: (state: { getActiveWallet: () => typeof mockWallet }) => unknown) =>
    selector({
      getActiveWallet: () => mockWallet,
    }),
}))

describe("SendForm", () => {
  beforeEach(() => {
    mockUseBalance.mockReset()
    mockUseBalance.mockReturnValue({ data: BigInt(5_000_000_000) })
  })

  it("re-syncs the recipient field when initialAddress changes", () => {
    const { rerender } = renderWithProviders(
      <SendForm
        initialAddress="address-one"
        onReview={() => {}}
        onOpenAddressBook={() => {}}
      />,
    )

    const addressInput = screen.getByPlaceholderText("Enter TON address")
    expect(addressInput).toHaveValue("address-one")

    rerender(
      <SendForm
        initialAddress="address-two"
        onReview={() => {}}
        onOpenAddressBook={() => {}}
      />,
    )

    expect(screen.getByPlaceholderText("Enter TON address")).toHaveValue(
      "address-two",
    )
  })

  it("keeps the review action disabled until balance data is loaded", () => {
    mockUseBalance.mockReturnValue({ data: undefined })

    renderWithProviders(
      <SendForm onReview={() => {}} onOpenAddressBook={() => {}} />,
    )

    expect(
      screen.getByRole("button", { name: "Review Transaction" }),
    ).toBeDisabled()
  })
})
