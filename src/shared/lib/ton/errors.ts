const RATE_LIMIT_MESSAGE =
  "TON Center is rate limiting requests. Please wait a moment and try again."

const GENERIC_TON_MESSAGE =
  "Unable to reach TON Center. Please try again."

type TonHttpErrorLike = {
  response?: {
    status?: number
    data?: unknown
  }
  message?: string
}

function isTonHttpErrorLike(error: unknown): error is TonHttpErrorLike {
  return typeof error === "object" && error !== null
}

export function isTonRateLimitError(error: unknown): boolean {
  if (!isTonHttpErrorLike(error)) return false

  const status = error.response?.status
  if (status === 429) return true

  const message = error.message?.toLowerCase() ?? ""
  if (message.includes("too many requests")) return true

  const responseText =
    typeof error.response?.data === "string"
      ? error.response.data.toLowerCase()
      : JSON.stringify(error.response?.data ?? "").toLowerCase()

  return responseText.includes("too many requests")
}

export function getTonErrorMessage(error: unknown): string {
  if (isTonRateLimitError(error)) return RATE_LIMIT_MESSAGE
  if (error instanceof Error && error.message.trim()) return error.message
  if (typeof error === "string" && error.trim()) return error
  return GENERIC_TON_MESSAGE
}

export function normalizeTonError(error: unknown): Error {
  return new Error(getTonErrorMessage(error))
}

