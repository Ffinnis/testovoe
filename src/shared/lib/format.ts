import { fromNano } from "@ton/core"

export function formatTon(nanotons: bigint, decimals: number = 4): string {
  const raw = fromNano(nanotons)
  const dotIndex = raw.indexOf(".")

  if (dotIndex === -1) return raw

  let intPart = raw.slice(0, dotIndex)
  const fracPart = raw.slice(dotIndex + 1)

  // Round to requested decimal places
  const { digits, carry } = roundFraction(fracPart, decimals)

  if (carry) {
    intPart = incrementDecimalString(intPart)
  }

  if (digits === "" || digits === "0".repeat(digits.length)) {
    return intPart
  }

  // Trim trailing zeros
  const trimmed = digits.replace(/0+$/, "")
  return trimmed ? `${intPart}.${trimmed}` : intPart
}

function roundFraction(
  frac: string,
  decimals: number,
): { digits: string; carry: number } {
  if (frac.length <= decimals) return { digits: frac, carry: 0 }

  const truncated = frac.slice(0, decimals)
  const nextDigit = parseInt(frac[decimals], 10)

  if (nextDigit < 5) return { digits: truncated, carry: 0 }

  // Round up
  const chars = truncated.split("").map(Number)
  let carry = 1
  for (let i = chars.length - 1; i >= 0 && carry; i--) {
    chars[i] += carry
    carry = Math.floor(chars[i] / 10)
    chars[i] %= 10
  }

  return { digits: chars.join(""), carry }
}

function incrementDecimalString(s: string): string {
  const chars = s.split("")
  let carry = 1
  for (let i = chars.length - 1; i >= 0 && carry; i--) {
    const d = Number(chars[i]) + carry
    carry = Math.floor(d / 10)
    chars[i] = String(d % 10)
  }
  if (carry) chars.unshift("1")
  return chars.join("")
}

export function formatRelativeTime(unixSeconds: number): string {
  const now = Math.floor(Date.now() / 1000)
  const diff = now - unixSeconds

  if (diff < 60) return "just now"
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`

  const date = new Date(unixSeconds * 1000)
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}
