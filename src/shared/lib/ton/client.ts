import { TonClient } from "@ton/ton"

const TESTNET_ENDPOINT = "https://testnet.toncenter.com/api/v2/jsonRPC"

let client: TonClient | undefined

export function getTonClient(): TonClient {
  if (!client) {
    client = new TonClient({
      endpoint: TESTNET_ENDPOINT,
      apiKey: process.env.NEXT_PUBLIC_TONCENTER_API_KEY,
    })
  }
  return client
}
