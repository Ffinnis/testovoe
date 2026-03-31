import { describe, it, expect, vi, beforeEach } from "vitest"
import { Address } from "@ton/core"

const mockGetBalance = vi.fn()
const mockGetTransactions = vi.fn()

vi.mock("@/shared/lib/ton/client", () => ({
  getTonClient: () => ({
    getBalance: mockGetBalance,
    getTransactions: mockGetTransactions,
  }),
}))

// Import after mock setup
const { fetchBalance, fetchTransactions } = await import("../balance")

// Use raw address format (no checksum validation needed)
const TEST_RAW = "0:1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
// Convert to user-friendly for tests that need it
const TEST_ADDRESS = Address.parseRaw(TEST_RAW).toString({ testOnly: true, bounceable: false })

beforeEach(() => {
  vi.clearAllMocks()
})

describe("fetchBalance", () => {
  it("returns balance for a valid address", async () => {
    mockGetBalance.mockResolvedValueOnce(BigInt("5000000000"))

    const result = await fetchBalance(TEST_ADDRESS)
    expect(result).toBe(BigInt("5000000000"))
    expect(mockGetBalance).toHaveBeenCalledOnce()
  })

  it("passes Address object to client", async () => {
    mockGetBalance.mockResolvedValueOnce(BigInt(0))

    await fetchBalance(TEST_ADDRESS)

    const arg = mockGetBalance.mock.calls[0][0]
    expect(arg).toBeDefined()
    expect(typeof arg.toRawString).toBe("function")
  })
})

describe("fetchTransactions", () => {
  it("fetches transactions with default limit", async () => {
    mockGetTransactions.mockResolvedValueOnce([])

    const result = await fetchTransactions(TEST_ADDRESS)
    expect(result).toEqual([])
    expect(mockGetTransactions).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ limit: 20 }),
    )
  })

  it("respects custom limit", async () => {
    mockGetTransactions.mockResolvedValueOnce([])

    await fetchTransactions(TEST_ADDRESS, 50)
    expect(mockGetTransactions).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ limit: 50 }),
    )
  })
})
