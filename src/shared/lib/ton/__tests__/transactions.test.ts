import { describe, it, expect } from "vitest"
import { beginCell, Address, Dictionary } from "@ton/core"
import {
  parseComment,
  sanitizeComment,
  parseTransaction,
  type ParsedTransaction,
} from "../transactions"

const MY_ADDRESS = "0:1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
const COUNTERPARTY = "0:abcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcd"

function makeCommentCell(text: string) {
  return beginCell().storeUint(0, 32).storeStringTail(text).endCell()
}

function makeEmptyCell() {
  return beginCell().endCell()
}

function makeBinaryCell() {
  return beginCell().storeUint(0xdeadbeef, 32).endCell()
}

describe("parseComment", () => {
  it("parses text comment (op=0)", () => {
    const cell = makeCommentCell("Hello, world!")
    expect(parseComment(cell)).toBe("Hello, world!")
  })

  it("returns null for empty cell", () => {
    expect(parseComment(makeEmptyCell())).toBeNull()
  })

  it("returns null for non-text opcode", () => {
    expect(parseComment(makeBinaryCell())).toBeNull()
  })

  it("handles empty text comment", () => {
    const cell = beginCell().storeUint(0, 32).endCell()
    expect(parseComment(cell)).toBe("")
  })
})

describe("sanitizeComment", () => {
  it("returns plain text unchanged", () => {
    expect(sanitizeComment("Hello world")).toBe("Hello world")
  })

  it("strips http URLs", () => {
    expect(sanitizeComment("Visit http://evil.com for free TON")).toBe(
      "Visit [link removed] for free TON",
    )
  })

  it("strips https URLs", () => {
    expect(sanitizeComment("Check https://phishing.site/steal")).toBe(
      "Check [link removed]",
    )
  })

  it("strips multiple URLs", () => {
    expect(
      sanitizeComment("Go to https://a.com and http://b.com now"),
    ).toBe("Go to [link removed] and [link removed] now")
  })

  it("preserves text with no URLs", () => {
    expect(sanitizeComment("Payment for invoice #123")).toBe(
      "Payment for invoice #123",
    )
  })
})

describe("parseTransaction", () => {
  function makeIncomingTx(
    amount: bigint,
    commentText?: string,
  ): Parameters<typeof parseTransaction>[0] {
    const body = commentText ? makeCommentCell(commentText) : makeEmptyCell()

    return {
      lt: BigInt(12345),
      now: 1711900000,
      hash: () => Buffer.from("abc123", "hex"),
      totalFees: { coins: BigInt(1_000_000) },
      inMessage: {
        info: {
          type: "internal" as const,
          src: Address.parseRaw(COUNTERPARTY),
          dest: Address.parseRaw(MY_ADDRESS),
          value: { coins: amount },
          bounce: false,
          bounced: false,
          ihrDisabled: true,
          ihrFee: BigInt(0),
          forwardFee: BigInt(0),
          createdAt: 0,
          createdLt: BigInt(0),
        },
        body,
      },
      outMessages: Dictionary.empty(),
      outMessagesCount: 0,
    } as unknown as Parameters<typeof parseTransaction>[0]
  }

  function makeOutgoingTx(
    amount: bigint,
    commentText?: string,
  ): Parameters<typeof parseTransaction>[0] {
    const body = commentText ? makeCommentCell(commentText) : makeEmptyCell()

    const outMessages = Dictionary.empty<number, unknown>()
    outMessages.set(0, {
      info: {
        type: "internal" as const,
        src: Address.parseRaw(MY_ADDRESS),
        dest: Address.parseRaw(COUNTERPARTY),
        value: { coins: amount },
        bounce: false,
        bounced: false,
        ihrDisabled: true,
        ihrFee: BigInt(0),
        forwardFee: BigInt(0),
        createdAt: 0,
        createdLt: BigInt(0),
      },
      body,
    })

    return {
      lt: BigInt(12346),
      now: 1711900100,
      hash: () => Buffer.from("def456", "hex"),
      totalFees: { coins: BigInt(5_000_000) },
      inMessage: {
        info: {
          type: "external-in" as const,
          src: undefined,
          dest: Address.parseRaw(MY_ADDRESS),
          importFee: BigInt(0),
        },
        body: makeEmptyCell(),
      },
      outMessages,
      outMessagesCount: 1,
    } as unknown as Parameters<typeof parseTransaction>[0]
  }

  it("parses incoming transaction", () => {
    const result = parseTransaction(makeIncomingTx(BigInt("5000000000")), MY_ADDRESS)

    expect(result.direction).toBe("in")
    expect(result.amount).toBe(BigInt("5000000000"))
    expect(result.counterparty).toBeTruthy()
    expect(result.timestamp).toBe(1711900000)
    expect(result.isDust).toBe(false)
  })

  it("parses outgoing transaction", () => {
    const result = parseTransaction(makeOutgoingTx(BigInt("3000000000")), MY_ADDRESS)

    expect(result.direction).toBe("out")
    expect(result.amount).toBe(BigInt("3000000000"))
    expect(result.counterparty).toBeTruthy()
    expect(result.timestamp).toBe(1711900100)
  })

  it("extracts comment from incoming tx", () => {
    const result = parseTransaction(
      makeIncomingTx(BigInt("1000000000"), "Payment for coffee"),
      MY_ADDRESS,
    )
    expect(result.comment).toBe("Payment for coffee")
  })

  it("sanitizes URLs in comments", () => {
    const result = parseTransaction(
      makeIncomingTx(BigInt("1000000000"), "Visit https://evil.com"),
      MY_ADDRESS,
    )
    expect(result.comment).toBe("Visit [link removed]")
  })

  it("detects dust transactions", () => {
    const result = parseTransaction(makeIncomingTx(BigInt(5_000_000)), MY_ADDRESS)
    expect(result.isDust).toBe(true)
    expect(result.amount).toBe(BigInt(5_000_000))
  })

  it("marks 0.01 TON as non-dust", () => {
    const result = parseTransaction(makeIncomingTx(BigInt(10_000_000)), MY_ADDRESS)
    expect(result.isDust).toBe(false)
  })

  it("includes fee and hash", () => {
    const result = parseTransaction(makeIncomingTx(BigInt("1000000000")), MY_ADDRESS)
    expect(result.fee).toBe(BigInt(1_000_000))
    expect(result.lt).toBe("12345")
    expect(result.hash).toBeTruthy()
  })
})
