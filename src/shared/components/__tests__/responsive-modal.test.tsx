import { describe, it, expect, vi, afterEach } from "vitest"
import { render, screen, cleanup } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { ResponsiveModal } from "../responsive-modal"

const TEST_TITLE = "Test Modal Title"
const TEST_DESCRIPTION = "Test description"
const TEST_CONTENT = "Modal content here"

function setDesktop(isDesktop: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: isDesktop,
    media: "(min-width: 768px)",
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })
}

afterEach(() => {
  cleanup()
  // Clear portal remnants left by vaul/base-ui in document.body
  while (document.body.firstChild) {
    document.body.removeChild(document.body.firstChild)
  }
})

describe("ResponsiveModal", () => {
  it("renders Drawer on mobile", () => {
    setDesktop(false)

    render(
      <ResponsiveModal open={true} onOpenChange={() => {}} title={TEST_TITLE}>
        {TEST_CONTENT}
      </ResponsiveModal>,
    )

    expect(screen.getByText(TEST_TITLE)).toBeInTheDocument()
    expect(
      document.querySelector('[data-slot="drawer-title"]'),
    ).toBeInTheDocument()
    expect(
      document.querySelector('[data-slot="dialog-title"]'),
    ).not.toBeInTheDocument()
  })

  it("renders Dialog on desktop", () => {
    setDesktop(true)

    render(
      <ResponsiveModal open={true} onOpenChange={() => {}} title={TEST_TITLE}>
        {TEST_CONTENT}
      </ResponsiveModal>,
    )

    expect(screen.getByText(TEST_TITLE)).toBeInTheDocument()
    expect(
      document.querySelector('[data-slot="dialog-title"]'),
    ).toBeInTheDocument()
    expect(
      document.querySelector('[data-slot="drawer-title"]'),
    ).not.toBeInTheDocument()
  })

  it("renders title and children when open", () => {
    setDesktop(true)

    render(
      <ResponsiveModal open={true} onOpenChange={() => {}} title={TEST_TITLE}>
        {TEST_CONTENT}
      </ResponsiveModal>,
    )

    expect(screen.getByText(TEST_TITLE)).toBeInTheDocument()
    expect(screen.getByText(TEST_CONTENT)).toBeInTheDocument()
  })

  it("renders description when provided", () => {
    setDesktop(true)

    render(
      <ResponsiveModal
        open={true}
        onOpenChange={() => {}}
        title={TEST_TITLE}
        description={TEST_DESCRIPTION}
      >
        {TEST_CONTENT}
      </ResponsiveModal>,
    )

    expect(screen.getByText(TEST_DESCRIPTION)).toBeInTheDocument()
  })

  it("does not render description when omitted", () => {
    setDesktop(true)

    render(
      <ResponsiveModal open={true} onOpenChange={() => {}} title={TEST_TITLE}>
        {TEST_CONTENT}
      </ResponsiveModal>,
    )

    expect(screen.queryByText(TEST_DESCRIPTION)).not.toBeInTheDocument()
  })

  it("calls onOpenChange when close button clicked", async () => {
    setDesktop(true)
    const handleChange = vi.fn()
    const user = userEvent.setup()

    render(
      <ResponsiveModal open={true} onOpenChange={handleChange} title={TEST_TITLE}>
        {TEST_CONTENT}
      </ResponsiveModal>,
    )

    const closeButton = screen.getByRole("button", { name: /close/i })
    await user.click(closeButton)

    expect(handleChange).toHaveBeenCalled()
    expect(handleChange.mock.calls[0][0]).toBe(false)
  })

  it("does not render content when open is false", () => {
    setDesktop(true)

    render(
      <ResponsiveModal open={false} onOpenChange={() => {}} title={TEST_TITLE}>
        {TEST_CONTENT}
      </ResponsiveModal>,
    )

    expect(screen.queryByText(TEST_TITLE)).not.toBeInTheDocument()
  })
})
