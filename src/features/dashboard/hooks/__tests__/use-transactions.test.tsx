import { describe, it, expect, vi, beforeEach } from "vitest"
import { renderHook, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type { ReactNode } from "react"

const mockFetchTransactions = vi.fn()

vi.mock("@/shared/lib/ton/balance", () => ({
  fetchTransactions: (...args: unknown[]) => mockFetchTransactions(...args),
}))

vi.mock("@/shared/lib/ton/transactions", () => ({
  parseTransactions: vi.fn((txs: unknown[]) =>
    txs.map(() => ({
      hash: "abc",
      lt: "123",
      timestamp: 1711900000,
      direction: "in" as const,
      amount: BigInt("1000000000"),
      counterparty: "counter-address",
      fee: BigInt(1_000_000),
      isDust: false,
    })),
  ),
}))

vi.mock("@/shared/stores/wallet-store", () => ({
  useWalletStore: vi.fn((selector: (s: unknown) => unknown) =>
    selector({
      wallets: [{ id: "w1", address: "test-address-123" }],
      activeWalletId: "w1",
      getActiveWallet: () => ({ id: "w1", address: "test-address-123" }),
    }),
  ),
}))

const { useTransactions } = await import("../use-transactions")

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("useTransactions", () => {
  it("fetches and parses transactions for active wallet", async () => {
    mockFetchTransactions.mockResolvedValueOnce([{ fake: "tx" }])

    const { result } = renderHook(() => useTransactions(), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toHaveLength(1)
    expect(result.current.data![0].direction).toBe("in")
    expect(mockFetchTransactions).toHaveBeenCalledWith("test-address-123", 20)
  })
})
