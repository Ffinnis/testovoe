import { describe, expect, it } from "vitest"
import {
  getTonErrorMessage,
  isTonRateLimitError,
  normalizeTonError,
} from "../errors"

describe("TON error helpers", () => {
  it("detects 429 rate limit errors", () => {
    expect(
      isTonRateLimitError({
        response: { status: 429, data: { error: "Too Many Requests" } },
      }),
    ).toBe(true)
  })

  it("maps rate limit errors to a friendly message", () => {
    const error = {
      response: { status: 429, data: { error: "Too Many Requests" } },
    }

    expect(getTonErrorMessage(error)).toBe(
      "TON Center is rate limiting requests. Please wait a moment and try again.",
    )
    expect(normalizeTonError(error).message).toBe(
      "TON Center is rate limiting requests. Please wait a moment and try again.",
    )
  })

  it("preserves ordinary error messages", () => {
    const error = new Error("Something else failed")

    expect(getTonErrorMessage(error)).toBe("Something else failed")
    expect(normalizeTonError(error).message).toBe("Something else failed")
  })
})

