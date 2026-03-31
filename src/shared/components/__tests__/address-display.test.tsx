import { describe, it, expect, vi, afterEach } from "vitest"
import { render, screen, cleanup, fireEvent, act } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Identicon, AddressDisplay } from "../address-display"
import {
  getIdenticonColor,
  getAddressChunks,
  truncateAddress,
} from "@/shared/lib/ton/address-utils"

const VALID_ADDRESS = "0QAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4-QO"
const VALID_ADDRESS_2 = "0QBvW8Z5huBkMJYdnfAEM5JqTNLZKz4onHqiCm7giM5xhYnP"

afterEach(() => {
  cleanup()
  while (document.body.firstChild) {
    document.body.removeChild(document.body.firstChild)
  }
})

describe("Identicon", () => {
  it("renders an SVG element", () => {
    const { container } = render(<Identicon address={VALID_ADDRESS} />)
    expect(container.querySelector("svg")).toBeInTheDocument()
  })

  it("renders a 4x4 grid of rectangles", () => {
    const { container } = render(<Identicon address={VALID_ADDRESS} />)
    const rects = container.querySelectorAll("rect")
    expect(rects).toHaveLength(16)
  })

  it("uses address-derived color for filled cells", () => {
    const { container } = render(<Identicon address={VALID_ADDRESS} />)
    const expectedColor = getIdenticonColor(VALID_ADDRESS)
    const rects = container.querySelectorAll("rect")
    const filledRects = Array.from(rects).filter(
      (r) => r.getAttribute("fill") === expectedColor,
    )
    expect(filledRects.length).toBeGreaterThan(0)
  })

  it("produces different SVGs for different addresses", () => {
    const { container: c1 } = render(<Identicon address={VALID_ADDRESS} />)
    const svg1 = c1.querySelector("svg")!.innerHTML

    cleanup()
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild)
    }

    const { container: c2 } = render(<Identicon address={VALID_ADDRESS_2} />)
    const svg2 = c2.querySelector("svg")!.innerHTML

    expect(svg1).not.toBe(svg2)
  })

  it("respects size prop", () => {
    const { container } = render(
      <Identicon address={VALID_ADDRESS} size={48} />,
    )
    const svg = container.querySelector("svg")!
    expect(svg.getAttribute("width")).toBe("48")
    expect(svg.getAttribute("height")).toBe("48")
  })

  it("defaults to size 32 when omitted", () => {
    const { container } = render(<Identicon address={VALID_ADDRESS} />)
    const svg = container.querySelector("svg")!
    expect(svg.getAttribute("width")).toBe("32")
    expect(svg.getAttribute("height")).toBe("32")
  })
})

describe("AddressDisplay", () => {
  describe("full mode", () => {
    it("renders all characters of the address", () => {
      const { container } = render(
        <AddressDisplay address={VALID_ADDRESS} mode="full" />,
      )
      const spans = container.querySelectorAll("span[style]")
      const text = Array.from(spans)
        .map((s) => s.textContent)
        .join("")
      expect(text).toBe(VALID_ADDRESS)
    })

    it("renders color-chunked spans with monospace font", () => {
      const { container } = render(
        <AddressDisplay address={VALID_ADDRESS} mode="full" />,
      )
      const chunks = getAddressChunks(VALID_ADDRESS)
      const spans = container.querySelectorAll("span[style]")
      expect(spans.length).toBe(chunks.length)

      const button = container.querySelector("button")!
      expect(button.className).toContain("font-mono")
    })

    it("copies address to clipboard on click", async () => {
      const user = userEvent.setup()
      const writeText = vi.spyOn(navigator.clipboard, "writeText")

      render(<AddressDisplay address={VALID_ADDRESS} mode="full" />)

      const button = screen.getByRole("button")
      await user.click(button)

      expect(writeText).toHaveBeenCalledWith(VALID_ADDRESS)
      writeText.mockRestore()
    })

    it("shows Copied! feedback after clicking", async () => {
      const user = userEvent.setup()

      render(<AddressDisplay address={VALID_ADDRESS} mode="full" />)

      await user.click(screen.getByRole("button"))

      expect(screen.getByText("Copied!")).toBeInTheDocument()
    })
  })

  describe("truncated mode (default)", () => {
    it("renders truncated address by default", () => {
      render(<AddressDisplay address={VALID_ADDRESS} />)
      const truncated = truncateAddress(VALID_ADDRESS)
      expect(screen.getByText(truncated)).toBeInTheDocument()
    })

    it("copies full address after expanding", async () => {
      const writeText = vi.spyOn(navigator.clipboard, "writeText")

      render(<AddressDisplay address={VALID_ADDRESS} />)

      // First click expands
      fireEvent.click(screen.getByRole("button"))
      // Second click copies
      fireEvent.click(screen.getByRole("button"))

      expect(writeText).toHaveBeenCalledWith(VALID_ADDRESS)
      writeText.mockRestore()
    })

    it("has accessible full address via aria-label", () => {
      render(<AddressDisplay address={VALID_ADDRESS} />)
      const button = screen.getByRole("button")
      expect(button.getAttribute("aria-label")).toContain(VALID_ADDRESS)
    })

    it("reveals full address on first tap, copies on second tap", async () => {
      const user = userEvent.setup()
      const writeText = vi.spyOn(navigator.clipboard, "writeText")

      const { container } = render(<AddressDisplay address={VALID_ADDRESS} />)

      const button = screen.getByRole("button")

      // First click — expand to show full address
      await user.click(button)
      expect(writeText).not.toHaveBeenCalled()

      // Full address chunks should now be visible
      const spans = container.querySelectorAll("span[style]")
      const text = Array.from(spans)
        .map((s) => s.textContent)
        .join("")
      expect(text).toBe(VALID_ADDRESS)

      // Second click — copy
      await user.click(screen.getByRole("button"))
      expect(writeText).toHaveBeenCalledWith(VALID_ADDRESS)

      writeText.mockRestore()
    })

    it("collapses back to truncated after copy feedback resets", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })

      render(<AddressDisplay address={VALID_ADDRESS} />)

      // First click — expand
      fireEvent.click(screen.getByRole("button"))

      // Second click — copy (async, need to flush microtasks)
      await act(async () => {
        fireEvent.click(screen.getByRole("button"))
      })

      expect(screen.getByText("Copied!")).toBeInTheDocument()

      // Wait for the copied feedback to reset (2s)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2100)
      })

      // Should be back to truncated
      const truncated = truncateAddress(VALID_ADDRESS)
      expect(screen.getByText(truncated)).toBeInTheDocument()

      vi.useRealTimers()
    })
  })

  it("applies custom className", () => {
    const { container } = render(
      <AddressDisplay
        address={VALID_ADDRESS}
        mode="full"
        className="custom-class"
      />,
    )
    const button = container.querySelector("button")!
    expect(button.className).toContain("custom-class")
  })
})
