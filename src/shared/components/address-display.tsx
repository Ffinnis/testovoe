"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  getIdenticonGrid,
  getIdenticonColor,
  getAddressChunks,
  truncateAddress,
} from "@/shared/lib/ton/address-utils"
import { useCopyToClipboard } from "@/shared/hooks/use-copy-to-clipboard"
import type { AddressChunk } from "@/shared/lib/ton/address-utils"
import { cn } from "@/lib/utils"

// --- Identicon ---

interface IdenticonProps {
  address: string
  size?: number
}

const DEFAULT_SIZE = 32

export function Identicon({ address, size = DEFAULT_SIZE }: IdenticonProps) {
  const grid = getIdenticonGrid(address)
  const color = getIdenticonColor(address)
  const cellSize = size / 4

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="Address identicon"
    >
      {grid.map((row, r) =>
        row.map((filled, c) => (
          <rect
            key={`${r}-${c}`}
            x={c * cellSize}
            y={r * cellSize}
            width={cellSize}
            height={cellSize}
            fill={filled ? color : "transparent"}
          />
        )),
      )}
    </svg>
  )
}

// --- AddressDisplay ---

interface AddressDisplayProps {
  address: string
  mode?: "full" | "truncated"
  className?: string
}

export function AddressDisplay({
  address,
  mode = "truncated",
  className,
}: AddressDisplayProps) {
  const { copied, copy } = useCopyToClipboard()
  const chunks = getAddressChunks(address)

  const handleClick = () => copy(address)

  if (mode === "full") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          "cursor-pointer font-mono text-sm inline-flex flex-wrap",
          className,
        )}
        aria-label={`Copy address ${address}`}
      >
        {chunks.map((chunk, i) => (
          <span key={i} style={{ color: chunk.color }}>
            {chunk.text}
          </span>
        ))}
        {copied && (
          <span className="ml-2 text-xs text-green-600">Copied!</span>
        )}
      </button>
    )
  }

  return (
    <TruncatedAddress
      address={address}
      chunks={chunks}
      className={className}
      copied={copied}
      onCopy={handleClick}
    />
  )
}

// --- TruncatedAddress (internal) ---
// First tap expands to show full color-chunked address.
// Second tap copies. Collapses back after copy feedback resets.

function TruncatedAddress({
  address,
  chunks,
  className,
  copied,
  onCopy,
}: {
  address: string
  chunks: AddressChunk[]
  className?: string
  copied: boolean
  onCopy: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const wasCopied = useRef(false)

  // Collapse back only when copied resets from true → false
  useEffect(() => {
    if (copied) {
      wasCopied.current = true
    } else if (wasCopied.current) {
      wasCopied.current = false
      setExpanded(false)
    }
  }, [copied])

  const handleClick = useCallback(() => {
    if (expanded) {
      onCopy()
    } else {
      setExpanded(true)
    }
  }, [expanded, onCopy])

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        "cursor-pointer font-mono text-sm",
        expanded && "inline-flex flex-wrap",
        className,
      )}
      aria-label={`Copy address ${address}`}
    >
      {expanded ? (
        <>
          {chunks.map((chunk, i) => (
            <span key={i} style={{ color: chunk.color }}>
              {chunk.text}
            </span>
          ))}
          {copied && (
            <span className="ml-2 text-xs text-green-600">Copied!</span>
          )}
        </>
      ) : (
        truncateAddress(address)
      )}
    </button>
  )
}
