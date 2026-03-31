import { describe, it, expect, vi } from "vitest"
import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderWithProviders } from "@/shared/lib/__tests__/test-utils"
import { PasswordSetup } from "../password-setup"

describe("PasswordSetup", () => {
  const defaultProps = {
    onSubmit: vi.fn(),
    submitLabel: "Create Wallet",
  }

  it("renders password and confirm inputs", () => {
    renderWithProviders(<PasswordSetup {...defaultProps} />)

    expect(
      screen.getByPlaceholderText("Password (min 6 characters)"),
    ).toBeInTheDocument()
    expect(
      screen.getByPlaceholderText("Confirm password"),
    ).toBeInTheDocument()
  })

  it("shows error when password is shorter than 6 characters", async () => {
    const user = userEvent.setup()
    renderWithProviders(<PasswordSetup {...defaultProps} />)

    await user.type(
      screen.getByPlaceholderText("Password (min 6 characters)"),
      "abc",
    )
    await user.type(screen.getByPlaceholderText("Confirm password"), "abc")
    await user.click(screen.getByRole("button", { name: "Create Wallet" }))

    expect(
      screen.getByText("Password must be at least 6 characters"),
    ).toBeInTheDocument()
    expect(defaultProps.onSubmit).not.toHaveBeenCalled()
  })

  it("shows error when passwords don't match", async () => {
    const user = userEvent.setup()
    renderWithProviders(<PasswordSetup {...defaultProps} />)

    await user.type(
      screen.getByPlaceholderText("Password (min 6 characters)"),
      "password123",
    )
    await user.type(
      screen.getByPlaceholderText("Confirm password"),
      "different123",
    )
    await user.click(screen.getByRole("button", { name: "Create Wallet" }))

    expect(
      screen.getByText("Passwords do not match"),
    ).toBeInTheDocument()
    expect(defaultProps.onSubmit).not.toHaveBeenCalled()
  })

  it("calls onSubmit with password when valid", async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(
      <PasswordSetup {...defaultProps} onSubmit={onSubmit} />,
    )

    await user.type(
      screen.getByPlaceholderText("Password (min 6 characters)"),
      "securepass",
    )
    await user.type(
      screen.getByPlaceholderText("Confirm password"),
      "securepass",
    )
    await user.click(screen.getByRole("button", { name: "Create Wallet" }))

    expect(onSubmit).toHaveBeenCalledWith("securepass")
  })

  it("shows custom submit label", () => {
    renderWithProviders(
      <PasswordSetup {...defaultProps} submitLabel="Import Wallet" />,
    )

    expect(
      screen.getByRole("button", { name: "Import Wallet" }),
    ).toBeInTheDocument()
  })

  it("disables submit button while loading", () => {
    renderWithProviders(
      <PasswordSetup {...defaultProps} isLoading={true} />,
    )

    expect(
      screen.getByRole("button", { name: "Create Wallet" }),
    ).toBeDisabled()
  })
})
