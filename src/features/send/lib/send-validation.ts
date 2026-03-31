import { toNano } from "@ton/core"
import {
  isValidAddress,
  normalizeAddress,
  checkAddressAgainstKnown,
  type AddressCheckResult,
} from "@/shared/lib/ton/address-utils"

interface SendFormInput {
  address: string
  amount: string
  balance: bigint
  myAddress: string
}

interface ValidationResult {
  errors: {
    address?: string
    amount?: string
  }
  warnings: {
    selfSend?: boolean
  }
}

const ESTIMATED_FEE = BigInt(10_000_000) // 0.01 TON reserve for fees

export function validateSendForm(input: SendFormInput): ValidationResult {
  const errors: ValidationResult["errors"] = {}
  const warnings: ValidationResult["warnings"] = {}

  // Address validation
  if (!input.address.trim()) {
    errors.address = "Address is required"
  } else if (!isValidAddress(input.address)) {
    errors.address = "Invalid TON address"
  } else {
    // Self-send check (compare normalized)
    try {
      const normalizedInput = normalizeAddress(input.address)
      const normalizedMy = normalizeAddress(input.myAddress)
      if (normalizedInput === normalizedMy) {
        warnings.selfSend = true
      }
    } catch {
      // If normalization fails, skip self-send check
    }
  }

  // Amount validation
  if (!input.amount.trim()) {
    errors.amount = "Amount is required"
  } else {
    const parsed = Number(input.amount)
    if (isNaN(parsed) || parsed <= 0) {
      errors.amount = "Amount must be greater than 0"
    } else {
      try {
        const nanoAmount = toNano(input.amount)
        if (nanoAmount + ESTIMATED_FEE > input.balance) {
          errors.amount = "Amount exceeds available balance"
        }
      } catch {
        errors.amount = "Invalid amount"
      }
    }
  }

  return { errors, warnings }
}

export function checkAddressSecurity(
  address: string,
  addressBook: { address: string; label: string }[],
  recentAddresses: string[],
): AddressCheckResult {
  return checkAddressAgainstKnown(address, addressBook, recentAddresses)
}
