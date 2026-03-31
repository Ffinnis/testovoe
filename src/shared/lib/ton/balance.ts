import { Address, type Transaction } from "@ton/core"
import { getTonClient } from "./client"

export async function fetchBalance(address: string): Promise<bigint> {
  const client = getTonClient()
  return client.getBalance(Address.parse(address))
}

export async function fetchTransactions(
  address: string,
  limit: number = 20,
): Promise<Transaction[]> {
  const client = getTonClient()
  return client.getTransactions(Address.parse(address), { limit })
}
