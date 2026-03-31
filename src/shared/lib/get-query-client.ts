"use client"

import {
  isServer,
  MutationCache,
  QueryCache,
  QueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"
import { getTonErrorMessage } from "./ton/errors"

const TOAST_DEDUP_WINDOW_MS = 30_000

const lastToastAtByKey = new Map<string, number>()

function shouldToast(key: string) {
  const now = Date.now()
  const lastToastAt = lastToastAtByKey.get(key) ?? 0

  if (now - lastToastAt < TOAST_DEDUP_WINDOW_MS) {
    return false
  }

  lastToastAtByKey.set(key, now)
  return true
}

function notifyTonError(
  error: unknown,
  scope: "query" | "mutation",
  meta?: { toastOnError?: boolean },
) {
  if (!meta?.toastOnError) return

  const message = getTonErrorMessage(error)
  const key = `${scope}:${message}`

  if (!shouldToast(key)) return

  toast.error(message)
}

function makeQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        notifyTonError(error, "query", query.meta as { toastOnError?: boolean })
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        notifyTonError(
          error,
          "mutation",
          mutation.meta as { toastOnError?: boolean },
        )
      },
    }),
    defaultOptions: {
      queries: { staleTime: 60_000 },
    },
  })
}

let browserQueryClient: QueryClient | undefined

export function getQueryClient() {
  if (isServer) return makeQueryClient()
  if (!browserQueryClient) browserQueryClient = makeQueryClient()
  return browserQueryClient
}
