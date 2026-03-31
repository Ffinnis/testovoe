import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { formatTon, formatRelativeTime } from "../format"

describe("formatTon", () => {
  it("formats zero", () => {
    expect(formatTon(BigInt(0))).toBe("0")
  })

  it("formats whole numbers without trailing zeros", () => {
    expect(formatTon(BigInt("1000000000"))).toBe("1")
    expect(formatTon(BigInt("10000000000"))).toBe("10")
  })

  it("formats fractional amounts to 4 decimals", () => {
    expect(formatTon(BigInt("1234567890"))).toBe("1.2346")
  })

  it("formats small amounts preserving significant digits", () => {
    expect(formatTon(BigInt(100_000))).toBe("0.0001")
  })

  it("trims trailing zeros from fractional part", () => {
    expect(formatTon(BigInt("1500000000"))).toBe("1.5")
    expect(formatTon(BigInt("1100000000"))).toBe("1.1")
  })

  it("handles very large amounts", () => {
    expect(formatTon(BigInt("999999000000000"))).toBe("999999")
  })

  it("respects custom decimals parameter", () => {
    expect(formatTon(BigInt("1234567890"), 2)).toBe("1.23")
    expect(formatTon(BigInt("1234567890"), 9)).toBe("1.23456789")
  })

  it("handles carry from fractional rounding into integer part", () => {
    // 0.999999999 TON → rounds to 1
    expect(formatTon(BigInt("999999999"))).toBe("1")
    // 1.99996 TON → rounds to 2
    expect(formatTon(BigInt("1999960000"))).toBe("2")
    // 9.99999 TON → rounds to 10
    expect(formatTon(BigInt("9999990000"))).toBe("10")
  })
})

describe("formatRelativeTime", () => {
  let now: number

  beforeEach(() => {
    now = Math.floor(Date.now() / 1000)
    vi.useFakeTimers()
    vi.setSystemTime(now * 1000)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("shows 'just now' for recent timestamps", () => {
    expect(formatRelativeTime(now - 5)).toBe("just now")
    expect(formatRelativeTime(now - 59)).toBe("just now")
  })

  it("shows minutes ago", () => {
    expect(formatRelativeTime(now - 60)).toBe("1m ago")
    expect(formatRelativeTime(now - 120)).toBe("2m ago")
    expect(formatRelativeTime(now - 3540)).toBe("59m ago")
  })

  it("shows hours ago", () => {
    expect(formatRelativeTime(now - 3600)).toBe("1h ago")
    expect(formatRelativeTime(now - 7200)).toBe("2h ago")
  })

  it("shows days ago", () => {
    expect(formatRelativeTime(now - 86400)).toBe("1d ago")
    expect(formatRelativeTime(now - 172800)).toBe("2d ago")
  })

  it("shows date for old timestamps (>7 days)", () => {
    const oldTimestamp = now - 86400 * 10
    const result = formatRelativeTime(oldTimestamp)
    expect(result).toMatch(/\w{3} \d{1,2}/)
  })
})
