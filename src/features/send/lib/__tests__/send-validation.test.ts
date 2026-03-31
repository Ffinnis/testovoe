import { describe, it, expect } from "vitest"
import {
  validateSendForm,
  checkAddressSecurity,
} from "../send-validation"

// Valid TON testnet addresses (from address-utils tests)
const VALID_ADDRESS =
  "0QAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4-QO"
const MY_ADDRESS =
  "0QBvW8Z5iuBkcJYVnfAEN5JqTNLZKz4onHqiCm7giM5xhdqX"
// Use MY_ADDRESS as "another" for address book tests since we just need a different address
const UNKNOWN_ADDRESS = MY_ADDRESS

describe("validateSendForm", () => {
  it("returns error for invalid address", () => {
    const result = validateSendForm({
      address: "not-a-valid-address",
      amount: "1",
      balance: BigInt(2_000_000_000),
      myAddress: MY_ADDRESS,
    })
    expect(result.errors.address).toBeTruthy()
  })

  it("returns error for empty address", () => {
    const result = validateSendForm({
      address: "",
      amount: "1",
      balance: BigInt(2_000_000_000),
      myAddress: MY_ADDRESS,
    })
    expect(result.errors.address).toBeTruthy()
  })

  it("returns error for zero amount", () => {
    const result = validateSendForm({
      address: VALID_ADDRESS,
      amount: "0",
      balance: BigInt(2_000_000_000),
      myAddress: MY_ADDRESS,
    })
    expect(result.errors.amount).toBeTruthy()
  })

  it("returns error for negative amount", () => {
    const result = validateSendForm({
      address: VALID_ADDRESS,
      amount: "-1",
      balance: BigInt(2_000_000_000),
      myAddress: MY_ADDRESS,
    })
    expect(result.errors.amount).toBeTruthy()
  })

  it("returns error for non-numeric amount", () => {
    const result = validateSendForm({
      address: VALID_ADDRESS,
      amount: "abc",
      balance: BigInt(2_000_000_000),
      myAddress: MY_ADDRESS,
    })
    expect(result.errors.amount).toBeTruthy()
  })

  it("returns error when amount exceeds balance", () => {
    const result = validateSendForm({
      address: VALID_ADDRESS,
      amount: "10",
      balance: BigInt(1_000_000_000), // 1 TON
      myAddress: MY_ADDRESS,
    })
    expect(result.errors.amount).toBeTruthy()
  })

  it("returns self-send warning", () => {
    const result = validateSendForm({
      address: MY_ADDRESS,
      amount: "0.5",
      balance: BigInt(2_000_000_000),
      myAddress: MY_ADDRESS,
    })
    expect(result.errors.address).toBeUndefined()
    expect(result.warnings.selfSend).toBe(true)
  })

  it("passes for valid form", () => {
    const result = validateSendForm({
      address: VALID_ADDRESS,
      amount: "0.5",
      balance: BigInt(2_000_000_000),
      myAddress: MY_ADDRESS,
    })
    expect(result.errors.address).toBeUndefined()
    expect(result.errors.amount).toBeUndefined()
    expect(result.warnings.selfSend).toBeUndefined()
  })

  it("handles empty amount string", () => {
    const result = validateSendForm({
      address: VALID_ADDRESS,
      amount: "",
      balance: BigInt(2_000_000_000),
      myAddress: MY_ADDRESS,
    })
    expect(result.errors.amount).toBeTruthy()
  })
})

describe("checkAddressSecurity", () => {
  const addressBook = [
    { address: VALID_ADDRESS, label: "Alice" },
  ]

  it("returns known for address in book", () => {
    const result = checkAddressSecurity(
      VALID_ADDRESS,
      addressBook,
      [],
    )
    expect(result.isKnown).toBe(true)
    expect(result.label).toBe("Alice")
  })

  it("returns unknown for new address", () => {
    const result = checkAddressSecurity(
      UNKNOWN_ADDRESS,
      addressBook,
      [],
    )
    expect(result.isKnown).toBe(false)
  })

  it("returns known for recent address", () => {
    const result = checkAddressSecurity(
      UNKNOWN_ADDRESS,
      [],
      [UNKNOWN_ADDRESS],
    )
    expect(result.isKnown).toBe(true)
  })
})
