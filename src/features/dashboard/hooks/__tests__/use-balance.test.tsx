import { describe, it, expect, vi, beforeEach } from "vitest"
import { renderHook, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type { ReactNode } from "react"

const mockFetchBalance = vi.fn()

vi.mock("@/shared/lib/ton/balance", () => ({
  fetchBalance: (...args: unknown[]) => mockFetchBalance(...args),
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

const { useBalance } = await import("../use-balance")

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

describe("useBalance", () => {
  it("fetches balance for active wallet", async () => {
    mockFetchBalance.mockResolvedValueOnce(BigInt("5000000000"))

    const { result } = renderHook(() => useBalance(), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBe(BigInt("5000000000"))
    expect(mockFetchBalance).toHaveBeenCalledWith("test-address-123")
  })

  it("uses correct query key with address", async () => {
    mockFetchBalance.mockResolvedValueOnce(BigInt(0))

    const { result } = renderHook(() => useBalance(), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(mockFetchBalance).toHaveBeenCalledWith("test-address-123")
  })
})
