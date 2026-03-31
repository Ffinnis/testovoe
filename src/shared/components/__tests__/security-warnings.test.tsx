import { describe, it, expect, vi, afterEach } from "vitest"
import { screen, cleanup } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderWithProviders } from "@/shared/lib/__tests__/test-utils"
import {
  KnownAddressBadge,
  UnknownAddressWarning,
  SimilarAddressDialog,
  DustWarningBanner,
} from "../security-warnings"

const VALID_ADDRESS = "0QAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4-QO"
const VALID_ADDRESS_2 = "0QBvW8Z5huBkMJYdnfAEM5JqTNLZKz4onHqiCm7giM5xhYnP"
const KNOWN_LABEL = "Alice"

afterEach(() => {
  cleanup()
  while (document.body.firstChild) {
    document.body.removeChild(document.body.firstChild)
  }
})

describe("KnownAddressBadge", () => {
  it("renders label in the known address badge", () => {
    renderWithProviders(<KnownAddressBadge label={KNOWN_LABEL} />)
    expect(screen.getByText(/Sending to:.*Alice/)).toBeInTheDocument()
  })

  it("renders with green styling", () => {
    const { container } = renderWithProviders(
      <KnownAddressBadge label={KNOWN_LABEL} />,
    )
    const badge = container.firstElementChild!
    expect(badge.className).toContain("bg-green-50")
    expect(badge.className).toContain("text-green-700")
  })
})

describe("UnknownAddressWarning", () => {
  it("renders warning text for unknown addresses", () => {
    renderWithProviders(<UnknownAddressWarning />)
    expect(
      screen.getByText(/never sent to this address before/),
    ).toBeInTheDocument()
  })

  it("renders as an Alert with role=alert", () => {
    renderWithProviders(<UnknownAddressWarning />)
    expect(screen.getByRole("alert")).toBeInTheDocument()
  })

  it("renders with yellow warning styling", () => {
    renderWithProviders(<UnknownAddressWarning />)
    const alert = screen.getByRole("alert")
    expect(alert.className).toContain("border-yellow-200")
    expect(alert.className).toContain("bg-yellow-50")
  })
})

describe("SimilarAddressDialog", () => {
  it("renders when open is true", () => {
    renderWithProviders(
      <SimilarAddressDialog
        open={true}
        onOpenChange={() => {}}
        targetAddress={VALID_ADDRESS}
        similarAddress={VALID_ADDRESS_2}
        onDismiss={() => {}}
      />,
    )
    expect(
      screen.getByText("Address Similarity Warning"),
    ).toBeInTheDocument()
  })

  it("does not render when open is false", () => {
    renderWithProviders(
      <SimilarAddressDialog
        open={false}
        onOpenChange={() => {}}
        targetAddress={VALID_ADDRESS}
        similarAddress={VALID_ADDRESS_2}
        onDismiss={() => {}}
      />,
    )
    expect(
      screen.queryByText("Address Similarity Warning"),
    ).not.toBeInTheDocument()
  })

  it("displays warning message with label", () => {
    renderWithProviders(
      <SimilarAddressDialog
        open={true}
        onOpenChange={() => {}}
        targetAddress={VALID_ADDRESS}
        similarAddress={VALID_ADDRESS_2}
        similarLabel={KNOWN_LABEL}
        onDismiss={() => {}}
      />,
    )
    expect(
      screen.getByText(/looks similar to Alice but is NOT/),
    ).toBeInTheDocument()
  })

  it("displays warning message with truncated address as fallback", () => {
    renderWithProviders(
      <SimilarAddressDialog
        open={true}
        onOpenChange={() => {}}
        targetAddress={VALID_ADDRESS}
        similarAddress={VALID_ADDRESS_2}
        onDismiss={() => {}}
      />,
    )
    // Without label, should use truncated address as fallback
    expect(
      screen.getByText(/looks similar to .+ but is NOT/),
    ).toBeInTheDocument()
  })

  it("shows side-by-side address comparison", () => {
    renderWithProviders(
      <SimilarAddressDialog
        open={true}
        onOpenChange={() => {}}
        targetAddress={VALID_ADDRESS}
        similarAddress={VALID_ADDRESS_2}
        onDismiss={() => {}}
      />,
    )
    // Both addresses should have their chunks rendered in the comparison
    expect(screen.getByText("You are sending to:")).toBeInTheDocument()
    expect(screen.getByText("Similar known address:")).toBeInTheDocument()
  })

  it("highlights differing characters between addresses", () => {
    renderWithProviders(
      <SimilarAddressDialog
        open={true}
        onOpenChange={() => {}}
        targetAddress={VALID_ADDRESS}
        similarAddress={VALID_ADDRESS_2}
        onDismiss={() => {}}
      />,
    )
    // Characters that differ should have a highlight class (portal renders to document.body)
    const highlighted = document.querySelectorAll("[data-diff]")
    expect(highlighted.length).toBeGreaterThan(0)
  })

  it("calls onDismiss when dismiss button clicked", async () => {
    const handleDismiss = vi.fn()
    const user = userEvent.setup()

    renderWithProviders(
      <SimilarAddressDialog
        open={true}
        onOpenChange={() => {}}
        targetAddress={VALID_ADDRESS}
        similarAddress={VALID_ADDRESS_2}
        onDismiss={handleDismiss}
      />,
    )

    await user.click(screen.getByText("I Understand the Risk"))
    expect(handleDismiss).toHaveBeenCalled()
  })

  it("calls onOpenChange when dismissed", async () => {
    const handleOpenChange = vi.fn()
    const user = userEvent.setup()

    renderWithProviders(
      <SimilarAddressDialog
        open={true}
        onOpenChange={handleOpenChange}
        targetAddress={VALID_ADDRESS}
        similarAddress={VALID_ADDRESS_2}
        onDismiss={() => {}}
      />,
    )

    await user.click(screen.getByText("I Understand the Risk"))
    expect(handleOpenChange).toHaveBeenCalled()
    expect(handleOpenChange.mock.calls[0][0]).toBe(false)
  })

  it("uses AlertDialog (blocking)", () => {
    renderWithProviders(
      <SimilarAddressDialog
        open={true}
        onOpenChange={() => {}}
        targetAddress={VALID_ADDRESS}
        similarAddress={VALID_ADDRESS_2}
        onDismiss={() => {}}
      />,
    )
    expect(
      document.querySelector('[data-slot="alert-dialog-content"]'),
    ).toBeInTheDocument()
  })
})

describe("DustWarningBanner", () => {
  it("renders dust warning banner text", () => {
    renderWithProviders(<DustWarningBanner />)
    expect(
      screen.getByText(/micro-transactions detected/i),
    ).toBeInTheDocument()
  })

  it("renders as an Alert with role=alert", () => {
    renderWithProviders(<DustWarningBanner />)
    expect(screen.getByRole("alert")).toBeInTheDocument()
  })

  it("renders with yellow warning styling", () => {
    renderWithProviders(<DustWarningBanner />)
    const alert = screen.getByRole("alert")
    expect(alert.className).toContain("border-yellow-200")
    expect(alert.className).toContain("bg-yellow-50")
  })
})
