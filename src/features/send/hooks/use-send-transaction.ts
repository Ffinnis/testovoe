"use client"

import "@/lib/polyfills"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { internal, toNano, SendMode } from "@ton/core"
import {
  getSessionKey,
  importKeyMaterial,
  decryptMnemonic,
} from "@/shared/lib/crypto-storage"
import { getTonClient } from "@/shared/lib/ton/client"
import { normalizeTonError } from "@/shared/lib/ton/errors"
import { withRetry } from "@/shared/lib/ton/retry"
import { useWalletStore, type WalletEntry } from "@/shared/stores/wallet-store"

interface SendParams {
  recipientAddress: string
  amount: string
  comment?: string
}

async function sendTransaction(
  wallet: WalletEntry,
  params: SendParams,
) {
  const { mnemonicToPrivateKey } = await import("@ton/crypto")
  const { WalletContractV5R1, WalletContractV4, WalletContractV3R2 } =
    await import("@ton/ton")

  // Decrypt mnemonic using session key
  const keyMaterial = getSessionKey()
  if (!keyMaterial) throw new Error("Session expired. Please unlock wallet.")

  const cryptoKey = await importKeyMaterial(keyMaterial)
  const mnemonicStr = await decryptMnemonic(wallet.encryptedMnemonic, cryptoKey)
  const mnemonic = mnemonicStr.split(" ")

  const keypair = await mnemonicToPrivateKey(mnemonic)

  const message = internal({
    to: params.recipientAddress,
    value: toNano(params.amount),
    body: params.comment || undefined,
  })

  const client = getTonClient()

  try {
    const sendArgs = {
      seqno: 0,
      secretKey: keypair.secretKey,
      messages: [message],
    }

    switch (wallet.walletVersion) {
      case "v5r1": {
        const contract = WalletContractV5R1.create({
          publicKey: keypair.publicKey,
          walletId: {
            networkGlobalId: -3,
            context: {
              workchain: 0,
              walletVersion: "v5r1" as const,
              subwalletNumber: 0,
            },
          },
        })
        const opened = client.open(contract)
        sendArgs.seqno = await withRetry(() => opened.getSeqno())
        await withRetry(() =>
          opened.sendTransfer({
            ...sendArgs,
            authType: "external",
            sendMode: SendMode.PAY_GAS_SEPARATELY | SendMode.IGNORE_ERRORS,
          }),
        )
        break
      }
      case "v4": {
        const contract = WalletContractV4.create({
          publicKey: keypair.publicKey,
          workchain: 0,
        })
        const opened = client.open(contract)
        sendArgs.seqno = await withRetry(() => opened.getSeqno())
        await withRetry(() => opened.sendTransfer(sendArgs))
        break
      }
      case "v3r2": {
        const contract = WalletContractV3R2.create({
          publicKey: keypair.publicKey,
          workchain: 0,
        })
        const opened = client.open(contract)
        sendArgs.seqno = await withRetry(() => opened.getSeqno())
        await withRetry(() => opened.sendTransfer(sendArgs))
        break
      }
    }
  } catch (error) {
    throw normalizeTonError(error)
  } finally {
    // Zero out secret key from memory
    keypair.secretKey.fill(0)
  }
}

export function useSendTransaction() {
  const queryClient = useQueryClient()
  const activeWallet = useWalletStore((s) => s.getActiveWallet())

  return useMutation({
    mutationFn: async (params: SendParams) => {
      if (!activeWallet) throw new Error("No active wallet")
      await sendTransaction(activeWallet, params)
    },
    meta: { toastOnError: true },
    onSuccess: () => {
      // Invalidate balance and transactions to refetch
      queryClient.invalidateQueries({ queryKey: ["balance"] })
      queryClient.invalidateQueries({ queryKey: ["transactions"] })
    },
  })
}
