import { Address, type Transaction } from "@ton/core"
import { getTonClient } from "./client"
import { normalizeTonError } from "./errors"

export async function fetchBalance(address: string): Promise<bigint> {
  const client = getTonClient()

  try {
    return await client.getBalance(Address.parse(address))
  } catch (error) {
    throw normalizeTonError(error)
  }
}

export async function fetchTransactions(
  address: string,
  limit: number = 20,
): Promise<Transaction[]> {
  const client = getTonClient()

  try {
    return await client.getTransactions(Address.parse(address), { limit })
  } catch (error) {
    throw normalizeTonError(error)
  }
}
