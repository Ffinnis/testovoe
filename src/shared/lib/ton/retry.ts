import { isTonRateLimitError } from "./errors"

const MAX_RETRIES = 3
const BASE_DELAY_MS = 1_000

function jitteredDelay(attempt: number): number {
  const base = BASE_DELAY_MS * 2 ** attempt
  return base + Math.random() * base * 0.5
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = MAX_RETRIES,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn()
    } catch (error) {
      if (!isTonRateLimitError(error) || attempt >= maxRetries) {
        throw error
      }
      await new Promise((r) => setTimeout(r, jitteredDelay(attempt)))
    }
  }
}
