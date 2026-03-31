import { Address } from "@ton/core"

export function isValidAddress(address: string): boolean {
  try {
    Address.parse(address)
    return true
  } catch {
    return false
  }
}

export function normalizeAddress(address: string): string {
  const parsed = Address.parse(address)
  return parsed.toRawString()
}

export function truncateAddress(address: string, chars: number = 6): string {
  if (address.length <= chars * 2 + 3) return address
  return `${address.slice(0, chars)}...${address.slice(-chars)}`
}

export interface AddressChunk {
  text: string
  color: string
}

export function getAddressChunks(address: string): AddressChunk[] {
  const hash = simpleHash(address)
  const chunks: AddressChunk[] = []

  for (let i = 0; i < address.length; i += 4) {
    const text = address.slice(i, i + 4)
    const hue = ((hash + i * 37) % 360 + 360) % 360
    chunks.push({ text, color: `hsl(${hue}, 65%, 45%)` })
  }

  return chunks
}

export function getIdenticonGrid(address: string): boolean[][] {
  const hash = simpleHash(address)
  const grid: boolean[][] = []

  for (let row = 0; row < 4; row++) {
    const r: boolean[] = []
    for (let col = 0; col < 2; col++) {
      const bit = (hash >> (row * 2 + col)) & 1
      r.push(bit === 1)
    }
    // Mirror horizontally
    r.push(r[1], r[0])
    grid.push(r)
  }

  return grid
}

export function getIdenticonColor(address: string): string {
  const hue = simpleHash(address) % 360
  return `hsl(${hue}, 60%, 50%)`
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0),
  )

  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
      }
    }
  }

  return dp[m][n]
}

export type SimilarityLevel = "high" | "medium" | "none"

export function addressSimilarity(a: string, b: string): SimilarityLevel {
  if (a === b) return "none" // Exact match is not a similarity warning

  const prefixLen = 6
  const suffixLen = 6

  const prefixMatch = a.slice(0, prefixLen) === b.slice(0, prefixLen)
  const suffixMatch = a.slice(-suffixLen) === b.slice(-suffixLen)

  if (prefixMatch && suffixMatch) return "high"
  if (levenshteinDistance(a, b) <= 3) return "medium"

  return "none"
}

export interface AddressCheckResult {
  isKnown: boolean
  label?: string
  similarity?: {
    level: SimilarityLevel
    matchedAddress: string
    matchedLabel?: string
  }
}

function tryNormalize(address: string): string {
  try {
    return Address.parse(address).toRawString()
  } catch {
    return address
  }
}

const SIMILARITY_RANK: Record<SimilarityLevel, number> = {
  none: 0,
  medium: 1,
  high: 2,
}

export function checkAddressAgainstKnown(
  address: string,
  addressBook: { address: string; label: string }[],
  recentAddresses: string[],
): AddressCheckResult {
  const normalizedInput = tryNormalize(address)

  // Check exact match in address book (normalized)
  const bookEntry = addressBook.find(
    (entry) => tryNormalize(entry.address) === normalizedInput,
  )
  if (bookEntry) {
    return { isKnown: true, label: bookEntry.label }
  }

  // Check exact match in recent addresses (normalized)
  if (recentAddresses.some((r) => tryNormalize(r) === normalizedInput)) {
    return { isKnown: true }
  }

  // Scan all candidates for the strongest similarity match
  let best: {
    level: SimilarityLevel
    matchedAddress: string
    matchedLabel?: string
  } | null = null

  for (const entry of addressBook) {
    const normalizedEntry = tryNormalize(entry.address)
    const level = addressSimilarity(normalizedInput, normalizedEntry)
    if (level !== "none" && (!best || SIMILARITY_RANK[level] > SIMILARITY_RANK[best.level])) {
      best = { level, matchedAddress: entry.address, matchedLabel: entry.label }
      if (level === "high") break // Can't get higher
    }
  }

  if (!best || best.level !== "high") {
    for (const recent of recentAddresses) {
      const normalizedRecent = tryNormalize(recent)
      const level = addressSimilarity(normalizedInput, normalizedRecent)
      if (level !== "none" && (!best || SIMILARITY_RANK[level] > SIMILARITY_RANK[best.level])) {
        best = { level, matchedAddress: recent }
        if (level === "high") break
      }
    }
  }

  if (best) {
    return { isKnown: false, similarity: best }
  }

  return { isKnown: false }
}

function simpleHash(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0
  }
  return Math.abs(hash)
}
