import { beforeEach, describe, expect, it, vi } from "vitest"
import { screen } from "@testing-library/react"
import { renderWithProviders } from "@/shared/lib/__tests__/test-utils"
import type { ParsedTransaction } from "@/shared/lib/ton/transactions"
import { SendResult, type SendSubmission } from "../send-result"

const mockUseTransactions = vi.fn()
const invalidateQueries = vi.fn()

vi.mock("@/features/dashboard/hooks/use-transactions", () => ({
  useTransactions: () => mockUseTransactions(),
}))

vi.mock("@tanstack/react-query", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-query")>(
    "@tanstack/react-query",
  )

  return {
    ...actual,
    useQueryClient: () => ({
      invalidateQueries,
    }),
  }
})

describe("SendResult", () => {
  const submission: SendSubmission = {
    address: "recipient-address",
    amount: BigInt(2_500_000_000),
    comment: "rent",
    submittedAt: 1_710_000_000_000,
  }

  beforeEach(() => {
    mockUseTransactions.mockReset()
    invalidateQueries.mockReset()
    mockUseTransactions.mockReturnValue({ data: undefined })
  })

  it("does not report success when the first history fetch only loads older transactions", () => {
    const { rerender } = renderWithProviders(
      <SendResult error={null} submission={submission} onRetry={() => {}} onDone={() => {}} isRetrying={false} />,
    )

    expect(screen.getByText("Submitting...")).toBeInTheDocument()

    const olderTransaction: ParsedTransaction = {
      hash: "old",
      lt: "1",
      timestamp: Math.floor(submission.submittedAt / 1000) - 120,
      direction: "out",
      amount: submission.amount,
      counterparty: submission.address,
      comment: submission.comment,
      fee: BigInt(10_000_000),
      isDust: false,
    }

    mockUseTransactions.mockReturnValue({ data: [olderTransaction] })
    rerender(
      <SendResult error={null} submission={submission} onRetry={() => {}} onDone={() => {}} isRetrying={false} />,
    )

    expect(screen.getByText("Submitting...")).toBeInTheDocument()
    expect(screen.queryByText("Transaction Sent")).not.toBeInTheDocument()
  })

  it("reports success once a matching outgoing transaction appears", () => {
    const { rerender } = renderWithProviders(
      <SendResult error={null} submission={submission} onRetry={() => {}} onDone={() => {}} isRetrying={false} />,
    )

    const confirmedTransaction: ParsedTransaction = {
      hash: "new",
      lt: "2",
      timestamp: Math.floor(submission.submittedAt / 1000) + 5,
      direction: "out",
      amount: submission.amount,
      counterparty: submission.address,
      comment: submission.comment,
      fee: BigInt(10_000_000),
      isDust: false,
    }

    mockUseTransactions.mockReturnValue({ data: [confirmedTransaction] })
    rerender(
      <SendResult error={null} submission={submission} onRetry={() => {}} onDone={() => {}} isRetrying={false} />,
    )

    expect(screen.getByText("Transaction Sent")).toBeInTheDocument()
  })
})
