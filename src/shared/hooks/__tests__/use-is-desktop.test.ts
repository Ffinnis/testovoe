import { describe, it, expect, vi } from "vitest"
import { renderHook, act } from "@testing-library/react"
import { useIsDesktop } from "../use-is-desktop"

function createMockMatchMedia(matches: boolean) {
  const listeners: Array<(e: { matches: boolean }) => void> = []

  const mql = {
    matches,
    media: "(min-width: 768px)",
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn((_, handler) => {
      listeners.push(handler)
    }),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }

  return {
    mql,
    matchMedia: vi.fn().mockReturnValue(mql),
    fireChange: (newMatches: boolean) => {
      mql.matches = newMatches
      for (const listener of listeners) {
        listener({ matches: newMatches })
      }
    },
  }
}

describe("useIsDesktop", () => {
  it("returns false by default (mobile-first)", () => {
    const { result } = renderHook(() => useIsDesktop())
    expect(result.current).toBe(false)
  })

  it("returns true when matchMedia matches (min-width: 768px)", () => {
    const { matchMedia } = createMockMatchMedia(true)
    window.matchMedia = matchMedia

    const { result } = renderHook(() => useIsDesktop())
    expect(result.current).toBe(true)
  })

  it("responds to media query change events", () => {
    const { matchMedia, fireChange } = createMockMatchMedia(false)
    window.matchMedia = matchMedia

    const { result } = renderHook(() => useIsDesktop())
    expect(result.current).toBe(false)

    act(() => {
      fireChange(true)
    })

    expect(result.current).toBe(true)
  })

  it("cleans up event listener on unmount", () => {
    const { matchMedia, mql } = createMockMatchMedia(false)
    window.matchMedia = matchMedia

    const { unmount } = renderHook(() => useIsDesktop())
    unmount()

    expect(mql.removeEventListener).toHaveBeenCalledWith(
      "change",
      expect.any(Function),
    )
  })
})
