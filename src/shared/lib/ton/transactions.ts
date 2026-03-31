import { type Cell, type Transaction, Address } from "@ton/core"

const DUST_THRESHOLD = BigInt(10_000_000) // 0.01 TON

const URL_REGEX = /https?:\/\/[^\s]+/gi

export interface ParsedTransaction {
  hash: string
  lt: string
  timestamp: number
  direction: "in" | "out"
  amount: bigint
  counterparty: string
  comment?: string
  fee: bigint
  isDust: boolean
}

export function parseComment(body: Cell): string | null {
  try {
    const slice = body.beginParse()
    if (slice.remainingBits < 32) return null

    const op = slice.loadUint(32)
    if (op !== 0) return null

    return slice.loadStringTail()
  } catch {
    return null
  }
}

export function sanitizeComment(text: string): string {
  return text.replace(URL_REGEX, "[link removed]")
}

export function parseTransaction(
  tx: Transaction,
  myAddress: string,
): ParsedTransaction {
  const myRaw = normalizeRaw(myAddress)
  const hash = tx.hash().toString("hex")
  const lt = tx.lt.toString()
  const timestamp = tx.now
  const fee = tx.totalFees.coins

  // Determine direction and extract amount/counterparty
  const inMsg = tx.inMessage
  const isExternalIn = inMsg?.info.type === "external-in"

  let direction: "in" | "out"
  let amount: bigint
  let counterparty: string
  let commentCell: Cell | undefined

  if (isExternalIn) {
    // We initiated this transaction (external message to our wallet contract)
    direction = "out"
    const firstOut = tx.outMessages.get(0)

    if (firstOut && firstOut.info.type === "internal") {
      amount = firstOut.info.value.coins
      counterparty = firstOut.info.dest.toString({
        testOnly: true,
        bounceable: false,
      })
      commentCell = firstOut.body
    } else {
      amount = BigInt(0)
      counterparty = ""
    }
  } else if (inMsg && inMsg.info.type === "internal") {
    const srcRaw = inMsg.info.src.toRawString()
    if (srcRaw === myRaw) {
      // Bounce or self-send
      direction = "out"
      counterparty = inMsg.info.dest
        ? (inMsg.info.dest as Address).toString({
            testOnly: true,
            bounceable: false,
          })
        : ""
      amount = inMsg.info.value.coins
    } else {
      direction = "in"
      amount = inMsg.info.value.coins
      counterparty = inMsg.info.src.toString({
        testOnly: true,
        bounceable: false,
      })
    }
    commentCell = inMsg.body
  } else {
    direction = "in"
    amount = BigInt(0)
    counterparty = ""
  }

  const rawComment = commentCell ? parseComment(commentCell) : null
  const comment =
    rawComment !== null ? sanitizeComment(rawComment) : undefined

  return {
    hash,
    lt,
    timestamp,
    direction,
    amount,
    counterparty,
    comment: comment || undefined,
    fee,
    isDust: amount < DUST_THRESHOLD,
  }
}

export function parseTransactions(
  txs: Transaction[],
  myAddress: string,
): ParsedTransaction[] {
  return txs.map((tx) => parseTransaction(tx, myAddress))
}

function normalizeRaw(address: string): string {
  try {
    return Address.parseRaw(address).toRawString()
  } catch {
    try {
      return Address.parse(address).toRawString()
    } catch {
      return address
    }
  }
}
