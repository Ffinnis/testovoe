import { describe, it, expect } from "vitest"
import {
  isValidAddress,
  normalizeAddress,
  truncateAddress,
  getAddressChunks,
  getIdenticonGrid,
  addressSimilarity,
  levenshteinDistance,
  checkAddressAgainstKnown,
} from "../address-utils"

// Valid TON testnet address (EQ prefix = non-bounceable testnet)
const VALID_ADDRESS =
  "0QAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4-QO"
const VALID_ADDRESS_2 =
  "0QBvW8Z5huBkMJYdnfAEM5JqTNLZKz4onHqiCm7giM5xhYnP"
const INVALID_ADDRESS = "not-a-valid-address"
const INVALID_ADDRESS_SHORT = "EQAb"

describe("address-utils", () => {
  describe("isValidAddress", () => {
    it("accepts a valid TON user-friendly address", () => {
      expect(isValidAddress(VALID_ADDRESS)).toBe(true)
    })

    it("rejects invalid strings", () => {
      expect(isValidAddress(INVALID_ADDRESS)).toBe(false)
      expect(isValidAddress(INVALID_ADDRESS_SHORT)).toBe(false)
      expect(isValidAddress("")).toBe(false)
    })
  })

  describe("normalizeAddress", () => {
    it("returns raw address string for valid address", () => {
      const raw = normalizeAddress(VALID_ADDRESS)
      expect(raw).toMatch(/^0:/) // workchain:hex format
    })
  })

  describe("truncateAddress", () => {
    it("truncates address with default length", () => {
      const truncated = truncateAddress(VALID_ADDRESS)
      expect(truncated).toContain("...")
      expect(truncated.length).toBeLessThan(VALID_ADDRESS.length)
    })

    it("truncates with custom length", () => {
      const truncated = truncateAddress(VALID_ADDRESS, 8)
      const parts = truncated.split("...")
      expect(parts[0]).toHaveLength(8)
      expect(parts[1]).toHaveLength(8)
    })
  })

  describe("getAddressChunks", () => {
    it("returns 4-character groups with colors", () => {
      const chunks = getAddressChunks(VALID_ADDRESS)
      expect(chunks.length).toBeGreaterThan(0)
      chunks.forEach((chunk) => {
        expect(chunk.text.length).toBeLessThanOrEqual(4)
        expect(chunk.color).toMatch(/^hsl\(/)
      })
    })
  })

  describe("getIdenticonGrid", () => {
    it("returns a 4x4 boolean grid", () => {
      const grid = getIdenticonGrid(VALID_ADDRESS)
      expect(grid).toHaveLength(4)
      grid.forEach((row) => {
        expect(row).toHaveLength(4)
        row.forEach((cell) => expect(typeof cell).toBe("boolean"))
      })
    })

    it("is horizontally mirrored", () => {
      const grid = getIdenticonGrid(VALID_ADDRESS)
      for (let r = 0; r < 4; r++) {
        expect(grid[r][0]).toBe(grid[r][3])
        expect(grid[r][1]).toBe(grid[r][2])
      }
    })

    it("produces different grids for different addresses", () => {
      const grid1 = getIdenticonGrid(VALID_ADDRESS)
      const grid2 = getIdenticonGrid(VALID_ADDRESS_2)
      const flat1 = grid1.flat().join(",")
      const flat2 = grid2.flat().join(",")
      expect(flat1).not.toBe(flat2)
    })
  })

  describe("levenshteinDistance", () => {
    it("returns 0 for identical strings", () => {
      expect(levenshteinDistance("abc", "abc")).toBe(0)
    })

    it("returns correct distance for known pairs", () => {
      expect(levenshteinDistance("kitten", "sitting")).toBe(3)
      expect(levenshteinDistance("", "abc")).toBe(3)
      expect(levenshteinDistance("abc", "")).toBe(3)
    })
  })

  describe("addressSimilarity", () => {
    it('returns "none" for completely different addresses', () => {
      expect(addressSimilarity(VALID_ADDRESS, VALID_ADDRESS_2)).toBe("none")
    })

    it('returns "high" when prefix and suffix match but middle differs', () => {
      // Construct a fake similar address by keeping first 6 + last 6 same
      const prefix = VALID_ADDRESS.slice(0, 6)
      const suffix = VALID_ADDRESS.slice(-6)
      const middle = "X".repeat(VALID_ADDRESS.length - 12)
      const fakeAddress = prefix + middle + suffix
      expect(addressSimilarity(VALID_ADDRESS, fakeAddress)).toBe("high")
    })
  })

  describe("checkAddressAgainstKnown", () => {
    const addressBook = [
      { address: VALID_ADDRESS, label: "Alice" },
    ]
    const recentAddresses = [VALID_ADDRESS_2]

    it("returns exact match for known address", () => {
      const result = checkAddressAgainstKnown(
        VALID_ADDRESS,
        addressBook,
        recentAddresses,
      )
      expect(result.isKnown).toBe(true)
      expect(result.label).toBe("Alice")
    })

    it("returns not known for new address", () => {
      const newAddress =
        "0QDK4iYFc2kE0tS96ANghcMVDsx2iKeznlNMnGFBg6_VE-QN"
      const result = checkAddressAgainstKnown(
        newAddress,
        addressBook,
        recentAddresses,
      )
      expect(result.isKnown).toBe(false)
      expect(result.label).toBeUndefined()
    })

    it("P1: recognizes known address in different encoding", () => {
      // normalizeAddress converts both to raw 0:hex — same account,
      // different user-friendly encoding should still match
      const raw = normalizeAddress(VALID_ADDRESS)
      const bookWithRaw = [{ address: raw, label: "Alice (raw)" }]
      const result = checkAddressAgainstKnown(
        VALID_ADDRESS,
        bookWithRaw,
        [],
      )
      expect(result.isKnown).toBe(true)
      expect(result.label).toBe("Alice (raw)")
    })

    it("P2: returns strongest similarity match, not first", () => {
      // Operate on normalized (raw) forms so similarity comparison
      // works after the normalization fix
      const rawTarget = normalizeAddress(VALID_ADDRESS)
      const prefix = rawTarget.slice(0, 6)
      const suffix = rawTarget.slice(-6)

      // High: same prefix+suffix, different middle
      const highSimilar = prefix + "f".repeat(rawTarget.length - 12) + suffix

      // Medium: levenshtein distance 2 from target
      const mediumSimilar =
        rawTarget.slice(0, 2) + "zz" + rawTarget.slice(4)

      const book = [
        { address: mediumSimilar, label: "Medium" },
        { address: highSimilar, label: "High" },
      ]

      // Input is user-friendly, book entries are raw — normalization
      // makes them comparable
      const result = checkAddressAgainstKnown(VALID_ADDRESS, book, [])
      expect(result.isKnown).toBe(false)
      expect(result.similarity?.level).toBe("high")
      expect(result.similarity?.matchedLabel).toBe("High")
    })

    it("P1: similarity check normalizes mixed encodings", () => {
      // Save a raw-format address in address book that is similar
      // (same prefix+suffix in raw form) to the input's normalized form
      const rawInput = normalizeAddress(VALID_ADDRESS) // "0:2cf5..."
      const prefix = rawInput.slice(0, 6)
      const suffix = rawInput.slice(-6)
      const spoofedRaw = prefix + "f".repeat(rawInput.length - 12) + suffix

      // Input is user-friendly, book entry is raw — similarity must
      // still be detected via normalization
      const book = [{ address: spoofedRaw, label: "Spoofed" }]
      const result = checkAddressAgainstKnown(VALID_ADDRESS, book, [])
      expect(result.isKnown).toBe(false)
      expect(result.similarity?.level).toBe("high")
      expect(result.similarity?.matchedLabel).toBe("Spoofed")
    })

    it("P1: similarity check normalizes recents with mixed encodings", () => {
      const rawInput = normalizeAddress(VALID_ADDRESS)
      const prefix = rawInput.slice(0, 6)
      const suffix = rawInput.slice(-6)
      const spoofedRaw = prefix + "a".repeat(rawInput.length - 12) + suffix

      const result = checkAddressAgainstKnown(VALID_ADDRESS, [], [spoofedRaw])
      expect(result.isKnown).toBe(false)
      expect(result.similarity?.level).toBe("high")
    })
  })
})
